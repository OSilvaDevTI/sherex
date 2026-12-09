# Sherex

**Seu ouvidor de música preferido.**

Cole o link de um vídeo do YouTube e ouça só o áudio, numa interface de player de música: capa, título, barra de progresso, avançar/voltar 10 s e volume. Sem contas, sem chat, sem banco de dados.

## Como rodar

Requer [Node.js](https://nodejs.org) 18 ou superior. Não há dependências para instalar.

```bash
npm start
# ou: node server.js
```

Abra http://localhost:3000 (a porta pode ser trocada com a variável `PORT`).

## Como funciona

- Aceita links `youtube.com/watch?v=`, `youtu.be/`, `/shorts/`, `/embed/`, `/live/`, `music.youtube.com` ou o ID de 11 caracteres.
- O áudio é reproduzido pelo player oficial do YouTube (IFrame API), mantido fora da tela. A interface mostra apenas a capa e os controles.
- O histórico das últimas 15 faixas e o tema claro/escuro ficam salvos no `localStorage` do navegador.
- O servidor (`server.js`) só entrega os arquivos estáticos de `public/`.

## Publicar de graça na Cloudflare

O site é 100% estático, então roda no plano gratuito da Cloudflare (Workers com arquivos estáticos).

```bash
npx wrangler@latest login   # abre o navegador para autorizar sua conta Cloudflare
npm run deploy              # publica a pasta public/ e mostra a URL *.workers.dev
```

## Limitações

- Não extrai arquivos MP3 e não bloqueia anúncios; isso violaria os termos do YouTube. Se o YouTube exibir um anúncio, ele toca antes da música.
- As diretrizes do YouTube pedem que o player de incorporação fique visível. Esconder o player é aceitável para testes locais, mas não para uma publicação pública.
- Vídeos que o dono não permite incorporar mostram uma mensagem de erro.
- Precisa de internet e deve ser aberto por `http://` (não por `file://`).

## Como foi criado

Este projeto nasceu como um ambiente de testes reconstruído com o **REA (Reverse Engineer Anything)**. O REA foi usado para analisar uma aplicação web em execução, capturando a estrutura das páginas, o DOM, as requisições e os bundles públicos de JavaScript, e com isso reconstruir uma base local para testes. Essa base foi depois reduzida e redesenhada neste player de áudio, com novo nome, identidade visual e código próprios.

## Estrutura

```
server.js          servidor estático (Node, sem dependências)
public/index.html  página
public/sherex.css  estilos (tema claro/escuro)
public/app.js      lógica do player
```
