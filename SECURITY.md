# Segurança

## Como avisar sobre uma falha

Não abra uma issue pública: ela fica visível para todos antes da correção. Use o aviso privado do
GitHub, na aba **Security** deste repositório, botão **Report a vulnerability**. Só o dono do projeto lê.

Conte o que encontrou, como reproduzir e o que alguém conseguiria fazer com isso. Se a falha alcança a
conta de outra pessoa, pare na prova mínima: não leia, não altere e não apague dados que não são seus.

A resposta vem pelo próprio aviso. É um projeto de uma pessoa só, sem prazo garantido e sem programa de
recompensa.

## O que conta

- o jogo em https://neverluckycardgame.vercel.app e as prévias da Vercel deste projeto;
- o servidor em https://neverlucky-backend-x0rh.onrender.com: a API e o WebSocket;
- o app Android e o programa do Windows;
- este repositório: o código, os workflows do GitHub Actions e as dependências.

Fica de fora: derrubar o serviço com volume de acessos, engenharia social, as contas do projeto em
outros serviços (Vercel, Render, Google, Mercado Pago) e relatório automático sem uma falha demonstrada.

## Versões

Só a que está no ar, que vem da branch `master`. Versões antigas não recebem correção.

## English

Please do not open a public issue. Report privately through this repository's **Security** tab, using
**Report a vulnerability**. Say what you found, how to reproduce it and what it allows; stop at a minimal
proof and do not access other people's data. Only the live version, built from `master`, is supported.
