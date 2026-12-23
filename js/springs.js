// Springs: F = k e up to the limit of proportionality; past it the spring stretches more than
// expected. Past its elastic limit it is permanently stretched: when the masses come off, it goes back along a
// straight line parallel to the first one, which meets the extension axis at the permanent extension.
// Compress: masses stacked on a stronger spring that stands on the bench. The same F = k e, where e is the
// compression, until the coils touch.

PK.header({
  title: "Springs & Hooke's law",
  answers: true,
  spec: [
    { code: '4.5.3', text: 'Forces and elasticity: elastic and inelastic deformation; F = k e; the limit of proportionality' },
    { code: '4.5.3', text: 'Why it takes more than one force to stretch, bend or compress a stationary object' },
    { code: '4.5.3', text: 'F = k e also works for compressing a spring, where e is the compression' },
    { code: '4.5.3', text: 'Required practical: investigate the relationship between force and extension for a spring' },
    { code: '4.5.3', text: 'Work done in stretching: elastic potential energy E = ½ k e² (below the limit of proportionality)' },
    { code: 'KS3', text: "Forces: stretching and squashing springs; Hooke's law as a special case" },
  ],
});

const $ = (id) => document.getElementById(id);
const G = 9.8;
const SPRINGS = {
  a: { k: 25, lp: 4.0, el: 4.4, L0: 10, max: 600, name: 'Spring A' },
  b: { k: 50, lp: 7.0, el: 7.5, L0: 10, max: 800, name: 'Spring B' },
  c: { k: 32, lp: 5.0, el: 5.5, L0: 12, max: 700, name: 'Spring C' },
};
// The springs to compress are stiffer. solid: the length when the coils touch (cm)
const SQUASH = {
  a: { k: 100, L0: 10, solid: 4.5 }, b: { k: 200, L0: 10, solid: 4.5 }, c: { k: 140, L0: 12, solid: 5 },
};
for (const s of Object.values(SQUASH)) Object.assign(s, { lp: (s.k * (s.L0 - s.solid)) / 100, el: Infinity, max: 800 });
let squash = false;   // Stretch or Compress
// moveRuler: the ruler can be dragged so its zero lines up with the bottom of the spring.
// rulerCm: how far the ruler's zero sits below the top of the spring.
const state = { spring: 'a', grams: 0, maxF: 0, set: 0, y: 0, vy: 0, showLength: true, rows: [], moveRuler: false, rulerCm: 0 };
const RULER_MAX_CM = 30;
const sp = () => (squash ? SQUASH : SPRINGS)[state.spring];
const force = () => (state.grams / 1000) * G;

// Extension in metres for a force (N) the first time it's stretched: linear, then stretching more beyond the limit.
function firstStretch(F) {
  const s = sp();
  if (squash) return Math.min(F, s.lp) / s.k;   // the coils touch at lp
  return F <= s.lp ? F / s.k : s.lp / s.k + ((F - s.lp) / s.k) * (1 + 1.5 * (F - s.lp));
}
// The extension that's left with nothing on, once the biggest force so far has been F
const permanent = (F) => (F > sp().el ? firstStretch(F) - F / sp().k : 0);
const stretched = () => state.set > 1e-6;   // past the elastic limit, so it won't go back
const goingBack = () => stretched() && force() < state.maxF - 1e-9;   // below the biggest force so far
const extension = (F) => (stretched() && F < state.maxF - 1e-9 ? state.set + F / sp().k : firstStretch(F));

function load(dg) {
  state.grams = Math.max(0, Math.min(sp().max, state.grams + dg));   // max keeps it on the ruler
  if (force() > state.maxF) { state.maxF = force(); state.set = permanent(state.maxF); }
  render();
}

// ---------- Drawing ----------

const rig = $('rig'), ctx = rig.getContext('2d');
const W = 520, H = 560, TOP = 56, PX_CM = 7, RULER_X = 360;

function sizeAll() {
  const dpr = window.devicePixelRatio || 1;
  rig.width = Math.round(rig.clientWidth * dpr); rig.height = Math.round(rig.clientWidth * (H / W) * dpr);
  const fe = $('fe'); fe.width = Math.round(fe.clientWidth * dpr); fe.height = Math.round(fe.clientWidth * (220 / 270) * dpr);
}

const TRAY = { x: 124, y: 518 };
let carried = null;
// Compress: the bench is at BENCH, the ruler's zero is the top of the base plate, and the picture is bigger
const BENCH = 440, BASE = BENCH - 8, SQ_CM = 22;
const scale = () => (squash ? SQ_CM : PX_CM);
const springEnd = () => (squash ? BASE - state.y : TOP + state.y);   // the end that moves
const ARROW = () => (squash ? 10 : 6);   // px for each newton
function pull(y, up, text, tx, ty, a) {
  const len = force() * ARROW(), x = squash ? 182 : 240;
  if (len < 3) return;
  // Compress: the tip is where the push acts. Stretch: the arrow starts where the pull acts
  if (squash) FIG.pointer(ctx, x, y + (up ? len : -len), x, y, FIG.forces().push, 6); else FIG.pointer(ctx, x, y, x, y + (up ? -len : len), FIG.forces().push, 6);
  FIG.words(ctx, text, tx, ty, { a });
}

function drawSquash() {
  const x = 240, top = springEnd(), L = state.y, coils = 9, m = FIG.made(), n = state.grams / 100;
  FIG.room(ctx, W, H, BENCH);
  // Ruler, with its zero level with the bottom of the spring
  FIG.rule(ctx, RULER_X, BASE - 15 * SQ_CM - 8, 54, 15 * SQ_CM + 16);
  ctx.strokeStyle = '#222';
  for (let mm = 0; mm <= 150; mm++) {
    if (mm % 2 && mm % 5) continue;
    const y = BASE - (mm / 10) * SQ_CM, len = mm % 10 === 0 ? 18 : mm % 5 === 0 ? 12 : 6;
    ctx.lineWidth = mm % 10 === 0 ? 1.3 : 0.8;
    ctx.beginPath(); ctx.moveTo(RULER_X, y); ctx.lineTo(RULER_X + len, y); ctx.stroke();
    if (mm % 10 === 0) FIG.words(ctx, mm / 10, RULER_X + 48, y, { s: 13, a: 'right', col: '#222', halo: false });
  }
  FIG.words(ctx, 'cm', RULER_X + 27, BASE - 15 * SQ_CM - 20, { s: 13 });
  // The rod that keeps the spring upright, the base plate, then each coil: the back of it, then the front
  FIG.paint(ctx, [FIG.stroke(FIG.line([x, BASE], [x, 62]), m.iron, 5), FIG.fill(FIG.box(x - 62, BASE, 124, 8, 2), m.iron)]);
  const wire = 11, r = 30, pitch = (L - wire) / coils, Y = (i) => BASE - wire / 2 - i * pitch;
  for (let i = 0; i < coils; i++) FIG.paint(ctx, [FIG.stroke(FIG.line([x + r, Y(i + 0.5)], [x - r, Y(i + 1)]), FIG.tone('#6b7782', '#5d6973'), wire - 3)]);
  FIG.paint(ctx, [FIG.stroke(FIG.line([x, 62], [x, top - 4]), m.iron, 5)]);
  for (let i = 0; i <= coils; i++) FIG.paint(ctx, [FIG.stroke(FIG.line([x - r, Y(i)], [x + r, Y(Math.min(coils, i + 0.5))]), FIG.tone('#5d6973', '#4a545d'), wire), FIG.stroke(FIG.line([x - r, Y(i)], [x + r, Y(Math.min(coils, i + 0.5))]), m.metal, wire - 3)]);
  // The platform, the pointer to the ruler, and the masses
  FIG.paint(ctx, [FIG.fill(FIG.box(x - 46, top - 7, 92, 8, 2), m.iron), FIG.stroke(FIG.line([x + 46, top], [RULER_X + 4, top]), '#e53935', 2)]);
  for (let i = 0; i < n; i++) FIG.mass(ctx, x, top - 7 - (i + 1) * 12, 60, 11, i);
  if (n) FIG.words(ctx, `${state.grams} g`, x + 40, top - 9 - n * 6, { s: 13, a: 'left' });
  if ($('arrows-c').checked) { pull(top - 8, false, 'the masses push down', 168, top - 8 - Math.max(16, force() * 5), 'right'); pull(BENCH, true, 'the bench pushes up', 198, BENCH + Math.max(16, force() * 5), 'left'); }
}

function draw(dt) {
  // Spring bounces to its new length (damped), like a real one
  const target = lengthCm() * scale();
  state.vy += ((target - state.y) * 60 - state.vy * 9) * dt;
  state.y += state.vy * dt;

  const k = rig.width / W;
  ctx.setTransform(k, 0, 0, k, 0, 0);
  const c = { surface: PK.cssVar('--surface'), text: PK.cssVar('--text'), muted: PK.cssVar('--muted'), font: PK.cssVar('--font-body') || 'sans-serif' };
  if (squash) { drawSquash(); drawTray(c, BENCH); return; }
  FIG.room(ctx, W, H, 544);
  FIG.stand(ctx, 66, 544, 20, -36, 224, 1.6); FIG.clamp(ctx, 66, TOP - 14, 252, 1.5, 18);

  // Ruler (its zero is at R0; it moves when the movable ruler is switched on)
  const R0 = TOP + state.rulerCm * PX_CM;
  if (state.moveRuler) { ctx.save(); ctx.shadowColor = 'rgba(0, 0, 0, .25)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 2; }
  FIG.rule(ctx, RULER_X, R0 - 6, 54, 62 * PX_CM);
  if (state.moveRuler) ctx.restore();
  ctx.strokeStyle = '#222'; ctx.fillStyle = '#222'; ctx.font = `700 13px ${c.font}`; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
  for (let mm = 0; mm <= 600; mm++) {
    const y = R0 + (mm / 10) * PX_CM;
    if (mm % 10 && PX_CM < 6) continue;
    const len = mm % 10 === 0 ? 18 : mm % 5 === 0 ? 12 : 6;
    if (mm % 2 && mm % 5) continue;
    ctx.lineWidth = mm % 10 === 0 ? 1.3 : 0.8;
    ctx.beginPath(); ctx.moveTo(RULER_X, y); ctx.lineTo(RULER_X + len, y); ctx.stroke();
    if (mm % 50 === 0) ctx.fillText(mm / 10, RULER_X + 50, y);
  }
  ctx.fillStyle = c.text; ctx.textAlign = 'center'; ctx.fillText('cm', RULER_X + 27, R0 - 14);
  if (state.moveRuler) {
    ctx.fillStyle = c.muted; ctx.font = `700 13px ${c.font}`; ctx.textAlign = 'left';
    ctx.fillText('↕ drag the ruler', RULER_X + 60, R0 + 20);
  }

  // Spring
  const x = 240, y0 = TOP, y1 = TOP + state.y;
  const coils = 18;
  ctx.strokeStyle = FIG.made().metal; ctx.lineWidth = 3; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(x, y0);
  const body0 = y0 + 8, body1 = y1 - 8;
  ctx.lineTo(x, body0);
  for (let i = 0; i <= coils * 2; i++) ctx.lineTo(x + (i % 2 ? 14 : -14), body0 + ((body1 - body0) * i) / (coils * 2));
  ctx.lineTo(x, body1); ctx.lineTo(x, y1); ctx.stroke();
  // Pointer to the ruler
  ctx.strokeStyle = '#e53935'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x, y1); ctx.lineTo(RULER_X + 4, y1); ctx.stroke();
  // Hanger and slotted masses (100 g each)
  ctx.fillStyle = FIG.made().iron; ctx.fillRect(x - 2, y1, 4, 16);
  const n = state.grams / 100;
  for (let i = 0; i < n; i++) {
    FIG.mass(ctx, x, y1 + 16 + i * 12, 60, 11, i);
  }
  if (n) { ctx.fillStyle = c.text; ctx.font = `700 13px ${c.font}`; ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.fillText(`${state.grams} g`, x - 38, y1 + 16 + n * 6); }
  if ($('arrows-s').checked) { pull(TOP, true, 'the clamp pulls up', 254, 14, 'left'); pull(y1, false, 'the masses pull down', 222, y1 - 2, 'right'); }
  drawTray(c, TRAY.y + 12);
}
// A stack of 100 g masses to drag onto the spring
function drawTray(c, y) {
  TRAY.x = squash ? 84 : 124; TRAY.y = y - 12;
  for (let i = 0; i < 4; i++) FIG.mass(ctx, TRAY.x, TRAY.y + 1 - i * 12, 60, 11, i);
  ctx.fillStyle = c.muted; ctx.font = `700 13px ${c.font}`; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
  ctx.fillText('100 g masses', TRAY.x, TRAY.y - 44); ctx.fillText('drag one on', TRAY.x, TRAY.y - 58 - 2);
  if (carried && carried.moved) FIG.mass(ctx, carried.x, carried.y - 6, 60, 11);
}

// ---------- Panel, table and graph ----------

// Readings: p is the permanent extension (cm) when it was taken, and back is true if the spring was going back
const straight = () => state.rows.filter((r) => !r.p && r.F > 0 && r.F <= sp().lp + 1e-9);   // on the straight part, before it was overstretched
const cm = (x) => Number(x.toFixed(1));
const elasticCm = (e, p) => cm(cm(e) - cm(p || 0));   // the part of an extension that isn't permanent

function lengthCm() { return sp().L0 + extension(force()) * (squash ? -100 : 100); }

function render() {
  const s = sp(), F = force(), L = lengthCm(), e = extension(F) * 100, name = squash ? 'Compression' : 'Extension';
  const linear = F <= s.lp, set = state.set * 100, el = elasticCm(e, set);
  $('readout').innerHTML = `
    <dt>Mass</dt><dd>${state.grams} g</dd>
    <dt>Force (weight)</dt><dd>${PK.ans(`${F.toFixed(2)} N`)}</dd>
    <dt>Natural length</dt><dd>${s.L0.toFixed(1)} cm</dd>
    ${state.moveRuler
      ? `<dt>Ruler reading</dt><dd>${state.showLength ? `${(L - state.rulerCm).toFixed(1)} cm` : 'read the ruler'}</dd>`
      : `<dt>Length now</dt><dd>${state.showLength ? `${L.toFixed(1)} cm` : 'read the ruler'}</dd>`}
    ${state.showLength ? `<dt>${name}</dt><dd>${PK.ans(`${e.toFixed(1)} cm`)}</dd>` : ''}
    ${state.showLength && stretched() ? `<dt>Permanent extension</dt><dd>${PK.ans(`${set.toFixed(1)} cm`)}</dd>` : ''}
    ${state.showLength && (linear || stretched()) && F > 0 ? `<dt>Elastic potential energy (½ k e²)</dt><dd>${PK.ans(`${(0.5 * s.k * (el / 100) ** 2).toFixed(3)} J`)}</dd>` : ''}`;
  $('warn').innerHTML = squash ? (F > s.lp ? '<b>The coils are touching</b>, so the spring can’t be compressed any more and the graph stops being a straight line.' : 'Compression = natural length − length now. Force = mass (kg) × 9.8 N/kg.')
    : stretched()
    ? '<b>Past the elastic limit:</b> this spring is now permanently stretched (inelastic deformation). It won’t return to its natural length.'
      + (state.showLength && F > 0 ? ` Only ${PK.ans(`${el.toFixed(1)} cm`)} of the extension is elastic, so that’s the e in ½ k e².` : '')
      + ' Take the masses off one at a time and record each reading to plot the graph back, or press “New spring”.'
    : !linear ? '<b>Past the limit of proportionality:</b> extension is no longer proportional to force, so the graph curves.' : 'Force = mass × g = mass (kg) × 9.8 N/kg.';
  $('why').hidden = !$(squash ? 'arrows-c' : 'arrows-s').checked;
  renderTable();
}

// The energy stored now, worked out from the spring constant just found. With nothing on the
// spring, past the limit of proportionality, or when you're reading the ruler yourself, it uses
// the biggest reading it can. Once the spring is overstretched, only the elastic part of the extension counts.
function energyHtml(k) {
  const F = force(), now = state.showLength && F > 0 && (stretched() || F <= sp().lp);
  const best = now ? { g: state.grams, e: extension(F) * 100, p: state.set * 100 }
    : state.rows.filter((r) => r.F > 0 && (r.p || r.F <= sp().lp + 1e-9)).sort((a, b) => b.F - a.F)[0];
  if (!best) return '';
  const e = elasticCm(best.e, best.p) / 100, kr = Number(k.toFixed(1));
  return `<br><br>Elastic potential energy with ${best.g} g on:<br>${best.p ? `e = ${PK.ans(`${best.e.toFixed(1)} − ${best.p.toFixed(1)} = ${(e * 100).toFixed(1)} cm`)} (the elastic part)<br>` : ''}E<sub>e</sub> = ½ k e² = ½ × ${PK.ans(kr.toFixed(1))} × ${PK.ans(e.toFixed(3))}² = <b>${PK.ans(`${(0.5 * kr * e * e).toFixed(3)} J`)}</b>`;
}

// The line back: its gradient, and where it meets the extension axis, from the readings since the last overstretch
function lineBack() {
  const p = Math.max(0, ...state.rows.map((r) => r.p || 0)), pts = state.rows.filter((r) => p && Math.abs((r.p || 0) - p) < 1e-6);
  if (new Set(pts.map((r) => r.g)).size < 2) return null;
  const mF = pts.reduce((a, r) => a + r.F, 0) / pts.length, me = pts.reduce((a, r) => a + r.e, 0) / pts.length;
  const cmPerN = pts.reduce((a, r) => a + (r.F - mF) * (r.e - me), 0) / pts.reduce((a, r) => a + (r.F - mF) ** 2, 0);
  return { k: 100 / cmPerN, e0: me - cmPerN * mF };
}

function renderTable() {
  const rows = state.rows;
  $('table').innerHTML = rows.length ? `<table class="results"><thead><tr><th>Mass (g)</th><th>Force (N)</th><th>${state.moveRuler ? 'Ruler reading' : 'Length'} (cm)</th><th>${squash ? 'Compression' : 'Extension'} (cm)</th></tr></thead>
    <tbody>${rows.map((r) => `<tr><td>${r.g}</td><td class="n">${PK.ans(r.F.toFixed(2))}</td><td class="n">${r.read.toFixed(1)}</td><td class="n">${PK.ans(r.e.toFixed(1))}</td></tr>`).join('')}</tbody></table>` : '<p class="note">No readings yet.</p>';
  drawGraph();
  // Spring constant from the straight part (points at or below the limit of proportionality), and from the line back
  const lin = straight(), back = lineBack(), html = [];
  let kk = back && back.k;
  if (lin.length >= 2) {
    const sxx = lin.reduce((a, r) => a + (r.e / 100) ** 2, 0), sxy = lin.reduce((a, r) => a + (r.e / 100) * r.F, 0);
    kk = sxy / sxx;
    html.push(`Gradient of the straight part = spring constant: <b>k ≈ ${PK.ans(`${kk.toFixed(1)} N/m`)}</b><br>(F = k e, with e in metres)`);
  }
  if (back) html.push(`Line back: gradient = <b>${PK.ans(`${back.k.toFixed(1)} N/m`)}</b>${lin.length >= 2 ? ', so it’s parallel to the first line' : ''}. It meets the extension axis at <b>${PK.ans(`${back.e0.toFixed(1)} cm`)}</b>, the permanent extension.`);
  $('kcalc').innerHTML = html.length ? html.join('<br><br>') + energyHtml(kk) : 'Record at least two readings to find the spring constant from the gradient, then the energy stored.';
}

function drawGraph() {
  const cv = $('fe'), g = cv.getContext('2d'), GW = 270, GH = 220, k = cv.width / GW;
  g.setTransform(k, 0, 0, k, 0, 0);
  const c = { surface: PK.cssVar('--surface'), text: PK.cssVar('--text'), muted: PK.cssVar('--muted'), grid: PK.cssVar('--grid'), point: PK.cssVar('--answer') || PK.cssVar('--accent'), font: PK.cssVar('--font-body') || 'sans-serif' };
  g.fillStyle = c.surface; g.fillRect(0, 0, GW, GH);
  const L = 40, R = 10, T = 10, B = 34, pw = GW - L - R, ph = GH - T - B;
  const most = Math.max(0, ...state.rows.map((r) => r.e)), eMax = [10, 15, 20, 25, 30, 40, 50].find((x) => x >= most) || Math.ceil(most / 25) * 25, fMax = 8;
  const X = (e) => L + (e / eMax) * pw, Y = (f) => T + ph - (f / fMax) * ph;
  g.strokeStyle = c.grid; g.fillStyle = c.muted; g.font = `600 13px ${c.font}`; g.lineWidth = 1;
  g.textAlign = 'right'; g.textBaseline = 'middle';
  for (let f = 0; f <= fMax; f += 2) { g.beginPath(); g.moveTo(L, Y(f)); g.lineTo(L + pw, Y(f)); g.stroke(); g.fillText(f, L - 4, Y(f)); }
  g.textAlign = 'center'; g.textBaseline = 'top';
  for (let e = 0; e <= eMax; e += eMax / 5) { g.beginPath(); g.moveTo(X(e), T); g.lineTo(X(e), T + ph); g.stroke(); g.fillText(Math.round(e), X(e), T + ph + 3); }
  g.strokeStyle = c.text; g.lineWidth = 1.5; g.beginPath(); g.moveTo(L, T); g.lineTo(L, T + ph); g.lineTo(L + pw, T + ph); g.stroke();
  g.fillStyle = c.text; g.font = `700 13px ${c.font}`; g.fillText(squash ? 'compression / cm' : 'extension / cm', L + pw / 2, GH - 15);
  g.save(); g.translate(10, T + ph / 2); g.rotate(-Math.PI / 2); g.textBaseline = 'middle'; g.fillText('force / N', 0, 0); g.restore();
  g.strokeStyle = c.point; g.lineWidth = 2;
  // Crosses for the first stretch, and circles once it's going back
  for (const r of state.rows) { const x = X(r.e), y = Y(r.F); g.beginPath(); if (r.back) { g.arc(x, y, 4, 0, Math.PI * 2); g.stroke(); continue; } g.moveTo(x - 4, y - 4); g.lineTo(x + 4, y + 4); g.moveTo(x - 4, y + 4); g.lineTo(x + 4, y - 4); g.stroke(); }
  $('fe-key').hidden = !state.rows.some((r) => r.back);
}

// ---------- Controls ----------

$('add').addEventListener('click', () => load(100));
$('remove').addEventListener('click', () => load(-100));
function freshSpring() { state.grams = 0; state.maxF = 0; state.set = 0; state.rows = []; render(); }
$('fresh').addEventListener('click', freshSpring);
$('spring').addEventListener('change', (e) => { state.spring = e.target.value; freshSpring(); });
$('record').addEventListener('click', () => {
  const L = lengthCm();
  state.rows.push({ g: state.grams, F: force(), L, read: state.moveRuler ? L - state.rulerCm : L, e: extension(force()) * 100, p: state.set * 100, back: goingBack() });
  renderTable();
});
$('clear').addEventListener('click', () => { state.rows = []; renderTable(); });
$('auto-length').addEventListener('change', (e) => { state.showLength = e.target.checked; render(); });

function setMode(mode) {
  if (squash === (mode === 'compress')) return;
  squash = mode === 'compress';
  document.querySelectorAll('#mode .chip').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === mode)));
  document.querySelectorAll('[data-for]').forEach((el) => { el.hidden = el.dataset.for !== mode; });
  $('intro').textContent = squash ? 'Stack masses on the spring and plot force against compression. The gradient is the spring constant.' : 'Hang masses on the spring and plot force against extension. The gradient of the straight part is the spring constant.';
  rig.setAttribute('aria-label', squash ? 'Spring standing on a bench next to a ruler, with masses on top' : 'Spring hanging from a clamp stand next to a ruler');
  if (squash && state.moveRuler) $('move-ruler').click();
  state.vy = 0;
  freshSpring();
  state.y = sp().L0 * scale();
}
document.querySelectorAll('#mode .chip').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.v)));
for (const id of ['arrows-s', 'arrows-c']) $(id).addEventListener('change', render);

// ---------- Movable ruler ----------

function setRuler(cm) {
  state.rulerCm = Math.round(Math.max(0, Math.min(RULER_MAX_CM, cm)) * 10) / 10;
  render();
}
$('move-ruler').addEventListener('change', (e) => {
  state.moveRuler = e.target.checked;
  if (!state.moveRuler) state.rulerCm = 0;
  $('ruler-nudge').hidden = !state.moveRuler;
  $('ruler-tip').hidden = !state.moveRuler;
  if (state.rows.length) { state.rows = []; PK.toast('Results cleared for the new set-up'); }
  render();
});
$('ruler-up').addEventListener('click', () => setRuler(state.rulerCm - 0.1));
$('ruler-down').addEventListener('click', () => setRuler(state.rulerCm + 0.1));

const toLogical = (e) => { const r = rig.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H }; };
const onRuler = (p) => state.moveRuler && p.x >= RULER_X - 6 && p.x <= RULER_X + 60
  && p.y >= TOP + state.rulerCm * PX_CM - 12 && p.y <= TOP + state.rulerCm * PX_CM + 62 * PX_CM;
let drag = null;
rig.addEventListener('pointerdown', (e) => {
  const p = toLogical(e);
  if (!onRuler(p)) return;
  drag = { y: p.y, cm: state.rulerCm };
  rig.setPointerCapture(e.pointerId);
  rig.style.cursor = 'grabbing';
  e.preventDefault();
});
rig.addEventListener('pointermove', (e) => {
  const p = toLogical(e);
  if (drag) setRuler(drag.cm + (p.y - drag.y) / PX_CM);
  else rig.style.cursor = onRuler(p) ? 'grab' : '';
});
const endDrag = () => { drag = null; rig.style.cursor = ''; };
rig.addEventListener('pointerup', endDrag);
rig.addEventListener('pointercancel', endDrag);

// Masses: drag one from the tray onto the hanger, or drag one off (a tap works too)
PK.dragOn(rig, W, H, {
  hit: (p) => {
    if (Math.abs(p.x - TRAY.x) < 40 && p.y > TRAY.y - 48 && p.y < TRAY.y + 16) return { from: 'tray' };
    const n = state.grams / 100;
    const y = springEnd(), [a, b] = squash ? [y - 13 - n * 12, y] : [y + 10, y + 22 + n * 12];
    return n && Math.abs(p.x - 240) < 40 && p.y > a && p.y < b ? { from: 'hanger' } : null;
  },
  move: (d, p) => { carried = Object.assign(d, { x: p.x, y: p.y, moved: true }); },
  end: (d) => {
    carried = null;
    const near = Math.abs(d.x - 240) < 90 && (squash ? d.y < BENCH : d.y > TOP);
    if (d.from === 'tray' && near) load(100);
    if (d.from === 'hanger' && !near) load(-100);
  },
  tap: (d) => load(d.from === 'tray' ? 100 : -100),
});

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.03, (now - last) / 1000);
  last = now;
  draw(dt);
  requestAnimationFrame(frame);
}

window.addEventListener('resize', () => { sizeAll(); drawGraph(); });
sizeAll();
state.y = sp().L0 * PX_CM;
render();
requestAnimationFrame(frame);

// Share: the masses on the spring and the ruler position (the spring and tick boxes are shared anyway)
PK.shareState = {
  get: () => ({ g: state.grams, m: state.maxF, r: state.rulerCm, rows: state.rows }),
  set: (o) => { state.grams = Math.max(0, Math.min(sp().max, Number(o.g) || 0)); state.maxF = Math.max(force(), Number(o.m) || 0); state.set = permanent(state.maxF); if (o.r) setRuler(Number(o.r)); if (Array.isArray(o.rows)) state.rows = o.rows; render(); renderTable(); },
};
