'use strict';
// Countdown to launch. Uses the server's clock (Date header) so a wrong phone clock
// doesn't matter; at zero it reloads and the server then serves the full website.
(function () {
  const target = Date.parse(document.body.dataset.launch);
  const $ = id => document.getElementById(id);
  const pad = n => String(n).padStart(2, '0');
  let offset = 0, timer = null;

  function tick() {
    const left = target - (Date.now() + offset);
    if (left <= 0) {
      clearInterval(timer);
      document.getElementById('main').classList.add('done');
      const tries = Number(sessionStorage.getItem('launchReloads') || 0);
      if (tries < 5) {
        sessionStorage.setItem('launchReloads', String(tries + 1));
        setTimeout(() => location.replace('/'), 2500 + tries * 3000);
      } else {
        location.replace('/home');
      }
      return;
    }
    const t = Math.floor(left / 1000);
    $('h').textContent = pad(Math.floor(t / 3600));
    $('m').textContent = pad(Math.floor((t % 3600) / 60));
    $('s').textContent = pad(t % 60);
  }

  fetch(location.pathname, { method: 'HEAD', cache: 'no-store' })
    .then(r => { const d = Date.parse(r.headers.get('Date') || ''); if (d) offset = d - Date.now(); })
    .catch(() => {})
    .finally(() => { tick(); timer = setInterval(tick, 1000); });
  tick();
})();
