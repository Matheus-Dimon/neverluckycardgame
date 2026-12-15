# Operação do NeverLucky

Guia para quem mantém o jogo no ar: o que configurar, onde, e como conferir.

## O site público roda o código do repositório?

```bash
node scripts/check-deploy.mjs            # compara com o HEAD deste clone
node scripts/check-deploy.mjs <commit>   # compara com um commit específico
```

O front grava o commit em `https://neverluckycardgame.vercel.app/version.json` (e em `<html data-commit>`);
o back devolve o commit do Render em `/health`. O script sai com código 0 só quando os dois batem.
Também dá para rodar pelo GitHub: Actions → **Deploy check** → Run workflow.

O Render demora alguns minutos para publicar depois do push; o plano gratuito hiberna, então a
primeira resposta pode levar até um minuto.

## Variáveis de ambiente

Nada abaixo é obrigatório para o jogo funcionar: sem elas, o recurso fica desligado e o resto segue igual.

### Render (backend)

| Variável | Para quê | Sem ela |
|---|---|---|
| `ANALYTICS_ENABLED` | `true` grava os eventos do provedor `internal` na tabela `analytics_events` | eventos recebidos são descartados |
| `RESEND_API_KEY` | chave da [Resend](https://resend.com) para mandar o e-mail de nova senha | nenhum e-mail sai; o log diz só que não há provedor |
| `MAIL_FROM` | remetente, ex.: `NeverLucky <nao-responda@seu-dominio>` (domínio verificado na Resend) | idem |
| `FRONTEND_URL` | endereço do site usado no link de nova senha (padrão: `https://neverluckycardgame.vercel.app`) | usa o padrão |
| `ADMIN_USERNAMES` | contas que podem dar e tirar cosméticos à mão, separadas por vírgula (ex.: `seunome`) | ninguém pode |
| `SHOP_PURCHASES_ENABLED` | `true` liga a compra na loja (só depois do prompt 03, com pagamento provado) | todo botão de compra diz "Em breve" |

### Vercel (frontend) — precisam de novo deploy para valer

| Variável | Para quê |
|---|---|
| `VITE_ANALYTICS_PROVIDER` | `internal` (nosso servidor; exige `ANALYTICS_ENABLED=true` no Render) ou `posthog`. Vazio = desligado |
| `VITE_POSTHOG_KEY` | chave do projeto PostHog, se o provedor for `posthog` |
| `VITE_POSTHOG_HOST` | `https://eu.i.posthog.com` para a nuvem da Europa (padrão: EUA) |

## Estatísticas (analytics)

Eventos: `signup`, `login`, `tutorial_started`, `tutorial_completed`, `first_match`, `second_match`,
`match_completed` (com `mode` e `result`), `ranked_queue_joined`, `ranked_queue_left`,
`returned_another_day` (com `daysAway`). A lista é fechada nos dois lados
(`frontend/src/utils/analyticsCore.js` e `AnalyticsService.java`): propriedade fora da lista é recusada.
Não há nome, e-mail, IP nem id de conta; cada navegador tem um id aleatório.

Consultas úteis no banco (provedor `internal`):

```sql
-- partidas concluídas por modo, por dia
SELECT occurred_on, props::jsonb->>'mode' AS mode, count(*)
FROM analytics_events WHERE name = 'match_completed'
GROUP BY 1, 2 ORDER BY 1 DESC, 2;

-- funil do tutorial
SELECT name, count(DISTINCT anon_id) FROM analytics_events
WHERE name IN ('tutorial_started', 'tutorial_completed', 'first_match', 'second_match') GROUP BY name;
```

## Conta

- **Recuperar senha**: só funciona para contas com e-mail. O link vale 30 minutos, uma vez; pedir outro
  cancela o anterior. A resposta é a mesma se o e-mail existe ou não.
  Sessões abertas antes da troca de senha continuam valendo até expirar (24 h).
- **Excluir conta**: o jogador faz sozinho em Conta, com a senha e o nome digitado. A linha do usuário
  fica, como `deleted_<id>`, sem e-mail nem senha utilizável; amigos, pedidos, bloqueios, decks,
  progresso e rankings são apagados; partidas em andamento terminam com vitória do oponente.

## Denúncias e bloqueios

Nada é punido automaticamente. Para ler as denúncias:

```sql
SELECT r.created_at, a.username AS quem_denunciou, b.username AS denunciado, r.reason, r.details
FROM player_reports r JOIN users a ON a.id = r.reporter_id JOIN users b ON b.id = r.reported_id
ORDER BY r.created_at DESC LIMIT 100;
```

Cada jogador pode mandar até 10 denúncias por dia. Bloquear desfaz a amizade e impede pedidos e
convites nos dois sentidos.

**O que falta** (não feito para não inflar o escopo): tela interna de moderação, suspensão de conta,
troca forçada de nome ofensivo e bloqueio também na fila ranqueada (dois jogadores que se bloquearam
ainda podem cair na mesma partida ranqueada).

## Links de comunidade

Ficam todos em `frontend/src/config/links.js`. Link vazio não aparece. Eles aparecem na página
inicial, no menu principal e na tela Conta, nunca durante uma partida.

## Termos e Privacidade

Textos em `frontend/src/utils/legalTexts.js`, publicados em `/terms` e `/privacy`. Os parágrafos que
começam com `TODO` aparecem destacados na página até serem preenchidos e revisados.

## Cosméticos e loja

Só aparência: nenhum item muda dano, cura, mana, cartas, a ordem do baralho ou o acesso a heróis e à
ranqueada, e nada é sorteado. O catálogo fica no código, em
`backend/src/main/java/com/neverlucky/login/cosmetics/CosmeticCatalog.java` (id, tipo, nomes PT/EN,
raridade, preço em centavos de real e de dólar, origem). O desenho de cada item está em
`frontend/src/styles/cosmetics.css`, feito com a mesma pedra e pixel art do jogo. Para tirar um item
da loja, ponha `active` em `false`: quem já tem continua tendo. Nunca reaproveite nem renomeie um id.

Os preços atuais são uma proposta (itens simples R$ 4,90–9,90; skins e tabuleiros R$ 14,90–24,90).
Os itens de origem `FOUNDER` e `SUPPORTER` não são vendidos sozinhos.

### Dar ou tirar um item à mão

Só para as contas em `ADMIN_USERNAMES`. O motivo é obrigatório e fica gravado em `cosmetic_audit`
com quem fez.

```bash
TOKEN=...   # o token de login da conta de administrador
curl -X POST https://neverlucky-backend-x0rh.onrender.com/api/admin/cosmetics/grant \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"username":"fulano","itemId":"back_brasa","reason":"vencedor do torneio de dezembro"}'
```

Para tirar, o mesmo em `/api/admin/cosmetics/revoke`. O histórico de uma conta:
`GET /api/admin/cosmetics/history?username=fulano`.

Na partida online, o que cada um usa é pedido uma vez quando a partida abre; a jogada não passa por
isso.
