/* Crew orbit view: faces circling the crew name. Uses TW_DATA's members. */
(() => {
  const page = document.getElementById('page-crew');
  const D = window.TW;
  if (!page || !D || !D.members) return;
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
  const box = el('div', 'orbit'), mid = el('div', 'orbit-mid');
  // the home page's 3D wordmark: same art, same red depth slices
  const word = el('div', 'orbit-word');
  word.setAttribute('role', 'img'); word.setAttribute('aria-label', 'SUPERLIGHT');
  for (let i = 9; i >= 0; i--) {
    const cv = el('canvas'), z = 30 - i * 3, t = i / 9;
    cv.width = 1080; cv.height = 400;
    cv.style.transform = `translateZ(${z}px) scale(${(900 - z) / 900})`;
    const img = new Image();
    img.onload = () => {
      const x = cv.getContext('2d');
      if (i) x.filter = `brightness(${(.62 - t * .5).toFixed(2)})`;
      x.drawImage(img, 0, 380, 1080, 400, 0, 0, 1080, 400);
    };
    img.src = i ? 'assets/logo-word.png' : 'assets/logo-text.png';
    word.append(cv);
  }
  mid.append(word);
  box.append(el('i', 'orbit-line in'), el('i', 'orbit-line out'), mid);

  // the first few sit on the inner ring, everyone else on the outer one
  const inner = Math.min(6, Math.floor(D.members.length / 3));
  const faces = D.members.map((m, i) => {
    const b = el('button', 'orbit-face'), img = el('img');
    img.src = m.avatar || ''; img.alt = ''; img.onerror = () => { img.style.visibility = 'hidden'; };
    b.type = 'button';
    b.append(img, el('span', '', m.name));
    b.onclick = () => window.TW_OPEN && window.TW_OPEN(i);
    box.append(b);
    const ring = i < inner ? 0 : 1, n = ring ? D.members.length - inner : inner;
    return { b, ring, a: ((ring ? i - inner : i) / n) * Math.PI * 2 - Math.PI / 2 };
  });

  const toggle = el('button', 'orbit-toggle', 'Card view');
  toggle.type = 'button';
  toggle.onclick = () => { toggle.textContent = page.classList.toggle('cards') ? 'Orbit view' : 'Card view'; };
  page.append(box, toggle);

  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let turn = 0, last = 0, hold = false;
  box.addEventListener('pointerover', (e) => { hold = !!e.target.closest('.orbit-face'); });
  box.addEventListener('focusin', (e) => { hold = e.target.matches(':focus-visible'); });
  box.addEventListener('focusout', () => { hold = false; });
  box.addEventListener('pointerleave', () => { hold = false; });
  box.addEventListener('click', () => { hold = false; });
  // the mouse tilts the wordmark and shifts the rings a little
  let mx = 0, my = 0, sx = 0, sy = 0;
  box.addEventListener('pointermove', (e) => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; });
  const draw = (t) => {
    if (!hold && last) turn += Math.min(t - last, 50) * (still ? 0.00004 : 0.00012);
    last = t;
    if (page.classList.contains('active') && !page.classList.contains('cards')) {
      sx += (mx - sx) * .05; sy += (my - sy) * .05;
      const sway = still ? 0 : Math.sin(t / 1800) * 7;
      word.style.transform = `rotateY(${sway + sx * 24}deg) rotateX(${-sy * 18}deg)`;
      for (const f of faces) {
        const a = f.a + (f.ring ? turn : -turn), y = Math.sin(a);
        f.b.style.left = `${50 + Math.cos(a) * (f.ring ? 44 : 27) - sx * (f.ring ? 2 : 1)}%`;
        f.b.style.top = `${50 + y * (f.ring ? 38 : 24)}%`;
        f.b.style.setProperty('--s', (0.95 + y * 0.32).toFixed(3));   // nearer the bottom = closer to you
        f.b.style.setProperty('--d', (0.7 + y * 0.3).toFixed(3));
        f.b.style.zIndex = Math.round(10 + y * 8);
      }
    }
    requestAnimationFrame(draw);
  };
  requestAnimationFrame(draw);
})();
