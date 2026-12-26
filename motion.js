// Motion graphics. Every moving picture on the page is a "scene": a canvas inside an element that is
// only drawn while that element is on screen. Visitors who ask for reduced motion get still pictures.
{
  const $ = (id) => document.getElementById(id);
  const $$ = (s) => [...document.querySelectorAll(s)];
  const one = (s) => document.querySelector(s);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mouse = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const small = innerWidth < 700;
  const TAU = Math.PI * 2, BAR = 2.857; // one bar of the music, in seconds
  const RED = '#ff443a', YELLOW = '#ffd21f';
  const { sin, cos, abs, floor, min, max, hypot, random } = Math;
  const rnd = (a, b) => a + random() * (b - a);
  const clamp = (v, a = 0, b = 1) => max(a, min(b, v));
  const many = (n, make) => Array.from({ length: n }, (_, i) => make(i));
  const noise = (a, b = 0) => { const v = sin(a * 12.99 + b * 78.23) * 43758.55; return v - floor(v); };
  const mono = (px) => `700 ${px}px Mono, Consolas, monospace`;

  // How loud the music is right now, 0 to 1. Without music the bars breathe slowly by themselves.
  const level = (band) => {
    const m = globalThis.music;
    if (!m || m.paused) return .16 + .12 * sin(performance.now() / 700 + band * .8);
    return parseInt(globalThis.BANDS[floor(m.currentTime * 12) * 16 + band] || '0', 36) / 35;
  };

  // ---------- drawing helpers ----------
  const dot = (c, x, y, r, color) => { c.fillStyle = color; c.beginPath(); c.arc(x, y, max(r, 0), 0, TAU); c.fill(); };
  const line = (c, points, color, width = 1.5) => {
    c.strokeStyle = color; c.lineWidth = width; c.beginPath();
    points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke();
  };
  const box = (c, x, y, w, h, r, color) => { c.fillStyle = color; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
  const text = (c, s, x, y, px, color, align = 'left') => { c.font = mono(px); c.textAlign = align; c.fillStyle = color; c.fillText(s, x, y); };
  const glowOf = (color) => { // a soft round light, drawn once and stamped many times
    const g = document.createElement('canvas'); g.width = g.height = 64;
    const c = g.getContext('2d'), f = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    f.addColorStop(0, color); f.addColorStop(.3, color + '88'); f.addColorStop(1, color + '00');
    c.fillStyle = f; c.fillRect(0, 0, 64, 64);
    return g;
  };
  const GLOW = Object.fromEntries(Object.entries({ red: '#ff5a3a', gold: '#ffb45a', white: '#ffffff', blue: '#18a8f5', violet: '#8a3bff' }).map(([k, v]) => [k, glowOf(v)]));
  const glow = (c, name, x, y, r, alpha = 1) => { c.globalAlpha = clamp(alpha); c.drawImage(GLOW[name], x - r, y - r, r * 2, r * 2); c.globalAlpha = 1; };

  // ---------- scenes ----------
  const scenes = [];
  const seen = new IntersectionObserver((es) => es.forEach((e) => { e.target.scene.on = e.isIntersecting; }), { rootMargin: '60px' });
  const sized = new ResizeObserver((es) => es.forEach((e) => fit(e.target.scene)));
  function fit(s) {
    const w = s.host.clientWidth, h = s.host.clientHeight;
    if (!w || !h || (w === s.w && h === s.h)) return;
    const dpr = min(devicePixelRatio || 1, s.sharp);
    s.w = w; s.h = h; s.canvas.width = w * dpr; s.canvas.height = h * dpr;
    s.c.setTransform(dpr, 0, 0, dpr, 0, 0);
    s.draw = s.make(w, h);
    if (calm) s.draw(s.c, 2.2, 0);
  }
  function scene(host, make, { over = false, sharp = small ? 1.5 : 2 } = {}) {
    if (!host) return null;
    const canvas = document.createElement('canvas');
    canvas.className = over ? 'scene over' : 'scene';
    canvas.setAttribute('aria-hidden', 'true');
    host[over ? 'append' : 'prepend'](canvas);
    const s = { host, make, canvas, c: canvas.getContext('2d'), sharp, on: false };
    host.scene = s; scenes.push(s);
    sized.observe(host); seen.observe(host);
    return s;
  }

  // ---------- the whole page: embers rising behind everything ----------
  const sky = document.createElement('div');
  sky.className = 'sky';
  document.body.prepend(sky);
  let rush = 0; // how fast the visitor is scrolling
  scene(sky, (w, h) => {
    const embers = many(small ? 26 : 54, () => ({ x: rnd(0, w), y: rnd(0, h), r: rnd(1.4, 5), up: rnd(14, 58), p: rnd(0, TAU) }));
    return (c, t, dt) => {
      const bass = level(1);
      for (const e of embers) {
        e.y -= (e.up + rush * e.r * .05) * dt; e.x += sin(t * .7 + e.p) * 12 * dt;
        if (e.y < -20) { e.y = h + 20; e.x = rnd(0, w); }
        if (e.y > h + 30) e.y = -10;
        glow(c, 'red', e.x, e.y, e.r * (2.4 + bass * 1.6), .3 + .35 * sin(t * 2 + e.p) * sin(t * 1.3 + e.p));
      }
    };
  }, { sharp: 1 });

  // ---------- portrait: rings and dots moving behind the person ----------
  scene(one('.frame'), (w, h) => {
    const cx = w / 2, cy = h * .44, step = w / 19, dots = [];
    for (let y = step / 2; y < h; y += step) for (let x = step / 2; x < w; x += step) dots.push([x, y, hypot(x - cx, y - cy)]);
    return (c, t) => {
      const bass = level(1);
      c.fillStyle = '#d42a21'; c.beginPath();
      for (const [x, y, d] of dots) { const r = step * (.1 + .3 * clamp(.5 + .5 * sin(d * .045 - t * 2.4) + bass * .25)); c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); }
      c.fill();
      [[.41, 3, [60, 22], .35, '#ffffffb0'], [.47, 10, [4, 9], -.16, '#7d0f0c'], [.54, 2, [140, 40, 12, 40], .2, '#ffffff90'], [.63, 16, [w * .3, w * .22], -.12, '#a81a14']].forEach(([r, width, dash, spin, color]) => {
        c.save(); c.translate(cx, cy); c.rotate(t * spin); c.setLineDash(dash); c.strokeStyle = color; c.lineWidth = width;
        c.beginPath(); c.arc(0, 0, w * r * (1 + bass * .02), 0, TAU); c.stroke(); c.restore();
      });
      const p = (t % BAR) / BAR;
      c.strokeStyle = `rgba(255,255,255,${.5 * (1 - p)})`; c.lineWidth = 2; c.beginPath(); c.arc(cx, cy, w * (.3 + p * .6), 0, TAU); c.stroke();
    };
  });

  // ---------- Treasure Hunt: the trailer frame comes alive ----------
  scene(one('.cam'), (w, h) => {
    const stars = many(46, () => [rnd(0, w), rnd(0, h * .34), rnd(.6, 1.7), rnd(0, TAU)]);
    const dust = many(small ? 40 : 90, () => ({ x: rnd(0, w), y: rnd(h * .5, h), s: rnd(.4, 2), v: rnd(20, 95), p: rnd(0, TAU) }));
    const birds = many(6, (i) => ({ x: -i * w * .045 - rnd(0, 40), y: h * (.2 + noise(i) * .09), s: rnd(5, 9) * w / 1100, p: rnd(0, TAU) }));
    const sx = w * .345, sy = h * .383;
    return (c, t, dt) => {
      c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 11; i += 1) { // sun rays
        const a = i / 11 * TAU + t * .05, len = w * .8, half = .05 + .03 * sin(t * .8 + i * 2);
        const g = c.createRadialGradient(sx, sy, 0, sx, sy, len);
        g.addColorStop(0, 'rgba(255,170,80,.2)'); g.addColorStop(1, 'rgba(255,120,50,0)');
        c.fillStyle = g; c.beginPath(); c.moveTo(sx, sy); c.arc(sx, sy, len, a - half, a + half); c.fill();
      }
      glow(c, 'gold', sx, sy, w * (.09 + .012 * sin(t * 1.4)), .8);
      for (const [x, y, r, p] of stars) glow(c, 'white', x, y, r * 4, .1 + .7 * max(0, sin(t * 1.7 + p)));
      const f = .75 + .25 * noise(floor(t * 11)); // the torch on the right
      glow(c, 'gold', w * .972, h * .815, w * .075 * f, .85 * f);
      for (const d of dust) { // sand blowing over the ground
        d.x += d.v * dt; if (d.x > w + 10) { d.x = -10; d.y = rnd(h * .5, h); }
        c.globalAlpha = .22 + .3 * abs(sin(t + d.p)); c.fillStyle = '#ffb27a';
        c.fillRect(d.x, d.y + sin(t * 1.6 + d.p) * 5, d.s * 5, d.s);
      }
      const p = (t % 5.7) / 5.7 * 2.2 - .3, g = c.createLinearGradient(w * p - w * .14, 0, w * p + w * .14, h * .2); // gold light over the title
      g.addColorStop(0, 'rgba(255,220,150,0)'); g.addColorStop(.5, 'rgba(255,220,150,.24)'); g.addColorStop(1, 'rgba(255,220,150,0)');
      c.globalAlpha = 1; c.fillStyle = g; c.fillRect(0, h * .36, w, h * .26);
      c.globalCompositeOperation = 'source-over';
      for (const b of birds) {
        b.x += w * .035 * dt; if (b.x > w * 1.08) b.x = -w * .08;
        const y = b.y + sin(t * .6 + b.p) * 6, k = sin(t * 7 + b.p) * b.s * .7;
        c.strokeStyle = '#2b0a08'; c.lineWidth = max(1.2, b.s * .22); c.beginPath();
        c.moveTo(b.x - b.s, y - k); c.quadraticCurveTo(b.x - b.s * .4, y - b.s * .3, b.x, y); c.quadraticCurveTo(b.x + b.s * .4, y - b.s * .3, b.x + b.s, y - k); c.stroke();
      }
    };
  }, { over: true, sharp: 1.5 });

  // ---------- one moving picture for each work card ----------
  function rocket(c, x, y, size, angle, t) { // points up at angle 0
    c.save(); c.translate(x, y); c.rotate(angle); c.scale(size / 20, size / 20);
    const f = 13 + 6 * noise(floor(t * 22)) + 3 * sin(t * 40);
    c.fillStyle = '#ff8a2a'; c.beginPath(); c.moveTo(-5, 13); c.quadraticCurveTo(0, 13 + f * 1.7, 5, 13); c.fill();
    c.fillStyle = YELLOW; c.beginPath(); c.moveTo(-2.6, 13); c.quadraticCurveTo(0, 13 + f * .95, 2.6, 13); c.fill();
    c.fillStyle = RED; c.beginPath(); c.moveTo(-6, 3); c.lineTo(-13, 14); c.lineTo(-5, 12); c.moveTo(6, 3); c.lineTo(13, 14); c.lineTo(5, 12); c.fill();
    c.fillStyle = '#f2f2f4'; c.beginPath(); c.moveTo(0, -22); c.quadraticCurveTo(9.5, -9, 6, 13); c.lineTo(-6, 13); c.quadraticCurveTo(-9.5, -9, 0, -22); c.fill();
    c.fillStyle = RED; c.beginPath(); c.moveTo(0, -22); c.quadraticCurveTo(4.8, -16, 6.4, -10); c.lineTo(-6.4, -10); c.quadraticCurveTo(-4.8, -16, 0, -22); c.fill();
    dot(c, 0, -2, 3.6, '#0b0b0d'); dot(c, 0, -2, 2.3, '#7dd3fc');
    c.restore();
  }
  function ball(c, x, y, r, turn) {
    dot(c, x, y, r, '#f4f4f4');
    c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); c.translate(x, y); c.rotate(turn); c.fillStyle = '#14141a';
    for (let i = 0; i < 6; i += 1) {
      const a = i / 5 * TAU, d = i === 5 ? 0 : r * .92;
      c.beginPath(); for (let k = 0; k < 5; k += 1) { const b = a + k / 5 * TAU; c.lineTo(cos(a) * d + cos(b) * r * .36, sin(a) * d + sin(b) * r * .36); } c.fill();
    }
    c.restore();
  }

  const CARDS = {
    akazo: (w, h) => { // triangles from the logo float up
      const tri = many(17, () => ({ x: rnd(0, w), y: rnd(0, h), s: rnd(8, 30), v: rnd(9, 30), red: random() < .5 }));
      return (c, t, dt) => tri.forEach((a) => {
        a.y -= a.v * dt; if (a.y < -a.s * 2) { a.y = h + a.s; a.x = rnd(0, w); }
        const x = a.x + sin(t * .5 + a.s) * 8, s = a.s; c.globalAlpha = .2 + .5 * (1 - s / 34);
        line(c, [[x, a.y - s], [x + s * .5, a.y + s * .1], [x - s * .5, a.y + s * .1], [x, a.y - s]], a.red ? RED : '#ffffff', 1.5); c.globalAlpha = 1;
      });
    },
    arolop: () => { // the voice spreads out from the rings
      const m = one('.mark');
      return (c, t) => {
        const x = m.offsetLeft + m.offsetWidth / 2, y = m.offsetTop + 52;
        for (let i = 0; i < 4; i += 1) { const p = (t / 4 + i / 4) % 1; c.strokeStyle = `rgba(219,154,99,${.5 * (1 - p)})`; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, 56 + p * 130, 0, TAU); c.stroke(); }
      };
    },
    narsit: (w, h) => { // bits switching on and off
      const g = 21; return (c, t) => {
        for (let y = 0; y * g < h; y += 1) for (let x = 0; x * g < w; x += 1) {
          const k = floor(t * 1.6 + noise(x, y) * 9), v = noise(x + k * 3.1, y - k);
          if (v > .8) { c.globalAlpha = (v - .8) * 2.6 * sin(((t * 1.6 + noise(x, y) * 9) % 1) * Math.PI); c.fillStyle = v > .93 ? '#fff' : YELLOW; c.fillRect(x * g + 6, y * g + 6, 9, 9); }
        }
        c.globalAlpha = 1;
      };
    },
    neora: (w, h) => {
      const stars = many(26, () => [rnd(0, w), rnd(0, h), rnd(1.5, 5), rnd(0, TAU)]);
      return (c, t) => {
        c.globalCompositeOperation = 'lighter';
        glow(c, 'blue', w / 2 + cos(t * .7) * w * .24, h * .42 + sin(t * .7) * h * .2, h * .6, .5);
        glow(c, 'violet', w / 2 - cos(t * .7) * w * .24, h * .42 - sin(t * .9) * h * .2, h * .6, .55);
        for (const [x, y, r, p] of stars) { const a = max(0, sin(t * 1.5 + p)), s = r * a; line(c, [[x - s, y], [x + s, y]], '#cfe6ff', 1); line(c, [[x, y - s], [x, y + s]], '#cfe6ff', 1); }
        c.globalCompositeOperation = 'source-over';
      };
    },
    rotec: (w, h) => { // data running along a circuit
      const rows = many(7, (i) => ({ y: 16 + i * (h - 32) / 6, bend: rnd(.2, .8) * w, up: i % 2 ? 14 : -14, v: rnd(.1, .24), p: random(), c: i % 3 === 1 ? '#f59e0b' : '#2563eb' }));
      return (c, t) => rows.forEach((r) => {
        const pts = [[0, r.y], [r.bend, r.y], [r.bend + 14, r.y + r.up], [w, r.y + r.up]];
        line(c, pts, '#2563eb24', 1.5); dot(c, r.bend, r.y, 3, '#2563eb30');
        for (let k = 0; k < 2; k += 1) { const x = ((t * r.v + r.p + k * .5) % 1) * w, y = x < r.bend ? r.y : r.y + r.up * clamp((x - r.bend) / 14); box(c, x - 13, y - 1.7, 26, 3.4, 2, r.c + '70'); dot(c, x + 13, y, 3.4, r.c + 'c0'); }
      });
    },
    milkey: (w, h) => { // stars and a rocket on its way
      const stars = many(70, () => ({ x: rnd(0, w), y: rnd(0, h), z: rnd(.2, 1) }));
      return (c, t, dt) => {
        for (const s of stars) { s.x -= s.z * 46 * dt; if (s.x < -4) { s.x = w + 4; s.y = rnd(0, h); } c.globalAlpha = .3 + s.z * .7; c.fillStyle = '#fff'; c.fillRect(s.x, s.y, s.z * 5, s.z * 1.5); }
        c.globalAlpha = 1;
        const p = (t % 6) / 6, at = (q) => [w * (-.12 + q * 1.24), h * (.93 - .82 * q * q)], [x, y] = at(p), [nx, ny] = at(p + .01);
        for (let i = 1; i < 22; i += 1) { const [a, b] = at(p - i * .011); glow(c, 'gold', a, b, 9 - i * .3, .32 * (1 - i / 22)); }
        rocket(c, x, y, 21, Math.atan2(ny - y, nx - x) + Math.PI / 2, t);
      };
    },
    mart: (w, h) => { // parcels on a belt
      const y = h - 18; return (c, t) => {
        box(c, 0, y, w, 5, 0, '#0f6e6a'); for (let x = -(t * 40 % 16); x < w; x += 16) box(c, x, y + 8, 8, 2.5, 1, '#0f6e6a80');
        for (let i = 0; i < 6; i += 1) { const x = (t * 40 + i * 78) % (w + 78) - 40, s = 19 + noise(i) * 8, hop = i % 3 === 0 ? abs(sin(t * 3 + i)) * 5 : 0; box(c, x, y - s - hop, s * 1.15, s, 3, '#ff7a33'); box(c, x + s * .46, y - s - hop, s * .24, s, 0, '#0f6e6a'); }
      };
    },
    indus: (w, h) => { // floodlights, and a ball that never lands for long
      return (c, t) => {
        for (const [x, d] of [[0, 1], [w, -1]]) for (let i = 0; i < 2; i += 1) {
          const a = Math.PI / 2 - d * (.55 + i * .42 + .2 * sin(t * .8 + i + x)), g = c.createRadialGradient(x, 0, 0, x, 0, h * 1.5);
          g.addColorStop(0, 'rgba(255,214,110,.42)'); g.addColorStop(1, 'rgba(255,214,110,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(x, 0); c.arc(x, 0, h * 1.5, a - .1, a + .1); c.fill();
        }
        const q = (t * .16) % 2, x = 14 + (q < 1 ? q : 2 - q) * (w - 28), y = h - 14 - abs(sin(t * 2.7)) * h * .6;
        c.globalAlpha = .4; c.fillStyle = '#ffd66e'; c.beginPath(); c.ellipse(x, h - 5, 6 + (y / h) * 7, 2, 0, 0, TAU); c.fill(); c.globalAlpha = 1;
        ball(c, x, y, 11, t * 4);
      };
    },
    phantoms: (w, h) => { // fog, and eyes that flicker
      const fog = many(12, () => ({ x: rnd(0, w), y: rnd(h * .62, h), r: rnd(40, 90), v: rnd(6, 20) }));
      const s = (h - 28) * 560 / 616, left = (w - s) / 2, eye = 14 + (h - 28) * .31;
      return (c, t, dt) => {
        c.globalCompositeOperation = 'lighter';
        for (const f of fog) { f.x += f.v * dt; if (f.x > w + f.r) f.x = -f.r; glow(c, 'white', f.x, f.y + sin(t * .5 + f.r) * 6, f.r, .085); }
        const k = noise(floor(t * 9)) < .12 ? .1 : .65 + .35 * sin(t * 2.1);
        for (const e of [.455, .5445]) { glow(c, 'white', left + s * e, eye, 17, k); glow(c, 'red', left + s * e, eye, 34, k * .8); }
        c.globalCompositeOperation = 'source-over';
      };
    },
    flag: (w, h) => { // cloth in the wind, cut into thin strips
      const img = one('.art.full img'), fw = min(w * .8, h * 1.25), fh = fw * 2 / 3, x0 = Math.round((w - fw) / 2) + 4, y0 = (h - fh) / 2 - 2; // whole pixels, or thin lines show between the strips
      if (calm) return () => {}; // the still picture is enough
      img.style.opacity = 0;
      return (c, t) => {
        box(c, x0 - 7, y0 - 12, 5, h - y0 + 12, 2, '#b9b6bf'); dot(c, x0 - 4.5, y0 - 13, 5, '#d4af37');
        if (!img.complete || !img.naturalWidth) return;
        const k = img.naturalWidth / fw;
        for (let x = 0; x < fw; x += 2) {
          const a = x * .04 - t * 4.2, bend = (x / fw) ** .7, y = y0 + sin(a) * 9 * bend, shade = cos(a) * bend;
          c.drawImage(img, x * k, 0, min(2 * k + 1, img.naturalWidth - x * k), img.naturalHeight, x0 + x, y, 3, fh);
          c.fillStyle = shade > 0 ? `rgba(0,0,0,${shade * .34})` : `rgba(255,255,255,${-shade * .2})`; c.fillRect(x0 + x, y, 2, fh);
        }
      };
    },
  };
  const OVER = ['phantoms', 'flag'];
  $$('.art[data-scene]').forEach((a) => scene(a, CARDS[a.dataset.scene], { over: OVER.includes(a.dataset.scene) }));

  // ---------- one moving picture for each skill ----------
  const CODE = ['class Player {', '  explore(world) {', '    const clue = world.next();', '    if (clue.isTreasure) {', '      return this.win(clue);', '    }', '    this.follow(clue);', '  }', '}', '', 'const me = new Player();', 'me.explore(mohenjoDaro);'];
  const SHAPES = [
    [[.5, .12], [.86, .84], [.64, .84], [.5, .5], [.36, .84], [.14, .84]],
    [[.5, .1], [.84, .26], [.78, .66], [.5, .9], [.22, .66], [.16, .26]],
    [[.5, .1], [.61, .38], [.9, .4], [.67, .58], [.75, .88], [.5, .7], [.25, .88], [.33, .58], [.1, .4], [.39, .38]],
  ];
  const SKILLS = [
    (w, h) => (c, t) => { // games: flying over a 3D world towards the treasure
      const hz = h * .4, go = t * 1.5, f = go % 1, near = floor(go), at = (j, z, n) => {
        const up = abs(j) > 2 ? noise(j, n) * (abs(j) - 1.6) * .34 : 0; return [w / 2 + j / z * w * .3, hz + (1.15 - up) / z * h * .62];
      };
      c.lineJoin = 'round';
      for (let i = 13; i >= 1; i -= 1) {
        const z = i - f + .35, row = many(17, (k) => at(k - 8, z, near + i)); c.globalAlpha = clamp(1.15 - i / 13) * .9; line(c, row, i % 4 ? '#ff443a' : '#ffb1ab', 1.3);
        if (i > 1) { const next = many(17, (k) => at(k - 8, z - 1, near + i - 1)); row.forEach((p, k) => line(c, [p, next[k]], '#ff443a70', 1)); }
      }
      c.globalAlpha = 1; glow(c, 'gold', w / 2, h * .3, h * .3, .5 + .2 * sin(t * 2));
      const y = h * .3 + sin(t * 2) * 6, s = h * .12, eq = many(4, (k) => [w / 2 + cos(t * 1.4 + k * TAU / 4) * s, y + sin(t * 1.4 + k * TAU / 4) * s * .3]);
      eq.forEach((p, k) => { line(c, [[w / 2, y - s * 1.25], p, [w / 2, y + s * 1.25]], YELLOW, 2); line(c, [p, eq[(k + 1) % 4]], YELLOW, 2); });
      text(c, 'TREASURE ' + String(floor(t * 1.5) % 100).padStart(2, '0'), 14, 24, 12, '#ffffffb0');
    },
    (w, h) => (c, t) => { // software: code being typed
      const total = CODE.join('').length, n = floor(t * 19) % (total + 50), px = clamp(w / 32, 10, 14), lh = px * 1.75; let left = n;
      ['#ff5f57', '#febc2e', '#28c840'].forEach((k, i) => dot(c, 18 + i * 17, 18, 5, k)); text(c, 'player.js', w / 2, 22, 11, '#8d8a93', 'center'); line(c, [[0, 36], [w, 36]], '#2a282d');
      for (let i = 0; i < CODE.length; i += 1) {
        const y = 58 + i * lh, s = CODE[i].slice(0, max(0, left)); if (left < 0 || y > h - 6) break;
        text(c, String(i + 1).padStart(2), 12, y, px * .85, '#5a5760'); c.font = mono(px); c.textAlign = 'left'; let x = 44;
        for (const part of s.split(/(\b(?:class|const|if|return|this|new)\b|[(){};.=])/)) { c.fillStyle = /^(class|const|if|return|new)$/.test(part) ? RED : part === 'this' ? '#a3a8ff' : /^[(){};.=]$/.test(part) ? '#8d8a93' : '#f1eff4'; c.fillText(part, x, y); x += c.measureText(part).width; }
        if (left <= CODE[i].length && t % 1 < .6) box(c, x + 1, y - px * .85, px * .55, px * 1.1, 0, '#fff');
        left -= CODE[i].length; if (left < 0) break; if (i === CODE.length - 1 && t % 1 < .6) break;
      }
    },
    (w, h) => { // security: the radar finds weak points and closes them
      const r = min(w, h) * .42, cx = w / 2, cy = h / 2, blips = many(8, () => ({ a: rnd(0, TAU), d: rnd(.25, .92) * r }));
      return (c, t) => {
        for (let i = 1; i < 5; i += 1) { c.strokeStyle = '#4ade8038'; c.lineWidth = 1; c.beginPath(); c.arc(cx, cy, r * i / 4, 0, TAU); c.stroke(); }
        line(c, [[cx - r, cy], [cx + r, cy]], '#4ade8030', 1); line(c, [[cx, cy - r], [cx, cy + r]], '#4ade8030', 1);
        const a = t * 1.5 % TAU;
        for (let i = 0; i < 26; i += 1) { c.fillStyle = `rgba(74,222,128,${.3 * (1 - i / 26)})`; c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, r, a - (i + 1) * .035, a - i * .035); c.fill(); }
        blips.forEach((b, i) => {
          const since = ((a - b.a) % TAU + TAU) % TAU, turn = floor((t * 1.5 - b.a) / TAU), fixed = (turn + i) % 3 === 0, x = cx + cos(b.a) * b.d, y = cy + sin(b.a) * b.d;
          c.globalAlpha = clamp(1.25 - since / TAU); dot(c, x, y, 4.5, fixed ? '#4ade80' : RED); c.strokeStyle = fixed ? '#4ade80' : RED; c.beginPath(); c.arc(x, y, 5 + since * 7, 0, TAU); c.globalAlpha *= clamp(1 - since / 2); c.stroke(); c.globalAlpha = 1;
        });
        text(c, 'SCANNING', 14, 24, 12, '#4ade80'); text(c, 'PERMISSION: YES', w - 14, h - 14, 11, '#ffffffa0', 'right');
      };
    },
    (w, h) => { // AI: thoughts running through a network
      const L = [4, 6, 6, 3], N = L.map((n, i) => many(n, (k) => [w * (.12 + i * .253), h * (k + 1) / (n + 1)])), sparks = many(26, () => ({ l: floor(rnd(0, 3)), a: 0, b: 0, p: random(), v: rnd(.6, 1.4) }));
      sparks.forEach((s) => { s.a = floor(rnd(0, L[s.l])); s.b = floor(rnd(0, L[s.l + 1])); });
      return (c, t, dt) => {
        for (let l = 0; l < 3; l += 1) for (const a of N[l]) for (const b of N[l + 1]) line(c, [a, b], '#a3a8ff22', 1);
        for (const s of sparks) {
          s.p += s.v * dt; if (s.p > 1) { s.p = 0; s.l = (s.l + 1) % 3; s.a = s.l ? s.b : floor(rnd(0, L[0])); s.b = floor(rnd(0, L[s.l + 1])); }
          const [ax, ay] = N[s.l][s.a], [bx, by] = N[s.l + 1][s.b]; glow(c, 'blue', ax + (bx - ax) * s.p, ay + (by - ay) * s.p, 11, .9); dot(c, ax + (bx - ax) * s.p, ay + (by - ay) * s.p, 2, '#fff');
        }
        N.forEach((n, l) => n.forEach(([x, y], k) => { const v = .5 + .5 * sin(t * 2.4 + l * 1.7 + k * 2.3); glow(c, 'violet', x, y, 18 + v * 10, v * .8); dot(c, x, y, 6.5, '#17151d'); c.strokeStyle = '#a3a8ff'; c.lineWidth = 2; c.stroke(); dot(c, x, y, 3.4 * v, '#fff'); }));
      };
    },
    (w, h) => (c, t) => { // graphics: a pen draws, then the shape fills
      const g = 24; for (let x = g / 2; x < w; x += g) for (let y = g / 2; y < h; y += g) box(c, x, y, 1.5, 1.5, 0, '#ffffff1c');
      const S = SHAPES[floor(t / 5) % 3], q = t % 5, s = min(w, h) * .86, P = S.map(([x, y]) => [w / 2 + (x - .5) * s, h / 2 + (y - .5) * s]), p = clamp(q / 3) * P.length, n = floor(p);
      const path = P.slice(0, n + 1), a = P[n % P.length], b = P[(n + 1) % P.length], tip = n >= P.length ? P[0] : [a[0] + (b[0] - a[0]) * (p - n), a[1] + (b[1] - a[1]) * (p - n)];
      if (q > 3) { c.globalAlpha = clamp((q - 3) * 2.4) * clamp((5 - q) * 4); c.fillStyle = RED; c.beginPath(); P.forEach((k) => c.lineTo(...k)); c.fill(); c.globalAlpha = 1; }
      line(c, [...path, tip], '#18a8f5', 2); path.forEach(([x, y]) => { box(c, x - 4, y - 4, 8, 8, 0, '#fff'); c.strokeStyle = '#18a8f5'; c.lineWidth = 1.5; c.strokeRect(x - 4, y - 4, 8, 8); });
      if (q < 3.1) { line(c, [[tip[0] - 34, tip[1] - 12], [tip[0] + 34, tip[1] + 12]], '#18a8f5a0', 1); dot(c, tip[0] - 34, tip[1] - 12, 3, '#18a8f5'); dot(c, tip[0] + 34, tip[1] + 12, 3, '#18a8f5'); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(...tip); c.lineTo(tip[0] + 6, tip[1] + 19); c.lineTo(tip[0] + 18, tip[1] + 7); c.fill(); }
    },
    (w, h) => (c, t) => { // video: a timeline at work
      const top = h * .5, p = (t / 7) % 1, ph = 14 + (w - 28) * p, ch = floor(p * 5), pw = min(w * .62, h * .66), px = (w - pw) / 2, tint = ['#ff443a', '#18a8f5', '#ffd21f', '#a78bfa', '#4ade80'][ch];
      box(c, px, 14, pw, top - 34, 6, '#1b191f'); c.save(); c.beginPath(); c.roundRect(px, 14, pw, top - 34, 6); c.clip();
      glow(c, 'gold', px + pw * (.2 + p * .6), top * .42, pw * .2, .9); c.fillStyle = tint + '90'; c.beginPath(); c.moveTo(px, top); for (let i = 0; i <= 12; i += 1) c.lineTo(px + pw * i / 12, top - 26 - noise(i + ch * 13) * top * .36); c.lineTo(px + pw, top); c.fill(); c.restore();
      text(c, `00:0${floor(p * 7)}:${String(floor(p * 7 * 24) % 24).padStart(2, '0')}`, px + 8, 30, 11, '#fff'); if (t % 1 < .5) dot(c, px + pw - 12, 26, 4, RED);
      [0, .19, .42, .6, .81, 1].forEach((x, i, all) => { if (i < 5) { const l = 14 + (w - 28) * x, r = 14 + (w - 28) * all[i + 1] - 3; box(c, l, top, r - l, h * .16, 4, ['#ff443a', '#18a8f5', '#ffd21f', '#a78bfa', '#4ade80'][i] + (i === ch ? 'ff' : '80')); } });
      const wy = top + h * .28; for (let x = 14; x < w - 14; x += 4) { const v = noise(floor(x / 4)) * .7 + .3 * abs(sin(x * .05)); box(c, x, wy - v * h * .07, 2.4, v * h * .14, 1, x < ph ? '#fff' : '#ffffff50'); }
      box(c, 14, top + h * .39, (w - 28) * .34, h * .05, 3, '#ffffff38'); box(c, 14 + (w - 28) * .5, top + h * .39, (w - 28) * .4, h * .05, 3, '#ffffff38');
      line(c, [[ph, top - 10], [ph, h - 8]], '#fff', 2); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(ph - 6, top - 14); c.lineTo(ph + 6, top - 14); c.lineTo(ph, top - 5); c.fill();
    },
    (w, h) => { // rockets: climbing
      const stars = many(80, () => ({ x: rnd(0, w), y: rnd(0, h), z: rnd(.2, 1) })), smoke = many(46, (i) => ({ p: i / 46, x: rnd(-1, 1), r: rnd(6, 20) }));
      return (c, t, dt) => {
        for (const s of stars) { s.y += s.z * 210 * dt; if (s.y > h + 9) { s.y = -9; s.x = rnd(0, w); } c.globalAlpha = .25 + s.z * .7; c.fillStyle = '#fff'; c.fillRect(s.x, s.y, 1.5, s.z * 13); }
        c.globalAlpha = 1; dot(c, w * .84, h * .22, h * .09, '#c9c6cf'); dot(c, w * .82, h * .2, h * .018, '#a5a2ab'); dot(c, w * .865, h * .245, h * .025, '#a5a2ab');
        const x = w / 2 + sin(t * 1.1) * w * .05, y = h * .42 + sin(t * 1.7) * 8, k = h * .2;
        for (const s of smoke) { s.p += dt * .9; if (s.p > 1) { s.p = 0; s.x = rnd(-1, 1); } glow(c, s.p < .35 ? 'gold' : 'red', x + s.x * (6 + s.p * 34) - sin(t * 1.1) * s.p * 18, y + k * .7 + s.p * h * .5, s.r * (1 + s.p * 2), .55 * (1 - s.p)); }
        rocket(c, x, y, k, cos(t * 1.1) * .07, t);
        text(c, 'ALT ' + String(floor(t * 137) % 100000).padStart(5, '0') + ' M', 14, h - 14, 12, '#ffffffb0');
      };
    },
    (w, h) => (c, t) => { // people: two minds, one conversation
      const r = min(w, h) * .15, y = h * .66, A = w * .24, B = w * .76, q = t % 6;
      for (const [x, k, s] of [[A, RED, 0], [B, '#18a8f5', 2]]) { const pulse = .5 + .5 * sin(t * 2.2 + s); for (let i = 1; i < 4; i += 1) { c.strokeStyle = k; c.globalAlpha = .34 * (1 - i / 4) * (.4 + pulse); c.lineWidth = 1.5; c.beginPath(); c.arc(x, y - r * .3, r * (1 + i * .3 + pulse * .1), 0, TAU); c.stroke(); } c.globalAlpha = 1; dot(c, x, y - r * .3, r * .62, k); c.fillStyle = k; c.beginPath(); c.ellipse(x, y + r * 1.35, r * 1.15, r * .85, 0, Math.PI, TAU); c.fill(); }
      const wave = many(41, (i) => { const u = i / 40; return [A + r * 1.5 + (B - A - r * 3) * u, y - r * .3 + sin(u * 14 - t * 5) * 13 * sin(u * Math.PI)]; }); line(c, wave, '#ffffff80', 2);
      [[A - r, RED, 0, '?'], [B - r * 1.6, '#18a8f5', 2, '!'], [A - r, RED, 4, '♥']].forEach(([x, k, at, s]) => { const v = clamp((q - at) * 4) * clamp((at + 1.9 - q) * 4); if (!v) return; c.globalAlpha = v; const bw = r * 2.6, by = h * .13 + (1 - v) * 10; box(c, x, by, bw, r * 1.1, 10, k); c.beginPath(); c.moveTo(x + r * .8, by + r); c.lineTo(x + r, by + r * 1.5); c.lineTo(x + r * 1.4, by + r); c.fill(); for (let i = 0; i < 3; i += 1) { if (q - at < 1.1) dot(c, x + bw / 2 + (i - 1) * r * .5, by + r * .55 + sin(t * 8 - i) * 3, r * .13, '#fff'); } if (q - at >= 1.1) text(c, s, x + bw / 2, by + r * .8, r * .75, '#fff', 'center'); c.globalAlpha = 1; });
    },
    (w, h) => (c, t) => { // fitness: a strong heartbeat
      const g = 26; for (let x = 0; x < w; x += g) line(c, [[x, 0], [x, h]], '#ff443a14', 1); for (let y = 0; y < h; y += g) line(c, [[0, y], [w, y]], '#ff443a14', 1);
      const beat = (u) => { const v = ((u % 1) + 1) % 1; return v < .1 ? 0 : v < .16 ? -.12 * sin((v - .1) / .06 * Math.PI) : v < .22 ? 0 : v < .25 ? .16 : v < .3 ? -1 : v < .34 ? .42 : v < .46 ? 0 : v < .58 ? -.22 * sin((v - .46) / .12 * Math.PI) : 0; };
      const mid = h * .62, head = (t * .27 % 1) * w, pts = []; for (let x = 0; x <= w; x += 2) pts.push([x, mid + beat(x / w * 3.4) * h * .34]);
      for (let i = 1; i < pts.length; i += 1) { const d = ((head - pts[i][0]) + w) % w; c.globalAlpha = clamp(1.05 - d / w); line(c, [pts[i - 1], pts[i]], RED, 3); } c.globalAlpha = 1;
      const hy = mid + beat(head / w * 3.4) * h * .34; glow(c, 'red', head, hy, 26, 1); dot(c, head, hy, 4, '#fff');
      const k = h * .055 * (1 + .22 * max(0, sin(t * 7.2)) ** 6), x = w - 42, y = 38; c.fillStyle = RED; c.beginPath(); c.moveTo(x, y + k * 1.5); c.bezierCurveTo(x - k * 3, y - k * .4, x - k * 1.3, y - k * 2, x, y - k * .6); c.bezierCurveTo(x + k * 1.3, y - k * 2, x + k * 3, y - k * .4, x, y + k * 1.5); c.fill();
      text(c, `${68 + floor(noise(floor(t / 2)) * 5)} BPM`, 14, 26, 14, '#fff');
    },
  ];
  const viz = scene($('viz'), (w, h) => SKILLS[picked](w, h));
  let picked = 0, wipe = 0;
  $('tabs').addEventListener('pick', (e) => {
    picked = e.detail; wipe = 1;
    if (viz.w) { viz.draw = viz.make(viz.w, viz.h); if (calm) { viz.c.clearRect(0, 0, viz.w, viz.h); viz.draw(viz.c, 2.2, 0); } }
  });

  // ---------- the thank-you: fireworks, and the music as bars ----------
  scene($('thanks'), (w, h) => {
    let bits = [], wait = 0;
    return (c, t, dt) => {
      const n = small ? 16 : 32, bw = w / n;
      for (let i = 0; i < n; i += 1) { const v = level(floor(abs(i - (n - 1) / 2) / n * 31.9)), bh = 5 + v * h * .3; c.fillStyle = `rgba(255,68,58,${.16 + v * .34})`; c.fillRect(i * bw + 2, h - bh, bw - 4, bh); }
      wait -= dt;
      if (wait < 0 && !calm) {
        wait = rnd(.5, 1.1); const x = rnd(w * .1, w * .9), y = rnd(h * .12, h * .5), k = ['#ff443a', '#ffffff', '#ffd21f', '#18a8f5', '#a78bfa'][floor(rnd(0, 5))];
        bits.push(...many(small ? 24 : 42, () => { const a = rnd(0, TAU), v = rnd(40, 230); return { x, y, vx: cos(a) * v, vy: sin(a) * v, life: rnd(.7, 1.5), k }; }));
      }
      bits = bits.filter((b) => b.life > 0);
      for (const b of bits) { b.life -= dt; b.vy += 130 * dt; b.vx *= 1 - dt * 1.4; b.x += b.vx * dt; b.y += b.vy * dt; c.globalAlpha = clamp(b.life); line(c, [[b.x, b.y], [b.x - b.vx * .05, b.y - b.vy * .05]], b.k, 2); }
      c.globalAlpha = 1;
    };
  });

  // ---------- big words: every letter takes its turn to light up ----------
  $$('.giant').forEach((g) => {
    const letters = [...g.textContent].map((ch, i) => { const s = document.createElement('span'); s.textContent = ch === ' ' ? '\u00a0' : ch; s.style.setProperty('--i', i); return s; });
    g.replaceChildren(...letters);
  });

  // ---------- ribbons, progress line and the small bars in the menu ----------
  const ribbons = $$('.run').map((r, i) => {
    const first = r.firstElementChild; for (let k = 0; k < 3; k += 1) r.append(first.cloneNode(true));
    return { r, first, x: 0, dir: i % 2 ? 1 : -1 };
  });
  const progress = document.createElement('i');
  progress.className = 'progress';
  document.body.append(progress);
  const bars = $$('.eq i');

  // ---------- things that start once the page has been built ----------
  let live = false, timer = 0;
  const role = one('.role span'), TITLES = ['Game developer', 'Software engineer', 'Ethical hacker', 'Graphic designer', 'Video editor'];
  let title = 0;
  function scramble() {
    title = (title + 1) % TITLES.length;
    const to = TITLES[title], from = role.textContent, start = performance.now();
    const step = (now) => {
      if (!live) { role.textContent = TITLES[0]; title = 0; return; }
      const p = (now - start) / 700, n = floor(p * to.length), len = floor(from.length + (to.length - from.length) * clamp(p));
      role.textContent = p >= 1 ? to : to.slice(0, n) + many(max(0, len - n), () => 'ABCDEFGHKLMNRSTXZ#/<>01'[floor(rnd(0, 23))]).join('');
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  const counts = $$('.nums b').map((b) => ({ b, text: b.textContent, n: parseInt(b.textContent, 10), rest: b.textContent.replace(/^\d+/, '') }));
  const count = new IntersectionObserver((es) => {
    if (!live || !es.some((e) => e.isIntersecting)) return;
    count.disconnect();
    const start = performance.now(), step = (now) => { const p = clamp((now - start) / 1300), e = 1 - (1 - p) ** 3; counts.forEach((k) => { k.b.textContent = live && p < 1 ? Math.round(k.n * e) + k.rest : k.text; }); if (p < 1 && live) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  });
  // blocks that are off screen rise into place when the visitor reaches them
  const rise = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.remove('rise'); rise.unobserve(e.target); } }), { rootMargin: '0px 0px -6% 0px' });
  addEventListener('page:live', () => {
    if (live || calm) return;
    live = true;
    document.documentElement.classList.add('live');
    timer = setInterval(() => { if (!document.hidden) scramble(); }, 3200);
    count.observe(one('.nums'));
    $$('main h2, .sub, .core, .grid .box, .trio .box, .prose, .rules li, .tiles li, .layer, .viz, .every').forEach((n, i) => {
      const r = n.getBoundingClientRect();
      if (r.width && (r.top > innerHeight || r.bottom < 0)) { n.style.setProperty('--late', (i % 4) * 70 + 'ms'); n.classList.add('rise'); rise.observe(n); }
    });
  });
  addEventListener('page:build', () => { // the intro draws the finished page, so put everything back first
    live = false; clearInterval(timer);
    document.documentElement.classList.remove('live');
    role.textContent = TITLES[0]; title = 0;
    counts.forEach((k) => { k.b.textContent = k.text; });
    $$('.rise').forEach((n) => { n.classList.remove('rise'); rise.unobserve(n); });
  });

  // ---------- cards and portrait lean towards the mouse ----------
  if (mouse && !calm) {
    let leaning = null;
    const rest = () => { if (leaning) { leaning.style.setProperty('--rx', '0deg'); leaning.style.setProperty('--ry', '0deg'); leaning = null; } };
    addEventListener('pointermove', (e) => {
      const n = e.target.closest?.('.grid .box, .trio .box, .pic');
      if (n !== leaning) rest();
      if (!n) return;
      leaning = n;
      const r = n.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      n.style.setProperty('--ry', (x - .5) * 13 + 'deg'); n.style.setProperty('--rx', (.5 - y) * 11 + 'deg');
      n.style.setProperty('--gx', x * 100 + '%'); n.style.setProperty('--gy', y * 100 + '%');
    }, { passive: true });
    document.documentElement.addEventListener('pointerleave', rest);
  }

  // ---------- one clock for everything ----------
  let last = performance.now(), lastY = scrollY;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = min(.05, (now - last) / 1000), t = now / 1000;
    last = now;
    if (document.hidden || !dt) return;
    rush += (abs(scrollY - lastY) / dt - rush) * .12; lastY = scrollY;
    for (const s of scenes) {
      if (!s.on || !s.draw) continue;
      s.c.clearRect(0, 0, s.w, s.h);
      s.draw(s.c, t, dt);
      if (s === viz && wipe > 0) { wipe -= dt * 2.2; const e = max(0, wipe) ** 2; s.c.fillStyle = RED; s.c.fillRect(s.w * (1 - e), 0, s.w * e, s.h); }
    }
    for (const b of ribbons) {
      const w = b.first.offsetWidth; if (!w) continue;
      b.x = (b.x + (62 + min(rush, 2600) * .16) * dt) % w;
      b.r.style.transform = `translate3d(${b.dir < 0 ? -b.x : b.x - w}px,0,0)`;
    }
    progress.style.transform = `scaleX(${clamp(scrollY / max(1, document.documentElement.scrollHeight - innerHeight))})`;
    bars.forEach((b, i) => { b.style.transform = `scaleY(${.18 + .82 * clamp(level(i * 3 + 1))})`; });
  }
  if (!calm) requestAnimationFrame(frame);
  else document.fonts.ready.then(() => scenes.forEach((s) => { if (s.draw) { s.c.clearRect(0, 0, s.w, s.h); s.draw(s.c, 2.2, 0); } }));
}
