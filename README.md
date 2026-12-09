# Sherex

**Seu ouvidor de música preferido.**

Cole o link de um vídeo do YouTube e ouça só o áudio, numa interface de player de música: capa, título, barra de progresso, avançar/voltar 10 s e volume. Acesso por login único, sem chat e sem banco de dados.

## Como rodar

Requer [Node.js](https://nodejs.org) 18 ou superior.

```bash
npm install
echo "SESSION_SECRET=troque-por-um-valor-aleatorio-longo" > .dev.vars   # só para uso local
npm start        # wrangler dev -> http://localhost:8787
```

## Acesso

O site exige login (um único usuário). A verificação é feita **no servidor**, em `src/worker.js`: no código fica só o hash PBKDF2 da senha, nunca a senha em texto. Depois de entrar, uma sessão assinada (cookie HttpOnly, 30 dias) libera o player; sem ela, o player e o JavaScript dele não são entregues. Há o botão **Sair** no topo.

Para trocar usuário ou senha, gere um novo salt/hash e atualize `USERNAME`, `SALT_HEX` e `HASH_HEX` no `src/worker.js`:

```bash
node -e "const c=require('crypto');const s=c.randomBytes(16);console.log(s.toString('hex'),c.pbkdf2Sync(process.argv[1],s,100000,32,'sha256').toString('hex'))" "NOVA_SENHA"
```

## Como funciona

- Aceita links `youtube.com/watch?v=`, `youtu.be/`, `/shorts/`, `/embed/`, `/live/`, `music.youtube.com` ou o ID de 11 caracteres.
- O áudio é reproduzido pelo player oficial do YouTube (IFrame API), mantido fora da tela. A interface mostra apenas a capa e os controles.
- O histórico das últimas 15 faixas e o tema claro/escuro ficam salvos no `localStorage` do navegador.
- `src/worker.js` cuida do login e entrega os arquivos de `public/` só a quem estiver autenticado.

## Publicar de graça na Cloudflare

Roda no plano gratuito (Workers + arquivos estáticos).

```bash
npx wrangler login
openssl rand -hex 32 | npx wrangler secret put SESSION_SECRET   # uma vez; qualquer valor aleatório longo
npm run deploy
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
src/worker.js      login + proteção das páginas (Cloudflare Worker)
public/login.html  tela de login
public/index.html  player (protegido)
public/sherex.css  estilos (tema claro/escuro)
public/app.js      lógica do player (protegido)
wrangler.jsonc     configuração do Worker
```
