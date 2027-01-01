# Programa para Windows (.exe)

O `NeverLucky-Setup.exe` instala o jogo numa janela própria, com atalho na área de trabalho e no menu
Iniciar. Código em `desktop/` (Electron). A mesma conta, a mesma coleção e o mesmo servidor do site.

**Download:** https://github.com/Matheus-Dimon/neverluckycardgame/releases/latest/download/NeverLucky-Setup.exe
(sempre o mais novo). A página inicial do site mostra o link para quem está no Windows.

## Atualizações automáticas

- **O jogo:** o programa abre o site que está no ar. Cada deploy já é a versão nova para todo mundo, sem
  instalar nada. Quem está com o programa aberto desde antes do deploy vê o aviso "Nova versão disponível" ao
  entrar na conta ou voltar ao menu, e o botão carrega a versão nova (F5 também).
- **O programa em si** (janela, ícone, Electron): suba `version` em `desktop/package.json` e faça push na
  master. O `.github/workflows/desktop.yml` gera o instalador e publica no GitHub; os programas já
  instalados baixam sozinhos (ao abrir e a cada 4 h) e instalam ao fechar.
- **O aviso do programa antigo:** o site diz no `/version.json` qual é o programa mais novo (o `version` de
  `desktop/package.json`, no momento do build). Quem entra com um mais antigo vê o aviso: da 1.0.4 em diante o
  botão baixa, instala e reabre o programa; antes dela, abre o download do instalador. Se a atualização não
  andar, dá para continuar, porque o jogo dentro do programa já é o que está no ar.
  Promova o site na Vercel só depois de a versão nova aparecer nos releases do GitHub.

## Como fica

- Sem internet aparece uma página com o botão "Tentar de novo". F11 liga a tela cheia.
- Só o endereço do jogo abre na janela; os outros links vão para o navegador.
- Os anúncios ficam de fora (o AdSense não aceita programas instalados). A compra por Pix funciona como no site.
- **Aviso do Windows:** o instalador não tem assinatura digital, então o SmartScreen pode mostrar "O Windows
  protegeu o computador" (Mais informações > Executar assim mesmo). Só some com um certificado de
  assinatura de código, que é pago.
- Se o endereço do site mudar, troque em `desktop/links.js` e em `desktop/offline.html` e publique uma versão nova.

## Gerar na própria máquina

```bash
cd desktop
npm install
npm start        # abre sem instalar
npm run dist     # dist/NeverLucky-Setup.exe
```
