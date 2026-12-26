// The intro: a swarm of cursors draws and types this page live, like a shared design file.
// The page is complete without it. It is skipped for reduced motion and for links to a section.
{
  const $ = (id) => document.getElementById(id);
  const bar = $('bar');
  const COLORS = ['#ff7a5c', '#a78bfa', '#3fd0e8', '#4ade80', '#facc15', '#f9a8d4', '#fb923c', '#7dd3fc'];
  const BLUE = '#18a8f5';
  const RED = '#ff443a';
  const TEXT = '.me span, .pill nav a, .ver, .hi, .name span, .role, .lead, .acts a, .nums li, .pic figcaption, .n, .k, .side h3, .side p, .stack li, .strip, .label, h2, .sub, .prose p, blockquote, .rules h3, .rules p, .badge, .meta, .big, .about, .tiles b, .tiles span, .shot figcaption, h4, .tip, .tabs button, h5, .layer > p, .chips li, .trio h3, .trio .box > p, .dots li, .id, .grid h3, .grid .box > p, .mail a, .mail button, .links a, .fine';
  const BOX = '.pill, .me i, .name, .nums, .box, .tiles li, .layer, .rules li';
  const IMG = '.giant, .pic, .film, .art, .ribbons, .viz';
  const COPIES = '.tiles li, .trio .box, .grid .box'; // drawn as a copy of the one before

  const canvas = document.createElement('canvas');
  canvas.id = 'stage';
  const ctx = canvas.getContext('2d');
  const canType = 'highlights' in CSS && typeof Highlight === 'function';
  const untyped = canType ? new Highlight() : null;
  if (canType) CSS.highlights.set('untyped', untyped);

  let W = 0, H = 0;
  let layers = [], agents = [];
  let mode = 'off'; // scan, build, swarm, off
  let touring = true, speed = 1;
  let clock = 0, spent = 0, last = 0, scanLeft = 0, done = 0, raf = 0;
  const mouse = { x: 0, y: 0 };

  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const ease = (t) => (t < .5 ? 4 * t * t * t : 1 - ((-2 * t + 2) ** 3) / 2);
  const mix = (a, b, t) => a + (b - a) * t;

  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // ---------- layers: every piece of the page that gets drawn ----------
  function collect() {
    const main = document.body;
    const seen = new Map();
    const add = (selector, kind) => main.querySelectorAll(selector).forEach((el) => {
      if (seen.has(el) || el.closest('.bar') || !el.getClientRects().length) return;
      seen.set(el, { el, kind, state: 'wait', fixed: !!el.closest('.pill') });
    });
    add(IMG, 'img'); add(BOX, 'box'); add(TEXT, 'text');
    for (const l of seen.values()) {
      let p = l.el.parentElement;
      while (p && !seen.has(p)) p = p.parentElement;
      l.parent = p ? seen.get(p) : null;
      if (l.el.matches(COPIES)) {
        const prev = l.el.previousElementSibling;
        if (prev && seen.has(prev)) l.from = seen.get(prev);
      }
      const r = l.el.getBoundingClientRect();
      l.top = r.top + scrollY; l.left = r.left;
    }
    return [...seen.values()].sort((a, b) => a.top - b.top || a.left - b.left);
  }

  function show(l) {
    if (l.state === 'done') return;
    l.state = 'done';
    l.el.removeAttribute('data-wait');
    l.el.style.clipPath = '';
    if (l.range) { untyped.delete(l.range); l.range = null; }
    done += 1;
  }

  // ---------- typing: hide everything after the caret without touching the text ----------
  function startTyping(l) {
    l.el.removeAttribute('data-wait');
    const walk = document.createTreeWalker(l.el, NodeFilter.SHOW_TEXT);
    l.nodes = [];
    l.chars = 0;
    while (walk.nextNode()) { l.nodes.push([walk.currentNode, l.chars]); l.chars += walk.currentNode.length; }
    if (canType && l.nodes.length) {
      l.range = new Range();
      l.range.selectNodeContents(l.el);
      untyped.add(l.range);
    }
  }
  function typeTo(l, part) {
    const at = Math.floor(l.chars * part);
    if (!l.range) { l.el.style.clipPath = `inset(-8px ${100 - part * 100}% -8px -8px)`; return null; }
    let hit = l.nodes[0];
    for (const n of l.nodes) if (n[1] <= at) hit = n;
    const offset = Math.min(at - hit[1], hit[0].length);
    l.range.setStart(hit[0], offset);
    const caret = new Range();
    caret.setStart(hit[0], Math.max(0, offset - 1));
    caret.setEnd(hit[0], offset);
    const r = caret.getClientRects();
    return r.length ? r[r.length - 1] : null;
  }

  // ---------- agents ----------
  function makeAgents() {
    const count = W < 700 ? 11 : 20;
    $('faces').replaceChildren(...COLORS.slice(0, 5).map((c) => { const i = document.createElement('i'); i.style.background = c; return i; }));
    agents = Array.from({ length: count }, (_, i) => {
      const a = Math.random() * 6.283;
      return {
        color: COLORS[i % COLORS.length], x: W / 2 + Math.cos(a) * W * .4, y: H / 2 + Math.sin(a) * H * .4,
        vx: 0, vy: 0, orbit: 74 + Math.random() * 90, seed: Math.random() * 100, job: null, face: 'arrow', turn: 0,
      };
    });
  }

  // Circle round a point, keeping a little distance from each other.
  function flock(a, cx, cy, dt, reach = 1) {
    const dx = a.x - cx, dy = a.y - cy, d = Math.hypot(dx, dy) || 1;
    const pull = clamp((d - a.orbit * reach) / 60, -1, 3);
    const spin = 270 + 50 * Math.sin(clock * .8 + a.seed);
    let ax = (-dy / d) * spin - (dx / d) * pull * 240;
    let ay = (dx / d) * spin - (dy / d) * pull * 240;
    for (const b of agents) {
      if (b === a) continue;
      const ex = a.x - b.x, ey = a.y - b.y, e = ex * ex + ey * ey;
      if (e < 800 && e > .01) { ax += ex * 12; ay += ey * 12; }
    }
    const k = 1 - .012 ** dt;
    a.vx += (ax - a.vx) * k; a.vy += (ay - a.vy) * k;
    a.x += a.vx * dt; a.y += a.vy * dt;
    a.face = 'arrow';
    a.turn = Math.atan2(a.vy, a.vx) + Math.PI * .75;
  }
  function wander(a, dt) {
    const tx = W * (.5 + .44 * Math.sin(clock * .23 + a.seed * 7)), ty = H * (.5 + .4 * Math.cos(clock * .31 + a.seed * 3));
    a.x += (tx - a.x) * dt * .9; a.y += (ty - a.y) * dt * .9;
    a.face = 'arrow'; a.turn *= .9;
  }

  function onScreen(l) {
    const r = l.el.getBoundingClientRect();
    return r.top < H * .96 && r.bottom > 0;
  }
  function assign() {
    const free = agents.filter((a) => !a.job);
    if (!free.length) return;
    const ready = [];
    for (const l of layers) {
      if (l.state === 'wait' && !l.el.getClientRects().length) show(l); // filtered out meanwhile
      if (l.state !== 'wait' || (l.parent && l.parent.state !== 'done')) continue;
      if (l.from && l.from.state !== 'done') continue;
      if (onScreen(l)) ready.push(l);
      if (ready.length >= free.length) break;
    }
    for (const l of ready) {
      const r = (l.from || l).el.getBoundingClientRect();
      let best = 0;
      free.forEach((a, i) => { if (Math.hypot(a.x - r.left, a.y - r.top) < Math.hypot(free[best].x - r.left, free[best].y - r.top)) best = i; });
      const a = free.splice(best, 1)[0];
      l.state = 'busy';
      a.job = { l, phase: 'go', t: -Math.random() * .25, sx: a.x, sy: a.y, bend: (Math.random() - .5) * 120 };
    }
    // Nothing left to do here and the visitor is steering: finish the rest quietly.
    if (!ready.length && !touring && free.length === agents.length) {
      const l = layers.find((x) => x.state === 'wait');
      if (l) show(l);
    }
  }

  const SPAN = {
    go: () => .42,
    draw: (l, r) => (l.from ? .55 : clamp(Math.hypot(r.width, r.height) / 1500, .16, .55)),
    fill: (l) => (l.kind === 'text' ? clamp((l.chars || 10) / 95, .2, 1.5) : l.kind === 'img' ? .75 : .12),
  };

  function work(a, dt) {
    const j = a.job, l = j.l, r = l.el.getBoundingClientRect();
    if (l.state === 'done') { a.job = null; return; }
    j.t += dt;
    const u = clamp(j.t / SPAN[j.phase](l, r));
    const e = ease(u);
    a.turn = 0;
    if (j.phase === 'go') {
      const s = l.from ? l.from.el.getBoundingClientRect() : r;
      const gx = l.from ? s.left + s.width / 2 : s.left, gy = l.from ? Math.min(s.top + 40, s.top + s.height / 2) : s.top;
      a.x = mix(j.sx, gx, e) + Math.sin(e * Math.PI) * j.bend;
      a.y = mix(j.sy, gy, e) - Math.sin(e * Math.PI) * j.bend * .5;
      a.face = u > .7 && !l.from ? 'cross' : 'arrow';
    } else if (j.phase === 'draw') {
      if (l.from) {
        const s = l.from.el.getBoundingClientRect();
        const x = mix(s.left, r.left, e), y = mix(s.top, r.top, e);
        ghost(x, y, r.width, r.height);
        a.x = x + r.width / 2; a.y = y + Math.min(40, r.height / 2);
        if (u > .8) gap(s, r);
      } else {
        const w = r.width * e, h = r.height * e;
        select(r.left, r.top, w, h, l.kind !== 'text', r);
        if (l.kind === 'img') picture(r.left, r.top, w, h);
        a.x = r.left + w; a.y = r.top + h;
        a.face = 'cross';
      }
    } else if (l.kind === 'text') {
      const c = typeTo(l, u);
      outline(r);
      const x = c ? c.right : r.left + r.width * u, y = c ? c.top : r.top, h = c ? c.height : r.height;
      ctx.fillStyle = '#fff';
      ctx.fillRect(x + 1, y + 2, 1.5, h - 4);
      a.x = mix(a.x, x + 12, .4); a.y = mix(a.y, y + h * .8, .4);
      a.face = 'beam';
    } else if (l.kind === 'img') {
      l.el.style.clipPath = `inset(-30px -30px ${100 - e * 100 - (u === 1 ? 10 : 0)}% -30px)`;
      const y = r.top + r.height * e;
      ctx.fillStyle = `rgba(150,155,165,${.5 * (1 - e * .3)})`;
      ctx.fillRect(r.left, y, r.width, r.height * (1 - e));
      select(r.left, r.top, r.width, r.height, false, r);
      a.x = r.right; a.y = r.bottom;
    } else {
      select(r.left, r.top, r.width, r.height, false, r);
    }
    if (u < 1) return;
    j.t = 0;
    if (j.phase === 'go') { j.phase = 'draw'; return; }
    if (j.phase === 'draw') {
      j.phase = 'fill';
      if (l.kind === 'text') startTyping(l);
      else { l.el.removeAttribute('data-wait'); if (l.kind === 'img') l.el.style.clipPath = 'inset(0 0 100% 0)'; }
      return;
    }
    show(l);
    globalThis.landed?.(); // a soft note, see sound.js
    a.job = null;
  }

  // ---------- drawing on the glass ----------
  function outline(r) {
    ctx.strokeStyle = BLUE; ctx.lineWidth = 1.2;
    ctx.strokeRect(r.left - 3, r.top - 2, r.width + 6, r.height + 4);
  }
  function tag(text, x, y, color) {
    ctx.font = '700 11px Mono, Consolas, monospace';
    const w = ctx.measureText(text).width + 12;
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.roundRect(x - w / 2, y, w, 18, 3); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y + 9.5);
  }
  function select(x, y, w, h, filled, r) {
    if (filled) { ctx.fillStyle = 'rgba(150,155,165,.5)'; ctx.fillRect(x, y, w, h); }
    ctx.strokeStyle = BLUE; ctx.lineWidth = 1.5;
    ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = '#fff';
    for (const [px, py] of [[x, y], [x + w, y], [x, y + h], [x + w, y + h]]) {
      ctx.fillRect(px - 3.5, py - 3.5, 7, 7); ctx.strokeRect(px - 3.5, py - 3.5, 7, 7);
    }
    if (w > 8) tag(`${Math.round(w)} × ${Math.round(h)}`, x + w / 2, Math.min(y + h + 7, H - 24), BLUE);
    return r;
  }
  function ghost(x, y, w, h) {
    ctx.fillStyle = 'rgba(40,18,20,.75)'; ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = RED; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, h);
  }
  function gap(s, r) {
    ctx.strokeStyle = RED; ctx.lineWidth = 2; ctx.strokeRect(s.left, s.top, s.width, s.height);
    const side = r.left - s.right;
    if (side > 0 && side < 80) tag(String(Math.round(side)), s.right + side / 2, s.top + Math.min(s.height / 2, 120), RED);
  }
  function picture(x, y, w, h) {
    if (w < 60 || h < 60) return;
    const cx = x + w / 2, cy = Math.min(y + h / 2, H - 60);
    ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.roundRect(cx - 12, cy - 10, 24, 20, 3);
    ctx.moveTo(cx - 9, cy + 6); ctx.lineTo(cx - 2, cy - 1); ctx.lineTo(cx + 3, cy + 4); ctx.lineTo(cx + 6, cy + 1); ctx.lineTo(cx + 10, cy + 5);
    ctx.stroke();
  }
  const ARROW = new Path2D('M0 0L15.500 5.600L8.200 8.200L5.600 15.500Z');
  function pointer(a) {
    ctx.save();
    ctx.translate(a.x, a.y);
    if (a.face === 'cross') {
      ctx.strokeStyle = '#000'; ctx.lineWidth = 4.5; plus(); ctx.strokeStyle = a.color; ctx.lineWidth = 2.2; plus();
    } else if (a.face === 'beam') {
      ctx.strokeStyle = '#000'; ctx.lineWidth = 4; beam(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.8; beam();
    } else {
      ctx.rotate(a.turn);
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke(ARROW);
      ctx.fillStyle = a.color; ctx.fill(ARROW);
    }
    ctx.restore();
  }
  function plus() { ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(8, 0); ctx.moveTo(0, -8); ctx.lineTo(0, 8); ctx.stroke(); }
  function beam() { ctx.beginPath(); ctx.moveTo(-4, -9); ctx.lineTo(4, -9); ctx.moveTo(0, -9); ctx.lineTo(0, 9); ctx.moveTo(-4, 9); ctx.lineTo(4, 9); ctx.stroke(); }
  function badge() {
    const s = 26;
    ctx.globalAlpha = .55 + .25 * Math.sin(clock * 5);
    ctx.fillStyle = '#3a383e'; ctx.beginPath(); ctx.roundRect(W / 2 - s, H / 2 - s, s * 2, s * 2, 10); ctx.fill();
    ctx.fillStyle = '#d9d7dc'; ctx.font = '700 19px Mono, Consolas, monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('SK', W / 2, H / 2 + 1);
    ctx.globalAlpha = 1;
  }

  // ---------- the camera follows the work down the page ----------
  let cam = 0;
  function follow(dt) {
    if (!touring) return;
    const next = layers.find((l) => l.state !== 'done' && !l.fixed);
    const limit = document.documentElement.scrollHeight - H;
    const r = next ? next.el.getBoundingClientRect() : null; // measured live: a filter can move everything below it
    const goal = clamp(r ? r.top + scrollY - H * .5 : limit, 0, limit);
    cam = Math.min(cam, limit);
    if (mode === 'swarm' && cam > limit - 2) { touring = false; return; }
    if (goal > cam || (r && r.bottom < 0)) {
      cam += clamp((goal - cam) * dt * 2.2, -620 * dt, 620 * dt);
      scrollTo({ top: cam, behavior: 'instant' });
    }
  }

  // ---------- control bar ----------
  let shown = '';
  function paint() {
    const text = mode === 'scan' ? 'Scanning page...'
      : mode === 'build' ? (W < 700 ? `${done} / ${layers.length} layers` : `${agents.length} agents  ${done} / ${layers.length} layers`)
        : W < 700 ? `Rebuilt in ${spent.toFixed(1)}s` : `Rebuilt by ${agents.length} agents in ${spent.toFixed(1)}s`;
    if (text !== shown) { $('status').textContent = text; shown = text; }
    $('fill').style.width = (layers.length ? (done / layers.length) * 100 : 0) + '%';
  }
  function setBar() {
    const over = mode === 'swarm';
    $('tour').hidden = $('speed').hidden = over;
    $('live').hidden = $('replay').hidden = !over;
    $('close').setAttribute('aria-label', over ? 'Close' : 'Skip the intro');
  }
  function setTour(on) {
    touring = on;
    if (on) cam = scrollY;
    $('tour').classList.toggle('on', on);
    $('tour').textContent = on ? 'Touring' : 'Tour';
  }

  // ---------- main loop ----------
  function frame(now) {
    const real = Math.min(.05, (now - last) / 1000);
    const dt = real * (mode === 'build' ? speed * (W < 700 ? 2.4 : 1.4) : 1); // a phone page is longer, so it runs faster
    last = now;
    if (mode !== 'swarm') spent += real;
    if (mode !== 'swarm') clock += dt;
    ctx.clearRect(0, 0, W, H);
    if (mode === 'scan') {
      scanLeft -= dt;
      badge();
      agents.forEach((a) => flock(a, W / 2, H / 2, dt, 1.25));
      if (scanLeft <= 0) mode = 'build';
    } else if (mode === 'build') {
      assign();
      agents.forEach((a) => { if (a.job) work(a, dt); else wander(a, dt); });
      follow(dt);
      if (done === layers.length) finish();
    } else {
      flockTime += dt;
      const t = clock; clock = flockTime;
      agents.forEach((a) => flock(a, mouse.x, mouse.y, dt));
      follow(dt); // roll on to the thank-you at the very end
      clock = t;
    }
    agents.forEach(pointer);
    paint();
    raf = requestAnimationFrame(frame);
  }
  let flockTime = 0;

  function begin() {
    dispatchEvent(new Event('page:build'));
    cancelAnimationFrame(raf);
    layers.forEach(show);
    resize();
    document.body.append(canvas);
    layers = collect();
    layers.forEach((l) => l.el.setAttribute('data-wait', ''));
    makeAgents();
    done = 0; clock = 0; spent = 0; scanLeft = 1.5; cam = 0; mode = 'scan';
    scrollTo({ top: 0, behavior: 'instant' });
    bar.hidden = false;
    setTour(true); setBar();
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }
  function finish() {
    layers.forEach(show);
    agents.forEach((a) => { a.job = null; });
    mode = 'swarm'; flockTime = clock;
    dispatchEvent(new Event('page:live')); // motion.js takes over
    mouse.x = W * .8; mouse.y = H * .45;
    setBar();
  }
  function leave(top) {
    cancelAnimationFrame(raf);
    layers.forEach(show);
    mode = 'off';
    canvas.remove();
    bar.hidden = true;
    dispatchEvent(new Event('page:live'));
    if (top) scrollTo({ top: 0 });
  }

  $('tour').addEventListener('click', () => setTour(!touring));
  $('speed').addEventListener('click', () => { speed = speed === 1 ? 2 : speed === 2 ? 4 : 1; $('speed').textContent = speed + '×'; });
  $('close').addEventListener('click', () => leave(false));
  $('live').addEventListener('click', () => leave(true));
  $('replay').addEventListener('click', begin);

  // The visitor can take over at any moment.
  const takeOver = () => { if (mode !== 'off') setTour(false); };
  addEventListener('wheel', takeOver, { passive: true });
  addEventListener('touchmove', takeOver, { passive: true });
  addEventListener('keydown', (e) => {
    if (mode === 'off') return;
    if (e.key === 'Escape') leave(false);
    else if (e.key === 'Tab' && mode !== 'swarm') { setTour(false); finish(); } // keyboard users get the whole page at once
    else if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' '].includes(e.key) && !e.target.closest('button')) takeOver();
  });
  document.addEventListener('click', (e) => { if (e.target.closest('a[href^="#"]')) takeOver(); });
  addEventListener('pointermove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });
  addEventListener('resize', () => {
    if (mode === 'off') return;
    resize();
    layers.forEach((l) => { l.top = l.el.getBoundingClientRect().top + scrollY; });
  });

  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!calm && !location.hash) {
    const root = document.documentElement;
    root.style.visibility = 'hidden'; // no flash of the finished page while fonts load
    const go = () => { root.style.visibility = ''; if (mode === 'off') begin(); };
    const soon = (promise, ms) => Promise.race([promise, new Promise((r) => setTimeout(r, ms))]);
    Promise.all([soon(document.fonts.ready, 1200), soon(globalThis.musicBlocked, 1200)]).then(([, blocked]) => (blocked ? door(go) : go()), go);
  } else dispatchEvent(new Event('page:live'));

  // The opening screen, only for browsers that hold the music back until the first click.
  function door(open) {
    const d = document.createElement('button');
    d.className = 'door'; d.type = 'button';
    d.setAttribute('aria-label', 'Open the portfolio of Shahzain Khan');
    d.innerHTML = '<span class="ring"><i></i><i></i><i></i><b>Open</b></span><span class="who">Shahzain Khan</span><span class="what">Portfolio</span>';
    document.documentElement.classList.add('shut');
    document.body.append(d);
    d.focus({ preventScroll: true });
    d.addEventListener('click', () => {
      d.classList.add('open');
      setTimeout(() => { document.documentElement.classList.remove('shut'); open(); }, 420);
      setTimeout(() => d.remove(), 1000);
    }, { once: true });
  }
}
