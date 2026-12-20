# Lançamento do NeverLucky: por onde começar

Tudo aqui está pronto para usar. **Nenhuma conta foi criada**: cada rede pede e-mail, telefone, código e
aceite dos termos, e isso só o dono faz.

| Arquivo | O que tem |
|---|---|
| [redes.md](redes.md) | nomes de usuário, bios (PT e EN), links, os 3 primeiros posts de cada rede e o Discord inteiro |
| [calendario.md](calendario.md) | 30 dias de posts: texto, arte e chamada de cada um |
| [roteiros.md](roteiros.md) | roteiros dos vídeos curtos, do primeiro devlog e da partida comentada |
| [adsense.md](adsense.md) | o caminho do AdSense, os riscos e o que preencher na Vercel |
| [artes/](artes/) | foto de perfil, capas, destaques e 10 artes de post |
| [../OPERACAO.md](../OPERACAO.md) | pagamentos, variáveis e o mapa "para onde cai cada dinheiro" |

## Nunca envie a ninguém, nem no chat nem no repositório

Senha, código de verificação, documento, CPF, dados do banco, chave Pix ou credencial do Mercado Pago.
O que o jogo precisa saber é só o **link público** de cada perfil e, no AdSense, o ID de editor (`pub-...`),
que é público.

## Ordem

1. **Pôr o site público em dia.** Em 20/12/2026 ele ainda mostrava a versão de 16/12, porque a Vercel
   publica a `master` só como prévia. Na Vercel: projeto > Settings > Environments > Production > Branch
   Tracking > `master` > Save. Depois, Deployments > o mais recente > três pontos > Promote to Production.
   Confira com `node scripts/check-deploy.mjs`. Nenhum post antes disso: os links levariam a um jogo antigo.
2. **Trocar as credenciais expostas** no histórico do repositório (banco e `JWT_SECRET`), no Render.
3. **Ligar a medição**: `ANALYTICS_ENABLED=true` no Render e `VITE_ANALYTICS_PROVIDER=internal` na Vercel.
   Sem isso não há como saber qual post trouxe gente.
4. **Decidir o domínio próprio.** Ele é quase obrigatório para o AdSense e muda todos os links dos posts.
   É melhor decidir antes de publicar.
5. **Escolher o nome de usuário** conferindo as quatro redes no mesmo dia (veja [redes.md](redes.md)).
6. **Criar as contas**, uma de cada vez: Discord, Instagram, YouTube, Facebook, X, TikTok.
   Use um e-mail só do jogo e uma senha diferente em cada uma, guardada num gerenciador de senhas, com
   verificação em duas etapas. Senha que já foi escrita num chat não serve.
7. **Mandar só os links públicos.** Eles entram em `frontend/src/config/links.js` e aparecem no jogo.
8. Começar o [calendário](calendario.md). AdSense e Mercado Pago correm em paralelo.

## Situação

| Item | Situação |
|---|---|
| Discord, Instagram, YouTube, Facebook, X, TikTok | não criados; faltam os links públicos |
| AdSense | não conectado; código pronto e desligado |
| Mercado Pago (teste) | nunca testado com a API real; faltam as credenciais de teste no Render |
| Artes, textos, calendário, roteiros | prontos |

Atualize esta tabela só com link público aberto sem login ou confirmação do dono.
