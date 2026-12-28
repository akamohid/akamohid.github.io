const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mouse = matchMedia('(hover: hover) and (pointer: fine)').matches;

/* ---------- Light and dark theme ---------- */
const root = document.documentElement;
const isDark = () => root.dataset.theme === 'dark';
(() => {
  const btn = $('#themeBtn');
  const label = () => btn.setAttribute('aria-label', `Switch to ${isDark() ? 'light' : 'dark'} theme`);
  btn.addEventListener('click', () => {
    root.dataset.theme = isDark() ? 'light' : 'dark';
    try { localStorage.setItem('theme', root.dataset.theme); } catch (e) { /* private mode */ }
    label();
    dispatchEvent(new Event('themechange'));
  });
  label();
})();

/* ---------- Hero: 25 spectral bands drawn as a moving ridge field ---------- */
(() => {
  const cv = $('#heroCanvas'), hero = $('#hero'), ctx = cv.getContext('2d');
  const BANDS = 25;
  let w, h, px = -9999, tx = -9999, heat = 0, target = 0, visible = true, raf = 0;
  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  const PAL = {
    dark: { G: [0, 255, 179], C: [0, 212, 255], V: [255, 150, 190], fill: 'rgba(3,3,12,.72)', a0: .22, a1: .6 },
    light: { G: [0, 158, 112], C: [0, 130, 190], V: [214, 90, 160], fill: 'rgba(246,248,252,.72)', a0: .3, a1: .6 },
  };
  let pal = PAL.dark, ramp = [];
  const colour = t => (t < .5 ? mix(pal.V, pal.C, t * 2) : mix(pal.C, pal.G, (t - .5) * 2)).join(',');
  const paint = () => { pal = isDark() ? PAL.dark : PAL.light; ramp = Array.from({ length: BANDS }, (_, b) => colour(b / (BANDS - 1))); };
  paint();

  function size() {
    const d = Math.min(devicePixelRatio || 1, 2);
    w = hero.clientWidth; h = hero.clientHeight;
    cv.width = w * d; cv.height = h * d;
    ctx.setTransform(d, 0, 0, d, 0, 0);
  }
  function draw(ms) {
    const t = ms * .00032;
    ctx.clearRect(0, 0, w, h);
    px += (tx - px) * .35; heat += (target - heat) * .1;
    const top = h * .5, step = Math.max(8, w / 130), narrow = w < 768;
    for (let b = 0; b < BANDS; b++) {
      const k = b / (BANDS - 1);
      const base = top + Math.pow(k, 1.35) * h * .56;
      const amp = (narrow ? 26 : 38) + k * (narrow ? 50 : 95);
      ctx.beginPath();
      for (let x = -step; x <= w + step; x += step) {
        const u = x / w;
        // height rises to the right, so the headline on the left stays clear
        const env = narrow ? .55 : .12 + Math.pow(Math.max(0, u), 1.5) * 1.05;
        const n = Math.sin(u * 7 + t * 2.1 + b * .33) * .5
                + Math.sin(u * 15 - t * 2.9 + b * .71) * .28
                + Math.sin(u * 31 + t * 3.7 + b * 1.9) * .12;
        const near = Math.exp(-Math.pow((x - px) / 120, 2)) * heat;
        const y = base - Math.log(1 + Math.exp((n + .4) * 7)) / 7 * amp * env - near * amp * .85;
        x < 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.strokeStyle = `rgba(${ramp[b]},${pal.a0 + k * pal.a1})`;
      ctx.lineWidth = .8 + k * 1.1;
      ctx.stroke();
      ctx.lineTo(w + step, h + 40); ctx.lineTo(-step, h + 40); ctx.closePath();
      ctx.fillStyle = pal.fill;
      ctx.fill();
    }
  }
  function loop(ms) { draw(ms); raf = visible ? requestAnimationFrame(loop) : 0; }
  size();
  addEventListener('resize', () => { size(); if (calm) draw(4000); });
  addEventListener('themechange', () => { paint(); if (calm) draw(4000); });
  if (calm) return draw(4000);
  hero.addEventListener('pointermove', e => {
    if (target === 0) px = e.clientX;
    tx = e.clientX; target = 1;
  });
  hero.addEventListener('pointerleave', () => { target = 0; });
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !raf) raf = requestAnimationFrame(loop);
  }).observe(hero);
})();

/* ---------- Rotating headline ---------- */
(() => {
  const el = $('#rotatingText');
  const words = ['Deep Learning', 'Computer Vision', 'Data Engineering', 'Large Language Models'];
  if (calm) return;
  let i = 0, n = words[0].length, back = true;
  const tick = () => {
    n += back ? -1 : 1;
    el.textContent = words[i].slice(0, n);
    let wait = back ? 35 : 75;
    if (back && n === 0) { back = false; i = (i + 1) % words.length; wait = 250; }
    else if (!back && n === words[i].length) { back = true; wait = 2200; }
    setTimeout(tick, wait);
  };
  setTimeout(tick, 2600);
})();

/* ---------- Scroll: progress bar, nav state ---------- */
(() => {
  const bar = $('#progress'), nav = $('#navbar');
  const links = $$('.nav-links a'), secs = links.map(a => $(a.getAttribute('href')));
  let queued = false;
  const run = () => {
    queued = false;
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
    nav.classList.toggle('scrolled', scrollY > 40);
    let cur = -1;
    secs.forEach((s, i) => { if (s.getBoundingClientRect().top < innerHeight * .4) cur = i; });
    links.forEach((a, i) => a.classList.toggle('on', i === cur));
  };
  addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(run); } }, { passive: true });
  run();
})();

/* ---------- Mobile menu ---------- */
(() => {
  const btn = $('#hamburger'), menu = $('#mobileMenu');
  const set = open => { menu.classList.toggle('open', open); btn.setAttribute('aria-expanded', open); };
  btn.addEventListener('click', () => set(!menu.classList.contains('open')));
  $$('a', menu).forEach(a => a.addEventListener('click', () => set(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape') set(false); });
})();

/* ---------- Reveal and counters ---------- */
(() => {
  const count = el => {
    const end = +el.dataset.count, t0 = performance.now();
    const step = t => {
      const p = Math.min((t - t0) / 1500, 1);
      el.textContent = Math.round(end * (1 - Math.pow(1 - p, 4))).toLocaleString('en-US');
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const io = new IntersectionObserver(items => items.forEach(e => {
    if (!e.isIntersecting) return;
    io.unobserve(e.target);
    e.target.classList.add('visible');
    if (!calm) $$('[data-count]', e.target).forEach(count);
  }), { threshold: .12 });
  $$('.reveal').forEach(el => io.observe(el));
})();

/* ---------- Project filter ---------- */
(() => {
  const btns = $$('.filter-btn'), cards = $$('.project-card');
  btns.forEach(btn => btn.addEventListener('click', () => {
    btns.forEach(b => { const on = b === btn; b.classList.toggle('active', on); b.setAttribute('aria-pressed', on); });
    const f = btn.dataset.filter;
    let shown = 0;
    cards.forEach(c => {
      const show = f === 'all' || c.dataset.cat.split(' ').includes(f);
      c.classList.toggle('hidden', !show);
      if (!show) return;
      c.classList.add('visible');
      if (!calm) c.animate([{ opacity: 0, translate: '0 24px' }, { opacity: 1, translate: '0 0' }],
        { duration: 450, delay: shown++ * 45, fill: 'backwards', easing: 'cubic-bezier(.2,.7,.2,1)' });
    });
  }));
})();

/* ---------- Cards: soft light under the pointer ---------- */
if (mouse && !calm) {
  $$('.glow').forEach(el => el.addEventListener('pointermove', e => {
    const r = el.getBoundingClientRect();
    el.style.setProperty('--mx', e.clientX - r.left + 'px');
    el.style.setProperty('--my', e.clientY - r.top + 'px');
  }, { passive: true }));
}

/* ---------- Cursor ring: follows the dot with a light glide ---------- */
if (matchMedia('(hover:hover) and (pointer:fine)').matches && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
  const root = document.body, ring = document.createElement('div');
  ring.className = 'cursor-ring'; ring.setAttribute('aria-hidden', 'true'); ring.innerHTML = '<i>Open</i>';
  root.append(ring);
  const box = ring.firstChild, GLIDE = 40; // ms of lag, higher is heavier
  let x = 0, y = 0, last = 0, raf = 0, card = null, target = null;
  const now = { x: 0, y: 0, w: 30, h: 30, r: 15 };
  function goal() { // wrap a link or button, otherwise circle the dot
    if (target && target.isConnected) {
      const r = target.getBoundingClientRect(), h = r.height + 10;
      const round = parseFloat(getComputedStyle(target).borderTopLeftRadius) || 0;
      return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width + 16, h, r: Math.min(h / 2, Math.max(8, round + 5)) };
    }
    const d = card ? 56 : 30;
    return { x, y, w: d, h: d, r: d / 2 };
  }
  const place = () => {
    ring.style.transform = `translate3d(${now.x}px,${now.y}px,0) translate(-50%,-50%)`;
    ring.style.width = now.w + 'px'; ring.style.height = now.h + 'px'; box.style.borderRadius = now.r + 'px';
  };
  function frame(t) {
    const k = 1 - Math.exp(-Math.min(50, t - last) / GLIDE), g = goal(); last = t;
    let gap = 0;
    for (const i in now) { now[i] += (g[i] - now[i]) * k; gap += Math.abs(g[i] - now[i]); }
    if (gap < .3) Object.assign(now, g);
    place();
    raf = gap >= .3 || target ? requestAnimationFrame(frame) : 0;
  }
  const wake = () => { if (!raf) { last = performance.now() - 8; raf = requestAnimationFrame(frame); } };
  const look = el => {
    card = el && el.closest && el.closest('.project-card');
    root.classList.toggle('on-card', !!card);
    target = !card && el && el.closest ? el.closest('a,button') : null;
    root.classList.toggle('on-link', !!target);
    wake();
  };
  addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;
    x = e.clientX; y = e.clientY;
    if (!root.classList.contains('live')) { now.x = x; now.y = y; place(); root.classList.add('live'); }
    look(e.target);
  }, { passive: true });
  addEventListener('scroll', () => { if (root.classList.contains('live')) look(document.elementFromPoint(x, y)); }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { root.classList.remove('live'); target = null; });
}
