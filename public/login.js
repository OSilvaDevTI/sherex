const form = document.getElementById('login'), err = document.getElementById('err'), btn = document.getElementById('go');
form.onsubmit = async (e) => {
  e.preventDefault();
  err.hidden = true; btn.disabled = true; btn.textContent = 'Entrando…';
  try {
    const r = await fetch('/api/login', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin',
      body: JSON.stringify({ username: form.username.value, password: form.password.value }),
    });
    const d = await r.json().catch(() => ({}));
    if (r.ok) return void (location.href = '/');
    err.textContent = d.error || 'Não foi possível entrar.'; err.hidden = false; form.password.value = ''; form.password.focus();
  } catch {
    err.textContent = 'Sem conexão. Tente novamente.'; err.hidden = false;
  }
  btn.disabled = false; btn.textContent = 'Entrar';
};
