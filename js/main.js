/* =====================================================================
   SUPERLIGHT wrld — main.js
   Void field · poster home with a 3D wordmark · 3D gallery ring
   3D crew layer stack · 3D angkan sphere · router · theme
   ===================================================================== */
(() => {
  'use strict';

  const D = window.TW || {};
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const TAU = Math.PI * 2;
  const rand = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
  const pick = (arr) => arr[(Math.random() * arr.length) | 0];
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const pad = (n) => String(n).padStart(2, '0');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const touch = matchMedia('(hover: none), (pointer: coarse)').matches;

  // the floating "words" are the SUPERLIGHT logo
  const LOGO = new Image(); LOGO.src = 'assets/logo-text.png';
  const BAY = Array(5).fill('LOGO');
  const GLYPHS = BAY.concat('01/<>×+#'.split(''));
  const GLYPH_FONT = '"Noto Sans Tagalog","JetBrains Mono",monospace';

  D.members = D.members || [];
  D.gallery = D.gallery || [];
  D.angkan = D.angkan || [];

  // fill in sensible defaults so a member only needs a name
  const pad2 = (n) => String(n).padStart(2, '0');
  const home = D.homeServer ? { ...D.homeServer, invite: D.homeServer.invite || D.discord || '' } : null;
  // each member's web address: /Manok, /Kaizou … (file:// keeps using the #hash pages)
  const WEB = /^https?:$/.test(location.protocol);
  const slugOf = (m) => m.name.charAt(0) + m.name.slice(1).toLowerCase();
  const memberAt = (path) => {
    let s = String(path || '').replace(/^\/+|\/+$/g, '');
    try { s = decodeURIComponent(s); } catch (e) { /* keep as is */ }
    s = s.toUpperCase();
    return s ? D.members.findIndex((m) => m.name === s) : -1;
  };
  D.members.forEach((m, i) => {
    m.name = String(m.name || '?').trim().toUpperCase();
    const role = (m.badge || (i === 0 ? 'FOUNDER' : 'MEMBER')).toUpperCase();
    m.badge = m.badge || 'SUPERLIGHT';
    m.handle = m.handle || `SUPERLIGHT #${pad2(i + 1)}`;
    m.role = m.role || 'miyembro ng SUPERLIGHT.';
    m._ownBio = !!(m.bio && m.bio.length);   // their own words go under their name on the crew page
    m.phrases = m.phrases && m.phrases.length ? m.phrases : ['I LOVE THE WRLD', 'SUPERLIGHT', `#${pad2(i + 1)}`];
    m.bio = m.bio && m.bio.length ? m.bio : ['SUPERLIGHT.', 'i am death, and i come to all, in the end.'];
    m.stats = m.stats || { NO: pad2(i + 1), ROLE: role, CREW: 'SUPERLIGHT', WRLD: 'TW' };
    m.servers = m.servers || [...(home ? [home] : []), ...(D.otherServers || []), ...(m.extraServers || [])];
    m.socials = m.socials || (D.discord ? { discord: D.discord } : {});
  });

  /* ------------------------------------------------------------ pointer */
  const mouse = { x: innerWidth / 2, y: innerHeight / 2, nx: 0, ny: 0, sx: 0, sy: 0, active: false };
  addEventListener('pointermove', (e) => {
    mouse.x = e.clientX; mouse.y = e.clientY;
    mouse.nx = (e.clientX / innerWidth) * 2 - 1;
    mouse.ny = (e.clientY / innerHeight) * 2 - 1;
    mouse.active = true;
  }, { passive: true });

  /* ------------------------------------------------------------ theme */
  const col = { fg: '#f1efea', red: '#ff1f3d' };
  function readColors() {
    const cs = getComputedStyle(document.documentElement);
    col.fg = cs.getPropertyValue('--fg').trim() || col.fg;
    col.red = cs.getPropertyValue('--red').trim() || col.red;
  }
  readColors();
  $('#theme').addEventListener('click', () => {
    const root = document.documentElement;
    const next = root.dataset.theme === 'light' ? 'dark' : 'light';
    root.dataset.theme = next;
    try { localStorage.setItem('tw-theme', next); } catch (e) { /* ignore */ }
    $('meta[name="theme-color"]').content = next === 'light' ? '#e9e5de' : '#050505';
    requestAnimationFrame(readColors);
  });

  /* ------------------------------------------------------------ smoothness guard
     Not every PC or phone can draw all of this 60 times a second. The main loop tells this how long each frame took;
     when the page keeps missing frames, the detail drops one step (canvas sharpness and the profile background's
     resolution first, then how many particles are drawn, then the glass blur) until it runs smooth again.
     A machine that keeps up never leaves step 0, so there everything looks exactly as designed. */
  const fx = (() => {
    const STEPS = [
      { dpr: 2, gl: 1, share: 1 },
      { dpr: 1.5, gl: .8, share: 1 },
      { dpr: 1.25, gl: .65, share: .7 },
      { dpr: 1, gl: .5, share: .5 },
      { dpr: 1, gl: .4, share: .35 }
    ];
    const root = document.documentElement, subs = [];
    let level = 0, d = [], bad = 0, quietUntil = Infinity, started = false;
    const api = {
      dpr: 2, gl: 1, share: 1,
      get level() { return level; },
      onChange(fn) { subs.push(fn); },
      // page changes, a profile opening …: a few long frames are expected there, so they are not judged
      quiet(ms) { if (started) quietUntil = Math.max(quietUntil, performance.now() + ms); d.length = 0; },
      frame(dt, now) {
        if (!started) {
          if (!document.body.classList.contains('loaded')) return;
          started = true; quietUntil = now + 1500;
        }
        if (now < quietUntil || document.hidden || level >= STEPS.length - 1) return;
        if (dt > 250) { d.length = 0; return; }   // the tab was in the background, or the page was paused
        d.push(dt);
        if (d.length < 90) return;
        const s = d.sort((a, b) => a - b), n = s.length;
        // the fastest frames show the screen's own rate (60, 120, 144 Hz …); a frame well past that is a missed one
        const base = s[Math.floor(n * .1)], miss = Math.max(20, base * 1.5);
        let slow = 0;
        for (let i = n - 1; i >= 0 && s[i] > miss; i--) slow++;
        const share = slow / n;
        d = [];
        if (share > .3 || base > 30) bad = 2;                   // clearly too slow: step down now
        else if (share > .08 || base > 24) bad++;               // missing frames: step down if it happens again
        else bad = 0;
        if (bad >= 2) { bad = 0; set(level + 1); quietUntil = now + 1200; }
      }
    };
    function set(l) {
      level = clamp(l, 0, STEPS.length - 1);
      Object.assign(api, STEPS[level]);
      if (level) root.dataset.fx = level; else delete root.dataset.fx;
      try { sessionStorage.setItem('tw-fx', level); } catch (e) { /* ignore */ }
      subs.forEach((fn) => fn());
    }
    // a device found slow earlier in this visit starts at the step it settled on
    let saved = 0;
    try { saved = +sessionStorage.getItem('tw-fx') || 0; } catch (e) { /* ignore */ }
    if (saved) { level = clamp(saved, 0, STEPS.length - 1); Object.assign(api, STEPS[level]); root.dataset.fx = level; }
    return api;
  })();

  /* ------------------------------------------------------------ helpers */
  function fitCanvas(c) {
    const dpr = Math.min(devicePixelRatio || 1, fx.dpr);
    const r = c.getBoundingClientRect();
    c.width = Math.max(1, Math.round(r.width * dpr));
    c.height = Math.max(1, Math.round(r.height * dpr));
    return { ctx: c.getContext('2d'), w: r.width, h: r.height, dpr };
  }

  function mulberry(a) {
    return () => {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function chromeGrad(x, y0, y1) {
    const g = x.createLinearGradient(0, y0, 0, y1);
    [[0, '#ffffff'], [.2, '#d8d8d8'], [.42, '#5a5a5a'], [.5, '#f7f7f7'], [.66, '#a0a0a0'], [.84, '#3c3c3c'], [1, '#ececec']]
      .forEach(([o, c]) => g.addColorStop(o, c));
    return g;
  }

  // procedural placeholder art (used when no image is given)
  // made once per picture and kept: each one reads its pixels back and encodes a JPEG, which is slow to repeat
  const artMade = new Map();
  function makeArt(seed, label, w = 360, h = 480) {
    const key = `${seed}|${label}|${w}|${h}`;
    if (artMade.has(key)) return artMade.get(key);
    const r = mulberry(seed * 7919 + 13);
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d', { willReadFrequently: true });   // kept in memory: the grain pass reads it back
    const bg = x.createLinearGradient(0, 0, w * .3, h);
    bg.addColorStop(0, '#111114'); bg.addColorStop(1, '#030303');
    x.fillStyle = bg; x.fillRect(0, 0, w, h);

    x.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 4; i++) {
      const bx = r() * w, by = r() * h, br = 90 + r() * 200;
      const g = x.createRadialGradient(bx, by, 0, bx, by, br);
      g.addColorStop(0, r() < .6 ? 'rgba(255,31,61,.5)' : 'rgba(255,255,255,.18)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = g; x.fillRect(0, 0, w, h);
    }
    x.globalCompositeOperation = 'source-over';

    x.strokeStyle = '#fff';
    for (let i = 0; i < 7; i++) {
      x.globalAlpha = .06 + r() * .25; x.lineWidth = r() * 2;
      const a = r() * w; x.beginPath(); x.moveTo(a, 0); x.lineTo(a + (r() - .5) * w * 1.6, h); x.stroke();
    }
    x.globalAlpha = 1;

    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = `${Math.round(h * .5)}px ${GLYPH_FONT}`;
    x.fillStyle = chromeGrad(x, h * .25, h * .75);
    x.shadowColor = 'rgba(255,31,61,.7)'; x.shadowBlur = 50;
    if (/^https?:$/.test(location.protocol) && LOGO.complete && LOGO.naturalWidth) x.drawImage(LOGO, 0, 380, 1080, 400, w * .15, h * .48 - w * .13, w * .7, w * .26);
    x.shadowBlur = 0;

    const id = x.getImageData(0, 0, w, h), d = id.data;
    for (let i = 0; i < d.length; i += 4) {
      const n = (Math.random() - .5) * 40; d[i] += n; d[i + 1] += n; d[i + 2] += n;
    }
    x.putImageData(id, 0, 0);

    x.font = '500 11px "JetBrains Mono", monospace'; x.fillStyle = 'rgba(255,255,255,.75)';
    x.textAlign = 'left'; x.fillText(String(label || '').toUpperCase(), 16, h - 20);
    x.textAlign = 'right'; x.fillStyle = 'rgba(255,31,61,.9)'; x.fillText('TW/' + String(seed).padStart(3, '0'), w - 16, 22);
    const url = c.toDataURL('image/jpeg', .86);
    artMade.set(key, url);
    return url;
  }
  // the music covers of members without their own, made in quiet moments so opening a profile doesn't wait for one
  function prepCovers() {
    const todo = D.members.map((m, i) => [m, i]).filter(([m]) => !(m.music && m.music.cover));
    const idle = window.requestIdleCallback || ((f) => setTimeout(f, 120));
    const next = () => {
      const it = todo.shift();
      if (!it) return;
      const [m, i] = it, mu = m.music || {};
      makeArt(300 + i, mu.title || m.name, 240, 240);
      idle(next);
    };
    idle(next);
  }

  // cached avatar for a member (real picture if given, generated otherwise)
  // if a member's own picture file is missing/broken, swap in the generated one everywhere
  const imgFallback = {};
  document.addEventListener('error', (e) => {
    const t = e.target, src = t && t.tagName === 'IMG' && t.getAttribute('src');
    const fb = src && imgFallback[src];
    if (!fb) return;
    t.src = fb.url;
    if (fb.m) { if (fb.key === 'avatar') fb.m._avatar = fb.url; else fb.m._photo = fb.url; }
  }, true);

  function avatarOf(m, i) {
    if (!m._avatar) {
      const gen = makeAvatar(m.name, i + 1);
      m._avatar = m.avatar || gen;
      if (m.avatar) imgFallback[m.avatar] = { url: gen, m, key: 'avatar' };
    }
    return m._avatar;
  }

  function makeAvatar(name, seed) {
    const r = mulberry(seed * 131 + 7), s = 256;
    const c = document.createElement('canvas'); c.width = c.height = s;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(s * .35, s * .3, 10, s / 2, s / 2, s * .75);
    g.addColorStop(0, '#2a2a2f'); g.addColorStop(1, '#040404');
    x.fillStyle = g; x.fillRect(0, 0, s, s);
    x.globalCompositeOperation = 'lighter';
    const rg = x.createRadialGradient(s * r(), s * r(), 0, s / 2, s / 2, s * .65);
    rg.addColorStop(0, 'rgba(255,31,61,.5)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = rg; x.fillRect(0, 0, s, s);
    x.globalCompositeOperation = 'source-over';
    x.font = `${s * .66}px "Pirata One", serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = chromeGrad(x, s * .2, s * .82);
    x.shadowColor = 'rgba(0,0,0,.9)'; x.shadowBlur = 24;
    x.fillText((name || '?').trim()[0].toUpperCase(), s / 2, s * .55);
    return c.toDataURL('image/png');
  }

  function typer(el, lines, { type = 70, del = 30, hold = 1800 } = {}) {
    let li = 0, ci = 0, deleting = false, timer, alive = true;
    lines = lines && lines.length ? lines : [''];
    if (reduce) { el.textContent = lines[0]; return { stop() {} }; }
    const tick = () => {
      if (!alive) return;
      const line = lines[li % lines.length];
      if (!deleting) {
        el.textContent = line.slice(0, ++ci);
        if (ci >= line.length) { deleting = true; timer = setTimeout(tick, hold); return; }
        timer = setTimeout(tick, type + rand(-25, 35));
      } else {
        el.textContent = line.slice(0, --ci);
        if (ci <= 0) { deleting = false; li++; timer = setTimeout(tick, 380); return; }
        timer = setTimeout(tick, del);
      }
    };
    tick();
    return { stop() { alive = false; clearTimeout(timer); } };
  }

  const SCR = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ#%&*<>/';
  function scramble(el, text, dur = 650) {
    text = text ?? el.dataset.text ?? el.textContent;
    el.dataset.text = text;
    if (reduce) { el.textContent = text; return; }
    cancelAnimationFrame(el._raf);
    // safety net: if frames get throttled (background tab), still land on the real text
    clearTimeout(el._done);
    el._done = setTimeout(() => { cancelAnimationFrame(el._raf); el.textContent = text; }, dur + 150);
    const t0 = performance.now();
    const step = (now) => {
      // rAF's timestamp can be a bit earlier than t0 → clamp, or n goes negative and adds junk chars
      const p = clamp((now - t0) / dur, 0, 1);
      const n = Math.floor(p * text.length);
      let out = text.slice(0, n);
      for (let i = n; i < text.length; i++) out += text[i] === ' ' ? ' ' : SCR[(Math.random() * SCR.length) | 0];
      el.textContent = out;
      if (p < 1) el._raf = requestAnimationFrame(step);
    };
    el._raf = requestAnimationFrame(step);
  }

  /* ============================================================
     VOID — 3D Baybayin glyph field flying toward the viewer
     ============================================================ */
  const voidField = (() => {
    const c = $('#void');
    let ctx, w, h, dpr;
    const N = touch ? 110 : 190;
    const P = [];
    const spawn = (p, z) => {
      p.x = rand(-1, 1); p.y = rand(-1, 1); p.z = z ?? 1;
      p.ch = pick(GLYPHS); p.red = Math.random() < .07;
    };
    for (let i = 0; i < N; i++) { const p = {}; spawn(p, rand(.08, 1)); P.push(p); }

    function resize() { ({ ctx, w, h, dpr } = fitCanvas(c)); }
    // each glyph is drawn once, large, into its own little canvas and then stamped: shaping text 190 times a frame
    // was the heaviest thing on the page. RS covers the biggest a glyph gets (4x, on a 2x screen) so it stays crisp.
    const RS = 8, SPR = new Map();
    function sprite(ch, fill) {
      const key = ch + fill;
      let sp = SPR.get(key);
      if (sp) return sp;
      const fs = 13 * RS, pad = Math.ceil(fs * .4);
      sp = document.createElement('canvas');
      if (ch === 'LOGO') {
        sp.width = fs * 4; sp.height = Math.round(sp.width * 400 / 1080);
        if (LOGO.complete && LOGO.naturalWidth) { sp.getContext('2d').drawImage(LOGO, 0, 380, 1080, 400, 0, 0, sp.width, sp.height); SPR.set(key, sp); }
        return sp;
      }
      const x = sp.getContext('2d');
      x.font = `${fs}px ${GLYPH_FONT}`;
      sp.width = Math.ceil(x.measureText(ch).width) + pad * 2; sp.height = fs + pad * 2;
      x.font = `${fs}px ${GLYPH_FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = fill;
      x.fillText(ch, sp.width / 2, sp.height / 2);
      SPR.set(key, sp);
      return sp;
    }
    if (document.fonts) document.fonts.addEventListener('loadingdone', () => SPR.clear());   // redraw with the real font
    function draw(dt) {
      if (!ctx) return;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, c.width, c.height);
      const f = Math.max(w, h) * .55, cx = w / 2, cy = h / 2;
      const speed = reduce ? .00005 : .00011;
      const n = Math.ceil(N * fx.share);
      for (let i = 0; i < n; i++) {
        const p = P[i];
        p.z -= speed * dt;
        if (p.z <= .06) spawn(p, 1);
        if (Math.random() < .002) p.ch = pick(GLYPHS);
        const k = 1 / p.z;
        const x = cx + p.x * f * k * .5 - mouse.sx * 26 * k;
        const y = cy + p.y * f * k * .5 - mouse.sy * 26 * k;
        if (x < -60 || x > w + 60 || y < -60 || y > h + 60) continue;
        const a = clamp((1 - p.z) * 1.1, 0, 1) * clamp(p.z * 5, 0, 1) * .4;
        const s = clamp(.5 * k, .4, 4);
        const sp = sprite(p.ch, p.red ? col.red : col.fg), k2 = s * dpr / RS;
        ctx.globalAlpha = a;
        ctx.setTransform(k2, 0, 0, k2, x * dpr, y * dpr);
        ctx.drawImage(sp, -sp.width / 2, -sp.height / 2);
      }
      ctx.globalAlpha = 1;
    }
    return { resize, draw };
  })();

  /* ============================================================
     HOME — a poster: the face fills the frame behind (smoke · face · glowing eye),
     the extruded wordmark is the title in front
     ============================================================ */
  const logo = (() => {
    const el = $('#logo3d'), face = $('#posterFace');
    const L = touch ? 7 : 12;      // extrusion slices
    const FRONT = 46;              // z of the front face of the wordmark (px)
    const STEP = 2;                // depth between slices
    const PERSP = 900;             // must match .logo-wrap perspective
    // The wordmark only fills a band of the square 1080px art, so each plane is cut to that band (the GPU no longer
    // pushes a whole empty square per plane, every frame) and the slices get their red tint painted in once instead
    // of a CSS filter recomputed every frame. Same position, same scale origin, same look.
    const ART = 1080, BAND = [380, 780], BH = BAND[1] - BAND[0];
    const bandCss = `top:${(BAND[0] / ART * 100).toFixed(4)}%;height:${(BH / ART * 100).toFixed(4)}%;` +
      `transform-origin:50% ${((ART / 2 - BAND[0]) / BH * 100).toFixed(4)}%;`;
    let html = '';
    for (let i = L - 1; i >= 0; i--) {
      const z = FRONT - i * STEP;
      const comp = (PERSP - z) / PERSP;  // cancel perspective scale so slices align when flat
      const t = i / (L - 1);
      const filter = i === 0 ? '' : `brightness(${(.62 - t * .5).toFixed(2)}) sepia(1) hue-rotate(-50deg) saturate(7)`;
      // slices use the wordmark only (no quote) so the red quote stays crisp
      html += `<canvas class="${i === 0 ? 'front' : 'slice'}" width="${ART}" height="${BH}" aria-hidden="true" ` +
        `data-src="assets/${i === 0 ? 'logo-text' : 'logo-word'}.png" data-filter="${filter}" ` +
        `style="${bandCss}transform:translateZ(${z}px) scale(${comp.toFixed(4)});"></canvas>`;
    }
    const holder = document.getElementById('logoText');
    holder.innerHTML = html;
    const pics = {};
    holder.querySelectorAll('canvas').forEach((cv) => {
      const src = cv.dataset.src, f = cv.dataset.filter;
      const paint = (img) => {
        const x = cv.getContext('2d');
        if (f && typeof x.filter === 'string') x.filter = f;
        else if (f) cv.style.filter = f;   // no canvas filters in this browser: let CSS tint it as before
        x.drawImage(img, 0, BAND[0], ART, BH, 0, 0, ART, BH);
      };
      if (!pics[src]) { pics[src] = new Image(); pics[src].src = src; }
      const img = pics[src];
      if (img.complete && img.naturalWidth) paint(img); else img.addEventListener('load', () => paint(img), { once: true });
    });
    function update(t) {
      const ry = mouse.sx * 16 + Math.sin(t * .00045) * 5;
      const rx = -mouse.sy * 10 + Math.cos(t * .00038) * 3;
      el.style.transform = `rotateY(${ry.toFixed(2)}deg) rotateX(${rx.toFixed(2)}deg)`;
      // the face drifts against the mouse, a camera moving slightly in front of it
      face.style.transform = `translate(${(-mouse.sx * 22).toFixed(1)}px, ${(-mouse.sy * 14).toFixed(1)}px)`;
    }
    return { update };
  })();

  /* ============================================================
     GALLERY — draggable 3D ring
     ============================================================ */
  const isVid = (src) => /\.(mp4|webm)$/i.test(src || '');
  const gallery = (() => {
    const scene = $('#ringScene'), ringEl = $('#ring');
    const G = D.gallery;
    const N = G.length;
    const cards = [];
    let R = 400, angle = 0, vel = 0, target = null, drag = null, wasDrag = false, front = -1, built = false;

    function build() {
      if (built || !N) return;
      G.forEach((g, i) => {
        const el = document.createElement('button');
        el.className = 'card';
        el.setAttribute('aria-label', g.caption || `Photo ${i + 1}`);
        if (isVid(g.src)) {
          el.innerHTML = `<video loop playsinline autoplay preload="auto"></video><span class="card-no">${pad(i + 1)}</span>`;
          const v = el.querySelector('video');
          v.muted = true;   // the property, not only the attribute, is what lets it autoplay
          if (g.poster) v.poster = g.poster;
          v.src = g.src;
        } else {
          el.innerHTML = `<img alt="" draggable="false"><span class="card-no">${pad(i + 1)}</span>`;
          const img = el.querySelector('img');
          img.src = g.src || makeArt(i + 1, g.caption || 'SUPERLIGHT wrld');
          img.alt = g.caption || '';
          if (g.focus) img.style.objectPosition = g.focus;
        }
        el.addEventListener('click', () => {
          if (wasDrag) return;
          if (i === front) lightbox.open(i);
          else goTo(i);
        });
        ringEl.appendChild(el);
        cards.push({ el, a: (i * 360) / N });
      });
      $('#ringPrev').addEventListener('click', () => goTo(front - 1));
      $('#ringNext').addEventListener('click', () => goTo(front + 1));
      built = true;
    }

    function layout() {
      if (!cards.length) return;
      const cw = cards[0].el.offsetWidth || 200;
      R = Math.max(cw * 1.3, (cw + 34) / (2 * Math.tan(Math.PI / Math.max(N, 3))));
      cards.forEach((c) => { c.el.style.transform = `rotateY(${c.a}deg) translateZ(${R.toFixed(1)}px)`; });
    }

    function goTo(i) {
      i = ((i % N) + N) % N;
      let t = -cards[i].a;
      // choose the equivalent angle nearest to the current one
      t += Math.round((angle - t) / 360) * 360;
      target = t; vel = 0;
    }

    scene.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      drag = { last: e.clientX, moved: 0 };
      wasDrag = false; target = null;
      scene.classList.add('dragging');
    });
    addEventListener('pointermove', (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.last;
      drag.last = e.clientX; drag.moved += Math.abs(dx);
      angle += dx * .25; vel = dx * .25;
      if (drag.moved > 6) wasDrag = true;
    });
    addEventListener('pointerup', () => { drag = null; scene.classList.remove('dragging'); });
    addEventListener('pointercancel', () => { drag = null; scene.classList.remove('dragging'); });

    function update() {
      if (!built) return;
      if (!drag) {
        if (target !== null) {
          angle = lerp(angle, target, .09);
          if (Math.abs(angle - target) < .05) { angle = target; target = null; }
        } else {
          angle += vel; vel *= .94;
          if (Math.abs(vel) < .05 && !reduce) angle -= .05;
        }
      }
      ringEl.style.transform = `translateZ(${(-R).toFixed(1)}px) rotateX(-6deg) rotateY(${angle.toFixed(2)}deg)`;
      let best = -2, bi = 0;
      cards.forEach((c, i) => {
        const f = Math.cos(((c.a + angle) * Math.PI) / 180);
        if (f > best) { best = f; bi = i; }
        // every change here repaints the card and its reflection, so only touch it when it visibly moves
        // (the slow idle spin used to repaint all ten cards every frame)
        const sh = .78 - ((f + 1) / 2) * .78, z = Math.round((f + 1) * 50);
        if (!(Math.abs(sh - (c.sh ?? -1)) < .004)) { c.sh = sh; c.el.style.setProperty('--shade', sh.toFixed(3)); }
        if (z !== c.z) { c.z = z; c.el.style.zIndex = z; }
      });
      if (bi !== front) {
        if (cards[front]) cards[front].el.classList.remove('front');
        front = bi;
        cards[front].el.classList.add('front');
        $('#ringCount').textContent = `${pad(front + 1)} / ${pad(N)}`;
        scramble($('#ringCap'), G[front].caption || '', 420);
      }
    }

    function onKey(k) { if (k === 'ArrowLeft') goTo(front - 1); if (k === 'ArrowRight') goTo(front + 1); }
    return { build, layout, update, onKey, get items() { return G; }, card: (i) => cards[i] };
  })();

  /* ------------------------------------------------------------ lightbox */
  const lightbox = (() => {
    const box = $('#lightbox'), lbImg = $('#lbImg'), lbVid = $('#lbVid');
    lbVid.muted = true;
    let idx = 0;
    function show(i) {
      const N = D.gallery.length;
      idx = ((i % N) + N) % N;
      const g = D.gallery[idx], c = gallery.card(idx), vid = isVid(g.src);
      lbImg.hidden = vid; lbVid.hidden = !vid;
      if (vid) {
        lbVid.poster = g.poster || '';
        if (!lbVid.src.endsWith(g.src)) lbVid.src = g.src;
        lbVid.play().catch(() => {});
      } else {
        lbVid.pause();
        lbImg.src = c ? c.el.querySelector('img').src : g.src;
      }
      $('#lbNo').textContent = `${pad(idx + 1)} / ${pad(N)}`;
      $('#lbCap').textContent = g.caption || '';
    }
    function open(i) { show(i); box.classList.add('open'); box.setAttribute('aria-hidden', 'false'); document.body.classList.add('locked'); }
    function close() { lbVid.pause(); box.classList.remove('open'); box.setAttribute('aria-hidden', 'true'); document.body.classList.remove('locked'); }
    $('#lbClose').addEventListener('click', close);
    $('#lbPrev').addEventListener('click', () => show(idx - 1));
    $('#lbNext').addEventListener('click', () => show(idx + 1));
    box.addEventListener('click', (e) => { if (e.target === box) close(); });
    return { open, close, show, get isOpen() { return box.classList.contains('open'); }, get idx() { return idx; } };
  })();

  /* ============================================================
     CREW — exploded 3D layer stack
     ============================================================ */
  const crew = (() => {
    const M = D.members, N = M.length;
    const VIS = Math.min(5, N);            // cards visible in the stack
    const stage = $('#stage'), stack = $('#stack');
    const els = {
      idx: $('#crewIdx'), total: $('#crewTotal'), name: $('#crewName'), handle: $('#crewHandle'),
      role: $('#crewRole'), avatar: $('#crewAvatar'), rail: $('#crewRail'), bg: $('#crewBg'),
      info: $('#crewInfo'), num: $('#crewNum'), sheen: $('#crewInfo .av-sheen')
    };
    const itilt = { x: 0, y: 0 };
    let idx = 0, scale = 1, typerCtl = null, ready = false, ticks = [];
    const tilt = { x: 0, y: 0 };
    const cards = [];

    /* one card per member — the deck shows the current member on top
       and the next ones underneath, in order */
    function cardHTML(m, j) {
      const len = m.name.length;
      const fs = clamp(Math.round(900 / Math.max(len, 1)), 70, 150);
      const stats = Object.entries(m.stats || {}).slice(0, 4)
        .map(([k, v]) => `<div><small>${esc(k)}</small><b>${esc(v)}</b></div>`).join('');
      return `
        <div class="mc-bg"><img src="${esc(m._photo)}" alt="" draggable="false"></div>
        <span class="tag">#${pad(j + 1)} // SUPERLIGHT</span>
        <div class="barcode" aria-hidden="true"></div>
        <div class="mc-type"><span></span><i class="caret"></i></div>
        <div class="mc-name" style="font-size:${fs}px">${esc(m.name)}</div>
        <div class="mc-foot">
          <b class="mc-no">${pad(j + 1)}</b>
          <div class="mc-id"><strong>${esc(m.name)}</strong><small>${esc(m.handle || '')}</small></div>
          <div class="mc-stats">${stats}</div>
        </div>
        <span class="corner c1"></span><span class="corner c2"></span><span class="corner c3"></span><span class="corner c4"></span>`;
    }

    function prepare() {
      if (ready || !N) return;
      M.forEach((m, i) => {
        avatarOf(m, i);
        const art = makeArt(100 + i, m.name);
        m._photo = m.photo || m.avatar || art;
        if (m.photo) imgFallback[m.photo] = { url: art, m, key: 'photo' };      });
      els.total.textContent = pad(N);
      M.forEach((m, j) => {
        const el = document.createElement('div');
        el.className = 'layer mcard';
        el.dataset.i = j;
        el.innerHTML = cardHTML(m, j);
        stack.appendChild(el);
        cards.push({ el, slot: undefined, park: 0, type: $('.mc-type span', el) });
      });
      buildRail();

      // swipe to switch · click the top card to open · click a lower card to jump to it
      let sx = null;
      stage.addEventListener('pointerdown', (e) => { sx = e.clientX; });
      stage.addEventListener('pointerup', (e) => {
        if (sx === null) return;
        const dx = e.clientX - sx; sx = null;
        if (Math.abs(dx) > 50) { set(idx + (dx < 0 ? 1 : -1)); return; }
        if (Math.abs(dx) >= 8) return;
        const card = e.target.closest('.mcard.vis');
        if (!card) return;
        const j = +card.dataset.i;
        if (j === idx) launch(); else set(j);
      });
      ready = true;
      set(0, true);
    }

    function setPos(c, i, op, instant) {
      c.el.style.transition = instant ? 'none' : '';
      c.el.style.setProperty('--i', i);
      c.el.style.opacity = op;
    }

    // dir: +1 = moving forward (top card flies away), -1 = backward (previous drops back on top)
    function render(dir, instant) {
      cards.forEach((c, j) => {
        const slot = (j - idx + N) % N;
        const was = c.slot;
        c.slot = slot;
        const vis = slot < VIS;
        const target = VIS - 1 - slot;      // top card has the highest --i
        c.el.classList.toggle('vis', vis);
        c.el.classList.toggle('top', slot === 0);
        c.el.style.zIndex = vis ? 10 + target : 0;
        if (instant || was === undefined) { setPos(c, vis ? target : -1.5, vis ? 1 : 0, true); return; }
        const wasVis = was < VIS;
        if (vis && !wasVis) {                 // entering
          clearTimeout(c.park);
          setPos(c, dir > 0 ? -1.5 : VIS + 1.5, 0, true);
          void c.el.offsetWidth;
          setPos(c, target, 1, false);
        } else if (vis) {
          setPos(c, target, 1, false);
        } else if (wasVis) {                  // leaving
          setPos(c, dir > 0 ? VIS + 2.5 : -1.5, 0, false);
          clearTimeout(c.park);
          c.park = setTimeout(() => { if (c.slot >= VIS) setPos(c, -1.5, 0, true); }, 1000);
        }
      });
      // only the top card types
      if (typerCtl) typerCtl.stop();
      const top = cards[idx], m = M[idx];
      if (top) typerCtl = typer(top.type, m.phrases && m.phrases.length ? m.phrases : [m.name]);
    }

    function set(i, first) {
      if (!N) return;
      const prev = idx;
      idx = ((i % N) + N) % N;
      const delta = (idx - prev + N) % N;
      const dir = delta === 0 ? 1 : (delta <= N / 2 ? 1 : -1);
      const m = M[idx];
      els.idx.textContent = pad(idx + 1);
      if (els.num) { els.num.textContent = pad(idx + 1); els.num.classList.remove('in'); void els.num.offsetWidth; els.num.classList.add('in'); }
      els.name.dataset.text = m.name;
      scramble(els.name, m.name, 550);
      els.handle.textContent = m.handle || '';
      els.role.textContent = (m._ownBio ? m.bio[0] : m.role) || '';
      els.role.classList.toggle('quote', !!m._ownBio);
      els.avatar.classList.add('swap');
      setTimeout(() => { els.avatar.src = m._avatar; els.avatar.alt = m.name; els.avatar.classList.remove('swap'); }, first ? 0 : 300);
      ticks.forEach((t, k) => t.classList.toggle('active', k === idx));
      els.bg.innerHTML = `<span>${esc(m.name)}</span><span>${esc(m.name)}</span><span>${esc(m.name)}</span><span>${esc(m.name)}</span>`;
      render(dir, first || reduce);
    }

    function resize() {
      const w = stage.clientWidth, h = stage.clientHeight;
      scale = clamp(Math.min(w / 860, h / 640), .42, 1.12);
    }

    let stageR = null, stageT = 0;
    const last = {};   // what was written last frame: unchanged values are not written again
    function update() {
      const now = performance.now();
      if (!stageR || now > stageT) { stageR = stage.getBoundingClientRect(); stageT = now + 300; }
      const r = stageR;
      const mx = clamp((mouse.x - (r.left + r.width / 2)) / r.width, -1, 1);
      const my = clamp((mouse.y - (r.top + r.height / 2)) / r.height, -1, 1);
      tilt.x = lerp(tilt.x, my, .06); tilt.y = lerp(tilt.y, mx, .06);
      // the info panel turns toward the mouse too: avatar, name and the big number sit at different depths
      if (els.info) {
        const ix = clamp((mouse.x / innerWidth) * 2 - 1, -1, 1), iy = clamp((mouse.y / innerHeight) * 2 - 1, -1, 1);
        itilt.x = lerp(itilt.x, iy, .07); itilt.y = lerp(itilt.y, ix, .07);
        const rx = `${(-itilt.x * 9).toFixed(2)}deg`, ry = `${(10 + itilt.y * 14).toFixed(2)}deg`, sx = `${(50 + itilt.y * 40).toFixed(1)}%`;
        if (rx !== last.rx) { last.rx = rx; els.info.style.setProperty('--rx', rx); }
        if (ry !== last.ry) { last.ry = ry; els.info.style.setProperty('--ry', ry); }
        if (sx !== last.sx && els.sheen) { last.sx = sx; els.sheen.style.setProperty('--sx', sx); }
      }
      const tf = `translateY(${(70 * scale).toFixed(1)}px) scale(${scale.toFixed(3)}) rotateX(${(55 - tilt.x * 10).toFixed(2)}deg) rotateZ(${(-32 + tilt.y * 14).toFixed(2)}deg)`;
      if (tf !== last.tf) { last.tf = tf; stack.style.transform = tf; }
    }

    /* side rail */
    function buildRail() {
      els.rail.innerHTML = M.map((m, i) => `<button data-i="${i}" aria-label="${esc(m.name)}"><span>${esc(m.name)}</span></button>`).join('');
      ticks = $$('button', els.rail);
      els.rail.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) set(+b.dataset.i); });
    }

    // cards fly up toward the camera, then the profile opens
    function launch() {
      if (stack.classList.contains('launch') || profile.isOpen || !N) return;
      stack.classList.remove('land');
      stack.classList.add('launch');
      setTimeout(() => profile.open(idx), reduce ? 0 : 480);
    }
    // profile closed: cards drop back into place
    function land(i) {
      if (!ready) prepare();
      if (i !== idx) set(i, true);
      stack.classList.remove('launch');
      stack.classList.add('land');
      setTimeout(() => stack.classList.remove('land'), 1500);
    }

    function onKey(k) {
      if (k === 'ArrowLeft' || k === 'ArrowUp') set(idx - 1);
      if (k === 'ArrowRight' || k === 'ArrowDown') set(idx + 1);
      if (k === 'Enter') launch();
    }
    function step(d) { set(idx + d); }
    return { prepare, resize, update, onKey, launch, land, step };
  })();

  /* ============================================================
     PROFILE — 3D profile view that opens from the crew stack
     ============================================================ */
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ICONS = {
    discord: $('#discord svg').outerHTML,
    instagram: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.4" cy="6.6" r="1.1" fill="currentColor" stroke="none"/></svg>',
    tiktok: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M12.53.02C13.84 0 15.14.01 16.44 0c.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"/></svg>',
    spotify: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="9.5"/><path d="M7 9.6c3.5-1 7.5-.6 10.5 1M7.6 12.7c2.9-.8 6-.4 8.5.9M8.2 15.6c2.3-.6 4.6-.3 6.6.7"/></svg>',
    soundcloud: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x=".8" y="13" width="1.4" height="5.6" rx=".7"/><rect x="3.3" y="11" width="1.4" height="7.6" rx=".7"/><rect x="5.8" y="9.4" width="1.4" height="9.2" rx=".7"/><rect x="8.3" y="8.4" width="1.4" height="10.2" rx=".7"/><path d="M11 8.1c.9-.6 2-.9 3.2-.9 3 0 5.5 2.3 5.8 5.3.3-.1.6-.1.9-.1 1.7 0 3.1 1.4 3.1 3.1s-1.4 3.1-3.1 3.1H11z"/></svg>',
    youtube: '<svg viewBox="0 0 24 24"><rect x="2.5" y="5.5" width="19" height="13" rx="4" fill="none" stroke="currentColor" stroke-width="1.8"/><path fill="currentColor" d="M10 9v6l5-3z"/></svg>',
    kick: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M3 3h6v5h2V5h2V3h6v6h-2v2h-2v2h2v2h2v6h-6v-2h-2v-3H9v5H3z"/></svg>',
    facebook: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M13.5 21.5v-7.6h2.6l.4-3h-3V9c0-.9.3-1.5 1.5-1.5h1.6V4.8c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.2H7.8v3h2.6v7.6h3.1z"/></svg>',
    x: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M17.8 3h3.1l-6.8 7.8 8 10.2h-6.3l-4.9-6.4L5.3 21H2.2l7.3-8.4L1.8 3h6.4l4.4 5.8L17.8 3zm-1.1 16.2h1.7L7.4 4.7H5.6l11.1 14.5z"/></svg>',
    website: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9.5"/><path d="M2.5 12h19M12 2.5c2.6 2.8 3.8 6 3.8 9.5S14.6 18.7 12 21.5M12 2.5C9.4 5.3 8.2 8.5 8.2 12s1.2 6.7 3.8 9.5"/></svg>'
  };

  /* ============================================================
     PROFILE SCENES — one WebGL canvas, a different 3D world per member.
     Pick one in data.js with  scene: "clouds"  (and optionally accent: "#hex").
     Without it, members get scenes in turn, each with its own seed so two
     members on the same scene still get different mountains / clouds / lights.
     ============================================================ */
  const pvScene = (() => {
    const LIST = ['bloodmoon', 'abyss', 'ember', 'cathedral', 'aurora', 'clouds', 'rain', 'ukit', 'banner', 'korona', 'anino', 'video', 'spades', 'langit', 'silweta', 'anghel', 'tinta', 'sumpa'];
    const CYCLE = 7; // scenes handed out automatically; the rest need the member's own art
    const ART_SCENES = ['ukit', 'banner', 'korona', 'anino', 'spades', 'langit', 'silweta', 'anghel', 'tinta', 'sumpa'];
    const META = {
      bloodmoon: { label: 'BLOOD MOON', accent: '#ff1f3d' },
      abyss: { label: 'ABYSS', accent: '#ff3b5c' },
      ember: { label: 'EMBER', accent: '#ff6a1f' },
      cathedral: { label: 'CATHEDRAL', accent: '#ffb24a' },
      aurora: { label: 'AURORA', accent: '#a46bff' },
      clouds: { label: 'ULAP', accent: '#9cc8ff' },
      rain: { label: 'ULAN', accent: '#ff2e7e' },
      ukit: { label: 'UKIT', accent: '#f2c27b' },
      banner: { label: 'IMPYERNO', accent: '#ff2a3a' },
      korona: { label: 'KORONA', accent: '#e0263f' },
      anino: { label: 'ANINO', accent: '#ff1f3d' },
      video: { label: 'PELIKULA', accent: '#8ad7ff' },
      spades: { label: 'SPADES', accent: '#d4dae6' },
      langit: { label: 'LANGIT', accent: '#ff4d6a' },
      silweta: { label: 'SILWETA', accent: '#ff3d7f' },
      anghel: { label: 'ANGHEL', accent: '#ff1f3d' },
      tinta: { label: 'TINTA', accent: '#ff4fb4' },
      sumpa: { label: 'SUMPA', accent: '#ff3216' }
    };
    const FRAG = `
precision highp float;
uniform vec2 uRes; uniform float uTime; uniform vec2 uMouse;
uniform float uScene, uPrev, uMix, uSeed, uSeedPrev;
uniform vec3 uAcc, uAccPrev;
uniform sampler2D uLogo; uniform float uLogoOn;
uniform sampler2D uArt; uniform float uArtOn; uniform vec4 uArtPos;
uniform vec4 uAva;

float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y); }
const mat2 RM = mat2(1.6, 1.2, -1.2, 1.6);
float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ v += a * noise(p); p = RM * p; a *= 0.5; } return v; }
float fbm3(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 3; i++){ v += a * noise(p); p = RM * p; a *= 0.5; } return v; }

/* 0 · BLOOD MOON — the crew's face looms in smoke behind the avatar, three ridges of mountains in parallax */
vec3 bloodmoon(vec2 p, vec3 acc, vec2 S){
  float t = uTime; vec2 m = uMouse;
  vec3 col = mix(vec3(0.010, 0.006, 0.008), acc * 0.07, smoothstep(0.6, -0.25, p.y));
  // red glow where the moon used to be, so the face has something to stand against
  vec2 mc = vec2(0.0, 0.12) - m * 0.03;
  float d = length((p - mc) * vec2(0.85, 1.0));
  col += acc * (0.20 * exp(-d * 3.2) + 0.05 * exp(-d * 1.2));
  // the face: logo sampled through drifting noise so the smoke keeps moving
  float L = 0.92;
  vec2 uv = vec2((p.x - mc.x) / L + 0.5, 0.5 - (p.y - mc.y) / L);
  vec2 wq = uv * 3.0 + S * 0.1;
  vec2 warp = vec2(fbm3(wq + vec2(t * 0.06, 0.0)), fbm3(wq + vec2(5.2, -t * 0.05))) - 0.5;
  float smokeZone = smoothstep(0.62, 0.15, uv.y);           // upper wisps drift, the teeth stay put
  uv += warp * (0.008 + 0.028 * smokeZone);
  uv.y += 0.004 * sin(t * 0.7);                              // slow breathing
  float inside = smoothstep(0.0, 0.06, uv.x) * smoothstep(1.0, 0.94, uv.x) * smoothstep(0.0, 0.05, uv.y) * smoothstep(1.0, 0.9, uv.y);
  vec3 tx = uLogoOn > 0.5 ? texture2D(uLogo, clamp(uv, 0.0, 1.0)).rgb * inside : vec3(0.0);
  float red = clamp((tx.r - max(tx.g, tx.b)) * 1.6, 0.0, 1.0);
  float lum = max(dot(tx, vec3(0.3, 0.55, 0.15)) - red * 0.3, 0.0);
  float breathe = 0.9 + 0.1 * sin(t * 1.1);
  // keep the middle quiet: name, bio and buttons sit over the teeth, so the face fades out there
  float clear = 1.0 - 0.85 * exp(-(p.x * p.x * 5.0 + (p.y + 0.12) * (p.y + 0.12) * 18.0));
  lum *= clear * smoothstep(0.98, 0.62, uv.y + 0.0);               // the jaw dissolves instead of being cut by the ridges
  vec3 smoke = mix(acc * 0.7 + 0.04, vec3(1.0, 0.85, 0.82), smoothstep(0.25, 0.72, lum));
  float shade = smoothstep(0.02, 0.2, lum) * 0.5;                  // a darker body under the smoke: the shadow
  vec3 glow = smoke * lum * 1.35 * breathe + vec3(1.0, 0.1, 0.12) * red * clear * smoothstep(0.08, 0.3, uv.y) * 0.32 * breathe;
  col = mix(col, col * 0.35, shade) + glow;
  float cl = fbm(vec2(p.x * 1.4 + t * 0.015, p.y * 5.0 - 2.0) + m * 0.05 + S);
  col = mix(col, vec3(0.015, 0.009, 0.011), smoothstep(0.48, 0.78, cl) * smoothstep(-0.2, 0.3, p.y) * 0.75);
  for (int i = 0; i < 3; i++){
    float fi = float(i);
    float x = p.x + m.x * (0.04 + fi * 0.07) + fi * 13.7 + S.x;
    float h = -0.13 - fi * 0.11 + fbm(vec2(x * (1.1 + fi * 0.6), fi * 3.1 + S.y)) * (0.32 - fi * 0.05);
    float sil = smoothstep(h + 0.003, h - 0.003, p.y);
    col += acc * exp(-max(p.y - h, 0.0) * 14.0) * (1.0 - sil) * (0.12 - fi * 0.03);
    col = mix(col, mix(acc * 0.09, vec3(0.008, 0.006, 0.007), fi / 2.0), sil);
  }
  // the face is a spirit, not a planet: the ridges only half hide it, so the teeth still show
  float onRidge = smoothstep(0.0, 0.02, -0.13 + fbm(vec2((p.x + m.x * 0.04 + S.x) * 1.1, S.y)) * 0.32 - p.y);
  col += glow * onRidge * 0.25;
  float mist = fbm(vec2(p.x * 2.0 - t * 0.03, p.y * 6.0) + S) * smoothstep(-0.1, -0.55, p.y);
  col += acc * mist * 0.18;
  return col;
}

/* 1 · ABYSS — endless tunnel, rings of light rushing past */
vec3 abyss(vec2 p, vec3 acc, vec2 S){
  float t = uTime;
  vec2 q = p + uMouse * 0.06;
  float r = length(q);
  float a = atan(q.y, q.x) + t * 0.04;
  float z = 0.3 / (r + 0.001) + t * 0.45;            // depth along the tunnel
  // seamless wall texture: two samples offset by half a turn, blended away from each seam
  float u = a / 6.28318 + 0.5;
  float s1 = fbm(vec2(fract(u) * 10.0, z * 1.3) + S);
  float s2 = fbm(vec2(fract(u + 0.5) * 10.0, z * 1.3) + S + 7.0);
  float stone = mix(s2, s1, smoothstep(0.0, 0.25, min(fract(u), 1.0 - fract(u))));
  float shade = smoothstep(0.02, 0.7, r);             // far = dark, near walls = lit
  float f = fract(z * 0.35 + S.x);
  float ring = exp(-abs(f - 0.5) * 30.0) * (0.55 + 0.45 * stone);
  vec3 col = vec3(0.012, 0.010, 0.012) + vec3(0.085, 0.075, 0.08) * smoothstep(0.3, 0.8, stone) * shade;
  col += acc * ring * shade * 0.75;
  col += acc * 0.06 * smoothstep(0.55, 0.75, stone) * shade;
  col += acc * 0.45 * exp(-r * 7.0) + vec3(1.0, 0.9, 0.85) * exp(-r * 26.0) * 0.25;
  return col;
}

/* 2 · EMBER — burning smoke and rising sparks */
vec3 ember(vec2 p, vec3 acc, vec2 S){
  float t = uTime * 0.6;
  vec2 q = p * 1.6 + uMouse * 0.08 + S;
  vec2 w = vec2(fbm(q + vec2(0.0, -t * 0.25)), fbm(q + vec2(5.2, 1.3) - vec2(0.0, t * 0.2)));
  float f = fbm(q + 2.2 * w + vec2(0.0, -t * 0.35));
  float heat = f * smoothstep(0.7, -0.6, p.y);
  vec3 col = vec3(0.015, 0.008, 0.006);
  col += acc * 0.85 * smoothstep(0.32, 0.72, heat);
  col += vec3(1.0, 0.75, 0.4) * smoothstep(0.6, 0.95, heat) * 0.55;
  col *= 0.72 * mix(0.45, 1.0, smoothstep(0.5, -0.2, p.y));
  for (int i = 0; i < 3; i++){
    float fi = float(i), sc = 6.0 + fi * 7.0;
    vec2 g = p * sc + vec2(uMouse.x * (1.0 + fi) * 0.6, -t * (0.25 + fi * 0.15) * sc * 0.4);
    vec2 id = floor(g), gv = fract(g) - 0.5;
    float h = hash(id + fi * 17.0 + S);
    vec2 o = vec2(hash(id + 3.1), hash(id + 7.7)) - 0.5;
    float tw = 0.6 + 0.4 * sin(t * 6.0 + h * 40.0);
    col += mix(acc, vec3(1.0, 0.8, 0.5), 0.5) * step(0.82, h) * smoothstep(0.08, 0.0, length(gv - o * 0.6)) * tw * (0.5 + fi * 0.25);
  }
  return col;
}

/* 3 · CATHEDRAL — raymarched nave of pillars and arches, light at the far end */
float sdCath(vec3 q){
  float d = min(q.y + 1.4, 3.3 - q.y);
  vec3 c = q; c.x = abs(c.x) - 2.4; c.z = mod(c.z, 3.0) - 1.5;
  float lc = length(c.xz);
  float pil = lc - 0.3;
  pil = min(pil, max(lc - 0.46, abs(c.y - 2.85) - 0.12));
  pil = min(pil, max(lc - 0.46, abs(c.y + 1.28) - 0.12));
  d = min(d, pil);
  vec3 a = q; a.z = mod(a.z, 3.0) - 1.5; a.y -= 2.0;
  float rib = length(vec2(length(a.xy) - 2.4, a.z)) - 0.11;
  d = min(d, max(rib, -a.y));
  return d;
}
vec3 cathedral(vec2 p, vec3 acc, vec2 S){
  float t = uTime;
  vec3 ro = vec3(uMouse.x * 0.5, 0.35 - uMouse.y * 0.2, -t * 0.55 - S.x * 3.0);
  vec3 rd = normalize(vec3(p.x, p.y + 0.06, -1.3));
  float d0 = 0.0, hit = 0.0; vec3 pos = ro;
  for (int i = 0; i < 72; i++){
    pos = ro + rd * d0;
    float h = sdCath(pos);
    if (h < 0.002){ hit = 1.0; break; }
    d0 += h;
    if (d0 > 40.0) break;
  }
  vec2 lp = p - vec2(0.0, 0.08);
  float endglow = exp(-length(lp) * 5.0);
  vec3 fogc = acc * 0.11;
  vec3 col = fogc;
  if (hit > 0.5){
    vec2 e = vec2(0.003, 0.0);
    vec3 n = normalize(vec3(sdCath(pos + e.xyy) - sdCath(pos - e.xyy), sdCath(pos + e.yxy) - sdCath(pos - e.yxy), sdCath(pos + e.yyx) - sdCath(pos - e.yyx)));
    vec3 L = normalize(vec3(0.0, 0.25, -1.0));
    float diff = max(dot(n, L), 0.0);
    float rim = pow(1.0 - max(dot(n, -rd), 0.0), 3.0);
    float stone = 0.55 + 0.45 * fbm3(pos.xz * 2.0 + pos.y + S);
    col = vec3(0.03, 0.025, 0.022) * stone + acc * (diff * 0.4 + rim * 0.22) * stone;
    if (pos.y < -1.39) col += acc * 0.10 * smoothstep(0.6, 1.0, -rd.z) * (0.5 + 0.5 * noise(pos.xz * 4.0));
  }
  col = mix(col, fogc + acc * endglow * 0.45, 1.0 - exp(-d0 * 0.075));
  col += acc * endglow * 0.2 + vec3(1.0, 0.92, 0.8) * exp(-length(lp) * 18.0) * 0.16;
  return col;
}

/* 4 · AURORA — curtains of light over still water */
vec3 aurora(vec2 p, vec3 acc, vec2 S){
  float t = uTime; vec2 m = uMouse;
  float hor = -0.2 - m.y * 0.02;
  vec2 sp = p;
  float refl = step(p.y, hor);
  if (refl > 0.5){
    sp.y = 2.0 * hor - p.y;
    sp.x += (noise(vec2(p.x * 30.0, p.y * 90.0 + t * 2.0)) - 0.5) * 0.12 * (hor - p.y);
  }
  vec3 col = mix(vec3(0.012, 0.010, 0.03), vec3(0.003, 0.003, 0.010), smoothstep(hor, 0.8, sp.y));
  vec2 sg = sp * 110.0; vec2 sid = floor(sg);
  col += vec3(0.9) * step(0.988, hash(sid + S)) * smoothstep(0.45, 0.0, length(fract(sg) - 0.5)) * 0.7;
  vec3 c2 = vec3(0.15, 0.9, 0.72);
  for (int i = 0; i < 5; i++){
    float fi = float(i);
    float x = sp.x * (0.9 + fi * 0.15) + m.x * 0.1 * (1.0 + fi * 0.3) + fi * 1.7 + S.x;
    float wave = fbm(vec2(x * 1.2 + t * 0.03, fi * 2.3 + t * 0.02 + S.y));
    float dy = sp.y - (0.02 + fi * 0.05 + wave * 0.3);
    float curtain = smoothstep(0.0, 0.02, dy) * exp(-dy * (5.0 + fi));
    float streak = 0.5 + 0.5 * noise(vec2(x * 60.0, t * 0.4 + fi));
    vec3 cc = mix(c2, acc, clamp(smoothstep(0.0, 0.25, dy) * 0.9 + fi * 0.05, 0.0, 1.0));
    col += cc * curtain * streak * (0.22 - fi * 0.025);
  }
  float h = hor + 0.015 + fbm(vec2(p.x * 2.5 + m.x * 0.05 + S.x, 1.0)) * 0.1;
  float hm = hor - (h - hor) * 0.9;
  if (refl > 0.5){ col *= 0.42; if (p.y > hm) col = vec3(0.004, 0.004, 0.01); }
  else if (p.y < h) col = mix(col, vec3(0.005, 0.005, 0.01), 0.95);
  return col;
}

/* 5 · CLOUDS — above a sea of clouds under the moon */
vec3 clouds(vec2 p, vec3 acc, vec2 S){
  float t = uTime; vec2 m = uMouse;
  float hor = 0.02 - m.y * 0.03;
  vec3 sky = mix(vec3(0.03, 0.04, 0.07), vec3(0.006, 0.008, 0.016), smoothstep(hor, 0.7, p.y));
  vec2 sg = p * 90.0; vec2 sid = floor(sg);
  sky += vec3(0.8, 0.85, 1.0) * step(0.985, hash(sid + S)) * smoothstep(0.5, 0.0, length(fract(sg) - 0.5))
       * (0.5 + 0.5 * sin(t * 2.0 + hash(sid + 1.0) * 20.0)) * smoothstep(hor, hor + 0.2, p.y) * 0.8;
  vec2 mc = vec2(0.55, 0.34) - m * 0.02;
  float md = length(p - mc);
  float mdisk = smoothstep(0.07, 0.066, md);
  float mtex = 0.62 + 0.38 * smoothstep(0.2, 0.8, fbm((p - mc) * 26.0 + S));
  sky += acc * 0.16 * exp(-md * 3.5) + acc * 0.08 * exp(-md * 12.0);
  sky = mix(sky, mix(acc, vec3(1.0), 0.6) * 0.8 * mtex * (0.55 + 0.45 * sqrt(max(0.0, 1.0 - md * md / 0.0049))), mdisk);
  vec3 col = sky;
  if (p.y < hor){
    float dy = hor - p.y;
    float depth = min(0.35 / dy, 40.0);
    vec2 uvp = vec2(p.x * depth + m.x * 0.3, depth + t * 0.08) + S;
    float c = fbm(uvp * 0.8), c2 = fbm(uvp * 1.6 + 3.0);
    float dens = smoothstep(0.35, 0.8, c * 0.7 + c2 * 0.4);
    float light = 0.35 + 0.65 * smoothstep(0.3, 0.9, c2);
    vec3 cc = mix(vec3(0.03, 0.035, 0.05), mix(acc, vec3(0.75, 0.8, 0.9), 0.5) * 0.55, dens * light);
    cc = mix(cc, mix(acc, vec3(0.5), 0.5) * 0.18, exp(-dy * 7.0));
    col = mix(sky * 0.5, cc, smoothstep(0.0, 0.02, dy));
  }
  float wisp = fbm(vec2(p.x * 1.2 - t * 0.02, p.y * 3.0) + m * 0.1 + S);
  col += mix(acc, vec3(1.0), 0.5) * smoothstep(0.55, 0.85, wisp) * 0.06;
  return col;
}

/* 6 · RAIN — out-of-focus city lights through falling rain */
vec3 rain(vec2 p, vec3 acc, vec2 S){
  float t = uTime;
  vec3 col = mix(vec3(0.02, 0.012, 0.02), vec3(0.006), smoothstep(-0.5, 0.6, p.y));
  for (int i = 0; i < 3; i++){
    float fi = float(i), sc = 3.0 + fi * 2.5;
    vec2 g = (p + uMouse * (0.03 + fi * 0.03)) * sc + vec2(t * 0.03 * (fi + 1.0), 0.0) + S;
    vec2 id = floor(g), gv = fract(g) - 0.5;
    float h = hash(id + fi * 9.0);
    vec2 o = vec2(hash(id + 1.3), hash(id + 2.7)) - 0.5;
    float r = 0.18 + 0.2 * hash(id + 4.1);
    float d = length(gv - o * 0.5);
    float blur = 0.08 + (2.0 - fi) * 0.06;
    float b = smoothstep(r, r - blur, d) * (0.6 + 0.4 * smoothstep(r - blur * 0.6, r, d));
    vec3 bc = h < 0.55 ? acc : (h < 0.8 ? vec3(1.0, 0.55, 0.25) : vec3(0.85, 0.85, 1.0));
    float on = step(0.45, hash(id + 6.6)) * (0.75 + 0.25 * sin(t * 0.8 + h * 30.0));
    col += bc * b * on * (0.10 + fi * 0.03) * smoothstep(0.7, -0.3, p.y + fi * 0.1);
  }
  for (int i = 0; i < 2; i++){
    float fi = float(i);
    vec2 q = p * vec2(70.0 + fi * 50.0, 6.0 + fi * 3.0);
    q.y += t * (9.0 + fi * 4.0);
    q.x += q.y * 0.08;
    vec2 id = floor(q), gv = fract(q);
    float h = hash(vec2(id.x, id.y + fi * 31.0) + S);
    float streak = step(0.93, h) * smoothstep(0.0, 0.3, gv.y) * smoothstep(1.0, 0.5, gv.y) * smoothstep(0.5, 0.0, abs(gv.x - 0.5));
    col += mix(vec3(0.6, 0.65, 0.75), acc, 0.3) * streak * (0.10 + fi * 0.06);
  }
  col += acc * 0.05 * fbm3(p * 2.0 + vec2(t * 0.02, 0.0) + S);
  return col;
}

/* 7 · UKIT — an old engraving (member's own art) floating in the dark as a real 3D sheet:
   perspective tilt with the mouse, candle light raking across the ink, burnt glowing edges, dust and embers in front */
float artLum(vec2 uv){ return dot(texture2D(uArt, uv).rgb, vec3(0.3, 0.59, 0.11)); }
vec3 ukit(vec2 p, vec3 acc, vec2 S){
  float t = uTime; vec2 m = uMouse;
  vec3 col = vec3(0.011, 0.009, 0.008) + acc * 0.03 * smoothstep(0.8, -0.7, p.y);
  float H = uArtPos.z, W = H * uArtPos.w;
  vec3 P0 = vec3(uArtPos.xy, -1.8);
  col += acc * 0.06 * exp(-length(p - uArtPos.xy) * 1.8);                 // warm bounce behind the sheet
  // tilted sheet: ray / plane intersection, so the perspective is real
  float ay = -uArtPos.x * 0.9 + m.x * 0.16 + sin(t * 0.11) * 0.04;      // turned toward the centre, like the side cards
  float ax = -m.y * 0.10 + sin(t * 0.083 + 1.3) * 0.03;
  vec3 n = normalize(vec3(sin(ay) * cos(ax), sin(ax), cos(ay) * cos(ax)));
  vec3 R = normalize(cross(vec3(0.0, 1.0, 0.0), n)), U = cross(n, R);
  vec3 rd = normalize(vec3(p, -1.8));
  vec3 d = rd * (dot(P0, n) / dot(rd, n)) - P0;
  vec2 q = vec2(dot(d, R), dot(d, U));
  vec2 uv = vec2(q.x / W + 0.5, 0.5 - q.y / H);
  uv = (uv - 0.5) * (1.0 - 0.012 * sin(t * 0.07)) + 0.5;                  // slow breathing zoom
  // burnt edge, ragged with noise
  vec2 e2 = min(uv, 1.0 - uv);
  float edge = min(e2.x * W, e2.y * H);
  float burn = edge - 0.045 + (fbm(uv * vec2(W, H) * 2.2 + S * 0.2) - 0.5) * 0.11 + (noise(uv * vec2(W, H) * 18.0) - 0.5) * 0.012;
  if (uArtOn > 0.5 && burn > -0.02){
    vec2 cuv = clamp(uv, 0.0, 1.0);
    float l = artLum(cuv);
    // relief from the ink: the light rakes across the engraved lines
    float e = 1.4 / 768.0;
    float gx = artLum(cuv + vec2(e, 0.0)) - artLum(cuv - vec2(e, 0.0));
    float gy = artLum(cuv + vec2(0.0, e)) - artLum(cuv - vec2(0.0, e));
    vec3 nrm = normalize(vec3(-gx * 3.0, gy * 3.0, 1.0));
    vec3 Ld = normalize(vec3(-0.45 + m.x * 0.7 + sin(t * 0.3) * 0.1, 0.35 + m.y * 0.5, 0.75));
    float diff = 0.5 + 0.6 * max(dot(nrm, Ld), 0.0);
    float spec = pow(max(dot(reflect(-Ld, nrm), vec3(0.0, 0.0, 1.0)), 0.0), 24.0) * smoothstep(0.5, 0.9, l);
    // candle pool, low and to the left, flickering
    float flick = 0.82 + 0.1 * sin(t * 7.3) + 0.08 * noise(vec2(t * 3.1, 2.0));
    vec2 lc = vec2(-0.32 * W, -0.22 * H) + m * vec2(0.08, 0.06);
    float pool = 0.3 + 0.75 * exp(-length(q - lc) * 1.9) * flick;
    vec3 ink = vec3(0.022, 0.016, 0.013);
    vec3 paper = mix(vec3(0.42, 0.33, 0.23), acc * 0.62 + vec3(0.05, 0.03, 0.02), 0.35);
    vec3 sheet = mix(ink, paper, smoothstep(0.06, 0.95, l)) * diff * pool + vec3(1.0, 0.8, 0.55) * spec * 0.12 * pool;
    sheet *= 0.92 + 0.16 * fbm(uv * 14.0 + S);                                // paper grain and stains
    sheet *= mix(0.08, 1.0, smoothstep(0.0, 0.09, burn));                     // charred margin
    float a = smoothstep(0.0, 0.004, burn);
    col = mix(col, sheet, a);
    // embers glowing along the burnt rim
    float live = smoothstep(0.45, 0.8, fbm3(uv * vec2(W, H) * 7.0 + vec2(t * 0.05, -t * 0.03) + S));  // only some of the rim still smoulders
    float rim = exp(-abs(burn) * 160.0) * (0.15 + 0.85 * live);
    col += vec3(1.0, 0.34, 0.06) * rim * (0.75 + 0.25 * sin(t * 2.1 + uv.y * 17.0));
  }
  // keep the middle readable: name, bio and buttons sit there
  col *= 1.0 - 0.5 * exp(-(p.x * p.x * 4.0 + (p.y + 0.1) * (p.y + 0.1) * 9.0));
  // dust and embers drifting in front, two depths
  for (int i = 0; i < 2; i++){
    float fi = float(i);
    vec2 g = (p + m * (0.03 + 0.05 * fi)) * (6.0 + fi * 5.0) + vec2(t * 0.02, -t * (0.06 + 0.05 * fi));
    vec2 id = floor(g), f = fract(g) - 0.5;
    float h = hash(id + fi * 17.0);
    vec2 o = vec2(hash(id + 3.1), hash(id + 5.7)) - 0.5;
    float s = smoothstep(0.07 - fi * 0.02, 0.0, length(f - o * 0.7)) * step(0.82, h);
    col += mix(vec3(1.0, 0.5, 0.15), vec3(0.9, 0.85, 0.75), step(0.93, h)) * s * (0.4 + 0.6 * sin(t * 1.5 + h * 40.0)) * (0.5 + fi * 0.3);
  }
  return col;
}

/* a picture as one rigid panel in 3D: the mouse tilts it (real perspective, nothing stretches) */
vec2 panelUV(vec2 p, vec2 c, float H, float A, vec2 m, float amt){
  float ay = m.x * 0.12 * amt + sin(uTime * 0.11) * 0.015, ax = -m.y * 0.08 * amt + sin(uTime * 0.083 + 1.3) * 0.01;
  vec3 n = normalize(vec3(sin(ay) * cos(ax), sin(ax), cos(ay) * cos(ax)));
  vec3 R = normalize(cross(vec3(0.0, 1.0, 0.0), n)), U = cross(n, R);
  vec3 P0 = vec3(c - m * 0.012 * amt, -1.8), rd = normalize(vec3(p, -1.8));
  vec3 d = rd * (dot(P0, n) / dot(rd, n)) - P0;
  return vec2(dot(d, R) / (H * A) + 0.5, 0.5 - dot(d, U) / H);
}
/* 8 · IMPYERNO — a member's own wide banner as a living backdrop:
   layered depth that shifts with the mouse, chrome catching light, red eyes breathing,
   lightning far behind, fog and embers in front */
vec3 banner(vec2 p, vec3 acc, vec2 S){
  float t = uTime; vec2 m = uMouse;
  if (uArtOn < 0.5) return vec3(0.012, 0.008, 0.009) + acc * 0.04 * smoothstep(0.6, -0.6, p.y);
  float A = uArtPos.w, sa = uRes.x / uRes.y;
  float Hc = max(1.0, sa / A) * 1.1 * (1.0 + 0.012 * sin(t * 0.06));     // cover the screen, overscan for the tilt, slow push-in
  vec2 uv0 = panelUV(p, vec2(0.0), Hc, A, m, 1.0);
  // rough depth: sky and moon far, side figures middle, title, logo and the ground in front
  float title = exp(-(pow(uv0.x - 0.5, 2.0) * 5.0 + pow(uv0.y - 0.6, 2.0) * 14.0));
  float logo = exp(-(pow(uv0.x - 0.5, 2.0) * 40.0 + pow(uv0.y - 0.22, 2.0) * 30.0));
  float sides = smoothstep(0.32, 0.12, abs(abs(uv0.x - 0.5) - 0.36)) * smoothstep(0.05, 0.3, uv0.y);
  float ground = smoothstep(0.78, 1.0, uv0.y);
  float depth = clamp(0.1 + 0.45 * sides + 0.85 * max(title, logo) + 0.7 * ground, 0.0, 1.0);
  vec2 uv = uv0;
  vec3 c = texture2D(uArt, uv).rgb;
  // crisp: a light unsharp mask, plus a soft bloom from the moon and the chrome
  vec3 n4 = (texture2D(uArt, uv + vec2(0.0012, 0.0)).rgb + texture2D(uArt, uv - vec2(0.0012, 0.0)).rgb
           + texture2D(uArt, uv + vec2(0.0, 0.002)).rgb + texture2D(uArt, uv - vec2(0.0, 0.002)).rgb) * 0.25;
  c = max(c + (c - n4) * 0.6, 0.0);
  vec3 b = vec3(0.0);
  for (int i = 0; i < 6; i++){ float a = float(i) * 1.047 + 0.3; b += texture2D(uArt, uv + vec2(cos(a), sin(a) * 1.7) * 0.012).rgb; }
  c += max(b / 6.0 - 0.5, 0.0) * 0.6;
  c *= 0.9;
  // red eyes and outlines breathe
  float red = clamp((c.r - max(c.g, c.b)) * 2.2, 0.0, 1.0);
  c += vec3(1.0, 0.1, 0.08) * red * (0.25 + 0.3 * sin(t * 1.6));
  // lightning far behind, every so often
  float ph = fract(t / 11.0 + S.x * 0.1);
  float flash = exp(-ph * 90.0) + 0.6 * exp(-abs(ph - 0.035) * 140.0);
  c += vec3(0.55, 0.6, 0.75) * flash * (1.0 - depth) * smoothstep(0.75, 0.1, uv.y) * (0.25 + dot(c, vec3(0.4)));
  // fog drifting low, in front
  float fg = fbm(vec2(p.x * 1.6 + t * 0.03 + m.x * 0.1, p.y * 4.0 - t * 0.01) + S);
  c = mix(c, vec3(0.13, 0.1, 0.11) + acc * 0.05, smoothstep(0.45, 0.85, fg) * smoothstep(0.05, -0.5, p.y) * 0.5);
  // the profile's name and bio sit on top of the banner's title: hush the middle
  c *= 1.0 - 0.5 * exp(-(p.x * p.x * 3.0 + (p.y + 0.05) * (p.y + 0.05) * 6.0));
  // embers rising, two depths
  for (int i = 0; i < 2; i++){
    float fi = float(i);
    vec2 g = (p + m * (0.03 + 0.05 * fi)) * (6.0 + fi * 5.0) + vec2(sin(t * 0.2 + fi) * 0.3, -t * (0.12 + 0.08 * fi));
    vec2 id = floor(g), f = fract(g) - 0.5;
    float h = hash(id + fi * 23.0);
    vec2 o = vec2(hash(id + 3.1), hash(id + 5.7)) - 0.5;
    float s = smoothstep(0.07 - fi * 0.02, 0.0, length(f - o * 0.7)) * step(0.84, h);
    c += mix(vec3(1.0, 0.25, 0.08), vec3(1.0, 0.55, 0.2), h) * s * (0.4 + 0.6 * sin(t * 2.0 + h * 40.0)) * (0.6 + fi * 0.4);
  }
  // undo the shared tone curve so the banner keeps its own contrast
  return -log(max(1.0 - c * 0.93, 0.03)) / 1.6;
}

/* 9 · KORONA — a dark portrait whose own light is its depth: what is lit comes forward out of the black,
   shafts of light fall from where he looks, dust turns in them, the thorns catch glints */
float lumA(vec2 uv){ return dot(texture2D(uArt, uv).rgb, vec3(0.3, 0.59, 0.11)); }
vec3 korona(vec2 p, vec3 acc, vec2 S){
  float t = uTime; vec2 m = uMouse;
  if (uArtOn < 0.5) return vec3(0.01) + acc * 0.03 * smoothstep(0.6, -0.6, p.y);
  float A = uArtPos.w, sa = uRes.x / uRes.y;
  // the black around him lets the picture sit anywhere: placed and sized by uArtPos (x, y, height)
  float Hc = uArtPos.z * (1.0 + 0.02 * sin(t * 0.05));
  vec2 uv0 = panelUV(p, uArtPos.xy, Hc, A, m, 1.0);
  float inside = smoothstep(0.0, 0.08, uv0.x) * smoothstep(1.0, 0.92, uv0.x) * smoothstep(0.0, 0.06, uv0.y) * smoothstep(1.0, 0.94, uv0.y);
  // depth = how lit it is (blurred), so the face and thorns lift off the black
  float dl = 0.0;
  for (int i = 0; i < 5; i++){ float a = float(i) * 1.2566; dl += lumA(uv0 + vec2(cos(a), sin(a)) * 0.018); }
  float depth = smoothstep(0.02, 0.45, dl / 5.0);
  vec2 uv = uv0;
  float l = lumA(clamp(uv, 0.0, 1.0)) * inside;
  l = pow(l, 1.15) * (0.92 + 0.1 * sin(t * 0.6));                           // the light on him breathes
  vec3 c = mix(acc * 0.04, vec3(1.0, 0.97, 0.92), l);                       // silver, shadows lean to the accent
  // glints running along the thorns and highlights
  float hi = smoothstep(0.55, 0.85, l);
  c += vec3(1.0, 0.95, 0.85) * hi * pow(noise(uv * vec2(90.0, 50.0) + vec2(t * 0.8, -t * 0.5)), 6.0) * 1.6;
  // shafts of light from above right, where he is looking
  vec2 Lp = vec2(0.55, 0.62) + m * 0.04;
  vec2 dv = p - Lp;
  float ang = atan(dv.y, dv.x);
  float shafts = pow(fbm3(vec2(ang * 7.0, t * 0.04) + S), 2.6) * 2.2;
  float fall = exp(-length(dv) * 1.3) * smoothstep(0.2, -0.6, dv.y);
  vec3 beam = vec3(1.0, 0.95, 0.86) * shafts * fall * 0.5;
  c += beam * (1.0 - 0.6 * depth);                                           // the face stands in front of the light
  // dust turning inside the light
  for (int i = 0; i < 2; i++){
    float fi = float(i);
    vec2 g = (p + m * (0.02 + 0.05 * fi)) * (9.0 + fi * 6.0) + vec2(t * 0.03 * (1.0 + fi), sin(t * 0.2 + fi) * 0.4 - t * 0.02);
    vec2 id = floor(g), f = fract(g) - 0.5;
    float h = hash(id + fi * 31.0);
    vec2 o = vec2(hash(id + 3.1), hash(id + 5.7)) - 0.5;
    float s = smoothstep(0.06 - fi * 0.015, 0.0, length(f - o * 0.7)) * step(0.8, h);
    c += vec3(1.0, 0.94, 0.85) * s * (0.15 + 3.0 * shafts * fall) * (0.5 + 0.5 * sin(t * 1.3 + h * 30.0));
  }
  // faint smoke in the dark
  float sm = fbm(p * 2.2 + vec2(t * 0.02, -t * 0.015) + S);
  c += vec3(0.05, 0.048, 0.046) * smoothstep(0.5, 0.9, sm) * (1.0 - depth);
  // keep the profile's middle readable
  c *= 1.0 - 0.45 * exp(-(p.x * p.x * 3.5 + (p.y + 0.05) * (p.y + 0.05) * 7.0));
  return -log(max(1.0 - c * 0.93, 0.03)) / 1.6;
}

/* 10 · ANINO — the crew logo itself rising out of the black: its light is its depth,
   the smoke keeps drifting, the red eye and the slash burn, a red glow breathes behind */
vec3 anino(vec2 p, vec3 acc, vec2 S){
  float t = uTime; vec2 m = uMouse;
  vec3 bg = vec3(0.012, 0.007, 0.008) + acc * 0.05 * smoothstep(0.7, -0.6, p.y);
  bg += acc * (0.16 * exp(-length((p - vec2(0.0, 0.12)) * vec2(0.8, 1.0)) * 2.6) + 0.04 * exp(-length(p) * 0.9)) * (0.9 + 0.1 * sin(t * 0.8));
  if (uArtOn < 0.5) return bg;
  float A = uArtPos.w, H = uArtPos.z * (1.0 + 0.015 * sin(t * 0.06));
  vec2 uv0 = panelUV(p, uArtPos.xy, H, A, m, 1.0);
  float inside = smoothstep(0.0, 0.05, uv0.x) * smoothstep(1.0, 0.95, uv0.x) * smoothstep(0.0, 0.05, uv0.y) * smoothstep(1.0, 0.95, uv0.y);
  // depth from how lit it is: the wordmark and teeth come forward, the smoke sits back
  float dl = 0.0;
  for (int i = 0; i < 5; i++){ float a = float(i) * 1.2566; dl += lumA(uv0 + vec2(cos(a), sin(a)) * 0.02); }
  float depth = smoothstep(0.03, 0.55, dl / 5.0);
  vec2 uv = uv0;
  // the smoke drifts; the white letters stay crisp
  float l0 = lumA(clamp(uv, 0.0, 1.0));
  float solid = smoothstep(0.62, 0.9, l0);
  vec2 wq = uv * 4.0 + S * 0.1;
  vec2 warp = vec2(fbm3(wq + vec2(t * 0.07, 0.0)), fbm3(wq + vec2(4.3, -t * 0.06))) - 0.5;
  float near = smoothstep(0.2, 0.45, dl / 5.0);                               // letters and teeth nearby: hold still
  uv += warp * 0.022 * (1.0 - solid) * (1.0 - near) * smoothstep(0.45, 0.15, uv.y);
  vec2 cu = clamp(uv, 0.0, 1.0);
  vec3 c = texture2D(uArt, cu).rgb;
  vec3 n4 = (texture2D(uArt, cu + vec2(0.0011, 0.0)).rgb + texture2D(uArt, cu - vec2(0.0011, 0.0)).rgb
           + texture2D(uArt, cu + vec2(0.0, 0.0011)).rgb + texture2D(uArt, cu - vec2(0.0, 0.0011)).rgb) * 0.25;
  c = max(c + (c - n4) * 0.7, 0.0) * inside;                                 // light unsharp mask
  float l = dot(c, vec3(0.3, 0.59, 0.11));
  // red: the eye and the slash glow and pulse, a slow shimmer runs down the slash
  float red = clamp((c.r - max(c.g, c.b)) * 2.0, 0.0, 1.0);
  vec3 rb = vec3(0.0);
  for (int i = 0; i < 6; i++){ float a = float(i) * 1.047; vec3 s6 = texture2D(uArt, clamp(uv + vec2(cos(a), sin(a)) * 0.018, 0.0, 1.0)).rgb; rb += vec3(clamp((s6.r - max(s6.g, s6.b)) * 2.0, 0.0, 1.0)); }
  float pulse = 0.75 + 0.25 * sin(t * 1.4);
  float quote = smoothstep(0.615, 0.635, uv.y) * smoothstep(0.7, 0.68, uv.y);   // the red quote line sits under the profile name
  c *= 1.0 - red * (0.25 + 0.55 * quote);
  red *= 1.0 - quote;
  c += vec3(1.0, 0.08, 0.06) * (rb.x / 6.0) * 0.4 * pulse;
  c += vec3(1.0, 0.25, 0.2) * red * pow(0.5 + 0.5 * sin(uv.y * 38.0 - t * 2.5), 6.0) * 0.35;
  // the grey smoke picks up the red glow behind it; the white wordmark becomes a dark, embossed shadow
  c = mix(c, c * (vec3(0.75) + acc * 0.45), (1.0 - solid) * 0.6);
  float wm = smoothstep(0.6, 0.85, l) * (1.0 - red);
  float ridge = clamp((l0 - lumA(clamp(uv + vec2(0.003, 0.004), 0.0, 1.0))) * 4.0, -1.0, 1.0);
  c = mix(c, vec3(0.16, 0.12, 0.13) + acc * 0.07 + vec3(0.25, 0.2, 0.2) * max(ridge, 0.0), wm * 0.85);
  vec3 col = bg * (1.0 - smoothstep(0.05, 0.6, l) * 0.85) + c * 0.95;
  // embers rising, two depths
  for (int i = 0; i < 2; i++){
    float fi = float(i);
    vec2 g = (p + m * (0.03 + 0.05 * fi)) * (7.0 + fi * 5.0) + vec2(sin(t * 0.2 + fi) * 0.3, -t * (0.1 + 0.07 * fi));
    vec2 id = floor(g), f = fract(g) - 0.5;
    float h = hash(id + fi * 41.0);
    vec2 o = vec2(hash(id + 3.1), hash(id + 5.7)) - 0.5;
    float s = smoothstep(0.065 - fi * 0.02, 0.0, length(f - o * 0.7)) * step(0.86, h);
    col += mix(acc, vec3(1.0, 0.5, 0.3), h) * s * (0.4 + 0.6 * sin(t * 2.0 + h * 40.0)) * (0.55 + fi * 0.35);
  }
  // keep the profile's name and bio readable over the wordmark
  col *= 1.0 - 0.5 * exp(-(p.x * p.x * 3.0 + (p.y + 0.06) * (p.y + 0.06) * 7.0));
  return -log(max(1.0 - col * 0.93, 0.03)) / 1.6;
}

/* 11 · PELIKULA — a dark stage for a member's own video: the video floats on top as a tilted 3D panel
   (CSS, so it also works from file://); here, the haze behind it, a floor of light and drifting dust */
vec3 pelikula(vec2 p, vec3 acc, vec2 S){
  float t = uTime; vec2 m = uMouse;
  vec3 col = vec3(0.008, 0.009, 0.012) + acc * 0.04 * smoothstep(0.7, -0.5, p.y);
  col += acc * 0.14 * exp(-length((p - vec2(0.0, -0.05) + m * 0.03) * vec2(0.7, 1.3)) * 2.4);
  float fl = fbm(vec2(p.x * 2.0 + t * 0.02, p.y * 5.0 - t * 0.01) + S);
  col += acc * 0.08 * smoothstep(0.45, 0.85, fl) * smoothstep(0.0, -0.45, p.y);
  for (int i = 0; i < 2; i++){
    float fi = float(i);
    vec2 g = (p + m * (0.03 + 0.06 * fi)) * (8.0 + fi * 6.0) + vec2(t * 0.02, t * (0.03 + 0.02 * fi));
    vec2 id = floor(g), f = fract(g) - 0.5;
    float h = hash(id + fi * 53.0);
    vec2 o = vec2(hash(id + 3.1), hash(id + 5.7)) - 0.5;
    float s = smoothstep(0.06 - fi * 0.015, 0.0, length(f - o * 0.7)) * step(0.85, h);
    col += mix(acc, vec3(1.0), 0.5) * s * (0.3 + 0.7 * sin(t * 1.5 + h * 40.0)) * 0.5;
  }
  return col;
}

/* 12 · SPADES — the member's wordmark in polished chrome; their own avatar takes the place of the ♠,
   framed by a silver spade; black aces drift and turn at different depths under a casino spotlight */
float dot2(vec2 v){ return dot(v, v); }
float sdSpade(vec2 s){
  // body = an upside-down heart (point on top); a flared stem below
  vec2 q = vec2(abs(s.x), 0.62 - s.y);
  float b = (q.y + q.x > 1.0) ? sqrt(dot2(q - vec2(0.25, 0.75))) - 0.35355
          : sqrt(min(dot2(q - vec2(0.0, 1.0)), dot2(q - 0.5 * max(q.x + q.y, 0.0)))) * sign(q.x - q.y);
  float k = clamp((-0.28 - s.y) / 0.44, 0.0, 1.0);
  float st = max(abs(s.x) - (0.035 + 0.23 * k * k), max(s.y + 0.28, -0.72 - s.y));
  return min(b, st);
}
// polished chrome: a bright sky, a dark horizon, a floor that catches the crew's red
vec3 chrome(float f){
  vec3 top = mix(vec3(1.0, 1.0, 1.03), vec3(0.36, 0.39, 0.46), smoothstep(0.0, 0.5, f));
  vec3 bot = mix(vec3(0.04, 0.04, 0.06), vec3(0.88, 0.86, 0.9), smoothstep(0.52, 1.0, f));
  bot = mix(bot, vec3(0.8, 0.14, 0.18), smoothstep(0.8, 1.05, f) * 0.4);
  return mix(top, bot, smoothstep(0.48, 0.52, f));
}
float spMask(vec2 tu, float keepGlyph){
  float l = lumA(clamp(tu, 0.0, 1.0));
  float k = smoothstep(0.78, 0.3, l);
  float glyph = smoothstep(0.325, 0.34, tu.x) * smoothstep(0.485, 0.47, tu.x);   // the ♠ itself: the avatar takes its place
  float edge = step(0.0, tu.x) * step(tu.x, 1.0) * step(0.0, tu.y) * step(tu.y, 1.0);
  return k * edge * (1.0 - glyph * (1.0 - keepGlyph));
}
vec3 spades(vec2 p, vec3 acc, vec2 S){
  float t = uTime; vec2 m = uMouse;
  float asp = uRes.x / uRes.y, px = 1.0 / uRes.y;
  vec3 RED = vec3(0.85, 0.06, 0.1);
  // the room: near black, a silver spotlight from above, a red ember of light low down
  vec3 col = vec3(0.007, 0.008, 0.011) + RED * 0.035 * smoothstep(0.1, -0.6, p.y);
  float cone = exp(-pow(p.x / (0.16 + (0.55 - p.y) * 0.5), 2.0)) * smoothstep(-0.55, 0.5, p.y);
  col += acc * 0.075 * cone * (0.85 + 0.15 * fbm3(vec2(p.x * 3.0, p.y * 1.5 - t * 0.05) + S));
  // wallpaper of tiny spades far back, catching the light only where the beam reaches
  vec2 g = (p + m * 0.015) * 11.0; g.x += 0.5 * mod(floor(g.y), 2.0);
  float ws = sdSpade((fract(g) - 0.5) * 3.4);
  col += acc * 0.03 * smoothstep(0.06, 0.0, ws) * (0.25 + cone) * smoothstep(0.9, 0.2, length(p * vec2(0.6, 1.0)));
  // floating aces: ray-plane hits, far ones first, each turning on its own axis
  vec3 ro = vec3(m * 0.12, 0.0), rd = normalize(vec3(p, -1.8));
  vec3 L = normalize(vec3(-0.2, 1.0, 0.45));
  float halfW = 0.5 * asp;
  for (int i = 0; i < 8; i++){
    float fi = float(i);
    float h1 = hash(vec2(fi, 3.7)), h2 = hash(vec2(fi, 9.1)), h3 = hash(vec2(fi, 1.3)), h4 = hash(vec2(fi, 6.6));
    float z = 6.4 - fi * 0.55;
    float side = mod(fi, 2.0) < 0.5 ? -1.0 : 1.0;
    float sx = side * halfW * (0.5 + 0.42 * h1);
    float sy = mod(h2 * 1.7 + t * (0.01 + 0.012 * h3), 1.7) - 0.85;
    vec3 C = vec3(sx, sy, -1.8) * (z / 1.8);
    float a = t * (0.18 + 0.25 * h3) * (h4 < 0.5 ? -1.0 : 1.0) + h4 * 6.28, b = 0.45 * sin(t * 0.21 + h1 * 6.28);
    vec3 n = vec3(sin(a) * cos(b), sin(b), cos(a) * cos(b));
    vec3 R = normalize(cross(vec3(0.0, 1.0, 0.0), n)), Uv = cross(n, R);
    float dn = dot(rd, n);
    if (abs(dn) < 0.02) continue;
    float tt = dot(C - ro, n) / dn;
    if (tt < 0.0) continue;
    vec3 P = ro + rd * tt - C;
    vec2 q = vec2(dot(P, R), dot(P, Uv));
    vec2 bx = vec2(0.25, 0.36);
    float aa = 1.6 * tt * px / 1.8 / max(abs(dn), 0.2);
    vec2 dq = abs(q) - bx + 0.035;
    float d = length(max(dq, 0.0)) + min(max(dq.x, dq.y), 0.0) - 0.035;
    float cov = smoothstep(aa, -aa, d);
    if (cov <= 0.0) continue;
    vec3 nf = dn < 0.0 ? n : -n;
    float front = dn < 0.0 ? 1.0 : 0.0;
    vec2 qq = front > 0.5 ? q : vec2(-q.x, q.y);
    vec3 cc;
    if (front > 0.5){
      // the ace: black lacquer, a silver frame, one big spade and two small ones in the corners
      cc = vec3(0.018, 0.018, 0.022);
      float frame = smoothstep(aa, 0.0, abs(d + 0.028) - 0.004);
      float big = sdSpade(qq / 0.12) * 0.12;
      vec2 cq = vec2(abs(qq.x), qq.y * sign(qq.x));
      float small = sdSpade((cq - vec2(0.17, 0.25)) / 0.035) * 0.035;
      float sil = max(smoothstep(aa, -aa, big), max(frame, smoothstep(aa, -aa, small)));
      vec3 silver = chrome(0.5 - qq.y * 1.2 + 0.15 * sin(a)) * 0.9;
      cc = mix(cc, silver, sil);
    } else {
      // the back: crew red with a fine diamond lattice and a silver border
      vec2 lq = qq * 26.0;
      float lat = abs(fract(lq.x + lq.y) - 0.5) + abs(fract(lq.x - lq.y) - 0.5);
      cc = mix(RED * 0.22, RED * 0.5, smoothstep(0.55, 0.75, lat));
      float frame = smoothstep(aa, 0.0, abs(d + 0.025) - 0.006);
      cc = mix(cc, vec3(0.7, 0.72, 0.78), frame);
    }
    float spec = pow(max(dot(reflect(rd, nf), L), 0.0), 24.0);
    cc *= 0.55 + 0.6 * max(dot(nf, L), 0.0);
    cc += vec3(0.9, 0.92, 1.0) * spec * 0.45;
    // depth: far cards sink into the dark; nothing sits right behind the profile's text
    float fog = smoothstep(2.2, 7.0, z);
    cc = mix(cc, col, fog * 0.75);
    cov *= 1.0 - 0.75 * exp(-(p.x * p.x * 5.0 + (p.y + 0.05) * (p.y + 0.05) * 3.0));
    col = mix(col, cc, cov);
  }
  // dust in the beam
  for (int i = 0; i < 2; i++){
    float fi = float(i);
    vec2 gq = (p + m * (0.02 + 0.04 * fi)) * (9.0 + fi * 7.0) + vec2(t * 0.015, -t * (0.02 + 0.015 * fi));
    vec2 id = floor(gq), f = fract(gq) - 0.5;
    float h = hash(id + fi * 31.0);
    vec2 o = vec2(hash(id + 3.1), hash(id + 5.7)) - 0.5;
    float s = smoothstep(0.05, 0.0, length(f - o * 0.7)) * step(0.85, h);
    col += acc * s * (0.4 + 0.6 * sin(t * 1.3 + h * 40.0)) * (0.15 + 0.6 * cone);
  }
  // keep the name and bio readable
  col *= 1.0 - 0.45 * exp(-(p.x * p.x * 3.0 + (p.y + 0.08) * (p.y + 0.08) * 8.0));
  if (uArtOn < 0.5) return col;

  // where the avatar is (JS hands it over every frame: it bobs, and it's a fixed size in pixels)
  // uAva.w: how far the free space reaches either side of the avatar before the profile's cards begin
  vec2 av = uAva.xy; float ar = max(uAva.z, 0.04), D = 2.0 * ar;
  float A = uArtPos.w;
  const float GAPC = 0.411, MIDV = 0.44, SX = 0.86;
  float k = ar / 0.36, fh = 0.605 * SX * k;                  // spade frame scale and half width
  float free = uAva.w > 0.0 ? uAva.w : 0.5 * asp;
  float gapH = 0.8 * fh + 0.012;                              // letters may tuck in where the spade narrows
  float W = min((free - gapH - 0.012) / 0.42, 1.5 * D * A);
  float inl = step(0.2, W);                                   // too narrow for SP ♠ DES around the avatar: the spade alone
  W = max(W, 0.2);
  float H = W / A;
  float g2 = max(gapH / W - 0.13, 0.0);
  vec2 c = vec2(av.x + (0.5 - GAPC) * W, av.y + 0.22 * ar - (0.5 - MIDV) * H);
  vec2 uv = panelUV(p, c, H, A, m, 0.8);
  vec2 tu = vec2(uv.x + (uv.x < GAPC ? g2 : -g2), uv.y);
  float keep = 0.0;
  // bevel from a blurred copy of the letters
  float ex = 0.02 / A, ey = 0.02;
  float mx1 = spMask(tu + vec2(ex, 0.0), keep), mx0 = spMask(tu - vec2(ex, 0.0), keep);
  float my1 = spMask(tu + vec2(0.0, ey), keep), my0 = spMask(tu - vec2(0.0, ey), keep);
  float mk = spMask(tu, keep);
  vec3 nrm = normalize(vec3(-(mx1 - mx0) * 1.4, (my1 - my0) * 1.4, 1.0));
  float lv = (tu.y - 0.204) / 0.476;
  vec3 chr = chrome(lv * 0.95 + 0.03 - nrm.y * 0.35 + nrm.x * 0.08);
  // a slow sheen sweeps across, an edge light from upper left, a few glints blink on the edges
  float sweep = exp(-pow((uv.x + lv * 0.06 - (fract(t * 0.055) * 1.8 - 0.4)) * 9.0, 2.0));
  chr += vec3(1.0) * sweep * 0.55;
  chr += vec3(0.9, 0.95, 1.0) * max(dot(nrm.xy, normalize(vec2(-0.6, 0.8))), 0.0) * 0.6;
  float rim = clamp(length(nrm.xy) * 3.0, 0.0, 1.0);
  vec2 gid = floor(uv * vec2(18.0, 4.0));
  float gh = hash(gid + floor(t * 0.4)), gl = pow(max(sin(t * 2.2 + gh * 30.0), 0.0), 12.0) * step(0.8, gh) * rim;
  chr += vec3(1.0) * gl * 0.8;
  // shadow and glow behind the letters
  float sh = spMask(tu + vec2(-0.006 / A, -0.035), keep);
  float blur = (mx1 + mx0 + my1 + my0) * 0.25;
  col *= 1.0 - 0.6 * sh * inl;
  col += (acc * 0.09 * (0.8 + 0.2 * sin(t * 0.9)) + RED * 0.05) * blur * inl;
  col = mix(col, chr, mk * inl);

  // the spade around the avatar: dark glass inside, a bevelled chrome rim, a thin second line outside
  vec2 s = (p - av + vec2(0.0, 0.035 * k)) / k; s.x /= SX;
  float sd = sdSpade(s) * SX, sa = 1.5 * px / k;
  vec2 se = vec2(0.004, 0.0);
  vec2 sg = normalize(vec2(sdSpade(s + se.xy) - sdSpade(s - se.xy), sdSpade(s + se.yx) - sdSpade(s - se.yx)) + 1e-5);
  float inside = smoothstep(sa, -sa, sd);
  col = mix(col, vec3(0.006, 0.006, 0.009) + acc * 0.05 * smoothstep(-0.7, 0.6, s.y) + RED * 0.06 * smoothstep(0.1, -0.7, s.y), inside * 0.92);
  float RW = 0.075;
  float band = smoothstep(sa, -sa, sd) * smoothstep(-RW - sa, -RW + sa, sd);
  float x = clamp(-sd / RW, 0.0, 1.0);
  vec2 bn = -sg * cos(x * 3.1416);                             // the rim's slope: out on the outer half, in on the inner
  vec3 rc = chrome(0.5 - s.y * 0.38 - bn.y * 0.3 + bn.x * 0.06);
  float run = fract(atan(s.y, s.x) / 6.2832 + t * 0.06);
  rc += vec3(1.0) * pow(max(dot(bn, normalize(vec2(-0.5, 0.85))), 0.0), 2.0) * 0.45;
  rc += vec3(1.0) * smoothstep(0.04, 0.0, abs(run - 0.5)) * 0.5;
  col = mix(col, rc, band);
  col += vec3(0.8, 0.82, 0.9) * smoothstep(sa * 1.2, 0.0, abs(sd - 0.055) - 0.006) * 0.45;
  col += (acc * 0.12 + RED * 0.06 * (0.7 + 0.3 * sin(t * 1.1))) * exp(-max(sd, 0.0) * 9.0) * (1.0 - inside);
  return -log(max(1.0 - clamp(col, 0.0, 1.0) * 0.93, 0.03)) / 1.6;
}

/* 13 · LANGIT — a portrait looking up into light: rays fall from above, where he looks; rose petals drift down
   through them at three depths; the light catches the edges of the face (rim light), a slow light reads across the ink */
vec4 petal(vec2 p, vec2 m, float t, float fl){
  float sc = 8.0 - fl * 1.9;
  vec2 g = (p + m * (0.015 + 0.05 * fl)) * sc + vec2(0.0, t * (0.06 + 0.035 * fl) * sc * 0.5);
  g.x += sin(g.y * 0.6 + t * 0.4 + fl * 2.0) * 0.35;
  vec2 id = floor(g), f = fract(g) - 0.5;
  float h = hash(id + fl * 17.0);
  if (h < 0.78 + fl * 0.06) return vec4(0.0);
  vec2 q = f - (vec2(hash(id + 3.1), hash(id + 5.7)) - 0.5) * 0.45;
  float a = h * 6.28 + t * (0.4 + h) * (hash(id + 9.2) < 0.5 ? -1.0 : 1.0);
  q = mat2(cos(a), -sin(a), sin(a), cos(a)) * q;
  float flip = max(0.22, abs(sin(t * (0.9 + h) + h * 20.0)));          // it turns over as it falls
  q.y /= flip;
  float sz = 0.75 + 0.5 * hash(id + 7.7);
  vec2 e = q / (vec2(0.13, 0.075) * sz);
  e.x += 0.25 * e.y * e.y;                                                // a petal, not an egg: fuller at one end
  float d = length(e);
  float soft = 0.06 + fl * 0.08;                                          // the near ones are out of focus
  float al = smoothstep(1.0, 1.0 - soft - 0.1, d);
  float sh = clamp(0.55 + 0.45 * (q.x / (0.13 * sz)) + 0.3 * (1.0 - flip), 0.0, 1.0);
  vec3 c = mix(vec3(0.28, 0.008, 0.035), vec3(0.95, 0.16, 0.25), sh * sh);
  c += vec3(1.0, 0.6, 0.65) * pow(1.0 - d, 3.0) * 0.25;                  // a soft sheen in the middle
  return vec4(c, al * (0.55 + 0.25 * fl));
}
vec3 langit(vec2 p, vec3 acc, vec2 S){
  float t = uTime; vec2 m = uMouse;
  vec3 col = vec3(0.006, 0.006, 0.009) + vec3(0.035, 0.036, 0.045) * smoothstep(-0.3, 0.7, p.y);
  // the light he looks into: rays from just above the screen, turning slowly
  vec2 Lp = vec2(-0.04, 0.78) + m * vec2(0.1, 0.03);
  vec2 dv = p - Lp; float r = length(dv);
  float ang = atan(dv.x, -dv.y);
  float rays = pow(fbm3(vec2(ang * 8.0 + S.x, t * 0.045)), 2.2) * 1.9 + 0.12;
  float cone = exp(-ang * ang * 2.6), fall = exp(-r * 1.05);
  vec3 LC = vec3(0.93, 0.95, 1.0);
  vec3 beam = LC * rays * cone * fall * 0.3;
  col += beam + LC * 0.25 * exp(-length((p - Lp) * vec2(1.0, 2.2)) * 3.0);   // the source itself, a glow at the top
  // the far petals, behind him
  vec4 pb = petal(p, m, t, 0.0);
  col = mix(col, pb.rgb * (0.35 + rays * cone * 0.5), pb.a * 0.7);
  float l = 0.0;
  if (uArtOn > 0.5){
    float A = uArtPos.w, H = uArtPos.z * (1.0 + 0.015 * sin(t * 0.05));
    vec2 uv0 = panelUV(p, uArtPos.xy, H, A, m, 1.0);
    float inside = smoothstep(0.0, 0.06, uv0.x) * smoothstep(1.0, 0.94, uv0.x) * smoothstep(0.0, 0.05, uv0.y) * smoothstep(1.0, 0.95, uv0.y);
    vec2 cu = clamp(uv0, 0.0, 1.0);
    float l0 = lumA(cu);
    float px = 0.0011, py = 0.0011 * A;
    float n4 = (lumA(cu + vec2(px, 0.0)) + lumA(cu - vec2(px, 0.0)) + lumA(cu + vec2(0.0, py)) + lumA(cu - vec2(0.0, py))) * 0.25;
    l = max(l0 + (l0 - n4) * 0.8, 0.0) * inside;                          // a light unsharp mask
    // rim light: where the picture's light falls off toward the source, the edge catches it
    float ex = 0.006, ey = 0.006 * A;
    vec2 nrm = vec2(lumA(cu + vec2(ex, 0.0)) - lumA(cu - vec2(ex, 0.0)), lumA(cu - vec2(0.0, ey)) - lumA(cu + vec2(0.0, ey)));
    float rim = clamp(dot(-nrm, normalize(Lp - p)) * 3.0, 0.0, 0.6) * smoothstep(0.03, 0.15, l0) * (1.0 - smoothstep(0.3, 0.6, l0)) * inside;
    vec3 c = vec3(0.95, 0.95, 0.98) * pow(l, 1.15) * (0.86 + 0.06 * sin(t * 0.5));
    c += LC * rim * 0.35;
    // a slow band of light reads across the tattoos
    float sw = exp(-pow((cu.x - (fract(t * 0.04) * 1.6 - 0.3) + (cu.y - 0.8) * 0.5) * 8.0, 2.0)) * smoothstep(0.55, 0.72, cu.y);
    c += vec3(1.0, 0.82, 0.86) * sw * smoothstep(0.06, 0.35, l) * 0.55;
    // the earring
    c += vec3(1.0) * smoothstep(0.6, 0.95, l) * pow(max(sin(t * 1.7), 0.0), 20.0) * step(0.54, cu.x) * step(cu.x, 0.58) * step(0.44, cu.y) * step(cu.y, 0.5) * 1.5;
    col = col * (1.0 - smoothstep(0.02, 0.35, l) * 0.92) + c;
    col += beam * 0.3 * (1.0 - smoothstep(0.1, 0.6, l));                  // the light hangs in front of the dark, not the face
  }
  // the middle petals, then dust in the light, then the near ones
  vec4 pm = petal(p, m, t, 1.0);
  col = mix(col, pm.rgb * (0.5 + rays * cone * 0.6), pm.a * 0.85);
  for (int i = 0; i < 2; i++){
    float fi = float(i);
    vec2 g = (p + m * (0.02 + 0.05 * fi)) * (10.0 + fi * 6.0) + vec2(t * 0.02, -t * (0.015 + 0.01 * fi));
    vec2 id = floor(g), f = fract(g) - 0.5;
    float h = hash(id + fi * 31.0);
    vec2 o = vec2(hash(id + 3.1), hash(id + 5.7)) - 0.5;
    float s = smoothstep(0.055 - fi * 0.015, 0.0, length(f - o * 0.7)) * step(0.8, h);
    col += LC * s * (0.08 + 2.2 * rays * cone * fall) * (0.5 + 0.5 * sin(t * 1.3 + h * 30.0));
  }
  vec4 pf = petal(p, m, t, 2.0);
  col = mix(col, pf.rgb * (0.6 + rays * cone * 0.5), pf.a * 0.8);
  // keep the profile's middle readable
  col *= 1.0 - 0.45 * exp(-(p.x * p.x * 3.5 + (p.y + 0.05) * (p.y + 0.05) * 7.0));
  return -log(max(1.0 - clamp(col, 0.0, 1.0) * 0.93, 0.03)) / 1.6;
}

/* 14 · SILWETA — silhouettes against a lit window: the window glows hot pink to red with fog moving inside it,
   the figures stay pure black with light bleeding round their edges, and beams of light come out between them toward you */
vec3 silweta(vec2 p, vec3 acc, vec2 S){
  float t = uTime; vec2 m = uMouse;
  vec3 col = vec3(0.008, 0.004, 0.006) + acc * 0.03 * smoothstep(0.6, -0.6, p.y);
  if (uArtOn < 0.5) return col;
  float A = uArtPos.w, H = uArtPos.z * (1.0 + 0.012 * sin(t * 0.07));
  vec2 uv0 = panelUV(p, uArtPos.xy, H, A, m, 1.0);
  float inside = smoothstep(0.0, 0.04, uv0.x) * smoothstep(1.0, 0.96, uv0.x) * smoothstep(0.0, 0.04, uv0.y) * smoothstep(1.0, 0.96, uv0.y);
  vec2 cu = clamp(uv0, 0.0, 1.0);
  float L = lumA(cu);
  float win = smoothstep(0.25, 0.6, L) * inside;                         // the lit glass
  // the window's light: fog drifting behind the glass, a slow breath, a rare neon flicker
  float fog = fbm3(cu * vec2(3.0, 5.0) + vec2(t * 0.035, sin(t * 0.05) * 0.3) + S);
  float fog2 = fbm3(cu * vec2(7.0, 4.0) - vec2(t * 0.06, 0.0));
  float flick = 1.0 - 0.18 * step(0.985, hash(vec2(floor(t * 9.0), 1.7)));
  float glow = L * (0.7 + 0.45 * fog + 0.15 * fog2) * (0.92 + 0.08 * sin(t * 0.7)) * flick;
  vec3 hot = mix(acc, vec3(1.0), 0.62), pink = acc, deep = acc * 0.36;   // every colour comes from the accent, so it can be any hue
  float sx = smoothstep(0.0, 1.0, cu.x);                                  // light cools from left to right along the glass
  vec3 wc = mix(deep, pink, smoothstep(0.15, 0.6, glow));
  wc = mix(wc, hot, smoothstep(0.7, 1.05, glow) * (1.0 - 0.5 * sx));
  vec3 c = wc * glow * win;
  // light bleeding round the figures' edges (a blurred copy of the glass)
  float bl = 0.0;
  for (int i = 0; i < 8; i++){ float a = float(i) * 0.785 + 0.3; bl += smoothstep(0.25, 0.6, lumA(clamp(cu + vec2(cos(a) / A, sin(a)) * 0.022, 0.0, 1.0))); }
  bl = bl / 8.0 * inside;
  c += pink * bl * 0.22 * (1.0 - win);
  // beams: the glass smeared out from its brightest point toward the viewer, so light pours out between the figures
  vec2 Cn = vec2(0.42, 0.42) + m * vec2(0.04, -0.03);
  float rays = 0.0, wgt = 1.0;
  for (int i = 1; i <= 14; i++){
    vec2 su = mix(cu, Cn, float(i) / 14.0 * 0.55);
    rays += smoothstep(0.35, 0.75, lumA(su)) * wgt; wgt *= 0.9;
  }
  rays = rays / 7.0 * inside * (0.8 + 0.4 * fbm3(vec2(atan(cu.y - Cn.y, cu.x - Cn.x) * 4.0, t * 0.08)));
  c += pink * rays * 0.12 * (1.0 - win * 0.6);
  // the black around the window is the room: a little haze catches the light
  float hz = fbm(p * 2.0 + vec2(t * 0.02, -t * 0.012) + S);
  col += pink * 0.05 * smoothstep(0.45, 0.85, hz);
  col = col * (1.0 - win) + c;
  // dust in the beams
  for (int i = 0; i < 2; i++){
    float fi = float(i);
    vec2 g = (p + m * (0.02 + 0.05 * fi)) * (10.0 + fi * 6.0) + vec2(t * 0.025, -t * (0.012 + 0.01 * fi));
    vec2 id = floor(g), f = fract(g) - 0.5;
    float h = hash(id + fi * 23.0);
    vec2 o = vec2(hash(id + 3.1), hash(id + 5.7)) - 0.5;
    float s = smoothstep(0.05 - fi * 0.012, 0.0, length(f - o * 0.7)) * step(0.8, h);
    col += hot * s * (0.05 + 1.6 * rays + 0.6 * bl) * (0.5 + 0.5 * sin(t * 1.2 + h * 30.0));
  }
  col *= 1.0 - 0.45 * exp(-(p.x * p.x * 3.5 + (p.y + 0.05) * (p.y + 0.05) * 7.0));
  return -log(max(1.0 - clamp(col, 0.0, 1.0) * 0.93, 0.03)) / 1.6;
}

/* 15 · ANGHEL — an angel drawing on black marble: light falls from above onto it, the crown and the dripping swoosh
   burn blood red to a heartbeat, drops of blood gather and fall from the drips, the halo glows,
   white feathers drift down through the light, some behind the picture and some in front */
vec4 feather(vec2 p, vec2 m, float t, float fl){
  float sc = 6.5 - fl * 1.6;
  vec2 g = (p + m * (0.015 + 0.05 * fl)) * sc + vec2(0.0, t * (0.035 + 0.02 * fl) * sc * 0.5);
  g.x += sin(g.y * 0.5 + t * 0.3 + fl * 2.0) * 0.4;
  vec2 id = floor(g), f = fract(g) - 0.5;
  float h = hash(id + fl * 23.0 + 4.0);
  if (h < 0.86 + fl * 0.04) return vec4(0.0);
  vec2 q = f - (vec2(hash(id + 3.1), hash(id + 5.7)) - 0.5) * 0.4;
  float a = 0.6 * sin(t * (0.5 + h * 0.4) + h * 30.0) + (h - 0.93) * 9.0;     // it rocks side to side as it falls
  q = mat2(cos(a), -sin(a), sin(a), cos(a)) * q;
  q /= 0.8 + 0.5 * hash(id + 7.7);
  // long and narrow, fuller toward the tip, a quill down the middle and a bare stem below
  float y = q.y / 0.2;
  float wdt = 0.055 * sqrt(max(1.0 - y * y, 0.0)) * (1.0 + 0.35 * y);
  float side = q.x / max(wdt, 0.001);
  float soft = 0.2 + fl * 0.3;                                               // the near ones are out of focus
  float al = smoothstep(1.0, 1.0 - soft, abs(side)) * smoothstep(1.0, 0.85, abs(y));
  al *= mix(0.72 + 0.28 * sin((q.y + abs(q.x) * 0.9) * 260.0), 1.0, fl * 0.5);   // the barbs
  float stem = smoothstep(0.006, 0.0, abs(q.x)) * step(y, -0.95) * step(-1.3, y);
  al = max(al, stem * 0.7);
  vec3 c = vec3(0.88, 0.88, 0.92) * (0.72 + 0.28 * clamp(side, -1.0, 1.0)) + smoothstep(0.1, 0.0, abs(side)) * 0.25;
  return vec4(c, al * (0.45 + 0.25 * fl));
}
// one drop of blood: it swells at the tip of a drip, lets go, stretches as it falls and fades
float drop(vec2 cu, float A, vec2 tip, float h, float t){
  float ph = fract(t * (0.11 + 0.05 * h) + h * 7.0);
  float swell = smoothstep(0.0, 0.5, ph);
  float f = max(ph - 0.5, 0.0) / 0.5;
  vec2 q = (cu - vec2(tip.x, tip.y + 0.003 + 0.004 * swell + f * f * 0.11)) * vec2(A, 1.0);
  float r = 0.0055 * (0.45 + 0.55 * swell);
  q.y /= 1.0 + f * 1.6;
  q.x *= 1.0 + max(-q.y, 0.0) / r * 0.7;                                      // pointed on top: a teardrop
  return smoothstep(r, r * 0.55, length(q)) * (1.0 - smoothstep(0.7, 1.0, ph));
}
vec3 anghel(vec2 p, vec3 acc, vec2 S){
  float t = uTime; vec2 m = uMouse;
  vec3 col = vec3(0.01, 0.008, 0.009) + acc * 0.03 * smoothstep(0.7, -0.6, p.y);
  // the light from above, falling from just over the crown, its rays turning slowly
  vec2 Lp = vec2(uArtPos.x, 0.66) + m * vec2(0.08, 0.03);
  vec2 dv = p - Lp; float r = length(dv);
  float ang = atan(dv.x, -dv.y);
  float rays = pow(fbm3(vec2(ang * 7.0 + S.x, t * 0.04)), 2.2) * 1.8 + 0.1;
  float cone = exp(-ang * ang * 3.0), fall = exp(-r * 1.1);
  vec3 LC = vec3(1.0, 0.96, 0.92);
  vec3 beam = LC * rays * cone * fall * 0.22;
  col += beam + LC * 0.16 * exp(-length((p - Lp) * vec2(1.0, 2.4)) * 3.2);
  // the far feathers, behind the picture
  vec4 fb = feather(p, m, t, 0.0);
  col = mix(col, fb.rgb * (0.3 + rays * cone * 0.4), fb.a * 0.6);
  if (uArtOn > 0.5){
    float A = uArtPos.w, H = uArtPos.z * (1.0 + 0.012 * sin(t * 0.06));
    vec2 uv0 = panelUV(p, uArtPos.xy, H, A, m, 1.0);
    float inside = smoothstep(0.0, 0.12, uv0.x) * smoothstep(1.0, 0.88, uv0.x) * smoothstep(0.0, 0.03, uv0.y) * smoothstep(1.0, 0.93, uv0.y);
    vec2 cu = clamp(uv0, 0.0, 1.0);
    vec3 c = texture2D(uArt, cu).rgb;
    float px = 0.0012, py = px * A;
    vec3 n4 = (texture2D(uArt, cu + vec2(px, 0.0)).rgb + texture2D(uArt, cu - vec2(px, 0.0)).rgb
             + texture2D(uArt, cu + vec2(0.0, py)).rgb + texture2D(uArt, cu - vec2(0.0, py)).rgb) * 0.25;
    c = max(c + (c - n4) * 0.6, 0.0);                                         // a light unsharp mask
    float l = dot(c, vec3(0.3, 0.59, 0.11));
    float red = clamp((c.r - max(c.g, c.b)) * 2.2, 0.0, 1.0);
    float white = smoothstep(0.55, 0.9, l) * (1.0 - red);
    // a heartbeat: two quick beats, then rest
    float hb = fract(t * 0.75);
    float beat = exp(-hb * 10.0) + 0.65 * exp(-max(hb - 0.2, 0.0) * 10.0) * step(0.2, hb);
    // the red swells with each beat and bleeds its light onto the marble around it
    float rb = 0.0;
    for (int i = 0; i < 8; i++){
      float a = float(i) * 0.785 + 0.2;
      vec3 s8 = texture2D(uArt, clamp(cu + vec2(cos(a) / A, sin(a)) * 0.014, 0.0, 1.0)).rgb;
      rb += clamp((s8.r - max(s8.g, s8.b)) * 2.2, 0.0, 1.0);
    }
    rb /= 8.0;
    c *= 1.0 + red * (0.1 + 0.4 * beat);
    c += vec3(1.0, 0.08, 0.1) * rb * (1.0 - red) * (0.22 + 0.4 * beat);
    // a wet sheen sliding down the red
    c += vec3(1.0, 0.5, 0.5) * red * pow(0.5 + 0.5 * sin(cu.y * 55.0 - t * 2.0), 12.0) * 0.22;
    // the halo glows like it is holy
    vec2 hq = (cu - vec2(0.542, 0.135)) / vec2(0.106, 0.011);
    c += vec3(1.0, 0.78, 0.72) * exp(-abs(length(hq) - 1.0) * 2.5) * (0.12 + 0.06 * sin(t * 1.3)) * smoothstep(0.3, 0.12, abs(cu.y - 0.135));
    // the light sweeps slowly across the drawing; its whites catch the light from above
    float sw = exp(-pow((cu.x - (fract(t * 0.05) * 1.8 - 0.4) + (cu.y - 0.55) * 0.6) * 7.0, 2.0));
    c += vec3(1.0, 0.95, 0.9) * sw * white * 0.16;
    c += LC * white * rays * cone * 0.1;
    // blood dropping off the swoosh
    float dr = drop(cu, A, vec2(0.325, 0.313), 0.11, t) + drop(cu, A, vec2(0.421, 0.290), 0.53, t)
             + drop(cu, A, vec2(0.496, 0.239), 0.27, t) + drop(cu, A, vec2(0.605, 0.249), 0.81, t)
             + drop(cu, A, vec2(0.694, 0.180), 0.64, t) + drop(cu, A, vec2(0.792, 0.166), 0.38, t);
    dr = min(dr, 1.0);
    c = mix(c, vec3(0.62, 0.02, 0.05) * (1.0 + 0.4 * beat), dr);
    col = mix(col, c, inside);
    col += beam * 0.35 * (1.0 - white) * inside;                               // the light hangs in front of the dark marble
  }
  // the middle feathers, dust turning in the light, then the near feathers
  vec4 fm = feather(p, m, t, 1.0);
  col = mix(col, fm.rgb * (0.45 + rays * cone * 0.5), fm.a * 0.8);
  for (int i = 0; i < 2; i++){
    float fi = float(i);
    vec2 g = (p + m * (0.02 + 0.05 * fi)) * (10.0 + fi * 6.0) + vec2(t * 0.02, -t * (0.015 + 0.01 * fi));
    vec2 id = floor(g), f = fract(g) - 0.5;
    float h = hash(id + fi * 37.0);
    vec2 o = vec2(hash(id + 3.1), hash(id + 5.7)) - 0.5;
    float s = smoothstep(0.055 - fi * 0.015, 0.0, length(f - o * 0.7)) * step(0.8, h);
    col += mix(LC, vec3(1.0, 0.3, 0.3), step(0.95, h)) * s * (0.08 + 2.0 * rays * cone * fall) * (0.5 + 0.5 * sin(t * 1.3 + h * 30.0));
  }
  vec4 ff = feather(p, m, t, 2.0);
  col = mix(col, ff.rgb * (0.55 + rays * cone * 0.4), ff.a * 0.75);
  // keep the profile's middle readable
  col *= 1.0 - 0.45 * exp(-(p.x * p.x * 3.5 + (p.y + 0.05) * (p.y + 0.05) * 7.0));
  return -log(max(1.0 - clamp(col, 0.0, 1.0) * 0.93, 0.03)) / 1.6;
}

/* 16 · TINTA — an ink drawing cut free of its paper: where the paper was, a sun glows behind her, white at the top, the accent in the middle,
   violet below, ringed in white and wrapped in ink smoke; her loose strands sway in front of it, her lips take the accent,
   white petals drift by, and the member's logo hangs lit beside the name.
   The art is packed by channel: red = the drawing, green = where the paper was, blue = the logo */
vec3 tinta(vec2 p, vec3 acc, vec2 S){
  float t = uTime; vec2 m = uMouse;
  if (uArtOn < 0.5) return vec3(0.01, 0.007, 0.009) + acc * 0.04 * smoothstep(0.7, -0.6, p.y);
  float A = uArtPos.w, sa = uRes.x / uRes.y, wide = step(1.25, sa);
  float H = max(1.0, sa / A) * 1.08 * (1.0 + 0.012 * sin(t * 0.06));
  vec2 uv = panelUV(p, vec2(mix(-0.17 * A * H, 0.0, wide), 0.0), H, A, m, 1.0);
  // the loose strands on her left sway, more toward the tips
  float loose = smoothstep(0.565, 0.49, uv.x) * smoothstep(0.0, 0.9, uv.y);
  uv.x += loose * (0.006 * sin(t * 0.8 + uv.y * 5.0) + 0.003 * sin(t * 1.7 + uv.y * 11.0));
  vec2 cu = clamp(uv, 0.0, 1.0);
  vec3 s = texture2D(uArt, cu).rgb;
  float px = 0.0009, py = px * A;
  float n4 = (texture2D(uArt, cu + vec2(px, 0.0)).r + texture2D(uArt, cu - vec2(px, 0.0)).r
            + texture2D(uArt, cu + vec2(0.0, py)).r + texture2D(uArt, cu - vec2(0.0, py)).r) * 0.25;
  float L = clamp(s.r + (s.r - n4) * 0.7, 0.0, 1.0);                          // a light unsharp mask keeps the pen lines crisp
  float paper = smoothstep(0.1, 0.9, s.g);

  vec3 vio = vec3(acc.r * 0.42, acc.g * 0.45, min(max(acc.b, acc.r) * 1.0, 1.0));   // the accent's violet side
  vec3 pale = mix(acc, vec3(1.0), 0.72);

  // behind her: the sun, far away, so it moves less than she does
  vec2 sp = p - vec2(mix(0.0, -0.05, wide), 0.07) + m * 0.035;
  float sr = 0.36, d = length(sp);
  float smoke = fbm(p * vec2(2.0, 3.0) + vec2(t * 0.03, -t * 0.02) + S);
  float smoke2 = fbm(p * 3.2 + vec2(smoke * 1.6 - t * 0.025, smoke * 1.2 + t * 0.015) + S * 1.3);
  float disc = smoothstep(sr + 0.004, sr - 0.004, d + (smoke2 - 0.5) * 0.02);
  vec3 bg = vec3(0.016, 0.008, 0.026) + vio * 0.16 * smoothstep(0.35, 0.8, smoke) + acc * 0.05 * smoothstep(0.5, 0.8, smoke2);
  bg += mix(vio, acc, smoothstep(-0.3, 0.4, sp.y)) * 0.42 * exp(-max(d - sr, 0.0) * 5.0) * (0.9 + 0.1 * sin(t * 0.7));
  vec3 sun = mix(vio * 0.6, acc * 0.88, smoothstep(-0.3, 0.1, sp.y));
  sun = mix(sun, pale * 0.95, smoothstep(0.08, 0.37, sp.y + (smoke - 0.5) * 0.12));
  bg = mix(bg, sun, disc);
  // white light on its rim, and two thin rings turning around it, each open on one side
  bg += vec3(1.0, 0.94, 0.99) * exp(-abs(d - sr) * 130.0) * (0.35 + 0.4 * smoothstep(-0.2, 0.36, sp.y));
  float an = atan(sp.y, sp.x);
  bg += vec3(1.0, 0.92, 0.99) * smoothstep(0.0022, 0.0006, abs(d - sr - 0.035)) * smoothstep(-0.3, 0.7, sin(an + t * 0.12)) * 0.65;
  bg += pale * smoothstep(0.0018, 0.0005, abs(d - sr - 0.062)) * smoothstep(0.0, 0.8, sin(an * 2.0 - t * 0.09)) * 0.4;
  // white petals, the far ones behind her
  vec4 pb = petal(p, m, t, 0.0);
  bg = mix(bg, mix(acc, vec3(1.0), 0.35 + 0.65 * pb.r) * 0.85, pb.a * 0.8);
  bg *= 1.0 - 0.8 * smoothstep(0.46, 0.72, smoke2) * smoothstep(0.35, -0.3, p.y);   // ink smoke rolling across it, heavier low down

  // her: silver skin, warmed by the sun on the side that faces it
  float side = smoothstep(0.72, 0.55, cu.x);
  vec3 her = mix(vec3(0.004, 0.003, 0.005), mix(vec3(0.95, 0.94, 0.99), mix(vec3(1.0), acc, 0.3), side * 0.7), pow(L, 1.2));
  her = mix(her, her * mix(vec3(1.0), vio, 0.45), smoothstep(0.55, 1.0, cu.y));   // violet shade under the chin
  her *= 0.95 - 0.2 * smoothstep(0.65, 1.0, cu.y);
  // her lips
  float lip = smoothstep(1.0, 0.8, length((cu - vec2(0.624, 0.47)) / vec2(0.062, 0.115))) * (1.0 - smoothstep(0.55, 0.8, s.r));
  her = mix(her, acc * (0.22 + 1.15 * s.r) + vec3(1.0, 0.9, 0.97) * smoothstep(0.45, 0.75, s.r) * (0.25 + 0.15 * sin(t * 1.1)), lip);
  // the sun wraps round the edge of the black hair
  float gl = 0.0;
  for (int i = 0; i < 8; i++){ float a = float(i) * 0.785 + 0.2; gl += texture2D(uArt, clamp(cu + vec2(cos(a) / A, sin(a)) * 0.016, 0.0, 1.0)).g; }
  gl /= 8.0;
  her += mix(vio, pale, smoothstep(0.6, 0.0, cu.y)) * gl * (1.0 - paper) * 0.5;
  // a slow sheen travels down the hair
  float hair = (1.0 - smoothstep(0.05, 0.3, s.r)) * (1.0 - paper);
  float strand = pow(noise(vec2(cu.x * 170.0 + cu.y * 45.0, cu.y * 3.0)), 3.0);
  float sweep = exp(-pow((cu.y - fract(t * 0.05) * 1.8 + 0.4 + (cu.x - 0.7) * 0.4) * 5.0, 2.0));
  her += mix(vio, vec3(1.0), 0.3) * hair * strand * (0.1 + 0.4 * sweep);
  // a catch of light in her eye
  her += vec3(1.0) * exp(-length((cu - vec2(0.797, 0.232)) * vec2(A, 1.0)) * 170.0) * (0.45 + 0.35 * sin(t * 1.5));
  vec3 col = mix(her, bg, paper);

  // the logo, lifted off the paper: floats nearer than the sun, lit from inside
  if (wide > 0.5){
    vec2 lq = p - vec2(-0.142 * sa, 0.03 + 0.006 * sin(t * 0.9)) + m * 0.02;
    vec2 lu = vec2(0.3085, 0.505) + vec2(lq.x / A, -lq.y) / 0.72;
    float box = step(0.236, lu.x) * step(lu.x, 0.384) * step(0.322, lu.y) * step(lu.y, 0.678);
    float lg = texture2D(uArt, lu).b * box, halo = 0.0;
    for (int i = 0; i < 8; i++){
      float a = float(i) * 0.785;
      vec2 hu = lu + vec2(cos(a) / A, sin(a)) * 0.018;
      halo += texture2D(uArt, hu).b * step(0.236, hu.x) * step(hu.x, 0.384) * step(0.322, hu.y) * step(hu.y, 0.678);
    }
    float shine = exp(-pow((lu.x + lu.y * 0.4 - fract(t * 0.12) * 1.4) * 14.0, 2.0));
    col += acc * halo / 8.0 * 0.45;
    col = mix(col, vec3(1.0) + shine * 0.2, smoothstep(0.35, 0.65, lg) * paper);
  }

  // petals in front of her, then flecks: white sparks over the sun, pink and white ones out in the dark
  vec4 pf = petal(p, m, t, 1.0);
  col = mix(col, mix(acc, vec3(1.0), 0.3 + 0.7 * pf.r) * 0.85, pf.a * 0.7);
  for (int i = 0; i < 2; i++){
    float fi = float(i);
    vec2 g = (p + m * (0.03 + 0.05 * fi)) * (8.0 + fi * 5.0) + vec2(sin(t * 0.2 + fi) * 0.4 - t * 0.04, -t * (0.07 + 0.05 * fi));
    vec2 id = floor(g), f = fract(g) - 0.5;
    float h = hash(id + fi * 43.0);
    vec2 o = vec2(hash(id + 3.1), hash(id + 5.7)) - 0.5;
    float k = smoothstep(0.07 - fi * 0.02, 0.0, length(f - o * 0.7)) * step(0.83, h);
    col += mix(acc, vec3(1.0), smoothstep(0.86, 0.96, h)) * k * (0.5 + 0.5 * sin(t * 1.8 + h * 40.0)) * 0.8;
  }
  // keep the profile's middle readable (on a phone she is right behind the text)
  col *= 1.0 - 0.5 * exp(-(p.x * p.x * 4.0 + (p.y + 0.07) * (p.y + 0.07) * 8.0));
  col *= mix(0.6, 1.0, wide);
  return -log(max(1.0 - clamp(col, 0.0, 1.0) * 0.93, 0.03)) / 1.6;
}

/* 17 · SUMPA — a cursed face in the dark: the marks on his skin smoulder and flare as heat runs along them, his eye burns,
   thin slashes cut the air (and the picture) every few seconds, and a fire is always cooking at the bottom */
vec3 sumpa(vec2 p, vec3 acc, vec2 S){
  float t = uTime; vec2 m = uMouse;
  vec3 hot = mix(acc, vec3(1.0, 0.72, 0.3), 0.6);
  // the slashes: three quick cuts, then quiet
  float beat = t / 7.0 + S.x * 0.1, id0 = floor(beat), ph = fract(beat) * 7.0;
  float cut = 0.0, glowCut = 0.0; vec2 shift = vec2(0.0);
  for (int i = 0; i < 3; i++){
    float fi = float(i), r1 = hash(vec2(id0, fi + 1.0)), r2 = hash(vec2(id0 + 7.0, fi + 3.0));
    float age = ph - 0.4 - fi * 0.16;
    float a = (r1 < 0.5 ? 1.0 : -1.0) * (0.35 + 0.6 * r2);
    vec2 dir = vec2(cos(a), sin(a)), nn = vec2(-dir.y, dir.x);
    vec2 o = p - vec2((r2 - 0.4) * 0.9, (r1 - 0.5) * 0.5);
    float al = dot(o, dir), d = dot(o, nn);
    float on = step(0.0, age) * exp(-max(age, 0.0) * 4.5);
    float reach = smoothstep(0.0, 0.1, age + 0.1 - (al + 0.9) * 0.05) * smoothstep(0.95, 0.3, abs(al));   // it travels along its length
    float wd = 0.0022 * (1.0 - smoothstep(0.0, 0.9, abs(al))) + 0.0002;
    cut += smoothstep(wd, wd * 0.2, abs(d)) * on * reach;
    glowCut += exp(-abs(d) * 45.0) * on * reach;
    shift += dir * (d > 0.0 ? 1.0 : -1.0) * 0.009 * on * reach;              // the two halves slip apart, then close
  }

  // smoke in the dark, lit from below
  float sm = fbm(p * vec2(1.8, 1.4) + vec2(t * 0.02, -t * 0.06) + S);
  vec3 col = vec3(0.008, 0.006, 0.007) + acc * 0.09 * smoothstep(0.4, 0.85, sm) * smoothstep(0.6, -0.5, p.y);

  if (uArtOn > 0.5){
    float A = uArtPos.w, H = uArtPos.z * (1.0 + 0.014 * sin(t * 0.06));
    vec2 uv = panelUV(p + shift, uArtPos.xy, H, A, m, 1.0);
    // heat haze, stronger low down
    uv.x += (noise(vec2(uv.y * 26.0 + t * 1.6, uv.x * 5.0)) - 0.5) * 0.005 * smoothstep(0.45, 1.0, uv.y);
    float inside = smoothstep(0.0, 0.06, uv.x) * smoothstep(1.0, 0.86, uv.x) * step(0.0, uv.y) * smoothstep(1.0, 0.93, uv.y);
    vec2 cu = clamp(uv, 0.0, 1.0);
    float px = 0.0012, py = px * A;
    float l0 = lumA(cu);
    float n4 = (lumA(cu + vec2(px, 0.0)) + lumA(cu - vec2(px, 0.0)) + lumA(cu + vec2(0.0, py)) + lumA(cu - vec2(0.0, py))) * 0.25;
    float l = max(l0 + (l0 - n4) * 0.6 - 0.02, 0.0) * inside;
    // hair stays silver; everything bright below it is a mark
    float hairZ = smoothstep(0.36, 0.31, cu.y) * smoothstep(0.69, 0.64, cu.x);
    float skinZ = (1.0 - hairZ) * smoothstep(0.32, 0.36, cu.x + step(0.5, cu.y) * 0.1);
    float mark = smoothstep(0.3, 0.46, l0) * skinZ * inside;
    vec3 c = vec3(0.95, 0.93, 0.97) * pow(l, 0.95) * 1.45;
    c += acc * l * 0.5 * smoothstep(0.35, 1.0, cu.y);                         // firelight on him from below
    // heat running along the marks
    float run = fbm3(cu * vec2(7.0, 10.0) + vec2(0.0, t * 0.45) + S);
    float burn = smoothstep(0.32, 0.68, run) * (0.8 + 0.2 * sin(t * 1.3)) + glowCut * 0.4;
    c = mix(c, mix(acc * 0.75, hot * 1.15, clamp(burn, 0.0, 1.0)), mark * 0.88);
    float hl = 0.0;
    for (int i = 0; i < 10; i++){
      float a = float(i) * 0.628, rr = (i / 2 * 2 == i) ? 0.014 : 0.03;
      vec2 hu = clamp(cu + vec2(cos(a) / A, sin(a)) * rr, 0.0, 1.0);
      hl += smoothstep(0.3, 0.46, lumA(hu));
    }
    c += acc * hl / 10.0 * skinZ * inside * (1.0 - mark) * (0.22 + 0.4 * burn);
    // his eye: a slow ember that flares now and then
    vec2 eq = (cu - vec2(0.557, 0.455)) * vec2(A, 1.0);
    float er = length(eq), flare = 0.55 + 0.25 * sin(t * 0.9) + 0.6 * pow(max(sin(t * 0.45 + 1.0), 0.0), 12.0);
    c += acc * smoothstep(0.03, 0.012, er) * (0.25 + l * 5.0) * flare * inside;
    c += acc * exp(-er * 26.0) * 0.4 * flare * inside;
    c += vec3(1.0, 0.8, 0.6) * exp(-er * 330.0) * flare * inside;
    col = col * (1.0 - smoothstep(0.03, 0.3, l) * 0.9) + c;
  }

  // the fire, cooking along the bottom
  float hgt = p.y + 0.5;
  vec2 fq = vec2(p.x * 3.2 + m.x * 0.1, p.y * 2.0 - t * 0.55);
  float fw = fbm3(fq * 1.3 + S);
  float fl = fbm(fq + vec2(fw * 0.9 - 0.45, -t * 0.25));
  float fire = clamp(fl * 1.5 - 0.32 - hgt * 2.6, 0.0, 1.0);
  col += (acc * 0.9 * smoothstep(0.0, 0.35, fire) + hot * 0.7 * smoothstep(0.22, 0.7, fire)) * 0.75;
  col += acc * 0.13 * exp(-hgt * 4.0) * (0.85 + 0.15 * sin(t * 5.0) * noise(vec2(t * 3.0, 1.0)));

  // sparks flying up from it
  for (int i = 0; i < 3; i++){
    float fi = float(i);
    vec2 g = (p + m * (0.02 + 0.05 * fi)) * (7.0 + fi * 4.0) + vec2(sin(t * 0.5 + fi * 2.0 + p.y * 3.0) * 0.35, -t * (0.35 + 0.18 * fi));
    vec2 id = floor(g), f = fract(g) - 0.5;
    float h = hash(id + fi * 47.0);
    vec2 o = vec2(hash(id + 3.1), hash(id + 5.7)) - 0.5;
    float s = smoothstep(0.06 - fi * 0.012, 0.0, length((f - o * 0.7) * vec2(1.0, 0.6))) * step(0.84, h);
    col += mix(acc, hot, h * h) * s * (0.5 + 0.5 * sin(t * 4.0 + h * 40.0)) * smoothstep(0.55, -0.45, p.y);
  }
  // keep the profile's middle readable; the cuts go over everything
  col *= 1.0 - 0.45 * exp(-(p.x * p.x * 5.0 + (p.y + 0.09) * (p.y + 0.09) * 9.0));
  col += acc * glowCut * 0.35 + vec3(1.0, 0.92, 0.88) * min(cut, 1.0) * 0.9;
  return -log(max(1.0 - clamp(col, 0.0, 1.0) * 0.93, 0.03)) / 1.6;
}

`;

    // FRAG above holds every scene. Each scene gets its own small program instead of one program with all fifteen:
    // that single giant compile is what froze the page for a moment when a card opened. The small ones compile in the
    // background while the site loads (warm), so by the time a card opens its scene is ready. A crossfade between two
    // members draws the old scene, then the new one over it with rising opacity.
    const FN = ['bloodmoon', 'abyss', 'ember', 'cathedral', 'aurora', 'clouds', 'rain', 'ukit', 'banner', 'korona', 'anino', 'pelikula', 'spades', 'langit', 'silweta', 'anghel', 'tinta', 'sumpa'];
    // each program carries the shared helpers plus only its own scene function
    const SRC = {};
    let BASE = FRAG;
    FN.forEach((n) => {
      const m = BASE.match(new RegExp('\\nvec3 ' + n + '\\(vec2 p, vec3 acc, vec2 S\\)\\{[\\s\\S]*?\\n\\}\\n'));
      if (m) { SRC[n] = m[0]; BASE = BASE.replace(m[0], '\n'); }
    });
    const fragFor = (id) => BASE + (SRC[FN[id]] || '') + `
uniform float uAlpha;
void main(){
  vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
  vec3 col = ${FN[id]}(p, uAcc, vec2(uSeed, uSeed * 1.7));
  vec2 v = gl_FragCoord.xy / uRes - 0.5;
  col *= 1.0 - dot(v, v) * 1.1;
  col = 1.0 - exp(-col * 1.6);
  col += (hash(gl_FragCoord.xy + fract(uTime) * 100.0) - 0.5) * 0.03;
  gl_FragColor = vec4(max(col, 0.0), uAlpha);
}`;
    const UNI = ['uRes', 'uTime', 'uMouse', 'uSeed', 'uAcc', 'uLogo', 'uLogoOn', 'uArt', 'uArtOn', 'uArtPos', 'uAva', 'uAlpha'];

    const c = $('#pvGL');
    let gl = null, w = 0, h = 0, par = null, vs = null, onState = null, shown = null;
    const progs = [];   // by scene id: { prog, fs, U, state: 'pending' | 'ready' | 'failed' }
    let cur = 0, prev = 0, mixV = 1, mixT0 = 0, seed = 0, seedPrev = 0, waiting = false;
    let acc = [1, .12, .24], accPrev = acc;
    let logoOn = 0, artOn = 0, ava = [0, .18, .1, 0];
    const hexRGB = (hex) => {
      const n = parseInt(String(hex).replace('#', '').padEnd(6, '0').slice(0, 6), 16);
      return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    };

    // the context and its shared pieces; safe to call early (while the site loads) and more than once
    function init() {
      if (gl) return true;
      try {
        gl = c.getContext('webgl', { antialias: false, alpha: false, depth: false, powerPreference: 'low-power' });
        if (!gl) return false;
        par = gl.getExtension('KHR_parallel_shader_compile');
        vs = gl.createShader(gl.VERTEX_SHADER);
        gl.shaderSource(vs, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'); gl.compileShader(vs);
        const buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        loadLogo();
        if (artWant) loadArt(artWant); // a profile may have asked for its art before WebGL was up
        return true;
      } catch (e) {
        console.warn('[SUPERLIGHT] profile scenes off:', e.message || e);
        gl = null; return false;
      }
    }
    // start compiling a scene's program (does nothing if it already is)
    function build(id) {
      if (!gl || id < 0 || progs[id]) return;
      const fs = gl.createShader(gl.FRAGMENT_SHADER);
      gl.shaderSource(fs, fragFor(id)); gl.compileShader(fs);
      const prog = gl.createProgram();
      gl.attachShader(prog, vs); gl.attachShader(prog, fs);
      gl.bindAttribLocation(prog, 0, 'a');
      gl.linkProgram(prog);
      progs[id] = { prog, fs, U: null, state: 'pending' };
    }
    // is a scene's program usable now? (without background compiling, this waits for it, once)
    function ready(id) {
      const e = progs[id];
      if (!e || e.state === 'failed') return false;
      if (e.state === 'ready') return true;
      if (par && !gl.getProgramParameter(e.prog, par.COMPLETION_STATUS_KHR)) return false;
      if (!gl.getProgramParameter(e.prog, gl.LINK_STATUS)) {
        e.state = 'failed';
        console.warn('[SUPERLIGHT] scene off:', FN[id], gl.getShaderInfoLog(e.fs) || gl.getProgramInfoLog(e.prog));
        return false;
      }
      e.U = {}; UNI.forEach((k) => { e.U[k] = gl.getUniformLocation(e.prog, k); });
      e.state = 'ready';
      return true;
    }
    // compile the scenes the crew uses ahead of time, the most likely first; only where the browser does it in the
    // background (elsewhere a scene compiles when its card opens: still small and quick)
    function warm(first) {   // first: the member index likely to open first, or -1
      if (!init() || !par) return;
      const ids = [...new Set([first, ...D.members.keys()].filter((i) => i >= 0).map((i) => LIST.indexOf(pick(D.members[i], i).name)))];
      ids.forEach(build);
      // the GPU finishes a program on its first draw: draw each one once into a single pixel as soon as it's built
      const todo = ids.slice();
      const tick = () => {
        if (!gl) return;
        for (let k = todo.length - 1; k >= 0; k--) {
          const id = todo[k];
          if (progs[id].state === 'failed') { todo.splice(k, 1); continue; }
          if (!ready(id)) continue;
          todo.splice(k, 1);
          gl.useProgram(progs[id].prog);
          gl.uniform2f(progs[id].U.uRes, 1, 1); gl.uniform1f(progs[id].U.uAlpha, 1);
          gl.viewport(0, 0, 1, 1); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.viewport(0, 0, w || 1, h || 1);
          break;   // one per tick keeps the page smooth
        }
        if (todo.length) setTimeout(tick, 60);
      };
      setTimeout(tick, 60);
    }
    function show(on) { if (shown !== on) { shown = on; if (onState) onState(on); } }
    function onReady(cb) { onState = cb; shown = null; }

    // the smoke face of the Blood Moon scene; inline data URL so file:// pages can still use it in WebGL
    function loadLogo() {
      const img = new Image();
      img.onload = () => {
        if (!gl) return;
        try {
          const tex = gl.createTexture();
          gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
          logoOn = 1;
        } catch (e) { console.warn('[SUPERLIGHT] logo shadow off:', e.message || e); }
      };
      img.src = window.TW_SHADOW || 'assets/logo-face.webp';
    }
    // a member's own art for the 'ukit' scene (texture unit 1)
    let artSrc = '', artAspect = 1, artPos = null, artTex = null, artWant = '', avaEl = null, freeT = 0, freePx = 0;
    function loadArt(src) {
      artWant = src || artWant;
      if (!gl || !src || src === artSrc) return;
      artSrc = src; artOn = 0;
      const img = new Image();
      img.onload = () => {
        if (!gl || artSrc !== src) return;
        try {
          artTex = artTex || gl.createTexture();
          gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, artTex);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
          gl.activeTexture(gl.TEXTURE0);
          artAspect = img.width / img.height;
          artOn = 1;
        } catch (e) { console.warn('[SUPERLIGHT] art scene off (open the site through a server, or add it to js/art.js):', e.message || e); }
      };
      img.src = (window.TW_ART && window.TW_ART[src]) || src;
    }
    function resize() {
      if (!gl) return;
      const r = c.getBoundingClientRect();
      // render scale: generated atmospheres can stay soft (GPU stays cool); a member's own picture needs full sharpness
      // (pictures follow the screen's pixel density too, capped so big scaled displays stay smooth)
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      // (on a device that can't keep up, the smoothness guard lowers this further)
      const s = (ART_SCENES.includes(LIST[cur]) ? (touch ? .8 : dpr) : (touch ? .42 : .55)) * fx.gl;
      w = Math.max(2, Math.round(r.width * s)); h = Math.max(2, Math.round(r.height * s));
      c.width = w; c.height = h; gl.viewport(0, 0, w, h);
    }
    // which scene + accent a member gets
    function pick(m, i) {
      let name = META[m.scene] ? m.scene : LIST[i % CYCLE];
      if (ART_SCENES.includes(name) && !m.art) name = LIST[i % CYCLE];
      if (name === 'video' && !/\.(mp4|webm|mov)$/i.test(m.bg || '')) name = LIST[i % CYCLE];
      return { name, label: META[name].label, accent: m.accent || META[name].accent, seed: (i * 7.31) % 50, art: m.art || '', artPos: m.artPos };
    }
    function set(sc, instant) {
      if (ART_SCENES.includes(sc.name)) { loadArt(sc.art); artPos = sc.artPos || null; }
      const id = LIST.indexOf(sc.name), rgb = hexRGB(sc.accent).map((v) => v / 255);
      build(id);
      if (instant || !gl) { cur = prev = id; acc = accPrev = rgb; seed = seedPrev = sc.seed; mixV = 1; waiting = false; return; }
      if (id === cur && sc.seed === seed) return;
      prev = cur; accPrev = acc; seedPrev = seed;
      const wasArt = ART_SCENES.includes(LIST[cur]);
      cur = id; acc = rgb; seed = sc.seed;
      mixV = 0; waiting = true;   // the fade starts as soon as the new scene's program is ready (normally at once)
      if (wasArt !== ART_SCENES.includes(sc.name)) resize();
    }
    function render(t) {
      if (!gl) return;
      if (!progs[cur]) build(cur);
      const curOk = ready(cur), curDead = progs[cur].state === 'failed';
      if (waiting && (curOk || curDead)) { waiting = false; mixT0 = t; }
      if (mixV < 1 && !waiting) mixV = Math.min(1, (t - mixT0) / 900);
      const prevOk = prev !== cur && mixV < 1 && ready(prev);
      if (!curOk && !prevOk) { show(false); return; }
      show(true);
      // where the art hangs (x, y, height): per scene, wide screens vs tall ones; data.js artPos overrides the wide one
      const wide = w / h > 1.25, ap = artPos || [];
      const PLACE = { korona: [-.17, .05, .9, .15, .06, 1.05], anino: [0, .08, 1.1, 0, .1, .95], langit: [.2, -.01, .86, .15, .02, .75], silweta: [0, .03, .92, 0, .06, .72], anghel: [0, -.01, .95, 0, .03, .92], sumpa: [.185, .05, 1.1, -.01, 0, 1.05] }[LIST[cur]] || [.3, .02, .88, 0, .05, .95];
      const artP = [wide ? (ap[0] ?? PLACE[0]) : PLACE[3], wide ? (ap[1] ?? PLACE[1]) : PLACE[4], wide ? (ap[2] ?? PLACE[2]) : PLACE[5], artAspect];
      // SPADES is built around the avatar itself: hand the shader where it sits right now (it bobs, it flies in)
      if (LIST[cur] === 'spades' || LIST[prev] === 'spades') {
        avaEl = avaEl || document.querySelector('.pv-ava img');
        const cr = c.getBoundingClientRect(), ar = avaEl && avaEl.getBoundingClientRect();
        if (ar && ar.width && cr.height) {
          const k = 1 / cr.height;
          const ax = ar.left + ar.width / 2, ay = ar.top + ar.height / 2;
          // the free space either side of the avatar, up to the nearest card at its height (measured now and then)
          if (!(t < freeT)) {
            freeT = t + 400; const vw = document.documentElement.clientWidth || innerWidth; freePx = Math.min(ax, vw - ax) - 6;
            document.querySelectorAll('.pv-music, .pv-clock, .pv-srv, .pv-live, .pv-card').forEach((el) => {
              const r = el.getBoundingClientRect();
              if (!r.width || r.bottom < ay - ar.height || r.top > ay + ar.height * .6) return;
              if (r.right <= ax) freePx = Math.min(freePx, ax - r.right);
              else if (r.left >= ax) freePx = Math.min(freePx, r.left - ax);
            });
          }
          ava = [(ax - cr.left - cr.width / 2) * k, (cr.top + cr.height / 2 - ay) * k, (ar.width / 2) * k, freePx * k];
        }
      }
      const pass = (id, a, s, alpha) => {
        const U = progs[id].U;
        gl.useProgram(progs[id].prog);
        gl.uniform2f(U.uRes, w, h);
        gl.uniform1f(U.uTime, (t / 1000) * (reduce ? .1 : 1));
        gl.uniform2f(U.uMouse, mouse.sx, -mouse.sy);
        gl.uniform1f(U.uSeed, s); gl.uniform3fv(U.uAcc, a);
        gl.uniform1i(U.uLogo, 0); gl.uniform1f(U.uLogoOn, logoOn);
        gl.uniform1i(U.uArt, 1); gl.uniform1f(U.uArtOn, artOn);
        gl.uniform4f(U.uArtPos, artP[0], artP[1], artP[2], artP[3]);
        gl.uniform4f(U.uAva, ava[0], ava[1], ava[2], ava[3]);
        gl.uniform1f(U.uAlpha, alpha);
        if (alpha < 1) gl.enable(gl.BLEND); else gl.disable(gl.BLEND);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      };
      // crossfading: the old scene underneath, the new one over it
      if (prevOk) pass(prev, accPrev, seedPrev, 1);
      if (curOk && !waiting) {
        const k = prevOk ? mixV * mixV * (3 - 2 * mixV) : 1;
        pass(cur, acc, seed, k);
      }
    }
    return { init, warm, onReady, resize, set, render, pick, hexRGB, get ok() { return !!gl && ready(cur); } };
  })();

  const profile = (() => {
    const pv = $('#pv'), audio = $('#pvAudio');
    const E = (id) => document.getElementById(id);
    const M = D.members;
    let m = null, idx = 0, isOpen = false, bioCtl = null;
    let lanTimer = null, actTimer = null, clockTimer = null, hudTimer = null;
    const fmt = (s) => (!isFinite(s) || s < 0 ? '0:00' : `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`);
    const num = (n) => (n >= 1000 ? (n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(/\.0$/, '') + 'k' : String(n));
    audio.loop = true;

    /* floating coordinate HUD */
    const hud = E('pvHud'), hudItems = [];
    function buildHud() {
      hud.innerHTML = ''; hudItems.length = 0;
      // keep everything in the outer edge bands so it never covers the content
      const edgeX = (k) => (k % 2 ? rand(78, 92) : rand(2, 10));
      for (let i = 0; i < 8; i++) {
        const el = document.createElement('span');
        // spread rows evenly per side so two labels never stack on each other
        el.style.left = `${edgeX(i)}%`; el.style.top = `${14 + Math.floor(i / 2) * 19 + rand(0, 8)}%`;
        if (Math.random() < .3) el.className = 'r';
        hud.appendChild(el); hudItems.push({ el, a: rand(), b: rand() });
      }
      for (let i = 0; i < 4; i++) {
        const b = document.createElement('b');
        b.style.left = `${i % 2 ? rand(92, 96) : rand(2, 5)}%`; b.style.top = `${rand(12, 86)}%`; b.style.animationDelay = `${rand(-3, 0)}s`;
        hud.appendChild(b);
      }
    }
    function tickHud() {
      hudItems.forEach((h) => {
        h.a = clamp(h.a + rand(-.03, .03), 0, .99); h.b = clamp(h.b + rand(-.03, .03), 0, .99);
        h.el.textContent = `${h.a.toFixed(2)}, ${h.b.toFixed(2)}`;
      });
    }

    /* local time of the member */
    function tickClock() {
      const tz = m.tz || 'Asia/Manila', now = new Date();
      try {
        E('pvTime').textContent = now.toLocaleTimeString('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', hour12: false });
        const d = now.toLocaleDateString('en-US', { timeZone: tz, weekday: 'short', month: 'short', day: 'numeric' }).replace(',', '').toLowerCase();
        const z = tz === 'Asia/Manila' ? 'pht' : (now.toLocaleTimeString('en-US', { timeZone: tz, timeZoneName: 'short' }).split(' ').pop() || '').toLowerCase();
        E('pvDate').textContent = `${d} ${z}`;
        // analog hands from the member's local time
        const [hh, mm] = E('pvTime').textContent.split(':').map(Number);
        E('pvHandH').style.transform = `rotate(${((hh % 12) + mm / 60) * 30}deg)`;
        E('pvHandM').style.transform = `rotate(${mm * 6}deg)`;
      } catch (e) {
        E('pvTime').textContent = now.toTimeString().slice(0, 5);
        E('pvDate').textContent = now.toDateString().toLowerCase();
      }
    }

    /* music player */
    function setupMusic() {
      const mu = m.music || {};
      audio.pause(); pv.classList.remove('playing');
      E('pvSong').textContent = mu.title || 'walang kanta';
      E('pvArtist').textContent = mu.artist || '—';
      E('pvCover').src = mu.cover || makeArt(300 + idx, mu.title || m.name, 240, 240);
      E('pvProgBar').style.width = '0%'; E('pvCur').textContent = '0:00'; E('pvDur').textContent = '0:00';
      if (mu.src) {
        audio.src = mu.src; audio.volume = +E('pvVol').value;
        E('pvPlay').disabled = false;
        if (mu.autoplay !== false) autoplay();
      } else {
        audio.removeAttribute('src'); audio.load();
        E('pvPlay').disabled = true;
      }
    }
    // try to play right away; if the browser blocks autoplay (e.g. profile opened
    // from a link, no click yet), start on the very next tap / click / key press
    function autoplay() {
      audio.play().catch(() => {
        const kick = (e) => {
          off();
          if (!isOpen || !audio.getAttribute('src') || !audio.paused) return;
          if (e && e.target && e.target.closest && e.target.closest('#pvPlay, #pvBack')) return; // let those buttons act normally
          audio.play().catch(() => {});
        };
        const evs = ['pointerdown', 'keydown', 'touchstart'];
        const off = () => evs.forEach((t) => document.removeEventListener(t, kick, true));
        evs.forEach((t) => document.addEventListener(t, kick, { capture: true, once: true }));
      });
    }
    // file missing / can't load → disable the play button instead of failing silently
    audio.addEventListener('error', () => { if (audio.getAttribute('src')) { E('pvPlay').disabled = true; pv.classList.remove('playing'); } });
    audio.addEventListener('play', () => pv.classList.add('playing'));
    audio.addEventListener('pause', () => pv.classList.remove('playing'));
    audio.addEventListener('timeupdate', () => {
      const p = audio.duration ? audio.currentTime / audio.duration : 0;
      E('pvProgBar').style.width = `${(p * 100).toFixed(2)}%`;
      E('pvCur').textContent = fmt(audio.currentTime); E('pvDur').textContent = fmt(audio.duration);
    });
    E('pvPlay').addEventListener('click', () => { if (audio.paused) audio.play().catch(() => {}); else audio.pause(); });
    E('pvProg').addEventListener('click', (e) => {
      if (!audio.duration) return;
      const r = e.currentTarget.getBoundingClientRect();
      audio.currentTime = clamp((e.clientX - r.left) / r.width, 0, 1) * audio.duration;
    });
    E('pvVol').addEventListener('input', (e) => { audio.volume = +e.target.value; });

    /* likes (saved on this device) */
    function renderLike() {
      let liked = false;
      try { liked = localStorage.getItem('tw-like-' + m.name) === '1'; } catch (e) { /* ignore */ }
      E('pvLike').setAttribute('aria-pressed', String(liked));
      E('pvLikes').textContent = num((m.likes || 0) + (liked ? 1 : 0));
    }
    E('pvLike').addEventListener('click', () => {
      const key = 'tw-like-' + m.name;
      try { localStorage.setItem(key, localStorage.getItem(key) === '1' ? '0' : '1'); } catch (e) { /* ignore */ }
      renderLike();
    });

    /* live Discord presence via Lanyard (optional: needs discordId) */
    const STATUS_TXT = { online: 'ONLINE', idle: 'IDLE', dnd: 'DO NOT DISTURB', offline: 'OFFLINE' };
    const STATUS_LINE = { online: 'online ngayon', idle: 'idle — babalik din', dnd: 'huwag istorbohin', offline: 'offline muna' };
    function setStatus(st) {
      const el = E('pvStatus'); el.className = `pv-status ${st}`; el.title = st;
      E('pvPill').className = `pv-pill ${st}`;
      E('pvPillTxt').textContent = STATUS_TXT[st] || '';
    }
    function statusFromStats() {
      const st = String((m.stats || {}).STATUS || '').toLowerCase();
      if (st.includes('online')) return 'online';
      if (st.includes('afk') || st.includes('idle')) return 'idle';
      if (st.includes('dnd')) return 'dnd';
      return 'none';
    }
    function showAct(img, label, title, sub) {
      E('pvActImg').src = img || m._avatar;
      E('pvActLabel').textContent = label; E('pvActTitle').textContent = title; E('pvActSub').textContent = sub || '';
      E('pvActTime').textContent = ''; E('pvActBar').style.width = '0';
    }
    function renderPresence(d) {
      clearInterval(actTimer);
      const st = d.discord_status || 'offline';
      setStatus(st);
      const du = d.discord_user || {};
      E('pvUser').textContent = du.username ? '@' + du.username : '';
      const dAva = du.avatar ? `https://cdn.discordapp.com/avatars/${du.id}/${du.avatar}.${du.avatar.startsWith('a_') ? 'gif' : 'png'}?size=128` : '';
      const acts = d.activities || [];
      if (d.listening_to_spotify && d.spotify) {
        const sp = d.spotify, ts = sp.timestamps || {};
        showAct(sp.album_art_url, 'SPOTIFY', sp.song, sp.artist);
        const tick = () => {
          const tot = Math.max(1, (ts.end || 0) - (ts.start || 0));
          const el = clamp(Date.now() - (ts.start || Date.now()), 0, tot);
          E('pvActBar').style.width = `${(el / tot * 100).toFixed(1)}%`;
          E('pvActTime').textContent = `${fmt(el / 1000)} / ${fmt(tot / 1000)}`;
        };
        tick(); actTimer = setInterval(tick, 1000);
        return;
      }
      const game = acts.find((a) => a.type === 0);
      if (game) {
        const li = game.assets && game.assets.large_image;
        const img = li && !li.startsWith('mp:') ? `https://cdn.discordapp.com/app-assets/${game.application_id}/${li}.png` : '';
        showAct(img || dAva, 'PLAYING', game.name, game.details || game.state || '');
        if (game.timestamps && game.timestamps.start) {
          const t0 = game.timestamps.start;
          const tick = () => { E('pvActTime').textContent = fmt((Date.now() - t0) / 1000) + ' na'; };
          tick(); actTimer = setInterval(tick, 1000);
        }
        return;
      }
      const custom = acts.find((a) => a.type === 4 && a.state);
      if (custom) { showAct(dAva, 'CUSTOM STATUS', custom.state, STATUS_LINE[st]); return; }
      // nothing going on → still show who they are and their status
      showAct(dAva, STATUS_TXT[st] || 'STATUS', du.global_name || du.username || m.name, STATUS_LINE[st] || '');
    }
    async function lanyard() {
      clearTimeout(lanTimer);
      const who = m;
      pv.classList.toggle('no-live', !who.discordId);
      if (!who.discordId || !isOpen) return;
      try {
        const r = await fetch(`https://api.lanyard.rest/v1/users/${encodeURIComponent(who.discordId)}`);
        const j = await r.json();
        if (who === m && isOpen) {
          if (j && j.success) renderPresence(j.data);
          else showAct(m._avatar, 'HINDI MAKITA', 'wala sa Lanyard server', 'sumali muna sa Lanyard Discord server');
        }
      } catch (e) {
        if (who === m && isOpen) showAct(m._avatar, 'OFFLINE', 'hindi ma-load ang status', 'subukan ulit mamaya');
      }
      if (who === m && isOpen) lanTimer = setTimeout(lanyard, 20000);
    }

    /* servers */
    function serverHTML(sv, k) {
      const banner = sv.banner ? `url(${esc(sv.banner)})` : `linear-gradient(120deg, ${esc(sv.color || '#7a0012')}, #141416 85%)`;
      const icon = sv.icon || makeAvatar(sv.name || '?', 50 + k);
      const tag = sv.invite ? 'a' : 'div';
      const href = sv.invite ? ` href="${esc(sv.invite)}" target="_blank" rel="noopener"` : '';
      return `<${tag} class="srv"${href}>
        <div class="srv-banner" style="background-image:${banner}"></div>
        <div class="srv-body"><img class="srv-icon" src="${esc(icon)}" alt=""><div><b>${esc(sv.name)}</b><small>${esc(sv.desc)}</small></div></div>
        <div class="srv-foot"><span>${esc(sv.tag)}${sv.members ? ` · ${esc(sv.members)} members` : ''}</span>${sv.invite ? '<span class="srv-join">JOIN →</span>' : ''}</div>
      </${tag}>`;
    }

    // per-member 3D scene + accent colour for the whole profile
    let glTried = false, sceneInstant = true;
    function applyScene() {
      const sc = pvScene.pick(m, idx);
      pvScene.set(sc, sceneInstant); sceneInstant = false;
      const [r, g, b] = pvScene.hexRGB(sc.accent);
      const dk = (v) => Math.round(v * .42);
      pv.style.setProperty('--red', sc.accent);
      pv.style.setProperty('--red-d', `rgb(${dk(r)}, ${dk(g)}, ${dk(b)})`);
      pv.style.setProperty('--red-glow', `rgba(${r}, ${g}, ${b}, .55)`);
      pv.style.setProperty('--acc-rgb', `${r}, ${g}, ${b}`);
      emb.rgb = `${r},${g},${b}`;
      E('pvSceneName').textContent = sc.label;
      pv.dataset.scene = sc.name;
    }

    function fill(i) {
      idx = ((i % M.length) + M.length) % M.length; m = M[idx];
      E('pvIdx').textContent = `${pad(idx + 1)} / ${pad(M.length)}`;

      const bgBox = E('pvBg'), img = E('pvBgImg'), vid = E('pvBgVid');
      const bg = m.bg || m.photo || '';
      if (/\.(mp4|webm|mov)$/i.test(bg)) {
        bgBox.classList.add('has-video');
        vid.style.setProperty('--vclip', m.bgClip ? `${m.bgClip}%` : '0');
        if (vid.getAttribute('src') !== bg) vid.src = bg;
        vid.play().catch(() => {});
      } else {
        bgBox.classList.remove('has-video'); vid.pause();
        img.src = bg || 'assets/logo-face.webp';
        img.classList.toggle('is-logo', !bg);
      }

      E('pvAva').src = m._avatar; E('pvAva').alt = m.name;
      E('pvBadge').textContent = m.badge || 'SUPERLIGHT';
      E('pvName').dataset.text = m.name;
      E('pvNameWrap').dataset.text = m.name; // extruded depth layer behind the chrome
      scramble(E('pvName'), m.name, 700);
      E('pvTopName').textContent = m.name;
      applyScene();
      E('pvGhost').innerHTML = Array.from({ length: 8 }, () => `<span>${esc(m.name)}</span>`).join('');
      E('pvHandle').textContent = m.handle || '';
      E('pvUser').textContent = '';
      E('pvStats').innerHTML = ''; // stat chips removed from the profile (still used on the crew cards)
      [...E('pvDock').children].forEach((b, k) => {
        b.classList.toggle('active', k === idx);
        if (k === idx) { const dk = E('pvDock'); dk.scrollLeft = b.offsetLeft - dk.clientWidth / 2 + b.offsetWidth / 2; }
      });
      if (bioCtl) bioCtl.stop();
      const bioLines = m.bio && m.bio.length ? m.bio : (m.phrases || [m.role || '']);
      // long quotes wrap to two lines: reserve the room so the buttons below don't jump while it types
      E('pvBio').style.minHeight = Math.max(...bioLines.map((l) => String(l).length)) > 64 ? '3.2em' : '';
      bioCtl = typer(E('pvBio'), bioLines, { type: 65, hold: 2200 });
      renderLike();
      E('pvViews').textContent = num(m.views || 0);
      E('pvViews').parentElement.hidden = !m.views;
      E('pvSocials').innerHTML = Object.entries(m.socials || {})
        .filter(([k, v]) => v && ICONS[k])
        .map(([k, v]) => `<a href="${esc(v)}" target="_blank" rel="noopener" aria-label="${k}" title="${k}">${ICONS[k]}</a>`).join('');
      setupMusic();
      E('pvLoc').textContent = m.location || 'somewhere in the wrld';
      tickClock();
      E('pvServers').innerHTML = (m.servers || []).slice(0, 4).map(serverHTML).join('');
      E('pvServers').classList.toggle('many', (m.servers || []).length > 2);   // 3+ servers: slimmer cards so they all fit
      setStatus(statusFromStats());
      clearInterval(actTimer);
      showAct(m._avatar, 'KUMOKONEKTA', 'kinukuha ang status…', '');
      lanyard();
    }

    // dock with every member's avatar → jump straight to anyone
    let dockBuilt = false;
    function buildDock() {
      if (dockBuilt) return;
      dockBuilt = true;
      E('pvDock').innerHTML = M.map((mm, k) => {
        avatarOf(mm, k);
        return `<button type="button" data-i="${k}" aria-label="${esc(mm.name)}"><img src="${esc(mm._avatar)}" alt="" draggable="false"><span>${esc(mm.name)}</span></button>`;
      }).join('');
      E('pvDock').addEventListener('click', (e) => {
        const b = e.target.closest('button[data-i]');
        if (b && +b.dataset.i !== idx) jump(+b.dataset.i);
      });
    }

    // the address bar follows the open profile; Back closes it
    let pushed = false;
    function setUrl(push) {
      if (!WEB || !m || !isOpen) return;
      const path = '/' + encodeURIComponent(slugOf(m));
      if (location.pathname === path) return;
      if (push) { history.pushState({ pv: idx }, '', path); pushed = true; }
      else history.replaceState({ pv: idx }, '', path);
    }
    function leaveUrl() {
      if (!WEB || location.pathname === '/') { pushed = false; return; }
      if (pushed) { pushed = false; history.back(); }
      else history.replaceState(null, '', '/#' + (document.body.dataset.route || 'crew'));
    }
    // the overlay's animations only run while it shows; once it covers the screen, the page under it stops drawing
    let sleepT = 0, behindT = 0;
    function open(i) {
      if (isOpen) return;
      isOpen = true;
      clearTimeout(sleepT); clearTimeout(behindT);
      pv.classList.remove('idle');
      fx.quiet(2000);
      behindT = setTimeout(() => { if (isOpen) document.body.classList.add('pv-behind'); }, 700);
      buildDock();
      buildHud(); tickHud();
      fill(i);
      setUrl(true);
      pv.classList.add('open'); pv.setAttribute('aria-hidden', 'false');
      document.body.classList.add('locked', 'pv-open');
      clockTimer = setInterval(tickClock, 5000);
      hudTimer = setInterval(tickHud, 650);
      if (!glTried) { glTried = true; if (pvScene.init()) pvScene.onReady((ok) => pv.classList.toggle('gl', ok)); }
      requestAnimationFrame(() => { embersResize(); pvScene.resize(); }); // canvases need the overlay visible to measure
      setTimeout(() => E('pvBack').focus({ preventScroll: true }), 50);
    }
    function close(silent, fromHistory) {
      if (!isOpen) return;
      isOpen = false;
      if (fromHistory) pushed = false; else leaveUrl();
      pv.classList.remove('open', 'playing'); pv.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('locked', 'pv-open', 'pv-behind');
      clearTimeout(behindT); clearTimeout(sleepT);
      fx.quiet(1500);
      sleepT = setTimeout(() => { if (!isOpen) pv.classList.add('idle'); }, 700);
      audio.pause(); E('pvBgVid').pause();
      if (bioCtl) bioCtl.stop();
      clearInterval(clockTimer); clearInterval(hudTimer); clearTimeout(lanTimer); clearInterval(actTimer);
      sceneInstant = true; // next open snaps straight to that member's scene
      crew.land(idx); // always reset the stack, even when leaving the page
    }
    function jump(i) {
      fx.quiet(1500);
      pv.classList.add('swapping');
      setTimeout(() => { fill(i); setUrl(false); pv.classList.remove('swapping'); }, 260);
    }
    function step(d) { jump(idx + d); }
    E('pvBack').addEventListener('click', () => close());
    E('pvPrev').addEventListener('click', () => step(-1));
    E('pvNext').addEventListener('click', () => step(1));

    /* each glass panel tilts toward the pointer + a glare follows it */
    if (!touch) {
      pv.querySelectorAll('.pv-card').forEach((card) => {
        card.addEventListener('pointermove', (e) => {
          const r = card.getBoundingClientRect();
          const px = clamp((e.clientX - r.left) / r.width, 0, 1), py = clamp((e.clientY - r.top) / r.height, 0, 1);
          card.classList.add('tilting');
          card.style.setProperty('--tx', `${((px - .5) * 16).toFixed(2)}deg`);
          card.style.setProperty('--ty', `${((.5 - py) * 12).toFixed(2)}deg`);
          card.style.setProperty('--gx', `${(px * 100).toFixed(1)}%`);
          card.style.setProperty('--gy', `${(py * 100).toFixed(1)}%`);
        });
        card.addEventListener('pointerleave', () => {
          card.classList.remove('tilting');
          ['--tx', '--ty', '--gx', '--gy'].forEach((k) => card.style.removeProperty(k));
        });
      });
    }

    /* embers rising off the altar */
    const emb = { c: E('pvEmbers'), ctx: null, w: 0, h: 0, dpr: 1, P: [], last: 0, rgb: '255,31,61' };
    function embersResize() {
      if (!isOpen) return;
      ({ ctx: emb.ctx, w: emb.w, h: emb.h, dpr: emb.dpr } = fitCanvas(emb.c));
      const n = reduce ? 0 : (touch ? 28 : 64);
      emb.P = Array.from({ length: n }, () => spawnEmber(true));
    }
    function spawnEmber(anywhere) {
      return {
        x: emb.w * (.5 + (Math.random() - .5) * (Math.random() < .6 ? .5 : 1.1)),
        y: anywhere ? rand(emb.h * .2, emb.h) : emb.h + rand(0, 40),
        vy: rand(.25, 1.1), sway: rand(.4, 1.4), ph: rand(0, 6.28),
        r: rand(.6, 2.2), a: rand(.35, .95), red: Math.random() < .8
      };
    }
    addEventListener('resize', () => { if (isOpen) { embersResize(); pvScene.resize(); } });
    fx.onChange(() => { if (isOpen) { embersResize(); pvScene.resize(); } });
    // Each ember is a dot with a glow (a canvas shadow). A blurred shadow per dot, per frame, is one of the slowest
    // things a canvas can do, so each kind of ember (colour × size) is drawn once, glow included, and then stamped.
    // Both the dot and its glow fade with the ember's alpha, so stamping at that alpha gives the same picture.
    const embSpr = new Map();
    let embSprKey = '';
    function emberSprite(red, r, dpr) {
      const key = `${red ? 1 : 0}|${r}`;
      let sp = embSpr.get(key);
      if (sp) return sp;
      const rd = r * dpr, half = Math.ceil(rd + 14);   // the glow (blur 8 → σ 4 px) is gone by ~12 px
      sp = document.createElement('canvas'); sp.width = sp.height = half * 2;
      const x = sp.getContext('2d');
      x.globalCompositeOperation = 'lighter';
      x.fillStyle = red ? `rgb(${emb.rgb})` : 'rgba(255,235,220,.8)';
      x.shadowColor = `rgba(${emb.rgb},.9)`; x.shadowBlur = 8;
      x.beginPath(); x.arc(half, half, rd, 0, 6.283); x.fill();
      sp.half = half;
      embSpr.set(key, sp);
      return sp;
    }
    function drawEmbers(t) {
      const { ctx, w, h, dpr } = emb;
      if (!ctx || !emb.P.length) return;
      if (embSprKey !== emb.rgb + dpr) { embSprKey = emb.rgb + dpr; embSpr.clear(); }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
      ctx.globalCompositeOperation = 'lighter';
      const n = Math.ceil(emb.P.length * fx.share);
      for (let k = 0; k < emb.P.length; k++) {
        const p = emb.P[k];
        p.y -= p.vy; p.x += Math.sin(t * .001 * p.sway + p.ph) * .35 - mouse.sx * .15;
        const life = clamp(p.y / h, 0, 1); // fade as they climb
        if (p.y < h * .08) { emb.P[k] = spawnEmber(false); continue; }
        if (k >= n) continue;
        const a = p.a * life * (.7 + .3 * Math.sin(t * .01 + p.ph));
        if (a <= 0) continue;
        if (p.spk !== embSprKey) { p.spk = embSprKey; p.sp = emberSprite(p.red, Math.round(p.r * 10) / 10, dpr); }
        const sp = p.sp;
        ctx.globalAlpha = Math.min(1, a);
        ctx.drawImage(sp, p.x * dpr - sp.half, p.y * dpr - sp.half);
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }

    const tiltEls = [E('pvBg'), E('pvFloorGrid'), E('pvStage')];
    let lastMx = '', lastMy = '';
    function update(t = performance.now()) {
      const mx = mouse.sx.toFixed(3), my = mouse.sy.toFixed(3);
      if (mx !== lastMx || my !== lastMy) {
        lastMx = mx; lastMy = my;
        for (const el of tiltEls) { el.style.setProperty('--mx', mx); el.style.setProperty('--my', my); }
      }
      pvScene.render(t);
      drawEmbers(t);
    }
    return { open, close, step, jump, update, get isOpen() { return isOpen; }, get idx() { return idx; } };
  })();

  /* ============================================================
     ANGKAN — 3D network: founder at the core, members on a sphere
     ============================================================ */
  const angkan = (() => {
    const orb = $('#orb'), pickEl = $('#orbPick'), cv = $('#orbLines'), coreBtn = $('#orbCore');
    const IDLE = ''; // nothing shown until you hover someone
    const rot = { x: .28, y: 0 }, vel = { x: 0, y: .0028 };
    let C = null, built = false, nodes = [], hot = null, coreIdx = 0;
    let drag = null, dragged = false;

    function pick(html) { pickEl.innerHTML = html; }

    function build() {
      if (built) return;
      const M = D.members;
      M.forEach((m, i) => avatarOf(m, i));
      coreIdx = Math.max(0, M.findIndex((m) => /FOUNDER/i.test(m.badge || '')));
      const core = M[coreIdx];
      if (core) {
        $('#orbCoreAva').src = core._avatar; $('#orbCoreAva').alt = core.name;
        $('#orbCoreName').textContent = core.name;
        $('#orbCoreBadge').textContent = core.badge || 'FOUNDER';
        coreBtn.addEventListener('click', () => { if (!dragged) profile.open(coreIdx); });
        coreBtn.addEventListener('mouseenter', () => { coreBtn.classList.add('hot'); pick(`<b>${esc(core.name)}</b> · ${esc(core.badge || 'founder').toLowerCase()} ng SUPERLIGHT · <em>click para buksan</em>`); });
        coreBtn.addEventListener('mouseleave', () => { coreBtn.classList.remove('hot'); pick(IDLE); });
      } else coreBtn.hidden = true;

      // crew members (minus the founder) + optional extra angkan names
      const people = M.map((m, i) => ({ m, i })).filter((o) => o.i !== coreIdx);
      D.angkan.forEach((a, k) => {
        const e = typeof a === 'string' ? { name: a } : a;
        const name = String(e.name || '?').toUpperCase();
        people.push({ m: { name, _avatar: e.avatar || makeAvatar(name, 700 + k), from: e.from }, i: -1 });
      });

      const n = people.length;
      people.forEach((o, k) => {
        const t = k + .5, phi = Math.acos(1 - (2 * t) / n), th = Math.PI * (1 + Math.sqrt(5)) * t;
        const el = document.createElement('button');
        el.className = 'node';
        el.innerHTML = `<img src="${esc(o.m._avatar)}" alt="" draggable="false"><span>${esc(o.m.name)}</span>${o.i >= 0 ? `<i>${pad(o.i + 1)}</i>` : ''}`;
        const node = { x: Math.cos(th) * Math.sin(phi), y: Math.sin(th) * Math.sin(phi), z: Math.cos(phi), el, o, sig: Math.random(), px: 0, py: 0, z2: 0 };
        el.addEventListener('mouseenter', () => {
          hot = node; el.classList.add('hot');
          const sub = o.i >= 0 ? `SUPERLIGHT #${pad(o.i + 1)} · <em>click para buksan</em>` : (o.m.from ? `anak ni ${esc(o.m.from)}` : 'angkan ng wrld');
          pick(`<b>${esc(o.m.name)}</b> · ${sub}`);
        });
        el.addEventListener('mouseleave', () => { hot = null; el.classList.remove('hot'); pick(IDLE); });
        el.addEventListener('click', () => { if (!dragged && o.i >= 0) profile.open(o.i); });
        orb.appendChild(el);
        nodes.push(node);
      });
      // each node links to its 2 nearest neighbours → a web around the sphere
      nodes.forEach((a, ai) => {
        a.nb = nodes.map((b, bi) => ({ bi, d: (a.x - b.x) ** 2 + (a.y - b.y) ** 2 + (a.z - b.z) ** 2 }))
          .filter((q) => q.bi > ai).sort((p, q) => p.d - q.d).slice(0, 2).map((q) => q.bi);
      });
      $('#orbCount').textContent = `${pad(M.length)} SUPERLIGHT`;

      // drag to spin (with momentum)
      orb.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        drag = { x: e.clientX, y: e.clientY, moved: 0 };
        dragged = false; orb.classList.add('dragging');
      });
      addEventListener('pointermove', (e) => {
        if (!drag) return;
        const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy);
        vel.y = dx * .006; vel.x = -dy * .006;
        rot.y += vel.y; rot.x = clamp(rot.x + vel.x, -1.2, 1.2);
        if (drag.moved > 6) dragged = true;
      });
      const end = () => {
        if (!drag) return;
        drag = null; orb.classList.remove('dragging');
        setTimeout(() => { dragged = false; }, 0); // let the click handler see it first
      };
      addEventListener('pointerup', end);
      addEventListener('pointercancel', end);

      built = true;
      resize();
    }

    function resize() { if (built) C = fitCanvas(cv); }

    function update() {
      if (!built) return;
      if (!drag) {
        const base = reduce ? 0 : .0028;
        vel.y = lerp(vel.y, hot ? 0 : base, .035);
        vel.x = lerp(vel.x, 0, .035);
        rot.y += vel.y; rot.x = clamp(rot.x + vel.x, -1.2, 1.2);
      }
      const R = orb.offsetWidth * .41, fl = R * 3;
      const cy = Math.cos(rot.y), sy = Math.sin(rot.y), cx = Math.cos(rot.x), sx = Math.sin(rot.x);
      for (const p of nodes) {
        const x1 = p.x * cy + p.z * sy, z1 = -p.x * sy + p.z * cy;
        const y2 = p.y * cx - z1 * sx, z2 = p.y * sx + z1 * cx;
        const s = fl / (fl - z2 * R);
        p.px = x1 * R * s; p.py = y2 * R * s; p.z2 = z2;
        const front = (z2 + 1) / 2;
        p.el.style.transform = `translate(-50%,-50%) translate3d(${p.px.toFixed(1)}px,${p.py.toFixed(1)}px,0) scale(${(s * .95).toFixed(3)})`;
        p.el.style.opacity = (.22 + .78 * front).toFixed(3);
        p.el.style.zIndex = Math.round(front * 200);
        p.el.style.filter = z2 < -.35 ? `blur(${((-z2 - .35) * 2.4).toFixed(1)}px)` : '';
      }
      drawLines();
    }

    function drawLines() {
      if (!C) return;
      const ctx = C.ctx;
      ctx.setTransform(C.dpr, 0, 0, C.dpr, 0, 0);
      ctx.clearRect(0, 0, C.w, C.h);
      const ox = C.w / 2, oy = C.h / 2;
      ctx.lineWidth = 1;
      // web between neighbours
      ctx.strokeStyle = col.fg;
      nodes.forEach((a) => a.nb.forEach((bi) => {
        const b = nodes[bi];
        ctx.globalAlpha = .035 + .12 * ((a.z2 + b.z2 + 2) / 4);
        ctx.beginPath(); ctx.moveTo(ox + a.px, oy + a.py); ctx.lineTo(ox + b.px, oy + b.py); ctx.stroke();
      }));
      // spokes from the founder + travelling signals
      nodes.forEach((p) => {
        const isHot = p === hot, front = (p.z2 + 1) / 2;
        ctx.strokeStyle = isHot ? col.red : col.fg;
        ctx.globalAlpha = isHot ? .95 : .04 + .2 * front;
        ctx.lineWidth = isHot ? 1.6 : 1;
        ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(ox + p.px, oy + p.py); ctx.stroke();
        if (!reduce) p.sig += isHot ? .022 : .005;
        if (p.sig > 1) p.sig -= 1;
        ctx.globalAlpha = (isHot ? 1 : .75) * (.25 + .75 * front);
        ctx.fillStyle = col.red;
        ctx.beginPath(); ctx.arc(ox + p.px * p.sig, oy + p.py * p.sig, isHot ? 2.8 : 1.7, 0, TAU); ctx.fill();
      });
      ctx.globalAlpha = 1; ctx.lineWidth = 1;
    }

    return { build, update, resize };
  })();

  /* ============================================================
     ROUTER + page wipe
     ============================================================ */
  const ROUTES = ['home', 'gallery', 'crew', 'angkan'];
  let current = null;
  const wipeEl = $('#wipe');

  function wipe(fn) {
    wipeEl.classList.remove('run'); void wipeEl.offsetWidth;
    wipeEl.classList.add('run');
    setTimeout(fn, 620);
    setTimeout(() => wipeEl.classList.remove('run'), 1350);
  }

  function enter(route) {
    if (route === 'gallery') { gallery.build(); requestAnimationFrame(gallery.layout); }
    if (route === 'crew') { crew.prepare(); requestAnimationFrame(crew.resize); }
    if (route === 'angkan') { angkan.build(); requestAnimationFrame(angkan.resize); }
  }

  function go(route, instant) {
    if (!ROUTES.includes(route)) route = 'home';
    if (profile.isOpen) profile.close(true);
    if (route === current) return;
    fx.quiet(1800);
    document.body.classList.remove('menu-open');
    const swap = () => {
      $$('.page').forEach((p) => p.classList.toggle('active', p.dataset.page === route));
      $$('.links a').forEach((a) => a.classList.toggle('active', a.dataset.route === route));
      document.body.dataset.route = route;
      current = route;
      scrollTo(0, 0);
      enter(route);
    };
    if (instant || reduce || current === null) swap();
    else wipe(swap);
  }
  window.TW_OPEN = (i) => profile.open(i);
  addEventListener('hashchange', () => go(location.hash.slice(1)));
  // Back / Forward between profile addresses (/Manok …) and the pages
  addEventListener('popstate', () => {
    if (!WEB) return;
    const k = memberAt(location.pathname);
    if (k >= 0) {
      if (!profile.isOpen) { go('crew', true); profile.open(k); }
      else if (k !== profile.idx) profile.jump(k);
      return;
    }
    if (profile.isOpen) profile.close(false, true);
    if (location.hash) go(location.hash.slice(1));
  });

  /* ------------------------------------------------------------ nav bits */
  $$('.links a span').forEach((s) => {
    s.dataset.text = s.textContent;
    s.parentElement.addEventListener('mouseenter', () => scramble(s, s.dataset.text, 380));
  });
  $('#burger').addEventListener('click', () => document.body.classList.toggle('menu-open'));
  if (D.discord) $('#discord').href = D.discord;
  $('#year').textContent = `${D.since || 2024}–${new Date().getFullYear()}`;

  addEventListener('keydown', (e) => {
    if (profile.isOpen) {
      if (e.key === 'Escape') profile.close();
      if (e.key === 'ArrowLeft') profile.step(-1);
      if (e.key === 'ArrowRight') profile.step(1);
      return;
    }
    if (lightbox.isOpen) {
      if (e.key === 'Escape') lightbox.close();
      if (e.key === 'ArrowLeft') lightbox.show(lightbox.idx - 1);
      if (e.key === 'ArrowRight') lightbox.show(lightbox.idx + 1);
      return;
    }
    if (current === 'crew') crew.onKey(e.key);
    if (current === 'gallery') gallery.onKey(e.key);
  });

  // scroll (wheel / trackpad) switches crew members
  let wheelAcc = 0, wheelLock = 0;
  addEventListener('wheel', (e) => {
    if (current !== 'crew' || profile.isOpen || lightbox.isOpen) return;
    e.preventDefault();
    const now = performance.now();
    const dlt = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    if (now < wheelLock) {
      // swallow trackpad momentum so one flick = one member
      if (Math.abs(dlt) < 50) wheelLock = Math.max(wheelLock, now + 140);
      wheelAcc = 0;
      return;
    }
    wheelAcc += dlt;
    if (Math.abs(wheelAcc) > 40) {
      crew.step(wheelAcc > 0 ? 1 : -1);
      wheelAcc = 0;
      wheelLock = now + 620;
    }
  }, { passive: false });

  // clock (Manila time)
  const clock = $('#clock');
  const tickClock = () => {
    try {
      clock.textContent = 'PH ' + new Date().toLocaleTimeString('en-US', { timeZone: 'Asia/Manila', hour12: true });
    } catch (e) { clock.textContent = 'PH ' + new Date().toLocaleTimeString(); }
  };
  tickClock(); setInterval(tickClock, 1000);

  /* ------------------------------------------------------------ resize */
  function onResize() {
    voidField.resize();
    if (current === 'gallery') gallery.layout();
    if (current === 'crew') crew.resize();
    if (current === 'angkan') angkan.resize();
  }
  let rT;
  addEventListener('resize', () => { clearTimeout(rT); rT = setTimeout(onResize, 120); });
  fx.onChange(onResize);

  /* ------------------------------------------------------------ main loop */
  let lastT = performance.now();
  function frame(t) {
    requestAnimationFrame(frame);
    fx.frame(t - lastT, t);
    const dt = Math.min(50, t - lastT); lastT = t;
    mouse.sx = lerp(mouse.sx, mouse.nx, .06);
    mouse.sy = lerp(mouse.sy, mouse.ny, .06);

    if (profile.isOpen) profile.update();
    else voidField.draw(dt);
    if (profile.isOpen) { /* page behind is covered */ }
    else if (current === 'home') logo.update(t);
    else if (current === 'crew') crew.update();
    else if (current === 'gallery') gallery.update();
    else if (current === 'angkan') angkan.update();

  }

  /* ------------------------------------------------------------ loader ash
     The logo's face, built out of drifting embers: they circle in 3D, find their places as the site loads,
     and when it opens they blow toward you through the split. Reads the inline copy of the face (works on file://). */
  function makeDust(loader) {
    const cv = $('#ldDust'), face = loader.querySelector('.ld-face');
    if (!cv || reduce || !window.TW_SHADOW) { loader.classList.add('no-dust'); return null; }
    const ctx = cv.getContext('2d');
    const N = touch ? 2200 : 4800;
    const tx = new Float32Array(N), ty = new Float32Array(N), tz = new Float32Array(N);
    const sx = new Float32Array(N), sy = new Float32Array(N), sz = new Float32Array(N);
    const dl = new Float32Array(N), sp = new Float32Array(N), sq = new Float32Array(N), col = new Uint8Array(N);
    const C = ['rgb(150,146,150)', 'rgb(240,236,230)', 'rgb(255,36,58)'];
    let ready = false, running = true, p = 0, burstT = 0, W = 0, H = 0, dpr = 1, mx = 0, my = 0, smx = 0, smy = 0;
    const img = new Image();
    img.onload = () => {
      try {
        const S = 128, c = document.createElement('canvas'); c.width = c.height = S;
        const x = c.getContext('2d'); x.drawImage(img, 0, 0, S, S);
        const d = x.getImageData(0, 0, S, S).data, cand = [];
        for (let y = 0; y < S; y++) for (let q = 0; q < S; q++) {
          const i = (y * S + q) * 4, r = d[i], g = d[i + 1], b = d[i + 2];
          const l = (r * .3 + g * .59 + b * .11) / 255, red = r > 110 && r > g * 2.2 && r > b * 2.2;
          if (l > .08 || red) cand.push(q, y, l, red ? 1 : 0);
        }
        const M = cand.length / 4;
        if (!M) throw new Error('empty');
        for (let n = 0; n < N; n++) {
          let k, tries = 0;
          do { k = (Math.random() * M | 0) * 4; } while (!cand[k + 3] && Math.random() > .15 + cand[k + 2] * 1.6 && ++tries < 20);
          const red = cand[k + 3], l = cand[k + 2];
          tx[n] = (cand[k] + Math.random() - .5) / S - .5;
          ty[n] = (cand[k + 1] + Math.random() - .5) / S - .5;
          tz[n] = (l - .35) * .26 + (red ? .08 : 0) + (Math.random() - .5) * .03;   // bright parts stand forward: the face has relief
          col[n] = red ? 2 : (l > .42 ? 1 : 0);
          const a = Math.random() * Math.PI * 2, rr = .5 + Math.random() * 1.0;  // unformed: a wide ring of ash around the face
          sx[n] = Math.cos(a) * rr; sz[n] = Math.sin(a) * rr - .15; sy[n] = (Math.random() - .5) * 1.3;
          dl[n] = Math.random(); sp[n] = .4 + Math.random() * .9; sq[n] = .9 + Math.random() * 1.4 + (red ? .3 : 0);
        }
        ready = true;
      } catch (e) { loader.classList.add('no-dust'); running = false; }
    };
    img.src = window.TW_SHADOW;
    const size = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5); W = innerWidth; H = innerHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    };
    size(); addEventListener('resize', size);
    const onMove = (e) => { mx = (e.clientX / W) * 2 - 1; my = (e.clientY / H) * 2 - 1; };
    addEventListener('pointermove', onMove, { passive: true });
    const sm = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
    function draw(now) {
      if (!running) return;
      requestAnimationFrame(draw);
      if (!ready) return;
      const t = now / 1000;
      const bt = burstT ? (now - burstT) / 1000 : 0;
      // done once the burst has flown, or once the loader is gone (it used to keep measuring a hidden face forever)
      const stop = () => { running = false; ctx.clearRect(0, 0, cv.width, cv.height); };
      if (bt > 1.6) return stop();
      const r = face.getBoundingClientRect();
      if (!r.width) { if (burstT) stop(); return; }
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2, fs = r.width;
      const lock = sm(.88, 1, p);                                  // at 100% it faces you, lined up with the real picture
      smx = lerp(smx, mx, .05); smy = lerp(smy, my, .05);
      const ry = (Math.sin(t * .45) * .4 + smx * .45) * (1 - lock), rx = (Math.sin(t * .31) * .14 + smy * .3) * (1 - lock);
      const cY = Math.cos(ry), sY = Math.sin(ry), cX = Math.cos(rx), sX = Math.sin(rx);
      const fade = (1 - lock * .55) * (bt ? Math.max(0, 1 - bt / 1.3) : 1);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      for (let c = 0; c < 3; c++) {
        ctx.fillStyle = C[c];
        for (let i = 0; i < N; i++) {
          if (col[i] !== c) continue;
          const e = sm(0, 1, (p * 1.35 - dl[i] * .45 - .04) / .5);
          // the ash still circling: it turns around the face and rises slowly
          const w = t * .32 * sp[i], ca = Math.cos(w), sa = Math.sin(w);
          const X = sx[i] * ca - sz[i] * sa, Z = sx[i] * sa + sz[i] * ca;
          const Y = sy[i] - ((t * .04 * sp[i] + dl[i]) % 1) * .3 + .15;
          let x = X + (tx[i] - X) * e, y = Y + (ty[i] - Y) * e, z = Z + (tz[i] * (1 - lock * .9) - Z) * e;
          x += Math.sin(t * 1.3 + i) * .002 * (1 - lock); y += Math.cos(t * 1.1 + i * 1.7) * .002 * (1 - lock);
          if (bt) { const k = bt * bt * (1.2 + sp[i] * 2.2); z += k; x *= 1 + k * .5; y *= 1 + k * .5; }
          const x1 = x * cY + z * sY, z1 = -x * sY + z * cY;
          const y1 = y * cX - z1 * sX, z2 = y * sX + z1 * cX;
          const s = 2.4 / (2.4 - z2);
          if (s <= 0 || s > 14) continue;
          const px = cx + x1 * s * fs, py = cy + y1 * s * fs;
          if (px < -20 || py < -20 || px > W + 20 || py > H + 20) continue;
          const a = (.22 + .78 * e) * (c === 0 ? .7 : 1) * fade * Math.min(1, s * .7);
          if (a < .01) continue;
          const q = sq[i] * s * (1 + (1 - e) * .5);
          ctx.globalAlpha = a; ctx.fillRect(px - q / 2, py - q / 2, q, q);
        }
      }
      ctx.globalAlpha = 1;
    }
    requestAnimationFrame(draw);
    return {
      setP(v) { p = v; },
      burst() {
        burstT = performance.now();
        cv.classList.add('free'); loader.appendChild(cv);            // leave the fading stage, fly over the opening halves
        removeEventListener('pointermove', onMove);
      }
    };
  }

  /* ------------------------------------------------------------ boot */
  async function boot() {
    const loader = $('#loader'), bar = $('#ldBar'), count = $('#ldCount');
    const ring = $('#ldRing'), status = $('#ldStatus'), ldClock = $('#ldClock');
    const deep = WEB ? memberAt(location.pathname) : -1;   // opened straight on someone's address, e.g. /Manok

    // a member's own link skips the intro: straight into their profile
    if (deep >= 0) {
      loader.style.display = 'none';
      readColors();
      voidField.resize();
      go('crew', true);
      typer($('#typed'), D.taglines && D.taglines.length ? D.taglines : ['isang mundo ng mga SUPERLIGHT.']);
      requestAnimationFrame(frame);
      document.body.classList.add('loaded');
      onResize();
      pvScene.warm(deep);
      profile.open(deep);
      // redraw once the real fonts are in; pictures made before that used a stand-in font, so they are made again
      if (document.fonts) document.fonts.ready.then(() => { onResize(); artMade.clear(); prepCovers(); });
      else prepCovers();
      return;
    }
    document.documentElement.classList.remove('deep');   // not a member after all: play the intro
    pvScene.warm(-1);   // get every profile's scene ready while the intro plays, so cards open at once
    const lines = [
      [0, 'ginigising ang mga patay'],
      [24, 'hinahasa ang mga talim'],
      [48, 'tinatawag ang angkan'],
      [72, 'binubuksan ang wrld'],
      [100, 'maligayang pagdating']
    ];
    let line = 0;
    const dust = makeDust(loader);
    const tickClock = () => {
      ldClock.textContent = new Date().toLocaleTimeString('en-US', { timeZone: 'Asia/Manila', hour12: true });
    };
    tickClock();
    const clockTimer = setInterval(tickClock, 1000);

    let shown = 0, goal = 86, done = false;
    const anim = () => {
      // creep slowly toward the goal while waiting, so it never looks stuck
      if (goal < 100) goal = Math.min(goal + .015, 96);
      shown = lerp(shown, goal, goal === 100 ? .09 : .045);
      if (goal === 100 && shown > 99.4) shown = 100;
      const p = shown / 100;
      loader.style.setProperty('--p', p.toFixed(4));
      if (dust) dust.setP(p);
      if (shown >= 100) loader.classList.add('full');
      bar.style.transform = `scaleX(${p.toFixed(4)})`;
      ring.style.strokeDasharray = `${shown.toFixed(2)} 100`;
      count.textContent = String(Math.floor(shown)).padStart(3, '0');
      let next = line;
      while (next + 1 < lines.length && shown >= lines[next + 1][0]) next++;
      if (next !== line) {
        line = next;
        status.textContent = lines[line][1];
        status.classList.remove('swap'); void status.offsetWidth; status.classList.add('swap');
      }
      if (shown < 100) requestAnimationFrame(anim); else done = true;
    };
    requestAnimationFrame(anim);

    const fonts = document.fonts
      ? Promise.all([
          document.fonts.load('20px "Noto Sans Tagalog"', 'ᜆᜄ'),
          document.fonts.load('20px "Pirata One"'),
          document.fonts.load('12px "JetBrains Mono"'),
          document.fonts.load('600 14px "Chakra Petch"')
        ]).catch(() => {})
      : Promise.resolve();
    await Promise.race([fonts, new Promise((r) => setTimeout(r, 2800))]);
    await new Promise((r) => setTimeout(r, 500));

    readColors();
    voidField.resize();
    go(location.hash.slice(1) || 'home', true);
    typer($('#typed'), D.taglines && D.taglines.length ? D.taglines : ['isang mundo ng mga SUPERLIGHT.']);
    requestAnimationFrame(frame);

    goal = 100;
    await new Promise((r) => { const w = () => (done ? r() : setTimeout(w, 40)); w(); });
    await new Promise((r) => setTimeout(r, reduce ? 0 : 450)); // let "maligayang pagdating" land
    clearInterval(clockTimer);
    if (reduce) loader.classList.add('done'); else slice(loader);
    if (dust) dust.burst();
    setTimeout(() => document.body.classList.add('loaded'), reduce ? 0 : 380);
    setTimeout(() => { loader.style.display = 'none'; onResize(); prepCovers(); }, reduce ? 400 : 1500);
  }

  // the exit: a blade draws across on the diagonal, then the screen comes apart in two along it
  function slice(loader) {
    const W = innerWidth, H = innerHeight, d = Math.min(H * .2, W * .12);
    const phi = Math.atan2(2 * d, W);
    const ux = Math.cos(phi), uy = -Math.sin(phi);   // along the cut, up to the right
    const nx = -Math.sin(phi), ny = -Math.cos(phi);  // straight off it, upward
    const slide = 30, far = H + 2 * d + 80;
    const set = (k, v) => loader.style.setProperty(k, v);
    set('--cut-a', `${H / 2 + d}px`); set('--cut-b', `${H / 2 - d}px`);
    set('--cut-len', `${Math.hypot(W, 2 * d) + 80}px`); set('--cut-rot', `${-phi}rad`);
    set('--s1x', `${-ux * slide}px`); set('--s1y', `${-uy * slide}px`);
    set('--s2x', `${-ux * slide * 2 + nx * far}px`); set('--s2y', `${-uy * slide * 2 + ny * far}px`);
    loader.classList.add('done');
    setTimeout(() => {
      const stage = loader.querySelector('.ld-stage'), spin = stage.querySelector('.ld-ring-spin');
      const turn = spin ? getComputedStyle(spin).transform : 'none';
      for (const side of ['a', 'b']) {
        const half = document.createElement('div');
        half.className = `ld-half ${side}`;
        const copy = stage.cloneNode(true);
        copy.querySelectorAll('canvas').forEach((c) => c.remove());
        const s = copy.querySelector('.ld-ring-spin');
        if (s) { s.style.animation = 'none'; s.style.transform = turn; }   // the ring text stays where it was, no jump
        const edge = document.createElement('i'); edge.className = 'ld-edge';
        half.append(copy, edge);
        loader.appendChild(half);
      }
      loader.classList.add('cut');
    }, 230);
  }
  boot();
})();
