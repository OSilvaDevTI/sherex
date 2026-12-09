// Sherex — Worker: login com credencial única, validado no servidor.
// A senha NÃO está no código: só o hash PBKDF2 (SHA-256, 100 mil iterações) abaixo.
const USERNAME = 'elgato';
const SALT_HEX = 'ec6df8faa67e60d0cbec22feb5df9ae4';
const HASH_HEX = '47b8c153862df250fb159e63783bef3257b9a5c7770fb1bfcc6b7d6d5e995fe7';
const ITERATIONS = 100000;
const COOKIE = 'sx_session';
const SESSION_SECONDS = 60 * 60 * 24 * 30; // 30 dias

// Visíveis sem login (só o necessário para a tela de login).
const PUBLIC = new Set(['/login', '/login.html', '/login.js', '/sherex.css', '/favicon.svg']);

const enc = new TextEncoder();
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const unhex = (s) => Uint8Array.from(s.match(/../g).map((h) => parseInt(h, 16)));
function safeEqual(a, b) {
  const x = enc.encode(String(a)), y = enc.encode(String(b));
  let d = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) d |= (x[i] || 0) ^ (y[i] || 0);
  return d === 0;
}
async function passwordOk(password) {
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: unhex(SALT_HEX), iterations: ITERATIONS }, key, 256);
  return safeEqual(hex(bits), HASH_HEX);
}
async function sign(value, secret) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', key, enc.encode(value)));
}
async function makeSession(secret) {
  const exp = String(Math.floor(Date.now() / 1000) + SESSION_SECONDS);
  return `${exp}.${await sign(exp, secret)}`;
}
async function isLoggedIn(request, secret) {
  const raw = (request.headers.get('Cookie') || '').split(';').map((c) => c.trim()).find((c) => c.startsWith(COOKIE + '='));
  const value = raw && raw.slice(COOKIE.length + 1);
  if (!value || !secret) return false;
  const [exp, sig] = value.split('.');
  if (!exp || !sig || Number(exp) < Date.now() / 1000) return false;
  return safeEqual(sig, await sign(exp, secret));
}
const cookie = (value, maxAge, secure) => `${COOKIE}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure ? '; Secure' : ''}`;
const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...headers } });

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const secure = url.protocol === 'https:';
    const p = url.pathname;

    if (p === '/api/login' && request.method === 'POST') {
      let body = {};
      try { body = await request.json(); } catch {}
      const userOk = safeEqual(String(body.username || '').trim().toLowerCase(), USERNAME);
      const passOk = await passwordOk(String(body.password || '')); // sempre calcula, para não vazar qual campo errou
      if (!env.SESSION_SECRET) return json({ error: 'Servidor sem SESSION_SECRET configurado.' }, 500);
      if (userOk && passOk) return json({ ok: true }, 200, { 'Set-Cookie': cookie(await makeSession(env.SESSION_SECRET), SESSION_SECONDS, secure) });
      await new Promise((r) => setTimeout(r, 600)); // freia tentativas em sequência
      return json({ error: 'Login ou senha incorretos.' }, 401);
    }
    if (p === '/api/logout' && request.method === 'POST') return json({ ok: true }, 200, { 'Set-Cookie': cookie('', 0, secure) });

    const logged = await isLoggedIn(request, env.SESSION_SECRET);

    if (p === '/login' || p === '/login.html') {
      if (logged) return Response.redirect(url.origin + '/', 302);
      return env.ASSETS.fetch(request);
    }
    if (PUBLIC.has(p)) return env.ASSETS.fetch(request);

    if (!logged) {
      if (request.method === 'GET' && (p === '/' || p === '/index.html' || !/\.[a-z0-9]+$/i.test(p))) return Response.redirect(url.origin + '/login', 302);
      return new Response('Não autorizado', { status: 401 });
    }
    return env.ASSETS.fetch(request);
  },
};
