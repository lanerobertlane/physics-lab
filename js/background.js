// Contamination, irradiation and background radiation.
// Background: the UK average dose (about 2.7 mSv a year) split by source, and how it changes
// with where you live and what you do; correcting a count rate for background.
// Contamination: a person walks past a sealed source (irradiated only) or through a spill
// (contaminated: the radioactive powder goes with them and keeps irradiating them), or past an empty
// bench, where there is only background radiation. The background is there on every walk.

PK.header({
  title: 'Contamination, irradiation & background',
  answers: true,
  spec: [
    { code: '4.4.2.4', text: 'Radioactive contamination and irradiation; the hazards of each and precautions to protect against them' },
    { code: '4.4.3.1', text: 'Background radiation: natural and man-made sources; the level and dose vary with location and occupation; dose in sieverts', po: true },
    { code: '4.4.2.1', text: 'Count-rate measured with a Geiger–Müller tube' },
  ],
});

const $ = (id) => document.getElementById(id);
const font = () => PK.cssVar('--font-body') || 'sans-serif';
function size(cv, w, h) { const dpr = window.devicePixelRatio || 1; cv.width = Math.round(cv.clientWidth * dpr); cv.height = Math.round(cv.clientWidth * (h / w) * dpr); }
function text(c, t, x, y, o = {}) { c.fillStyle = o.col || PK.cssVar('--text'); c.font = `${o.w || 700} ${o.s || 13}px ${font()}`; c.textAlign = o.a || 'center'; c.textBaseline = o.b || 'middle'; c.fillText(t, x, y); }

let tab = 'background';

// ---------- Background radiation ----------

const bg = { place: 'uk', pilot: false, ct: false };
// Yearly dose in mSv, roughly the UK figures from Public Health England
function doses() {
  const d = [
    { k: 'Radon gas from rocks', v: 1.3, col: '#8e24aa', natural: true },
    { k: 'Rocks and buildings (gamma)', v: 0.35, col: '#8d6e63', natural: true },
    { k: 'Cosmic rays from space', v: 0.33, col: '#1e88e5', natural: true },
    { k: 'Food and drink', v: 0.27, col: '#43a047', natural: true },
    { k: 'Medical scans and X-rays', v: 0.41, col: '#e53935', natural: false },
    { k: 'Nuclear industry and fallout', v: 0.02, col: '#757575', natural: false },
  ];
  if (bg.place === 'cornwall') { d[0].v = 6.9; d[1].v = 0.6; }   // granite gives off more radon and gamma
  if (bg.pilot) d[2].v += 2.0;                                   // more cosmic rays high up
  if (bg.ct) d[4].v += 8;                                        // a CT scan of the abdomen
  return d;
}

const pie = $('pie'), pctx = pie.getContext('2d');
const PW = 800, PH = 360;
function drawPie() {
  const k = pie.width / PW;
  pctx.setTransform(k, 0, 0, k, 0, 0);
  pctx.fillStyle = PK.cssVar('--surface'); pctx.fillRect(0, 0, PW, PH);
  const d = doses(), total = d.reduce((s, x) => s + x.v, 0);
  const cx = 190, cy = 185, R = 140;
  let a = -Math.PI / 2;
  for (const x of d) {
    const a2 = a + (x.v / total) * Math.PI * 2;
    pctx.fillStyle = x.col; pctx.beginPath(); pctx.moveTo(cx, cy); pctx.arc(cx, cy, R, a, a2); pctx.closePath(); pctx.fill();
    pctx.strokeStyle = PK.cssVar('--surface'); pctx.lineWidth = 2; pctx.stroke();
    const share = x.v / total;
    if (share > 0.06) { const m = (a + a2) / 2; text(pctx, `${Math.round(share * 100)}%`, cx + Math.cos(m) * R * 0.66, cy + Math.sin(m) * R * 0.66, { col: '#fff', s: 14, w: 800 }); }
    a = a2;
  }
  // Key
  let y = 50;
  text(pctx, 'Where the dose comes from', 380, 24, { a: 'left', s: 14, w: 800 });
  for (const x of d) {
    pctx.fillStyle = x.col; pctx.fillRect(380, y - 8, 16, 16);
    text(pctx, x.k, 404, y, { a: 'left', s: 13 });
    text(pctx, `${x.v.toFixed(2)} mSv`, 680, y, { a: 'right', s: 13, w: 800 });
    text(pctx, x.natural ? 'natural' : 'man-made', 770, y, { a: 'right', s: 13, col: PK.cssVar('--muted') });
    y += 30;
  }
  pctx.strokeStyle = PK.cssVar('--border-strong'); pctx.lineWidth = 1; pctx.beginPath(); pctx.moveTo(380, y - 10); pctx.lineTo(770, y - 10); pctx.stroke();
  text(pctx, 'Total in a year', 404, y + 8, { a: 'left', s: 14, w: 800 });
  text(pctx, `${total.toFixed(1)} mSv`, 680, y + 8, { a: 'right', s: 15, w: 800 });
}
function renderDose() {
  const d = doses(), total = d.reduce((s, x) => s + x.v, 0), nat = d.filter((x) => x.natural).reduce((s, x) => s + x.v, 0);
  $('dose-read').innerHTML = `
    <dt>Total dose in a year</dt><dd>${total.toFixed(1)} mSv</dd>
    <dt>From natural sources</dt><dd>${Math.round((nat / total) * 100)}%</dd>
    <dt>Compared with the UK average</dt><dd>${(total / 2.68).toFixed(1)} ×</dd>`;
  document.querySelectorAll('#place .chip').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.p === bg.place)));
  drawPie();
}

// Counting with a Geiger–Müller tube: 1 minute of counting runs in 6 seconds
const counting = { on: false, t: 0, n: 0, rate: 0, kind: null, bg: null, src: null };
function bgRate() { return bg.place === 'cornwall' ? 42 : 18; }   // counts per minute in a lab
function startCount(kind) {
  Object.assign(counting, { on: true, t: 0, n: 0, kind, rate: kind === 'bg' ? bgRate() : bgRate() + 120 });
  $('count-label').textContent = kind === 'bg' ? 'counts (background)' : 'counts (source + background)';
}
function stepCount(dt) {
  if (!counting.on) return;
  const sdt = dt * 10;
  counting.t += sdt;
  const steps = 10;
  for (let i = 0; i < steps; i++) if (Math.random() < (counting.rate / 60) * (sdt / steps)) counting.n++;
  if (counting.t >= 60) { counting.on = false; counting[counting.kind] = counting.n; renderResults(); }
  $('digits').textContent = counting.n;
}
function renderResults() {
  const r = [];
  if (counting.bg !== null) r.push(`<p>Background: <b>${counting.bg}</b> counts in 1 minute, so the background count rate is <b>${counting.bg} counts per minute</b>.</p>`);
  if (counting.src !== null) r.push(`<p>With the source: <b>${counting.src}</b> counts in 1 minute.</p>`);
  if (counting.bg !== null && counting.src !== null) r.push(`<p>Count rate from the source alone = ${PK.ans(`${counting.src} − ${counting.bg} = <b>${counting.src - counting.bg} counts per minute</b>`)}</p>`);
  else if (counting.src !== null) r.push('<p class="note">Now measure the background, so you can take it away.</p>');
  $('results').innerHTML = r.join('');
}

// ---------- Contamination or irradiation ----------

const sc = $('scene'), sctx = sc.getContext('2d');
const SW = 800, SH = 370, FLOOR = 318, SRC = 300, MONITOR = 690, TALL = 176, START = 70;
const STOP = { none: SRC + 78, sealed: SRC + 78, spill: SRC + 20 };   // where they stand for a while: beside the bench, or in the powder
const walk = { mode: null, x: START, t: 0, wait: 0, dots: [], parts: [], prints: [], hits: [], step: 0, done: false, washed: false, shower: 0, at: null };
function startWalk(mode) {
  Object.assign(walk, { mode, x: START, t: 0, wait: 0, dots: [], parts: [], prints: [], hits: [], step: 0, done: false, washed: false, shower: 0, at: null });
  $('wash').disabled = true;
  $('c-text').textContent = { none: 'Walking past an empty bench…', sealed: 'Walking past a sealed source…', spill: 'Walking through spilt radioactive powder…' }[mode];
}
function stepWalk(dt) {
  if (!walk.mode) return;
  walk.t += dt;
  // Walk in, stand by the source for 2 s, then walk to the monitor
  const was = walk.x, go = 110 * dt;
  if (walk.wait === 0 && walk.x < STOP[walk.mode]) walk.x += go;
  else if (walk.wait < 2.2) walk.wait += dt;
  else if (walk.x < MONITOR) walk.x += go;
  else if (!walk.done) { walk.done = true; finishWalk(); }
  // Powder sticks to shoes, legs and hands while they are in the spill
  const parts = ['foot1', 'foot2', 'shin1', 'shin2', 'foot1', 'foot2', 'knee1', 'hand1', 'hand2', 'shin1', 'chest', 'foot2', 'hip', 'foot1'];
  if (walk.mode === 'spill' && !walk.done && Math.abs(walk.x - SRC) < 60 && walk.dots.length < parts.length && Math.random() < dt * 8) {
    walk.dots.push({ on: parts[walk.dots.length], dx: (Math.random() - 0.5) * 12, dy: (Math.random() - 0.5) * 14 - 3 });
  }
  // Their shoes leave some of it behind on the floor
  if (walk.dots.length && walk.x > SRC + 62) { walk.step += walk.x - was; if (walk.step > 34 && walk.prints.length < 8) { walk.step = 0; walk.prints.push(walk.x - 14); } }
  // Radiation from the source, from the powder on the floor, and from any powder they carry
  const send = (x, y, rate) => { if (Math.random() < dt * rate) { const a = Math.random() * Math.PI * 2; walk.parts.push({ x, y, vx: Math.cos(a) * 240, vy: Math.sin(a) * 240, life: 0.75 }); } };
  if (walk.mode === 'sealed') send(SRC, SOURCE_Y, 26); else if (walk.mode === 'spill') { send(SRC + (Math.random() - 0.5) * 110, FLOOR + 4, 22); for (const p of walk.prints) send(p, FLOOR + 4, 1.2); }
  for (const d of walk.dots) { const [x, y] = dustAt(d); send(x, y, 2.6); }
  // Background: a little all the time, down from space, up from the rocks and out of the air
  if (Math.random() < dt * 6) {
    const from = Math.random(), a = from < 0.4 ? Math.PI * (0.15 + 0.7 * Math.random()) : from < 0.8 ? -Math.PI * (0.15 + 0.7 * Math.random()) : Math.random() * Math.PI * 2;
    walk.parts.push({ x: Math.random() * SW, y: from < 0.4 ? 0 : from < 0.8 ? FLOOR : Math.random() * FLOOR, vx: Math.cos(a) * 240, vy: Math.sin(a) * 240, life: 1.3, bg: true });
  }
  for (const p of walk.parts) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
    // Some of the radiation that reaches the person is absorbed by their body
    if (!p.met && Math.abs(p.x - walk.x) < 13 && p.y > FLOOR - TALL && p.y < FLOOR) { p.met = true; if (Math.random() < 0.55) { p.life = 0; walk.hits.push({ x: p.x, y: p.y, life: 0.35 }); } }
  }
  for (const h of walk.hits) h.life -= dt;
  walk.hits = walk.hits.filter((h) => h.life > 0);
  walk.parts = walk.parts.filter((p) => p.life > 0 && p.y < SH - 14);
  if (walk.shower > 0) { walk.shower = Math.max(0, walk.shower - dt); if (!walk.shower) washed(); }
}
const dustAt = (d) => { const p = walk.at?.[d.on] || [walk.x, FLOOR - 40]; return [p[0] + d.dx, p[1] + d.dy]; };
function readingCpm() {
  if (!walk.done || walk.shower) return null;
  return walk.dots.length ? 18 + walk.dots.length * 70 : 18;
}
function finishWalk() {
  const contaminated = walk.dots.length > 0;
  $('wash').disabled = !contaminated;
  if (walk.mode === 'none') {
    $('c-text').innerHTML = '<b>Only background radiation.</b> There is no source in the room, but the monitor still reads about 18 counts per minute. Background radiation is around us all the time: it comes from rocks, radon gas in the air, food and cosmic rays from space.';
    return;
  }
  $('c-text').innerHTML = contaminated
    ? `<b>Contaminated.</b> Radioactive powder has stuck to their shoes, clothes and hands. They have walked away from the spill, but the powder came with them, so they are <b>still being irradiated</b> and the monitor reads ${readingCpm()} counts per minute. They could also spread it, or breathe or swallow it. Washing and changing clothes removes most of it.`
    : '<b>Irradiated, not contaminated.</b> They were exposed to radiation while they stood near the source, but that stopped as soon as they walked away. They have <b>not</b> become radioactive: the monitor only picks up background (about 18 counts per minute).';
}
function wash() { walk.shower = 1.8; $('wash').disabled = true; $('c-text').textContent = 'Washing off the powder and putting on clean clothes…'; }
function washed() {
  walk.dots = []; walk.washed = true;
  $('c-text').innerHTML = '<b>Decontaminated.</b> With the powder washed off, the monitor reads background again (about 18 counts per minute). If any had been breathed in or swallowed, it would keep irradiating them from inside, which is much harder to fix.';
}
function trefoil(c, x, y, r) {
  c.fillStyle = '#ffd600'; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#000';
  for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + (i * 2 * Math.PI) / 3; c.beginPath(); c.moveTo(x, y); c.arc(x, y, r * 0.85, a - 0.5, a + 0.5); c.closePath(); c.fill(); }
  c.fillStyle = '#ffd600'; c.beginPath(); c.arc(x, y, r * 0.22, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#000'; c.beginPath(); c.arc(x, y, r * 0.14, 0, Math.PI * 2); c.fill();
}
// The bench, with the source in its holder: the radiation comes from the small sealed disc in the middle.
// With no source, the bench is empty
const BENCH = 86, SOURCE_Y = FLOOR - BENCH - 34;
function drawBench(empty) {
  const y = FLOOR - BENCH, F = FIG;
  F.paint(sctx, [
    F.fill(F.box(SRC - 86, y + 10, 172, BENCH - 10), '#b9c4cf'), F.fill(F.box(SRC - 78, y + 18, 74, BENCH - 26, 3), '#d3dbe3'), F.fill(F.box(SRC + 4, y + 18, 74, BENCH - 26, 3), '#d3dbe3'),
    F.stroke(F.line([SRC - 18, y + 30], [SRC - 18, y + 46]), '#7b8894', 4), F.stroke(F.line([SRC + 18, y + 30], [SRC + 18, y + 46]), '#7b8894', 4),
    F.fill(F.box(SRC - 94, y, 188, 11, 3), '#6d4c3d'),
  ]);
  if (empty) { text(sctx, 'no source', SRC, FLOOR + 30, { s: 14 }); return; }
  F.paint(sctx, [
    // The lead-lined box it is kept in, with its lid open
    F.fill(F.poly([SRC - 84, y - 34], [SRC - 88, y - 60], [SRC - 38, y - 60], [SRC - 36, y - 34]), '#8d6e54'), F.fill(F.poly([SRC - 78, y - 37], [SRC - 82, y - 55], [SRC - 44, y - 55], [SRC - 42, y - 37]), '#78838d'),
    F.fill(F.box(SRC - 84, y - 34, 48, 34, 2), '#a1805f'),
    // The holder, and the source in it
    F.fill(F.box(SRC - 16, y - 7, 32, 7, 2), '#455a64'), F.stroke(F.line([SRC, y - 7], [SRC, y - 24]), '#546e7a', 6),
    F.fill(F.circle(SRC, SOURCE_Y, 13), '#cfd8dc'), F.stroke(F.circle(SRC, SOURCE_Y, 13), '#607d8b', 2.5), F.fill(F.circle(SRC, SOURCE_Y, 5), '#8e24aa'),
  ]);
  trefoil(sctx, SRC - 60, y - 17, 11);
  text(sctx, 'sealed source', SRC, FLOOR + 30, { s: 14 });
}
// A knocked-over bottle, and the powder that came out of it
function drawSpill() {
  const F = FIG, heap = [];
  heap.push(F.fill(F.oval(SRC, FLOOR + 6, 74, 9), '#c0ca33', { op: 0.45 }), F.fill(F.oval(SRC - 18, FLOOR + 3, 40, 7), '#c0ca33'));
  for (let i = 0; i < 46; i++) heap.push(F.fill(F.circle(SRC - 78 + ((i * 47) % 156), FLOOR - 1 + ((i * 13) % 14), 1.6 + (i % 3) * 0.7), i % 4 ? '#afb42b' : '#827717'));
  heap.push(F.fill(F.poly([SRC - 104, FLOOR - 27], [SRC - 62, FLOOR - 27], [SRC - 50, FLOOR - 18], [SRC - 50, FLOOR - 9], [SRC - 62, FLOOR], [SRC - 104, FLOOR]), '#90a4ae', { op: 0.75 }), F.fill(F.poly([SRC - 104, FLOOR - 12], [SRC - 50, FLOOR - 12], [SRC - 62, FLOOR], [SRC - 104, FLOOR]), '#c0ca33'), F.stroke(F.poly([SRC - 104, FLOOR - 27], [SRC - 62, FLOOR - 27], [SRC - 50, FLOOR - 18], [SRC - 50, FLOOR - 9], [SRC - 62, FLOOR], [SRC - 104, FLOOR]), '#546e7a', 2));
  F.paint(sctx, heap);
  trefoil(sctx, SRC - 84, FLOOR - 15, 9);
  text(sctx, 'spilt radioactive powder', SRC, FLOOR + 30, { s: 14 });
}
// The monitor is a frame you stand in, like the ones at an airport
function drawMonitor(front) {
  const F = FIG, L = MONITOR - 58, R = MONITOR + 58, top = FLOOR - 206;
  if (!front) {
    F.paint(sctx, [F.fill(F.box(L + 4, top + 40, R - L - 8, FLOOR - top - 40), PK.isDark() ? '#26323a' : '#dbe5ec'), F.fill(F.box(R - 14, top, 18, FLOOR - top, 4), '#546e7a'), F.fill(F.box(L - 8, FLOOR, R - L + 16, 8, 3), '#37474f')]);
    return;
  }
  const cpm = readingCpm(), hot = cpm > 100;
  F.paint(sctx, [F.fill(F.box(L - 4, top, 18, FLOOR - top, 4), '#607d8b'), F.fill(F.box(L - 8, top - 32, R - L + 16, 66, 8), '#37474f'), F.fill(F.box(L + 26, top - 25, R - L - 34, 33, 4), '#0b1a10'),
    F.fill(F.circle(L + 9, top - 9, 9), cpm === null ? '#78909c' : hot ? '#ff5252' : '#69f0ae')]);
  text(sctx, cpm === null ? '---' : String(cpm), L + 26 + (R - L - 34) / 2, top - 8, { s: 24, w: 800, col: hot ? '#ff6e6e' : '#7CFF8A' });
  text(sctx, 'counts per minute', MONITOR, top + 21, { s: 12, col: '#fff' });
}
function drawScene() {
  const k = sc.width / SW, dark = PK.isDark(), F = FIG;
  sctx.setTransform(k, 0, 0, k, 0, 0);
  sctx.fillStyle = dark ? '#1c252c' : '#eef3f7'; sctx.fillRect(0, 0, SW, FLOOR);
  sctx.fillStyle = dark ? '#2b363e' : '#d5dee5'; sctx.fillRect(0, FLOOR, SW, SH - FLOOR);
  sctx.fillStyle = dark ? '#34434d' : '#c3cfd8'; sctx.fillRect(0, FLOOR - 7, SW, 7);
  // The door they came in by, and a warning sign on the wall
  F.paint(sctx, [F.fill(F.box(18, FLOOR - 206, 92, 206, 3), dark ? '#4a5a65' : '#a9b8c4'), F.fill(F.box(25, FLOOR - 199, 78, 199, 2), dark ? '#3b4851' : '#c9d5de'), F.fill(F.box(40, FLOOR - 184, 48, 56, 3), dark ? '#54707f' : '#e6f1f8'), F.fill(F.circle(94, FLOOR - 96, 4), '#607d8b')]);
  if (walk.mode !== 'spill' && walk.mode !== 'none') { F.paint(sctx, [F.fill(F.poly([SRC + 150, 24], [SRC + 182, 80], [SRC + 118, 80]), '#ffd600'), F.stroke(F.poly([SRC + 150, 24], [SRC + 182, 80], [SRC + 118, 80]), '#212121', 4)]); trefoil(sctx, SRC + 150, 61, 12); }
  drawMonitor(false);
  text(sctx, 'radiation monitor', MONITOR, FLOOR + 30, { s: 14 });
  if (walk.mode !== 'spill') drawBench(walk.mode === 'none'); else drawSpill();
  for (const x of walk.prints) F.paint(sctx, [F.fill(F.oval(x, FLOOR + 5, 9, 2.6), '#afb42b'), F.fill(F.circle(x + 13, FLOOR + 3, 1.6), '#827717')]);
  // Radiation
  const RAY = dark ? '#ce93d8' : '#8e24aa', BACK = dark ? '#4dd0e1' : '#00798a';
  sctx.lineWidth = 2.5; sctx.lineCap = 'round';
  for (const p of walk.parts) { sctx.strokeStyle = p.bg ? BACK : RAY; sctx.globalAlpha = Math.min(1, p.life * 3); sctx.beginPath(); sctx.moveTo(p.x, p.y); sctx.lineTo(p.x - p.vx * 0.045, p.y - p.vy * 0.045); sctx.stroke(); }
  sctx.globalAlpha = 1;
  // The person
  const still = !walk.mode || walk.done || (walk.wait > 0 && walk.wait < 2.2);
  const look = walk.washed ? { top: '#eceff1', legs: '#b0bec5', shoes: '#78909c' } : {};
  const who = F.person(walk.x, FLOOR + 6, TALL, { look, pose: still ? F.POSE.stand : F.POSE.walk(((walk.x - START) / (F.STEP * TALL)) * Math.PI) });
  F.paint(sctx, who.shapes); walk.at = who.at;
  for (const d of walk.dots) { const [x, y] = dustAt(d); F.paint(sctx, [F.fill(F.circle(x, y, 7), '#dce775', { op: 0.35 }), F.fill(F.circle(x, y, 3.4), '#afb42b')]); }
  for (const h of walk.hits) { const r = 4 + (0.35 - h.life) * 26; F.paint(sctx, [F.fill(F.circle(h.x, h.y, r), '#ff9800', { op: h.life * 2 })]); }
  drawMonitor(true);
  // Key
  const key = (t, y, col) => { F.paint(sctx, [F.stroke(F.line([18, y], [32, y]), col, 3)]); text(sctx, t, 40, y, { s: 14, a: 'left', col }); };
  if (walk.mode === 'none') key('background radiation', FLOOR + 30, BACK); else { key(walk.mode === 'spill' ? 'from the powder' : 'from the source', FLOOR + 21, RAY); key('background radiation', FLOOR + 40, BACK); }
  if (walk.shower) { sctx.strokeStyle = '#4fc3f7'; sctx.lineWidth = 2.5; for (let i = 0; i < 26; i++) { const x = MONITOR - 40 + ((i * 31) % 82), y = FLOOR - 170 + ((i * 53 + (1.8 - walk.shower) * 420) % 168); sctx.beginPath(); sctx.moveTo(x, y); sctx.lineTo(x, y + 9); sctx.stroke(); } }
  // What is happening now
  const near = walk.mode && walk.mode !== 'none' && Math.abs(walk.x - SRC) < 125;
  let msg = '';
  if (walk.mode === 'none') msg = walk.done || walk.x < SRC - 90 ? '' : ['Only background', 'radiation'];
  else if (walk.mode && !walk.done) msg = near ? 'Being irradiated' : walk.dots.length ? ['Still being irradiated', 'by the powder they carry'] : walk.x > SRC ? ['Walked away: only', 'background radiation'] : '';
  if (msg) [].concat(msg).forEach((m, i, a) => { const o = { s: 15, w: 800, col: near || walk.dots.length ? (dark ? '#ff8a80' : '#c62828') : dark ? '#81c784' : '#2e7d32' }; text(sctx, m, walk.x, FLOOR - TALL - 16 - (a.length - 1 - i) * 19, o); });
}

function renderDanger() {
  $('danger').innerHTML = `
    <tr><th></th><th>Outside the body</th><th>Inside the body</th></tr>
    <tr><th>Alpha</th><td>${PK.ans('Least dangerous: stopped by the skin')}</td><td>${PK.ans('<b>Most dangerous</b>: strongly ionising, and all of it is absorbed by nearby cells')}</td></tr>
    <tr><th>Beta</th><td>${PK.ans('Can reach the skin and tissue under it')}</td><td>${PK.ans('Dangerous, but less ionising than alpha')}</td></tr>
    <tr><th>Gamma</th><td>${PK.ans('<b>Most dangerous</b>: passes deep into the body')}</td><td>${PK.ans('Least dangerous: weakly ionising, and much of it passes out of the body')}</td></tr>`;
}

// ---------- Tabs and loop ----------

function showTab(t) {
  tab = t;
  document.querySelectorAll('#tabs .chip').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.t === t)));
  document.querySelectorAll('[data-tab]').forEach((el) => { el.hidden = el.dataset.tab !== t; });
  sizeAll();
  window.history.replaceState(null, '', `#${t}`);
}
function sizeAll() { if (tab === 'background') { size(pie, PW, PH); drawPie(); } if (tab === 'contamination') size(sc, SW, SH); }
document.querySelectorAll('#tabs .chip').forEach((b) => b.addEventListener('click', () => showTab(b.dataset.t)));
document.querySelectorAll('#place .chip').forEach((b) => b.addEventListener('click', () => { bg.place = b.dataset.p; renderDose(); }));
$('pilot').addEventListener('change', (e) => { bg.pilot = e.target.checked; renderDose(); });
$('ct').addEventListener('change', (e) => { bg.ct = e.target.checked; renderDose(); });
$('count-bg').addEventListener('click', () => startCount('bg'));
$('count-src').addEventListener('click', () => startCount('src'));
$('walk-none').addEventListener('click', () => startWalk('none'));
$('walk-sealed').addEventListener('click', () => startWalk('sealed'));
$('walk-spill').addEventListener('click', () => startWalk('spill'));
$('wash').addEventListener('click', wash);
window.addEventListener('pk-answers', () => { renderResults(); renderDanger(); });
window.addEventListener('pk-theme', () => drawPie());
window.addEventListener('resize', sizeAll);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  stepCount(dt);
  if (tab === 'contamination') { stepWalk(dt); drawScene(); }
  requestAnimationFrame(frame);
}
const startTab = location.hash.slice(1).replace('sort', 'contamination');   // there used to be a Sort them tab
showTab(['background', 'contamination'].includes(startTab) ? startTab : 'background');
renderDose(); renderDanger();
requestAnimationFrame(frame);

// Share: the counts already taken go with the link
PK.shareState = {
  get: () => ({ b: counting.bg, s: counting.src }),
  set: (o) => {
    counting.bg = o.b == null ? null : Number(o.b);
    counting.src = o.s == null ? null : Number(o.s);
    renderResults();
  },
};
