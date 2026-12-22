// Elastic energy launcher. A stretched spring pulls a trolley along a track, through a light gate and
// up a curved ramp. The elastic potential energy, Ee = ½ k e², becomes kinetic energy and then
// gravitational potential energy, so the speed is proportional to e and the height to e².
// Everything is worked out in metres, from where the trolley sits when the spring isn't stretched.

PK.header({
  title: 'Elastic energy launcher',
  answers: true,
  spec: [
    { code: '4.1.1.1', text: 'Energy stores and systems: energy moves from an elastic potential store to a kinetic store and a gravitational potential store' },
    { code: '4.1.1.2', text: 'Changes in energy: elastic potential energy Ee = ½ k e² (up to the limit of proportionality)' },
    { code: '4.1.2.1', text: 'Energy transfers in a system: energy is conserved, and some is dissipated by friction' },
    { code: '4.5.3', text: 'Forces and elasticity: the work done stretching a spring is stored as elastic potential energy' },
  ],
});

const $ = (id) => document.getElementById(id);
const G = 9.8, FLAT = 0.55, RAMP = 0.9, TOP = 0.5, GATE = 0.36, HALF = 0.08, SPRING = 0.12, CURVE = TOP / RAMP ** 2;
const LONGEST = 0.15;   // the most the spring is stretched here: past this it would reach its limit of proportionality
const state = { e: 0.1, k: 200, m: 0.5, friction: false, rate: 0.15, gy: 'v', rows: [] };
const sim = { x: -0.1, v: 0, t: 0, going: false, done: false, gate: null, recorded: false };

const tone = (light, dark) => (PK.isDark() ? dark : light);
const heightAt = (x) => (x > FLAT ? CURVE * (x - FLAT) ** 2 : 0);
const slopeAt = (x) => Math.atan(x > FLAT ? 2 * CURVE * (x - FLAT) : 0);
const stored = () => 0.5 * state.k * state.e ** 2;

// ---------- Physics ----------

function pullBack() { Object.assign(sim, { x: -state.e, v: 0, t: 0, going: false, done: false, gate: null, recorded: false }); }

function step(dt) {
  if (sim.done) return;
  const a = slopeAt(sim.x), pull = sim.x < 0 ? (-state.k * sim.x) / state.m : 0;
  const v = sim.v + (pull - G * Math.sin(a) - (state.friction ? 0.02 * G * Math.cos(a) : 0)) * dt;
  if (v <= 0 && sim.x > -state.e) { sim.v = 0; sim.done = true; return; }
  const x = sim.x + ((sim.v + Math.max(0, v)) / 2) * Math.cos(a) * dt;
  sim.v = Math.max(0, v);
  if (sim.x < GATE && x >= GATE) sim.gate = state.friction ? sim.v : Math.sqrt((2 * stored()) / state.m);
  sim.x = x;
}

function energies() {
  const e0 = stored(), el = sim.x < 0 ? 0.5 * state.k * sim.x ** 2 : 0, ep = state.m * G * heightAt(sim.x);
  if (!state.friction) return { e0, el, ep: sim.done ? e0 : Math.min(ep, e0 - el), ek: sim.done ? 0 : Math.max(0, e0 - el - ep), eth: 0 };
  const ek = 0.5 * state.m * sim.v ** 2;
  return { e0, el, ep, ek, eth: Math.max(0, e0 - el - ep - ek) };
}

// ---------- The picture ----------

const scene = $('scene'), ctx = scene.getContext('2d');
let W = 800, H = 460, GW = 440, GH = 262;
// S: pixels for each metre. X and Y turn metres into places in the picture.
let S = 400, x0 = 160, track = 390;
const X = (x) => x0 + x * S, Y = (h) => track - h * S;
const paint = (...shapes) => FIG.paint(ctx, shapes.flat(2));
const words = (...a) => FIG.words(ctx, ...a);

function sizeAll() {
  if (!scene.clientWidth) return;
  [W, H] = PK.fitScene(scene, [800, 460], 320);
  track = H - 58;
  S = Math.min((W - 24) / 1.92, (track - 22) / TOP);
  const high = track - TOP * S < 46;   // the ramp reaches the Copy button's corner, so stay to the left of it
  if (high) S = Math.min(S, (W - 114) / 1.73);
  x0 = W - (FLAT + RAMP + 0.16) * S - (W - 1.92 * S) * 0.3;
  if (high) x0 = Math.min(x0, W - 106 - (FLAT + RAMP) * S);
  [GW, GH] = PK.fitGraph($('graph'));
  drawGraph();
}

function spring(x1, x2, y, col) {
  const turns = 13, r = 0.017 * S, a = 8, pts = [`M${x1} ${y}L${x1 + a} ${y}`];
  for (let i = 0; i <= turns * 12; i++) { const u = i / (turns * 12), q = u * turns * Math.PI * 2; pts.push(`L${x1 + a + u * (x2 - x1 - 2 * a) + Math.sin(q) * r * 0.45} ${y - Math.cos(q) * r + r * (i === 0 ? 1 : 0)}`); }
  pts.push(`L${x2} ${y}`);
  paint(FIG.stroke(pts.join(''), col, 2.6));
}

function trolley(x) {
  const a = slopeAt(x), r = 0.019 * S, L = HALF * S, slabs = Math.round((state.m - 0.5) / 0.25);
  ctx.save(); ctx.translate(X(x), Y(heightAt(x)) - 2); ctx.rotate(-a);
  paint(FIG.fill(FIG.box(-L, -r * 2 - 0.045 * S, L * 2, 0.045 * S, 4), tone('#d6453d', '#c4423b')), FIG.fill(FIG.box(-L, -r * 2 - 0.012 * S, L * 2, 0.012 * S, 2), tone('#a9322c', '#8f2f29')),
    Array.from({ length: slabs }, (_, i) => [FIG.fill(FIG.box(-L * 0.55, -r * 2 - (0.045 + 0.014 * (i + 1)) * S, L * 1.1, 0.0125 * S, 2), tone('#7d8a94', '#9aa7b0'))]).flat(),
    // A card on top, which blocks the light gate's beam
    FIG.stroke(FIG.line([L * 0.78, -r * 2 - 0.045 * S], [L * 0.78, -r * 2 - 0.088 * S]), tone('#3a4148', '#e6ebef'), 4),
    [-0.6, 0.6].map((k) => [FIG.fill(FIG.circle(k * L, -r, r), '#2b2f36'), FIG.fill(FIG.circle(k * L, -r, r * 0.42), '#cfd6dc')]).flat());
  ctx.restore();
}

function drawScene() {
  const k = scene.width / W;
  ctx.setTransform(k, 0, 0, k, 0, 0);
  const muted = PK.cssVar('--muted'), wood = tone('#b98d62', '#8d6c4d'), deep = tone('#94704f', '#6b523b'), metal = tone('#7d8a94', '#9aa7b0'), e = energies(), held = !sim.going && !sim.done;
  ctx.fillStyle = tone('#f1f6fa', '#1c262f'); ctx.fillRect(0, 0, W, H);

  // The track: a flat part, then the ramp
  const left = X(-LONGEST - HALF - 0.05), right = X(FLAT + RAMP);
  let top = '';
  for (let i = 0; i <= 40; i++) { const x = FLAT + (i / 40) * RAMP; top += `L${X(x)} ${Y(heightAt(x)) + 2}`; }
  paint(FIG.fill(`M${left} ${track}${top}L${right} ${track + 15}L${left} ${track + 15}Z`, tone('#ead9c4', '#3b332c')),
    FIG.stroke(`M${left} ${track + 2}L${X(FLAT)} ${track + 2}${top}`, wood, 6), FIG.fill(FIG.box(left, track + 13, right - left, 5, 2), deep));

  // How far the spring is stretched: a ruler in centimetres
  const ry = track + 19;
  paint(FIG.fill(FIG.box(X(-LONGEST) - 9, ry, LONGEST * S + 18, 32, 3), tone('#fff3c4', '#d8c98f')));
  for (let c = 0; c <= LONGEST * 100; c++) {
    const x = X(-c / 100), five = c % 5 === 0;
    ctx.strokeStyle = '#4a4030'; ctx.lineWidth = five ? 1.8 : 1; ctx.beginPath(); ctx.moveTo(x, ry); ctx.lineTo(x, ry + (five ? 11 : 6)); ctx.stroke();
    if (five) words(c, x, ry + 21, { s: 13, col: '#3a3226', halo: false });
  }
  words('extension / cm', X(0) + 18, ry + 21, { a: 'left', s: 13, col: muted });

  // The ruler for the height
  const hx = X(FLAT + RAMP) + 26;
  ctx.strokeStyle = muted; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(hx, Y(0)); ctx.lineTo(hx, Y(TOP)); ctx.stroke();
  for (let c = 0; c <= TOP * 100; c += 5) {
    const ten = c % 10 === 0; ctx.beginPath(); ctx.moveTo(hx, Y(c / 100)); ctx.lineTo(hx - (ten ? 9 : 5), Y(c / 100)); ctx.stroke();
    if (ten) words(c, hx + 6, Y(c / 100), { a: 'left', s: 13, col: muted, halo: false });
  }
  words('height / cm', hx + 24, track + 34, { a: 'right', s: 13, col: muted });

  // Light gate, with its reading above it
  const gx = X(GATE) + HALF * S * 0.78, gy = track - 0.165 * S;
  paint(FIG.fill(FIG.box(gx - 11, gy, 22, 0.05 * S, 4), tone('#3a4148', '#c2ccd3')), FIG.stroke(FIG.line([gx + 16, gy + 6], [gx + 16, track]), metal, 4), FIG.stroke(FIG.line([gx, gy + 6], [gx + 16, gy + 6]), metal, 4));
  const blocked = Math.abs(sim.x - GATE) < 0.012 && sim.going;
  ctx.strokeStyle = blocked ? 'rgba(229, 57, 53, .25)' : '#e53935'; ctx.lineWidth = 2; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(gx, gy + 0.05 * S); ctx.lineTo(gx, track - 0.05 * S); ctx.stroke(); ctx.setLineDash([]);
  paint(FIG.fill(FIG.box(gx - 48, gy - 40, 96, 32, 6), '#2b343b'), FIG.fill(FIG.box(gx - 42, gy - 34, 84, 20, 3), '#cfe3c4'));
  words(sim.gate === null ? '-.-- m/s' : `${sim.gate.toFixed(2)} m/s`, gx, gy - 24, { s: 15, col: '#1c2a1c', halo: false });
  words('light gate', gx, gy - 52, { s: 13, col: muted });

  // The post holding the spring, which is beside the track so that the trolley can pass it
  const px = X(HALF + SPRING), sy = track - 2 - 0.06 * S, hook = X(Math.min(sim.x, 0) + HALF);
  paint(FIG.fill(FIG.box(px - 4, sy - 0.04 * S, 9, 0.04 * S + (track - sy), 2), metal));
  spring(hook, px, sy, sim.x < 0 ? PK.cssVar('--f3') : metal);
  trolley(sim.x);

  // How high it got
  if (sim.done && heightAt(sim.x) > 0) {
    const y = Y(heightAt(sim.x));
    ctx.strokeStyle = PK.cssVar('--f1'); ctx.lineWidth = 2; ctx.setLineDash([6, 5]); ctx.beginPath(); ctx.moveTo(X(sim.x), y); ctx.lineTo(hx, y); ctx.stroke(); ctx.setLineDash([]);
  }
  if (held) {
    const gripX = X(sim.x), y = track - 0.16 * S;
    FIG.pointer(ctx, gripX, y, gripX - 34, y, muted, 4); FIG.pointer(ctx, gripX, y, gripX + 34, y, muted, 4); FIG.ring(ctx, gripX, y, muted);
    words('drag to stretch the spring', Math.max(gripX, 96), y - 20, { s: 13, col: muted });
  }
  drawBars(e);
  if (sim.t > 0) words(`time = ${sim.t.toFixed(2)} s`, X(FLAT) + 20, ry + 21, { a: 'left', s: 13, col: muted });
}

// The energy stores, as bars across the top. The scale never changes, so doubling the extension
// really does make the elastic bar four times as long.
const STORES = [['el', 'Elastic potential', '--f3'], ['ek', 'Kinetic', '--f2'], ['ep', 'Gravitational potential', '--f1'], ['eth', 'Thermal', '--f4']];
const MOST = 0.5 * 200 * LONGEST ** 2;
function drawBars(e) {
  const long = Math.min(250, W * 0.24), x = 182;
  STORES.filter(([key]) => key !== 'eth' || state.friction).forEach(([key, name, css], i) => {
    const y = 24 + i * 25, len = Math.max(0, (e[key] / MOST) * long);
    words(name, x - 8, y, { a: 'right', s: 14 });
    ctx.fillStyle = PK.cssVar('--surface-2'); ctx.fillRect(x, y - 9, long, 18);
    ctx.fillStyle = PK.cssVar(css); ctx.fillRect(x, y - 9, len, 18);
    words(PK.ansText(`${e[key].toFixed(2)} J`), x + long + 8, y, { a: 'left', s: 14 });
  });
}

// ---------- The panels ----------

function renderInfo() {
  const some = state.friction ? ' Friction dissipates some of the energy to the thermal store of the track and the air.' : '';
  let s;
  if (sim.done) s = heightAt(sim.x) > 0 ? `The trolley stops at its highest point. The energy is now in its <b>gravitational potential store</b>.${some}` : 'Friction stopped the trolley before it reached the ramp. Stretch the spring more.';
  else if (!sim.going && sim.t === 0) s = 'Stretching the spring does work, which fills its <b>elastic potential store</b>. Press Launch to let go.';
  else if (sim.x < 0) s = `The spring pulls the trolley: <b>elastic potential store → kinetic store</b>.${some}`;
  else if (sim.x < FLAT) s = `The spring is back to its natural length, so it’s empty. All the energy is in the trolley’s <b>kinetic store</b>.${some}`;
  else s = `The trolley climbs and slows down: <b>kinetic store → gravitational potential store</b>.${some}`;
  if ($('info').dataset.s !== s) { $('info').dataset.s = s; $('info').innerHTML = s; }
}
const rounded = (v, n) => v.toFixed(n);
function renderWorking() {
  const e0 = stored(), v = Math.sqrt((2 * e0) / state.m), h = e0 / (state.m * G), A = (t) => `<b>${PK.ans(t)}</b>`;
  $('working').innerHTML = `
    <p>E<sub>e</sub> = ½ k e² = ½ × ${state.k} × ${rounded(state.e, 2)}² = ${A(`${rounded(e0, 2)} J`)}</p>
    ${state.friction ? '<p>Some of this energy is dissipated by friction, so the trolley ends up a little slower and lower than this:</p>' : ''}
    <p>All of it becomes kinetic energy: ½ m v² = ${PK.ans(rounded(e0, 2))}, so v = √(2 × ${PK.ans(rounded(e0, 2))} ÷ ${state.m}) = ${A(`${rounded(v, 2)} m/s`)}</p>
    <p>Then it all becomes gravitational potential energy: m g h = ${PK.ans(rounded(e0, 2))}, so h = ${PK.ans(rounded(e0, 2))} ÷ (${state.m} × 9.8) = ${A(`${rounded(h, 3)} m`)}</p>`;
}

const sameSetUp = (r) => r.k === state.k && r.m === state.m && r.f === state.friction;
function renderResults() {
  let html = '', was = '';
  for (const r of state.rows) {
    const title = `k = ${r.k} N/m, mass ${r.m} kg${r.f ? ', friction' : ''}`;
    if (title !== was) html += `<tr class="set"><td colspan="3">${title}</td></tr>`;
    was = title;
    html += `<tr><td>${Math.round(r.e * 100)}</td><td>${r.v === null ? '–' : r.v.toFixed(2)}</td><td>${(r.h * 100).toFixed(1)}</td></tr>`;
  }
  $('table').innerHTML = state.rows.length ? `<table class="results"><thead><tr><th>Extension (cm)</th><th>Speed (m/s)</th><th>Height (cm)</th></tr></thead><tbody>${html}</tbody></table>` : '<p class="note">Launch the trolley, then record how fast and how high it went.</p>';
  const box = $('table'); box.scrollTop = box.scrollHeight;
  $('clear').disabled = !state.rows.length;
  drawGraph();
}
function renderButtons() {
  $('launch').textContent = sim.done ? '↺ Pull it back' : sim.going ? '❚❚ Pause' : sim.t > 0 ? '▶ Carry on' : '▶ Launch';
  $('record').disabled = !sim.done || sim.recorded;
  scene.classList.toggle('drag', !sim.going && !sim.done && sim.t === 0);
}

// ---------- Graph ----------

const PLOTS = {
  v: { x: (r) => r.e * 100, y: (r) => r.v, xName: 'extension / cm', yName: 'speed / (m/s)', xMax: 18, xStep: 2, power: 1, least: 1 },
  h: { x: (r) => r.e * 100, y: (r) => r.h * 100, xName: 'extension / cm', yName: 'height / cm', xMax: 18, xStep: 2, power: 2, least: 10 },
  h2: { x: (r) => (r.e * 100) ** 2, y: (r) => r.h * 100, xName: 'extension² / cm²', yName: 'height / cm', xMax: 280, xStep: 40, power: 1, least: 10 },
};
// The best fit waits for 5 different extensions, spread over at least 8 cm with no big gap
function ready(rows) {
  const es = [...new Set(rows.map((r) => Math.round(r.e * 100)))].sort((a, b) => a - b), spread = es[es.length - 1] - es[0];
  if (es.length < 5) return `Record at least 5 different extensions to see the pattern${es.length ? ` (${es.length} so far)` : ''}.`;
  if (spread < 8 || es.some((e, i) => i && e - es[i - 1] > spread / 2)) return 'Spread your extensions out more to see the pattern.';
  return '';
}
const TREND = {
  v: 'A straight line through the origin: the speed is directly proportional to the extension. Double the extension and the speed doubles.',
  h: 'A curve that gets steeper. Double the extension and the height is four times as much, because e is squared in E<sub>e</sub> = ½ k e².',
  h2: 'A straight line through the origin: the height is directly proportional to extension².',
};
function drawGraph() {
  const cv = $('graph'), g = cv.getContext('2d'), k = cv.width / GW, P = PLOTS[state.gy];
  if (!cv.width) return;
  g.setTransform(k, 0, 0, k, 0, 0);
  const font = PK.cssVar('--font-body') || 'sans-serif', muted = PK.cssVar('--muted'), text = PK.cssVar('--text');
  g.fillStyle = PK.cssVar('--surface'); g.fillRect(0, 0, GW, GH);
  const L = 54, R = 16, T = 10, B = 40, pw = GW - L - R, ph = GH - T - B, rows = state.rows.filter((r) => P.y(r) !== null), now = rows.filter(sameSetUp);
  const most = Math.max(P.least, ...rows.map(P.y)), big = 10 ** Math.floor(Math.log10(most / 4)), yStep = [1, 2, 5, 10].map((v) => v * big).find((v) => most / v <= 5.4), yMax = Math.ceil(most / yStep + 0.05) * yStep;
  const PX = (x) => L + (x / P.xMax) * pw, PY = (y) => T + ph - (y / yMax) * ph;
  g.font = `600 13px ${font}`; g.lineWidth = 1; g.strokeStyle = PK.cssVar('--grid'); g.fillStyle = muted; g.textAlign = 'center'; g.textBaseline = 'top';
  for (let x = 0; x <= P.xMax; x += P.xStep) { g.beginPath(); g.moveTo(PX(x), T); g.lineTo(PX(x), T + ph); g.stroke(); g.fillText(x, PX(x), T + ph + 5); }
  g.textAlign = 'right'; g.textBaseline = 'middle';
  for (let y = 0; y <= yMax + 1e-9; y += yStep) { g.beginPath(); g.moveTo(L, PY(y)); g.lineTo(L + pw, PY(y)); g.stroke(); g.fillText(yStep < 1 ? y.toFixed(1) : Math.round(y), L - 6, PY(y)); }
  g.strokeStyle = text; g.lineWidth = 1.5; g.beginPath(); g.moveTo(L, T); g.lineTo(L, T + ph); g.lineTo(L + pw, T + ph); g.stroke();
  g.fillStyle = text; g.font = `700 13px ${font}`; g.textAlign = 'center'; g.textBaseline = 'bottom'; g.fillText(P.xName, L + pw / 2, GH - 3);
  g.save(); g.translate(14, T + ph / 2); g.rotate(-Math.PI / 2); g.textBaseline = 'middle'; g.fillText(P.yName, 0, 0); g.restore();
  const wait = ready(now);
  if (!wait && PK.answersShown()) {
    // Best fit through the origin: y = c x, or y = c x² for the curve
    const f = (r) => P.x(r) ** P.power, c = now.reduce((s, r) => s + f(r) * P.y(r), 0) / now.reduce((s, r) => s + f(r) ** 2, 0), end = Math.max(...now.map(P.x));
    g.strokeStyle = PK.cssVar('--accent'); g.lineWidth = 2.5; g.beginPath();
    for (let i = 0; i <= 60; i++) { const x = (i / 60) * end; g.lineTo(PX(x), PY(c * x ** P.power)); }
    g.stroke();
  }
  for (const r of rows) {
    const x = PX(P.x(r)), y = PY(P.y(r)); g.strokeStyle = sameSetUp(r) ? PK.cssVar('--answer') || PK.cssVar('--accent') : muted; g.globalAlpha = sameSetUp(r) ? 1 : 0.45; g.lineWidth = 2.5;
    g.beginPath(); g.moveTo(x - 5, y - 5); g.lineTo(x + 5, y + 5); g.moveTo(x - 5, y + 5); g.lineTo(x + 5, y - 5); g.stroke(); g.globalAlpha = 1;
  }
  $('trend').innerHTML = wait || PK.ans(TREND[state.gy]);
  $('others').hidden = rows.length === now.length;
}

// ---------- Controls ----------

function change() { pullBack(); renderWorking(); renderButtons(); drawGraph(); }
$('ext').addEventListener('input', () => { state.e = Math.round(PK.num('ext')) / 100; change(); });
$('k').addEventListener('input', () => { state.k = PK.num('k'); change(); });
$('mass').addEventListener('input', () => { state.m = PK.num('mass'); change(); });
$('friction').addEventListener('change', (e) => { state.friction = e.target.checked; change(); });
PK.chips('rate', (v) => { state.rate = v; });
$('launch').addEventListener('click', () => { if (sim.done) pullBack(); else sim.going = !sim.going; renderButtons(); });
$('gy').addEventListener('click', (e) => {
  const b = e.target.closest('[data-v]');
  if (!b) return;
  state.gy = b.dataset.v;
  document.querySelectorAll('#gy .chip').forEach((c) => c.setAttribute('aria-pressed', String(c === b)));
  drawGraph();
});
$('record').addEventListener('click', () => {
  state.rows.push({ e: state.e, k: state.k, m: state.m, f: state.friction, v: sim.gate === null ? null : Math.round(sim.gate * 100) / 100, h: Math.round(peak() * 1000) / 1000 });
  sim.recorded = true; renderButtons(); renderResults();
});
const peak = () => (state.friction ? heightAt(sim.x) : stored() / (state.m * G));
$('clear').addEventListener('click', () => { state.rows = []; renderResults(); });

PK.dragOn(scene, () => W, () => H, {
  hit: (p) => (!sim.going && !sim.done && sim.t === 0 && p.y > track - 0.24 * S && p.x < X(HALF + 0.04) && p.x > X(-LONGEST - HALF - 0.05) ? { e: state.e } : null),
  move: (d, p, s) => {
    PK.setNum('ext', Math.round((d.e - (p.x - s.x) / S) * 100));
    const e = PK.num('ext') / 100;
    if (e !== state.e) { state.e = e; change(); }
  },
});

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000) * state.rate;
  last = now;
  if (sim.going) {
    for (let i = 0; i < 60 && !sim.done; i++) { step(dt / 60); sim.t += dt / 60; }
    if (sim.done) { sim.going = false; renderButtons(); }
  }
  if (scene.clientWidth) drawScene();
  renderInfo();
  requestAnimationFrame(frame);
}

window.addEventListener('resize', sizeAll);
window.addEventListener('pk-answers', () => { renderWorking(); drawGraph(); });
window.addEventListener('pk-theme', drawGraph);

// Share: the results. The number boxes are saved in the link anyway.
PK.shareState = { get: () => ({ r: state.rows }), set: (o) => { if (Array.isArray(o.r)) { state.rows = o.r.map((r) => ({ e: Number(r.e), k: Number(r.k), m: Number(r.m), f: Boolean(r.f), v: r.v === null ? null : Number(r.v), h: Number(r.h) })); renderResults(); } } };

pullBack();
sizeAll();
renderWorking();
renderResults();
renderButtons();
requestAnimationFrame(frame);
