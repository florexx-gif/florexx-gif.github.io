
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  /* ---------- сначала показываем контент: reveal не должен зависеть от графики ---------- */
  const revealEls = $$('.reveal');
  if (reduced || !('IntersectionObserver' in window)) revealEls.forEach(el => el.classList.add('in'));
  else {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { threshold: .12 });
    revealEls.forEach(el => io.observe(el));
  }

  /* ---------- шапка и мобильное меню ---------- */
  const header = $('.site-head');
  const navToggle = $('.nav-toggle');
  const siteNav = $('#site-nav');

  function setMenu(open) {
    if (!navToggle || !siteNav) return;
    siteNav.classList.toggle('is-open', open);
    navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    navToggle.textContent = open ? 'закрыть' : 'меню';
  }

  if (navToggle && siteNav) {
    navToggle.addEventListener('click', () => setMenu(!siteNav.classList.contains('is-open')));
    header.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('click', e => {
      if (siteNav.classList.contains('is-open') && !header.contains(e.target)) setMenu(false);
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && siteNav.classList.contains('is-open')) {
        setMenu(false);
        navToggle.focus();
      }
    });
    const desktopNav = matchMedia('(min-width: 1021px)');
    const closeOnDesktop = () => { if (desktopNav.matches) setMenu(false); };
    if (desktopNav.addEventListener) desktopNav.addEventListener('change', closeOnDesktop);
    else if (desktopNav.addListener) desktopNav.addListener(closeOnDesktop);
  }

  /* ---------- активный пункт меню при прокрутке ---------- */
  const navLinks = $$('.site-nav a[href^="#"]');
  const spySections = [...new Set(navLinks.map(a => a.getAttribute('href').slice(1)))]
    .map(id => document.getElementById(id))
    .filter(Boolean);
  let spyQueued = false;

  function updateSpy() {
    spyQueued = false;
    let current = '';
    const probe = Math.min(innerHeight * .35, 260);
    for (const sec of spySections) {
      if (sec.getBoundingClientRect().top <= probe) current = sec.id;
      else break;
    }
    if (scrollY + innerHeight >= document.documentElement.scrollHeight - 2) current = 'contact';
    for (const a of navLinks) {
      const on = a.getAttribute('href') === '#' + current;
      a.classList.toggle('is-active', on);
      if (on) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    }
  }

  function queueSpy() {
    if (spyQueued) return;
    spyQueued = true;
    requestAnimationFrame(updateSpy);
  }

  addEventListener('scroll', queueSpy, { passive: true });
  addEventListener('resize', queueSpy);
  updateSpy();

  /* ---------- акцентный цвет ---------- */
  const accent = '#ff7089';
  const hexRgb = h => {
    const n = parseInt(h.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };

  /* ================= декоративная графика: модели ================= */
  function polySegs(pts, k, close = true, z = 0) {
    const out = [];
    for (let i = 0; i < pts.length - 1; i++) out.push({ p: [[pts[i][0], pts[i][1], z], [pts[i + 1][0], pts[i + 1][1], z]], k });
    if (close) out.push({ p: [[pts[pts.length - 1][0], pts[pts.length - 1][1], z], [pts[0][0], pts[0][1], z]], k });
    return out;
  }
  function rrPts(w, h, r, seg = 4, cx = 0, cy = 0) {
    const hw = w / 2 - r, hh = h / 2 - r, pts = [];
    const corners = [[hw, hh, 0, Math.PI / 2], [-hw, hh, Math.PI / 2, Math.PI], [-hw, -hh, Math.PI, Math.PI * 1.5], [hw, -hh, Math.PI * 1.5, Math.PI * 2]];
    for (const [ax, ay, a0, a1] of corners)
      for (let i = 0; i <= seg; i++) {
        const a = a0 + (a1 - a0) * i / seg;
        pts.push([cx + ax + Math.cos(a) * r, cy + ay + Math.sin(a) * r]);
      }
    return pts;
  }
  const hexPts = (r, cx, cy) => {
    const pts = [];
    for (let i = 0; i < 6; i++) { const a = Math.PI / 3 * i + Math.PI / 6; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
    return pts;
  };
  const circPts = (r, cx, cy, n = 12) => {
    const pts = [];
    for (let i = 0; i < n; i++) { const a = Math.PI * 2 * i / n; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
    return pts;
  };
  const rectPts = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  const line = (x1, y1, x2, y2, k, z = 0) => ({ p: [[x1, y1, z], [x2, y2, z]], k });

  const MODELS = {
    window: { label: 'окно браузера', segs: (() => {
      const S = [];
      S.push(...polySegs(rrPts(3.4, 2.3, .16), 'l'));
      S.push(line(-1.62, .65, 1.62, .65, 'd'));
      [[-1.42, .9], [-1.22, .9], [-1.02, .9]].forEach(([x, y]) => S.push(...polySegs(hexPts(.05, x, y), 'd')));
      S.push(...polySegs(rrPts(1.6, .22, .11, 4, .3, .9), 'd'));
      [[-1.42, .42, .75, 'a'], [-1.24, .185, 1.5, 'l'], [-1.24, -.05, 1.05, 'l'], [-1.06, -.285, 1.75, 'a'], [-1.06, -.52, .8, 'l'], [-.88, -.755, 1.3, 'd']]
        .forEach(([x, y, len, k]) => S.push(line(x, y, x + len, y, k)));
      S.push(line(1.56, .5, 1.56, -.95, 'd'));
      S.push(line(1.56, .5, 1.56, .05, 'a'));
      S.push(...polySegs([[1.35, -.62], [1.35, -1.12], [1.47, -1.01], [1.55, -1.17], [1.63, -1.13], [1.55, -.98], [1.7, -.98]], 'a', true, .55));
      S.push(line(-2.5, .5, -2.34, .34, 'd', .35));
      S.push(line(-2.34, .34, -2.5, .18, 'd', .35));
      S.push(line(-2.2, .56, -2.02, .12, 'a', .35));
      S.push(line(-1.88, .5, -1.72, .34, 'd', .35));
      S.push(line(-1.72, .34, -1.88, .18, 'd', .35));
      return S;
    })() },
    badge: { label: 'бейдж', segs: (() => {
      const S = [];
      S.push(...polySegs(rrPts(2.6, 1.7, .12), 'l'));
      S.push(...polySegs(rectPts(-1.1, -.45, .7, .7), 'd'));
      S.push(...polySegs(circPts(.14, -.75, -.02), 'd'));
      S.push(...polySegs(circPts(.06, 0, .62), 'd'));
      S.push(line(-.15, .25, 1.15, .25, 'a'));
      S.push(line(-.15, 0, 1.35, 0, 'd'));
      S.push(line(-.15, -.25, .95, -.25, 'd'));
      S.push(line(-.15, -.5, .65, -.5, 'd'));
      return S;
    })() },
    chart: { label: 'цифры', segs: (() => {
      const S = [];
      S.push(line(-1.2, -1.15, -1.2, 1.15, 'd'));
      S.push(line(-1.2, -1.15, 1.35, -1.15, 'd'));
      [[-0.95, .7, 'l'], [-0.3, 1.25, 'l'], [0.35, .95, 'l'], [1.0, 1.6, 'a']].forEach(([x, h, k]) => {
        S.push(...polySegs(rectPts(x, -1.15, .45, h), k));
      });
      return S;
    })() },
    uikit: { label: 'UI-кит', segs: (() => {
      const S = [];
      S.push(...polySegs(rrPts(1.4, .5, .25, 4, -.6, .7), 'l'));
      S.push(line(-1.1, .7, -.1, .7, 'a'));
      S.push(...polySegs(rrPts(.9, .4, .2, 4, .75, .7), 'd'));
      S.push(...polySegs(circPts(.14, .55, .7), 'a'));
      S.push(line(-1.2, -.1, 1.2, -.1, 'd'));
      S.push(...polySegs(circPts(.12, .3, -.1), 'a'));
      S.push(...polySegs(rectPts(-1.2, -.95, .4, .4), 'd'));
      S.push(line(-1.12, -.75, -1.02, -.63, 'a'));
      S.push(line(-1.02, -.63, -.86, -.85, 'a'));
      S.push(...polySegs(rrPts(1.7, .45, .1, 4, .35, -.75), 'd'));
      return S;
    })() },
    terminal: { label: 'терминал', segs: (() => {
      const S = [];
      S.push(...polySegs(rrPts(3.0, 2.0, .12), 'l'));
      S.push(line(-1.5, .7, 1.5, .7, 'd'));
      [[-1.25, .85], [-1.08, .85], [-.91, .85]].forEach(([x, y]) => S.push(...polySegs(hexPts(.045, x, y), 'd')));
      S.push(line(-1.2, .45, -1.05, .3, 'a'));
      S.push(line(-1.05, .3, -1.2, .15, 'a'));
      S.push(line(-.9, .3, .3, .3, 'a'));
      S.push(line(-1.2, -.05, .8, -.05, 'd'));
      S.push(line(-1.2, -.35, .1, -.35, 'd'));
      S.push(...polySegs(rectPts(.25, -.47, .14, .24), 'a'));
      return S;
    })() },
    briefcase: { label: 'кейс', segs: (() => {
      const S = [];
      S.push(...polySegs(rrPts(2.6, 1.7, .14, 4, 0, -.25), 'l'));
      S.push(...polySegs(rrPts(1.0, .5, .12, 4, 0, .85), 'd'));
      S.push(line(-1.3, -.25, 1.3, -.25, 'd'));
      S.push(...polySegs(rectPts(-.15, -.36, .3, .22), 'a'));
      return S;
    })() },
    calculator: { label: 'смета', segs: (() => {
      const S = [];
      S.push(...polySegs(rrPts(2.0, 2.7, .15), 'l'));
      S.push(...polySegs(rrPts(1.5, .55, .08, 4, 0, .85), 'd'));
      S.push(line(-.6, .85, .6, .85, 'a'));
      let n = 0;
      for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++) {
        n++;
        S.push(...polySegs(rectPts(-.72 + col * .55, .15 - row * .45, .3, .3), n === 9 ? 'a' : 'd'));
      }
      return S;
    })() },
    layers: { label: 'стопка планов', segs: (() => {
      const S = [];
      [[.85, 'a'], [.05, 'l'], [-.75, 'd']].forEach(([cy, k]) => {
        S.push(...polySegs([[0, cy + .5], [1.3, cy], [0, cy - .5], [-1.3, cy]], k));
      });
      return S;
    })() },
    bubble: { label: 'ответ', segs: (() => {
      const S = [];
      S.push(...polySegs(rrPts(2.8, 1.7, .3, 5, 0, .3), 'l'));
      S.push(...polySegs([[-.75, -.55], [-.95, -1.15], [-.35, -.55]], 'l'));
      [[-.5, 'd'], [0, 'a'], [.5, 'd']].forEach(([x, k]) => S.push(...polySegs(circPts(.1, x, .3), k)));
      return S;
    })() },
    envelope: { label: 'письмо', segs: (() => {
      const S = [];
      S.push(...polySegs(rrPts(2.8, 1.9, .1), 'l'));
      S.push(line(-1.4, .95, 0, -.15, 'a'));
      S.push(line(0, -.15, 1.4, .95, 'a'));
      return S;
    })() }
  };

  /* ---------- где объект живёт в каждом разделе ---------- */
  const FIGS = [
    { id: 'hero',       m: 'window',     side: 'hero', y: .44, s: 112 },
    { id: 'about',      m: 'badge',      side: 'about', y: .46, s: 112 },
    { id: 'stats',      m: 'chart',      side: 'l',    y: .52, s: 62 },
    { id: 'skills',     m: 'uikit',      side: 'r',    y: .48, s: 66 },
    { id: 'experience', m: 'briefcase',  side: 'r',    y: .50, s: 66 },
    { id: 'examples',   m: 'calculator', side: 'r',    y: .50, s: 58 },
    { id: 'project',    m: 'window',     side: 'pr',   y: .54, s: 90, drag: true },
    { id: 'contact',    m: 'envelope',   side: 'l',    y: .30, s: 66 }
  ];

  const cv = $('#deco');
  const ctx = cv.getContext('2d');
  const wide = matchMedia('(min-width: 1250px)');

  const state = {
    x: 0, y: 0, s: 100, rx: -.16, ry: .42, vy: 0,
    heroY: 0, figIdx: 0, model: 'window', prevModel: 'window', morphT0: -1e9
  };
  function measure() {
    const heroBox = document.querySelector('.hero-fig-space');
    if (heroBox) {
      const r = heroBox.getBoundingClientRect();
      state.heroY = r.top + scrollY + r.height / 2;
    }
  }
  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    cv.width = Math.max(1, Math.round(innerWidth * dpr));
    cv.height = Math.max(1, Math.round(innerHeight * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    measure();
  }
  function figX(side) {
    const vw = innerWidth, content = 1120;
    const leftC = (vw - content) / 2, rightC = leftC + content;
    if (side === 'r') return (rightC + vw) / 2;
    if (side === 'l') return leftC / 2;
    if (side === 'hero') return rightC - 240;
    if (side === 'pr') return rightC - 205;
    if (side === 'about') {
      const h2 = document.querySelector('.about-grid h2');
      if (h2) {
        const r = h2.getBoundingClientRect();
        return r.left + r.width / 2;
      }
    }
    return vw / 2;
  }
  function targets() {
    const probe = Math.min(innerHeight * .35, 260);
    let i = 0;
    for (let k = 0; k < FIGS.length; k++) {
      const el = document.getElementById(FIGS[k].id);
      if (el && el.getBoundingClientRect().top <= probe) i = k;
      else break;
    }
    if (scrollY + innerHeight >= document.documentElement.scrollHeight - 2) i = FIGS.length - 1;
    const f = FIGS[i];
    state.figIdx = i;
    if (f.m !== state.model) {
      state.prevModel = state.model;
      state.model = f.m;
      state.morphT0 = performance.now();
    }
    let y;
    if (f.id === 'hero' && state.heroY) {
      y = state.heroY - scrollY;
    } else {
      const r = document.getElementById(f.id).getBoundingClientRect();
      y = clamp(r.top + r.height * f.y, 120, Math.min(innerHeight - 180, innerHeight * .64));
    }
    return { x: figX(f.side), y, s: f.s };
  }

  function draw(t, now) {
    if (!wide.matches) return;
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    const tg = targets();
    state.x = lerp(state.x || tg.x, tg.x, .1);
    state.y = lerp(state.y || tg.y, tg.y, .1);
    state.s = lerp(state.s || tg.s, tg.s, .1);

    let scaleMul = 1, alphaMul = 1, spin = 0;
    const mp = (now - state.morphT0) / 450;
    const modelName = mp < 1 ? (mp < .5 ? state.prevModel : state.model) : state.model;
    if (mp < 1) {
      const w = Math.sin(Math.PI * clamp(mp, 0, 1));
      scaleMul = 1 - .4 * w;
      alphaMul = 1 - .35 * w;
      spin = .12 * (1 - clamp(mp, 0, 1));
    }
    state.ry += .0035 + spin;
    state.rx = -.16 + Math.sin(t * .3) * .05;

    const segs = MODELS[modelName].segs;
    const unit = state.s * scaleMul * clamp(innerWidth / 1400, .6, 1.2);
    const persp = 5.2, dist = 7.6;
    const cY = Math.cos(state.ry), sY = Math.sin(state.ry), cX = Math.cos(state.rx), sX = Math.sin(state.rx);
    const acc = hexRgb(accent);
    const proj = segs.map(s => {
      const out = []; let z = 0;
      for (const [x, y, zz] of s.p) {
        const x1 = x * cY + zz * sY, z1 = -x * sY + zz * cY;
        const y1 = y * cX - z1 * sX, z2 = y * sX + z1 * cX;
        const d = persp / (dist - z2);
        out.push([state.x + x1 * d * unit, state.y - y1 * d * unit]);
        z += z2;
      }
      return { a: out[0], b: out[1], k: s.k, z: z / 2 };
    }).sort((m, n) => m.z - n.z);
    const lw = Math.max(1, unit / 82);
    ctx.globalAlpha = .92 * alphaMul;
    for (const s of proj) {
      const al = clamp(.32 + (s.z + 2) * .24, .3, 1);
      const c = s.k === 'a' ? acc : (s.k === 'l' ? [232, 234, 228] : [143, 160, 170]);
      ctx.strokeStyle = 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + al.toFixed(2) + ')';
      ctx.lineWidth = s.k === 'd' ? lw * .66 : lw;
      ctx.beginPath(); ctx.moveTo(s.a[0], s.a[1]); ctx.lineTo(s.b[0], s.b[1]); ctx.stroke();
    }
    ctx.globalAlpha = .75 * alphaMul;
    ctx.font = '600 11px ui-monospace, Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(143,160,170,.95)';
    /* у hero подпись не нужна; в «Этот сайт» окно подписываем */
    if (!(modelName === 'window' && state.figIdx === 0)) ctx.fillText(MODELS[modelName].label, state.x, state.y + unit * 1.55 + 18);
    ctx.globalAlpha = 1;
  }

  /* drag when the window is in the angle section */
  let drag = null;
  addEventListener('pointerdown', e => {
    const fig = FIGS[state.figIdx];
    if (!fig || !fig.drag || !wide.matches) return;
    if (e.target.closest('a,button,input,label,textarea,select,summary,details')) return;
    const dx = e.clientX - state.x, dy = e.clientY - state.y;
    if (Math.hypot(dx, dy) < state.s * 2.4) {
      drag = { x: e.clientX, y: e.clientY };
      e.preventDefault();
    }
  });
  addEventListener('pointermove', e => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    state.ry += dx * .008;
    state.rx = clamp(state.rx + dy * .006, -1.25, 1.25);
    state.vy = dx * .008;
    drag = { x: e.clientX, y: e.clientY };
    if (reduced) draw(performance.now() / 1000, performance.now());
  });
  ['pointerup', 'pointercancel'].forEach(ev => addEventListener(ev, () => { drag = null; }));

  /* scroll velocity tilt */
  let lastY = scrollY, vel = 0;
  addEventListener('scroll', () => { vel += ((scrollY - lastY) - vel) * .2; lastY = scrollY; }, { passive: true });

  function drawStatic() {
    resize();
    state.x = figX('hero');
    state.y = state.heroY ? state.heroY - scrollY : .42 * innerHeight;
    state.s = 112;
    state.rx = -.16; state.ry = .42; state.model = state.prevModel = 'window';
    draw(0, performance.now());
  }

  let rafId = 0;
  let t0 = performance.now();
  function frame(ts) {
    rafId = 0;
    if (!wide.matches || reduced) return;
    const t = (ts - t0) / 1000;
    vel *= .9;
    state.ry += vel * .0004;
    draw(t, ts);
    rafId = requestAnimationFrame(frame);
  }

  function stopDeco() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    ctx.clearRect(0, 0, innerWidth, innerHeight);
  }

  function syncDeco() {
    if (!wide.matches) {
      stopDeco();
      return;
    }
    resize();
    if (reduced) {
      drawStatic();
      return;
    }
    if (!rafId) {
      t0 = performance.now();
      rafId = requestAnimationFrame(frame);
    }
  }

  addEventListener('resize', syncDeco);
  if (wide.addEventListener) wide.addEventListener('change', syncDeco);
  else if (wide.addListener) wide.addListener(syncDeco);
  addEventListener('load', measure);
  if ('ResizeObserver' in window) new ResizeObserver(measure).observe(document.body);
  syncDeco();
})();
