/* The gate (TAP IN) in front of the home page. Runs before main.js. */
(() => {
  const D = window.TW, root = document.documentElement;
  if (!D) return;
  document.body.classList.add('solo');
  root.dataset.theme = 'dark';
  if (root.classList.contains('deep')) return;            // a profile link (/ENWY) opens straight away
  history.replaceState(null, '', location.pathname + location.search);

  // keep #links on this page: with <base href="/"> they would reload from /index.html
  addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (a) { e.preventDefault(); location.hash = a.getAttribute('href'); }
  });

  const gate = document.createElement('div');
  gate.className = 'gate';
  gate.innerHTML = `<i></i><i></i><i></i><i></i>
    <p>Exclusives only</p>
    <canvas width="1080" height="400" role="img" aria-label="SUPERLIGHT"></canvas>
    <button type="button" class="gate-tap">Tap in</button>
    <div class="gate-row"><b hidden></b><button type="button" class="gate-sound" aria-pressed="true">Sound on</button></div>
    <small class="l">Est. ${D.since}</small><small class="r">${D.members.length} family</small>`;
  document.body.append(gate);
  const main = document.getElementById('main');
  main.inert = true;

  const logo = new Image();
  logo.onload = () => gate.querySelector('canvas').getContext('2d').drawImage(logo, 0, 380, 1080, 400, 0, 0, 1080, 400);
  logo.src = 'assets/logo-text.png';

  const sound = gate.querySelector('.gate-sound');
  sound.onclick = () => {
    const audio = document.getElementById('pvAudio');
    audio.muted = !audio.muted;
    sound.textContent = audio.muted ? 'Sound off' : 'Sound on';
    sound.setAttribute('aria-pressed', String(!audio.muted));
  };
  gate.querySelector('.gate-tap').onclick = () => { gate.classList.add('gone'); main.inert = false; };

  // "inside now" = members whose Discord is not offline (Lanyard); stays hidden if none can be read
  Promise.allSettled(D.members.filter((m) => m.discordId).map((m) =>
    fetch(`https://api.lanyard.rest/v1/users/${m.discordId}`).then((r) => r.json())
  )).then((all) => {
    const n = all.filter((r) => r.value && r.value.success && r.value.data.discord_status !== 'offline').length;
    const b = gate.querySelector('b');
    if (n) { b.textContent = `${n} inside now`; b.hidden = false; }
  });
})();
