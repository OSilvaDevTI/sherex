// Sherex — toca o áudio de um link do YouTube usando o player oficial (IFrame API).
const $ = (id) => document.getElementById(id);
const KEY = 'sherex-recent';
let yt = null, ready = false, pending = null, tick = null, seeking = false;

// ---------- link -> id ----------
function parseVideoId(input) {
  const s = String(input || '').trim();
  if (/^[\w-]{11}$/.test(s)) return s;
  let u;
  try { u = new URL(/^https?:\/\//i.test(s) ? s : 'https://' + s); } catch { return null; }
  const host = u.hostname.replace(/^(www\.|m\.|music\.)/, '');
  let id = null;
  if (host === 'youtu.be') id = u.pathname.slice(1).split('/')[0];
  else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    if (u.pathname === '/watch') id = u.searchParams.get('v');
    else { const m = /^\/(?:embed|shorts|live|v)\/([\w-]{11})/.exec(u.pathname); id = m && m[1]; }
  }
  return id && /^[\w-]{11}$/.test(id) ? id : null;
}

// ---------- histórico ----------
const loadRecent = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
const saveRecent = (l) => { try { localStorage.setItem(KEY, JSON.stringify(l.slice(0, 15))); } catch {} };
function renderRecent() {
  const l = loadRecent();
  $('recent').hidden = !l.length;
  $('list').innerHTML = l.map((v) => `<li data-id="${v.id}"><img src="https://i.ytimg.com/vi/${v.id}/default.jpg" alt=""><span>${esc(v.title || v.id)}</span></li>`).join('');
}
function remember(id, title) {
  const l = loadRecent().filter((v) => v.id !== id);
  l.unshift({ id, title }); saveRecent(l); renderRecent();
}
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------- player ----------
const fmt = (s) => { s = Math.max(0, Math.floor(s || 0)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
function setMsg(t) { $('msg').hidden = !t; $('msg').textContent = t || ''; }

window.onYouTubeIframeAPIReady = () => {
  yt = new YT.Player('yt', {
    width: '100%', height: '100%', videoId: pending || undefined,
    playerVars: { autoplay: 1, controls: 0, disablekb: 1, playsinline: 1, rel: 0, modestbranding: 1, iv_load_policy: 3 },
    events: { onReady: () => { ready = true; yt.setVolume(+$('vol').value); }, onStateChange: onState, onError: onError },
  });
};
function onState(e) {
  const playing = e.data === YT.PlayerState.PLAYING;
  $('play').textContent = playing ? '⏸' : '▶';
  $('eq').classList.toggle('on', playing);
  const vid = yt.getVideoData().video_id;
  if (vid && $('cover').dataset.id !== vid) { $('cover').dataset.id = vid; $('cover').src = `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`; }
  if (e.data === YT.PlayerState.PLAYING || e.data === YT.PlayerState.CUED) {
    const d = yt.getVideoData();
    $('title').textContent = d.title || '—'; $('author').textContent = d.author || '';
    document.title = d.title ? `${d.title} · Sherex` : 'Sherex';
    $('dur').textContent = fmt(yt.getDuration());
    if (e.data === YT.PlayerState.PLAYING && d.video_id) remember(d.video_id, d.title);
  }
  clearInterval(tick);
  if (playing) tick = setInterval(update, 250);
}
function onError(e) {
  const m = { 2: 'Link inválido.', 5: 'Não foi possível reproduzir este vídeo.', 100: 'Vídeo não encontrado ou privado.', 101: 'O dono do vídeo não permite reprodução externa.', 150: 'O dono do vídeo não permite reprodução externa.' };
  setMsg(m[e.data] || 'Erro ao reproduzir.');
}
function update() {
  if (!yt || !ready || seeking) return;
  const d = yt.getDuration(), c = yt.getCurrentTime();
  $('cur').textContent = fmt(c); $('dur').textContent = fmt(d);
  $('bar').value = d ? Math.round((c / d) * 1000) : 0;
}
function play(id) {
  $('player').hidden = false; setMsg('');
  if (!yt) {
    pending = id;
    if (!window.YT) { const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.onerror = () => setMsg('Não foi possível carregar o player do YouTube.'); document.head.appendChild(s); }
    return;
  }
  if (!ready) { pending = id; return; }
  yt.loadVideoById(id);
}

// ---------- eventos ----------
$('form').onsubmit = (e) => {
  e.preventDefault();
  const id = parseVideoId($('url').value);
  if (!id) return setMsg('Cole um link válido do YouTube (youtube.com/watch?v=… ou youtu.be/…).');
  play(id);
};
$('url').addEventListener('paste', () => setTimeout(() => $('form').requestSubmit(), 0));
$('play').onclick = () => { if (!ready) return; yt.getPlayerState() === YT.PlayerState.PLAYING ? yt.pauseVideo() : yt.playVideo(); };
$('back').onclick = () => ready && yt.seekTo(Math.max(0, yt.getCurrentTime() - 10), true);
$('fwd').onclick = () => ready && yt.seekTo(yt.getCurrentTime() + 10, true);
$('vol').oninput = () => ready && yt.setVolume(+$('vol').value);
$('bar').oninput = () => { seeking = true; $('cur').textContent = fmt((+$('bar').value / 1000) * yt.getDuration()); };
$('bar').onchange = () => { if (ready) yt.seekTo((+$('bar').value / 1000) * yt.getDuration(), true); seeking = false; };
$('list').onclick = (e) => { const li = e.target.closest('li'); if (li) { $('url').value = 'https://youtu.be/' + li.dataset.id; play(li.dataset.id); } };
$('clear').onclick = () => { saveRecent([]); renderRecent(); };
$('theme').onclick = () => {
  const t = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', t);
  try { localStorage.setItem('sherex-theme', t); } catch {}
};
renderRecent();
$('logout').onclick = async () => { try { await fetch('/api/logout', { method: 'POST' }); } catch {} location.href = '/login'; };
