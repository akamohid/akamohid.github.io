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
    try { localStorage.setItem('theme-painted', root.dataset.theme); } catch (e) { /* private mode */ }
    label();
    dispatchEvent(new Event('themechange'));
  });
  label();
})();

/* ---------- Hero: an original painted landscape. Day and night versions. ---------- */
(() => {
  const cv = $('#heroCanvas'), hero = $('#hero'), ctx = cv.getContext('2d');
  const DAY = {
    sky: ['#5DB1E3', '#A3D7F0', '#F6F0D6'], cloud: ['#BDD3E2', '#E6EFF1', '#FFFFFF'],
    far: ['#8FB9C4', '#A9CBBF'], mid: ['#7FAE6A', '#A5C777'], near: ['#6BA24F', '#96C25A'], front: ['#4E8A41', '#3F7A3A'],
    leaf: ['#3E7440', '#5C9A4B', '#8CBF5C'], trunk: '#6B4A33', wall: '#F6E8CC', roof: '#C4552F', win: '#6E8FA0', path: '#E6CF9A',
    grass: ['#3F7A3A', '#5D9A45', '#86B952'], flower: ['#FFFFFF', '#FFD45E', '#F08A6B'],
  };
  const NIGHT = {
    sky: ['#101D42', '#2B4374', '#6E7BA0'], cloud: ['#33466F', '#4D6188', '#7E8FB0'],
    far: ['#33507A', '#3E5E7E'], mid: ['#2E5358', '#3A655F'], near: ['#26494A', '#315A52'], front: ['#1C3A3B', '#2C4A46'],
    leaf: ['#17332F', '#23463D', '#35604B'], trunk: '#2C2630', wall: '#8C8494', roof: '#6E3B42', win: '#FFD67A', path: '#5F6B74',
    grass: ['#1A3636', '#27504A', '#3A6A55'], flower: ['#D9E2F2', '#F3D58A', '#C98E9A'],
  };
  let w, h, d, P, still, clouds = [], blades = [], bits = [], stars = [], raf = 0, visible = true, last = 0, mill;
  let seed = 7;
  const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (seed / 2147483647) * (b - a); };
  const layer = (lw, lh) => { const c = document.createElement('canvas'); c.width = Math.max(1, lw * d); c.height = Math.max(1, lh * d); const g = c.getContext('2d'); g.scale(d, d); return [c, g]; };
  const lin = (g, y0, y1, cs) => { const q = g.createLinearGradient(0, y0, 0, y1); cs.forEach((c, i) => q.addColorStop(i / (cs.length - 1), c)); return q; };
  const disc = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };

  // A cloud is three passes of round puffs: shadow, body, then sunlit tops
  function cloud(cw, ch) {
    const [c, g] = layer(cw, ch), puffs = [];
    for (let i = 0; i < 46; i++) {
      const u = rnd(-1, 1), top = Math.pow(1 - Math.abs(u), .75), r = ch * rnd(.07, .17) * (.55 + top * .7);
      puffs.push([cw / 2 + u * cw * .39, ch * .8 - rnd(0, 1) * top * ch * .56, r]);
    }
    puffs.forEach(([x, y, r]) => disc(g, x + r * .12, y + r * .2, r, P.cloud[0]));
    puffs.forEach(([x, y, r]) => disc(g, x, y, r * .94, P.cloud[1]));
    puffs.forEach(([x, y, r]) => disc(g, x - r * .16, y - r * .2, r * .7, P.cloud[2]));
    // flat, hazy underside
    g.globalCompositeOperation = 'destination-out';
    const q = g.createLinearGradient(0, ch * .74, 0, ch * .96); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(1, 'rgba(0,0,0,1)');
    g.fillStyle = q; g.fillRect(0, ch * .7, cw, ch * .3);
    return c;
  }
  const ridge = (x, base, amp, f, p) => base - (Math.sin(x / w * f + p) * .6 + Math.sin(x / w * f * 2.3 + p * 2) * .28) * amp;
  function hill(g, base, amp, f, p, cs) {
    g.beginPath(); g.moveTo(-5, h + 5);
    for (let x = -5; x <= w + 10; x += 8) g.lineTo(x, ridge(x, base, amp, f, p));
    g.lineTo(w + 5, h + 5); g.closePath(); g.fillStyle = lin(g, base - amp, base + h * .16, cs); g.fill();
    // loose brush strokes along the slope
    g.save(); g.clip(); g.lineCap = 'round';
    for (let i = 0; i < w / 9; i++) {
      const x = rnd(0, w), y = ridge(x, base, amp, f, p) + rnd(3, h * .15), l = rnd(14, 60);
      g.strokeStyle = cs[rnd() < .5 ? 0 : 1]; g.globalAlpha = rnd(.12, .4); g.lineWidth = rnd(2, 7);
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - 3, x + l, y + rnd(-2, 7)); g.stroke();
    }
    g.restore();
  }
  function bush(g, x, y, s) {
    const n = 9, pts = Array.from({ length: n }, () => [x + rnd(-1, 1) * s, y - rnd(0, .9) * s, s * rnd(.32, .56)]);
    pts.forEach(([a, b, r]) => disc(g, a, b, r, P.leaf[0]));
    pts.forEach(([a, b, r]) => disc(g, a - r * .15, b - r * .2, r * .74, P.leaf[1]));
    pts.slice(0, 6).forEach(([a, b, r]) => disc(g, a - r * .3, b - r * .4, r * .34, P.leaf[2]));
  }
  function house(g, x, y, s) {
    g.fillStyle = P.wall; g.fillRect(x, y - s * .6, s, s * .62);
    g.fillStyle = P.roof; g.beginPath(); g.moveTo(x - s * .14, y - s * .56); g.lineTo(x + s * .5, y - s * 1.08); g.lineTo(x + s * 1.14, y - s * .56); g.closePath(); g.fill();
    g.fillStyle = P.win; g.fillRect(x + s * .16, y - s * .42, s * .2, s * .2); g.fillRect(x + s * .62, y - s * .42, s * .2, s * .2);
    if (isDark()) { const q = g.createRadialGradient(x + s / 2, y - s * .3, 0, x + s / 2, y - s * .3, s * 1.7); q.addColorStop(0, 'rgba(255,214,122,.4)'); q.addColorStop(1, 'rgba(255,214,122,0)'); g.fillStyle = q; g.fillRect(x - s * 1.5, y - s * 2, s * 4, s * 3.6); }
  }
  function tree(g, x, y, s) {
    g.strokeStyle = P.trunk; g.lineCap = 'round';
    [[0, 0, -.04, -.62, .1], [-.02, -.4, -.3, -.78, .055], [0, -.45, .28, -.82, .055]].forEach(([a, b, c, e, t]) => { g.lineWidth = s * t; g.beginPath(); g.moveTo(x + a * s, y + b * s); g.quadraticCurveTo(x + (a + c) / 2 * s + s * .03, y + (b + e) / 2 * s, x + c * s, y + e * s); g.stroke(); });
    const pts = Array.from({ length: 34 }, () => { const a = rnd(0, 6.28), q = Math.sqrt(rnd()); return [x + Math.cos(a) * q * s * .56, y - s * .95 + Math.sin(a) * q * s * .36, s * rnd(.11, .2)]; });
    pts.forEach(([a, b, r]) => disc(g, a + r * .1, b + r * .22, r, P.leaf[0]));
    pts.forEach(([a, b, r]) => disc(g, a, b, r * .82, P.leaf[1]));
    pts.forEach(([a, b, r]) => { // small leaf dabs, thicker where the light lands
      for (let i = 0; i < 30; i++) { const k = rnd(), q = Math.pow(rnd(), .7), an = rnd(2.6, 5.4); g.save(); g.translate(a + Math.cos(an) * q * r * .8, b + Math.sin(an) * q * r * .8); g.rotate(rnd(0, 3)); g.globalAlpha = rnd(.55, 1); g.fillStyle = k < .75 ? P.leaf[2] : P.leaf[0]; g.beginPath(); g.ellipse(0, 0, r * rnd(.05, .11), r * rnd(.025, .05), 0, 0, 7); g.fill(); g.restore(); } });
  }
  function build() {
    d = Math.min(devicePixelRatio || 1, 2); w = hero.clientWidth; h = hero.clientHeight; seed = 7; P = isDark() ? NIGHT : DAY;
    cv.width = w * d; cv.height = h * d; ctx.setTransform(d, 0, 0, d, 0, 0);
    const sm = w < 768, u = Math.min(w, 1500);
    clouds = (sm ? [[.95, .30, .9, 9], [.25, .1, .5, 5], [.8, .5, .62, 7]] : [[.8, .34, .5, 7], [1.02, .2, .32, 5], [.47, .12, .2, 4], [.6, .52, .26, 6]])
      .map(([x, y, s, v]) => { const cw = u * s * (sm ? 1.05 : 1), ch = cw * .55; return { img: cloud(cw, ch), x: x * w - cw / 2, y: y * h - ch / 2, w: cw, h: ch, v: v * .55 }; });
    stars = isDark() ? Array.from({ length: sm ? 70 : 170 }, () => [rnd(0, w), rnd(0, h * .55), rnd(.5, 1.7), rnd(0, 6.3)]) : [];
    let g; [still, g] = layer(w, h);
    hill(g, h * .70, h * .10, 5, 1.4, P.far);
    hill(g, h * .77, h * .07, 4.2, 3.9, P.mid);
    for (let i = 0; i < (sm ? 7 : 17); i++) { const x = rnd(0, w); bush(g, x, ridge(x, h * .77, h * .07, 4.2, 3.9) + 5, rnd(9, 19)); }
    const vx = w * (sm ? .56 : .58), hs = sm ? 15 : 21;
    [[0, 0, 1], [1.7, .25, .85], [3.1, -.05, 1.1], [4.9, .3, .9]].forEach(([a, b, s]) => { const x = vx + a * hs; house(g, x, ridge(x + hs / 2, h * .77, h * .07, 4.2, 3.9) + 6 + b * hs, hs * s); });
    const mx = w * (sm ? .13 : .74); mill = { x: mx, y: ridge(mx, h * .77, h * .07, 4.2, 3.9) - (sm ? 34 : 50), s: sm ? 24 : 36 };
    g.fillStyle = P.wall; g.beginPath(); g.moveTo(mill.x - mill.s * .3, mill.y + mill.s * 1.6); g.lineTo(mill.x - mill.s * .17, mill.y); g.lineTo(mill.x + mill.s * .17, mill.y); g.lineTo(mill.x + mill.s * .3, mill.y + mill.s * 1.6); g.fill();
    g.fillStyle = P.roof; g.beginPath(); g.arc(mill.x, mill.y, mill.s * .23, Math.PI, 0); g.fill();
    hill(g, h * .87, h * .05, 3.4, .6, P.near);
    g.strokeStyle = P.path; g.lineCap = 'round'; g.globalAlpha = 1;
    for (let i = 0; i <= 160; i++) { const k = i / 160, x = w * .6 + Math.sin(k * 4.4) * w * .07 * (1 - k * .3), y = h * (.845 + k * .15); g.lineWidth = 3 + k * k * 40; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 1, y + .5); g.stroke(); }
    g.globalAlpha = 1;
    if (!sm) tree(g, w * .905, h * .93, Math.min(h * .52, 430));
    else tree(g, w * .93, h * .95, h * .2);
    hill(g, h * .965, h * .02, 3, 2.2, P.front);
    blades = Array.from({ length: Math.round(w / (sm ? 4.5 : 5)) }, () => { const x = rnd(0, w); return { x, y: h + 4, l: rnd(16, sm ? 40 : 58), c: P.grass[Math.floor(rnd(0, 3))], b: rnd(1.6, 3.6), k: rnd(.7, 1.3), f: rnd() < .1 ? P.flower[Math.floor(rnd(0, 3))] : '' }; }).sort((a, b) => b.l - a.l);
    bits = Array.from({ length: sm ? 12 : 26 }, () => ({ x: rnd(0, w), y: rnd(h * .15, h * .95), p: rnd(0, 6.3), s: rnd(1.6, 3.4), v: rnd(.6, 1.3) }));
  }
  function draw(ms) {
    const t = ms / 1000, dt = Math.min(.05, Math.max(0, t - last)); last = t;
    const dark = isDark();
    ctx.fillStyle = lin(ctx, 0, h * .74, P.sky); ctx.fillRect(0, 0, w, h);
    stars.forEach(([x, y, r, p]) => { ctx.globalAlpha = .45 + .5 * Math.sin(t * 1.3 + p) ** 2; disc(ctx, x, y, r, '#FFF6DC'); });
    ctx.globalAlpha = 1;
    if (dark) {
      const x = w * .66, y = h * .17, q = ctx.createRadialGradient(x, y, 0, x, y, h * .32);
      q.addColorStop(0, 'rgba(255,240,200,.45)'); q.addColorStop(1, 'rgba(255,240,200,0)'); ctx.fillStyle = q; ctx.fillRect(x - h * .4, 0, h * .8, h * .6);
      disc(ctx, x, y, Math.min(w, h) * .05, '#FFF1CC');
    }
    clouds.forEach(c => { c.x += c.v * dt; if (c.x > w + 40) c.x = -c.w; ctx.globalAlpha = dark ? .7 : 1; ctx.drawImage(c.img, c.x, c.y, c.w, c.h); });
    ctx.globalAlpha = 1;
    ctx.drawImage(still, 0, 0, w, h);
    ctx.save(); ctx.translate(mill.x, mill.y); ctx.rotate(t * .5);
    for (let i = 0; i < 4; i++) { ctx.rotate(Math.PI / 2); ctx.fillStyle = dark ? '#B9B4C4' : '#FFF9EA'; ctx.fillRect(1, -mill.s * 1.05, mill.s * .2, mill.s * .85); ctx.fillStyle = P.trunk; ctx.fillRect(-1, -mill.s * 1.08, 2, mill.s * 1.08); }
    ctx.restore();
    // wind rolls through the grass in slow waves
    ctx.lineCap = 'round';
    blades.forEach(b => {
      const wind = (Math.sin(t * 1.25 - b.x * .006) * .6 + Math.sin(t * 2.3 - b.x * .017) * .25 + .35) * b.l * .42 * b.k;
      ctx.strokeStyle = b.c; ctx.lineWidth = b.b;
      ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.quadraticCurveTo(b.x + wind * .2, b.y - b.l * .6, b.x + wind, b.y - b.l); ctx.stroke();
      if (b.f) disc(ctx, b.x + wind, b.y - b.l, 3.6, b.f);
    });
    bits.forEach(f => {
      if (dark) {
        const x = f.x + Math.sin(t * .4 * f.v + f.p) * 30, y = Math.max(h * .6, f.y) + Math.sin(t * .6 * f.v + f.p) * 14, a = Math.max(0, Math.sin(t * f.v + f.p * 3)) ** 2, r = f.s * 5;
        const q = ctx.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(255,244,170,${a})`); q.addColorStop(1, 'rgba(255,220,110,0)'); ctx.fillStyle = q; ctx.fillRect(x - r, y - r, r * 2, r * 2);
      } else {
        f.x += (16 + Math.sin(t + f.p) * 9) * f.v * dt; f.y += (Math.sin(t * .8 + f.p) * 9 + 2.5) * dt;
        if (f.x > w + 10) f.x = -10; if (f.y > h) f.y = h * .15;
        ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(t * .8 * f.v + f.p); ctx.fillStyle = 'rgba(255,252,240,.92)'; ctx.beginPath(); ctx.ellipse(0, 0, f.s * 1.5, f.s * .75, 0, 0, 7); ctx.fill(); ctx.restore();
      }
    });
  }
  function loop(ms) { draw(ms); raf = visible ? requestAnimationFrame(loop) : 0; }
  build();
  let wait; addEventListener('resize', () => { clearTimeout(wait); wait = setTimeout(() => { build(); if (calm) draw(4000); }, 120); });
  addEventListener('themechange', () => { build(); if (calm) draw(4000); });
  if (calm) return draw(4000);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !raf) raf = requestAnimationFrame(loop); }).observe(hero);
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
