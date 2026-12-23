// Acceleration practical: trolley + hanging mass system. The hanging weight accelerates the
// whole system: a = (m_hang g − friction) / (m_trolley + m_load + m_hang). Light gates time
// a 5 cm card to measure speed, and the time between gates gives a = (v − u) / t.
// Everyday tab: things speeding up or slowing down steadily from u to v in a time t, at about the right scale.

PK.header({
  title: 'Acceleration',
  answers: true,
  spec: [
    { code: '4.5.6.2.2', text: "Newton's second law: F = m a; acceleration is proportional to the resultant force and inversely proportional to the mass" },
    { code: '4.5.6.2.2', text: 'Required practical: investigate the effect of varying the force, and the mass, on the acceleration of an object' },
    { code: '4.5.6.1.5', text: 'Acceleration = change in velocity ÷ time taken' },
    { code: '4.5.6.1.5', text: 'Estimating the size of everyday accelerations' },
  ],
});

const $ = (id) => document.getElementById(id);
const G = 9.8, M_TROLLEY = 0.5, CARD = 0.05, GATE1 = 0.25, GATE2 = 0.85, RUN = 1.05, FRICTION = 0.25;
const state = { hang: 1, load: 4, friction: false, x: 0, v: 0, t: 0, running: false, g1: null, g2: null, rows: [] };

const mHang = () => state.hang * 0.1;
const mTotal = () => M_TROLLEY + state.load * 0.1 + mHang();
const force = () => mHang() * G;
function accel() {
  const f = force() - (state.friction ? FRICTION : 0);
  return Math.max(0, f) / mTotal();
}

function step(dt) {
  const a = accel();
  const x0 = state.x;
  state.v += a * dt; state.x += state.v * dt; state.t += dt;
  // Light gates: record when the card's front and back pass each gate
  for (const [key, gx] of [['g1', GATE1], ['g2', GATE2]]) {
    const g = state[key] || (state[key] = {});
    if (g.in == null && x0 < gx && state.x >= gx) g.in = state.t - (state.x - gx) / state.v;
    if (g.out == null && x0 < gx + CARD && state.x >= gx + CARD) g.out = state.t - (state.x - gx - CARD) / state.v;
  }
  if (state.x >= RUN || (a === 0 && state.v === 0)) { state.running = false; $('go').disabled = false; }
}

function readings() {
  const { g1, g2 } = state;
  if (!g1 || !g2 || g1.out == null || g2.out == null) return null;
  const u = CARD / (g1.out - g1.in), v = CARD / (g2.out - g2.in);
  const t = (g2.in + g2.out) / 2 - (g1.in + g1.out) / 2;
  return { u, v, t, a: (v - u) / t };
}

// ---------- Drawing ----------

const cv = $('bench'), ctx = cv.getContext('2d');
const W = 800, H = 320, X0 = 70, PPM = 560, BENCH_Y = 200;
function sizeAll() {
  const dpr = window.devicePixelRatio || 1;
  cv.width = Math.round(cv.clientWidth * dpr); cv.height = Math.round(cv.clientWidth * (H / W) * dpr);
  const g = $('graph'); g.width = Math.round(g.clientWidth * dpr); g.height = Math.round(g.clientWidth * (220 / 270) * dpr);
}

function draw() {
  const k = cv.width / W;
  ctx.setTransform(k, 0, 0, k, 0, 0);
  const c = { surface: PK.cssVar('--surface'), text: PK.cssVar('--text'), muted: PK.cssVar('--muted'), font: PK.cssVar('--font-body') || 'sans-serif' };
  if (tab === 'everyday') { drawEveryday(); return; }
  const font = c.font, m = FIG.made();
  ctx.fillStyle = m.room; ctx.fillRect(0, 0, W, H);
  // Bench and runway
  FIG.paint(ctx, [...[40, 670].map((x) => FIG.fill(FIG.box(x, BENCH_Y + 12, 14, 104), m.deep)), FIG.fill(FIG.box(20, BENCH_Y, 690, 16, 3), m.wood), FIG.fill(FIG.box(30, BENCH_Y - 8, 670, 8, 2), m.metal)]);
  const px = 712, py = BENCH_Y - 4, tx = X0 + state.x * PPM, hangY = Math.min(300, 230 + state.x * PPM * 0.12);
  // Light gates, behind the trolley
  for (const [gx, label] of [[GATE1, 'light gate 1'], [GATE2, 'light gate 2']]) {
    const x = X0 + gx * PPM + 40, from = tx + 34, card = x > from && x < from + CARD * PPM;
    FIG.gate(ctx, x, BENCH_Y - 94, BENCH_Y - 8, { blocked: card, to: BENCH_Y - (card ? 66 : x > tx && x < tx + 80 ? 42 : 8) });
    ctx.fillStyle = c.muted; ctx.font = `600 13px ${font}`; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    ctx.fillText(label, x, BENCH_Y - 100);
  }
  // String over the pulley, and the hanging masses
  ctx.strokeStyle = c.text; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(tx + 80, BENCH_Y - 26); ctx.lineTo(px, py - 12); ctx.moveTo(px + 12, py); ctx.lineTo(px + 12, hangY); ctx.stroke();
  FIG.pulley(ctx, px, py, 12);
  for (let i = 0; i < state.hang; i++) FIG.mass(ctx, px + 12, hangY + i * 9, 32, 8, i);
  ctx.fillStyle = c.text; ctx.font = `700 13px ${font}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(`${state.hang * 100} g`, px + 32, hangY + 8);
  // Trolley, with its card and masses on top
  for (let i = 0; i < state.load; i++) FIG.mass(ctx, tx + 10 + i * 9, BENCH_Y - 53, 8, 14, i);
  FIG.paint(ctx, [FIG.fill(FIG.box(tx + 34, BENCH_Y - 64, CARD * PPM, 30, 1), '#ffffff'), FIG.stroke(FIG.box(tx + 34, BENCH_Y - 64, CARD * PPM, 30, 1), '#5d6b76', 1.2)]);
  FIG.trolley(ctx, tx + 40, BENCH_Y - 8, 40, 7.3);
}

// ---------- Everyday accelerations ----------
// u and v in m/s, t in s, ppm: how many px for a metre. Typical values, rounded so they're easy to remember

const EVERYDAY = {
  car: { u: 0, v: 27, t: 10, ppm: 42, what: 'A family car speeding up to 27 m/s (60 mph) takes about 10 seconds.' },
  brake: { u: 13, v: 0, t: 2, ppm: 42, what: 'An emergency stop from 13 m/s (30 mph) takes about 2 seconds of braking.' },
  bike: { u: 0, v: 6, t: 6, ppm: 74, what: 'A cyclist takes about 6 seconds to get to 6 m/s.' },
  sprint: { u: 0, v: 8, t: 2, ppm: 74, what: 'A sprinter can get to 8 m/s about 2 seconds after the start.' },
  drop: { u: 0, v: 9.8, t: 1, ppm: 40, fixed: true, what: 'Any object falling near the Earth’s surface gets faster by 9.8 m/s every second, if air resistance is small enough to ignore.' },
};
let tab = 'practical';
const ev = { id: 'car', t: 0, running: false };
const evU = () => PK.num('ev-u'), evV = () => PK.num('ev-v'), evT = () => PK.num('ev-t');
const evA = () => (evV() - evU()) / evT();
const evSpeed = () => evU() + evA() * ev.t, evDist = () => evU() * ev.t + 0.5 * evA() * ev.t * ev.t;
const minus = (x, dp = 1) => String(Number(x.toFixed(dp))).replace('-', '−');

function drawEveryday() {
  const d = evDist() * EVERYDAY[ev.id].ppm, road = 236, foot = 282, dark = PK.isDark();
  if (ev.id === 'drop') {
    const top = 144, hand = foot - top - 52, r = 11, x = 404, y = Math.min(foot - r, foot - 4.9 * 40 - r + d);
    FIG.country(ctx, W, foot, { trees: 0.8 });
    ctx.fillStyle = FIG.land().grass; ctx.fillRect(0, foot, W, H - foot);
    FIG.wall(ctx, 270, foot, 110, top, 15);
    FIG.paint(ctx, FIG.person(352, foot - top, 74, { pose: { ...FIG.POSE.stand, arms: [{ to: [x - 10, hand + 2] }, [-0.06, 0.25]] } }).shapes);
    FIG.football(ctx, x, y, r, 0);
    // The height it falls from: 4.9 m
    ctx.strokeStyle = PK.cssVar('--text'); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(470, foot - 196); ctx.lineTo(470, foot); ctx.moveTo(463, foot - 196); ctx.lineTo(477, foot - 196); ctx.moveTo(463, foot); ctx.lineTo(477, foot); ctx.stroke();
    FIG.words(ctx, '4.9 m', 482, foot - 98, { s: 14, a: 'left' });
  } else {
    FIG.country(ctx, W, road, { moved: d });
    FIG.road(ctx, W, road, H, { at: 304, moved: d });
    if (ev.id === 'bike') FIG.paint(ctx, FIG.cyclist(W / 2, foot, 130, { p: d / (0.3 * 130) }).shapes);
    else if (ev.id === 'sprint') FIG.paint(ctx, FIG.person(W / 2, foot, 130, { pose: d ? FIG.POSE.run((d / (FIG.RUN * 130)) * Math.PI) : FIG.POSE.stand }).shapes);
    else FIG.car(ctx, W / 2, foot, { k: 0.86, spin: d / (21 * 0.86), dark, brake: ev.id === 'brake' && ev.running });
  }
  FIG.words(ctx, 'speed', 84, 20, { s: 14 }); FIG.readout(ctx, 20, 30, 128, 42, `${evSpeed().toFixed(1)} m/s`, 20);
  FIG.words(ctx, 'time', 222, 20, { s: 14 }); FIG.readout(ctx, 162, 30, 120, 42, `${ev.t.toFixed(1)} s`, 20);
}

function renderEveryday() {
  const a = evA(), u = minus(evU()), v = minus(evV()), t = minus(evT());
  $('ev-what').textContent = EVERYDAY[ev.id].what;
  $('ev-boxes').hidden = Boolean(EVERYDAY[ev.id].fixed);
  $('ev-work').innerHTML = `a = Δv ÷ t<br>a = (${v} − ${u}) ÷ ${t}<br>a = <b>${PK.ans(`${minus(a)} m/s²`)}</b>`;
  $('ev-say').innerHTML = a === 0 ? 'The speed isn’t changing, so there is no acceleration.'
    : `Every second, it gets ${a > 0 ? 'faster' : 'slower'} by ${PK.ans(`${minus(Math.abs(a))} m/s`)}.${a < 0 ? ' The minus sign shows that it’s slowing down: it is <b>decelerating</b>.' : ''}`;
  $('ev-go').textContent = ev.running ? '❚❚ Pause' : ev.t > 0 && ev.t < evT() ? '▶ Carry on' : '▶ Go';
}
function evReset() { ev.t = 0; ev.running = false; renderEveryday(); }
function evPick(id) {
  ev.id = id;
  document.querySelectorAll('#ev-pick .chip').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === id)));
  for (const k of ['u', 'v', 't']) $(`ev-${k}`).value = EVERYDAY[id][k];
  evReset();
}
document.querySelectorAll('#ev-pick .chip').forEach((b) => b.addEventListener('click', () => evPick(b.dataset.v)));
for (const k of ['u', 'v', 't']) $(`ev-${k}`).addEventListener('input', evReset);
$('ev-go').addEventListener('click', () => { if (ev.t >= evT()) ev.t = 0; ev.running = !ev.running; renderEveryday(); });
$('ev-back').addEventListener('click', evReset);

function showTab(t) {
  tab = t;
  document.querySelectorAll('#tabs .chip').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.t === t)));
  document.querySelectorAll('[data-for]').forEach((el) => { el.hidden = el.dataset.for !== t; });
  $('intro').textContent = t === 'everyday' ? 'How big are the accelerations you see every day? Watch one, then change the speeds or the time.' : 'A falling mass pulls a trolley past two light gates. Find out how the force, and the mass, affect its acceleration.';
  cv.setAttribute('aria-label', t === 'everyday' ? 'Something speeding up or slowing down, with its speed and the time' : 'Trolley on a runway with light gates and a hanging mass');
  if (location.hash !== '#practice') history.replaceState(null, '', t === 'everyday' ? '#everyday' : location.pathname + location.search);
  window.dispatchEvent(new Event('resize'));
}
document.querySelectorAll('#tabs .chip').forEach((b) => b.addEventListener('click', () => showTab(b.dataset.t)));

// ---------- Panel, results, graph ----------

function render() {
  $('hang-val').textContent = `${state.hang * 100} g`;
  $('load-val').textContent = `${state.load * 100} g`;
  $('setup').innerHTML = `
    <dt>Accelerating force</dt><dd>${PK.ans(`${force().toFixed(2)} N`)}</dd>
    <dt>Total mass moving</dt><dd>${mTotal().toFixed(2)} kg</dd>`;
  const r = readings();
  $('gates').innerHTML = r
    ? `<dt>Speed at gate 1 (u)</dt><dd>${r.u.toFixed(2)} m/s</dd><dt>Speed at gate 2 (v)</dt><dd>${r.v.toFixed(2)} m/s</dd><dt>Time between gates (t)</dt><dd>${r.t.toFixed(2)} s</dd>
       <dt>a = (v − u) ÷ t</dt><dd>${PK.ans(`${r.a.toFixed(2)} m/s²`)}</dd>`
    : '<dt>—</dt><dd>Release the trolley</dd>';
  $('record').disabled = !r;
}

function renderResults() {
  const rows = state.rows;
  $('table').innerHTML = rows.length ? `<table class="results"><thead><tr><th>F (N)</th><th>m (kg)</th><th>u (m/s)</th><th>v (m/s)</th><th>t (s)</th><th>a (m/s²)</th></tr></thead>
    <tbody>${rows.map((r) => `<tr><td>${PK.ans(r.F.toFixed(2))}</td><td>${r.m.toFixed(2)}</td><td class="n">${r.u.toFixed(2)}</td><td class="n">${r.v.toFixed(2)}</td><td class="n">${r.t.toFixed(2)}</td><td class="n">${PK.ans(r.a.toFixed(2))}</td></tr>`).join('')}</tbody></table>` : '<p class="note">No readings yet.</p>';
  drawGraph();
}

function drawGraph() {
  const g = $('graph').getContext('2d'), GW = 270, GH = 220, k = $('graph').width / GW;
  g.setTransform(k, 0, 0, k, 0, 0);
  const c = { surface: PK.cssVar('--surface'), text: PK.cssVar('--text'), muted: PK.cssVar('--muted'), grid: PK.cssVar('--grid'), point: PK.cssVar('--answer') || PK.cssVar('--accent'), font: PK.cssVar('--font-body') || 'sans-serif' };
  g.fillStyle = c.surface; g.fillRect(0, 0, GW, GH);
  const byF = $('axis').value === 'F';
  const L = 40, R = 10, T = 10, B = 34, pw = GW - L - R, ph = GH - T - B;
  const xMax = byF ? 5 : 2, yTop = Math.max(2, Math.ceil(Math.max(0, ...state.rows.map((r) => r.a))));
  const xStep = byF ? 1 : 0.5, yStep = yTop <= 2 ? 0.5 : yTop <= 6 ? 1 : 2, yMax = Math.ceil(yTop / yStep) * yStep;
  const X = (x) => L + (x / xMax) * pw, Y = (y) => T + ph - (y / yMax) * ph;
  g.strokeStyle = c.grid; g.fillStyle = c.muted; g.font = `600 13px ${c.font}`; g.lineWidth = 1;
  g.textAlign = 'right'; g.textBaseline = 'middle';
  for (let y = 0; y <= yMax; y += yStep) { g.beginPath(); g.moveTo(L, Y(y)); g.lineTo(L + pw, Y(y)); g.stroke(); g.fillText(parseFloat(y.toFixed(1)), L - 4, Y(y)); }
  g.textAlign = 'center'; g.textBaseline = 'top';
  for (let x = 0; x <= xMax; x += xStep) { g.beginPath(); g.moveTo(X(x), T); g.lineTo(X(x), T + ph); g.stroke(); g.fillText(parseFloat(x.toFixed(2)), X(x), T + ph + 3); }
  g.strokeStyle = c.text; g.lineWidth = 1.5; g.beginPath(); g.moveTo(L, T); g.lineTo(L, T + ph); g.lineTo(L + pw, T + ph); g.stroke();
  g.fillStyle = c.text; g.font = `700 13px ${c.font}`; g.fillText(byF ? 'force / N' : 'total mass / kg', L + pw / 2, GH - 15);
  g.save(); g.translate(10, T + ph / 2); g.rotate(-Math.PI / 2); g.textBaseline = 'middle'; g.fillText('acceleration / m/s²', 0, 0); g.restore();
  g.strokeStyle = c.point; g.lineWidth = 2;
  for (const r of state.rows) { const x = X(byF ? r.F : r.m), y = Y(r.a); g.beginPath(); g.moveTo(x - 4, y - 4); g.lineTo(x + 4, y + 4); g.moveTo(x - 4, y + 4); g.lineTo(x + 4, y - 4); g.stroke(); }
}

// ---------- Controls ----------

function pullBack() { Object.assign(state, { x: 0, v: 0, t: 0, running: false, g1: null, g2: null }); $('go').disabled = false; render(); }
document.querySelectorAll('[data-k]').forEach((b) => b.addEventListener('click', () => {
  const k = b.dataset.k;
  state[k] = Math.max(k === 'hang' ? 1 : 0, Math.min(k === 'hang' ? 5 : 10, state[k] + Number(b.dataset.d)));
  pullBack();
}));
$('move').addEventListener('click', () => { if (state.load > 0 && state.hang < 5) { state.load--; state.hang++; pullBack(); } });
$('go').addEventListener('click', () => { pullBack(); state.running = true; $('go').disabled = true; });
$('back').addEventListener('click', pullBack);
$('friction').addEventListener('change', (e) => { state.friction = e.target.checked; pullBack(); });
$('record').addEventListener('click', () => { const r = readings(); if (r) { state.rows.push({ F: force(), m: mTotal(), ...r }); renderResults(); } });
$('clear').addEventListener('click', () => { state.rows = []; renderResults(); });
$('axis').addEventListener('change', drawGraph);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.03, (now - last) / 1000);
  last = now;
  if (state.running) { for (let i = 0; i < 10; i++) if (state.running) step(dt / 10); if (!state.running) render(); }
  if (ev.running && tab === 'everyday') { ev.t = Math.min(evT(), ev.t + dt); if (ev.t >= evT()) { ev.running = false; renderEveryday(); } }
  draw();
  requestAnimationFrame(frame);
}

window.addEventListener('resize', () => { sizeAll(); drawGraph(); });
sizeAll();
render();
renderResults();
evPick('car');
showTab(PK.initialHash === '#everyday' ? 'everyday' : 'practical');
requestAnimationFrame(frame);

// Share: the masses on the hanger and the trolley, the results so far, and the everyday example
PK.shareState = {
  get: () => ({ h: state.hang, l: state.load, r: state.rows, e: [ev.id, evU(), evV(), evT(), Number(ev.t.toFixed(2))] }),
  set: (o) => { state.hang = o.h ?? state.hang; state.load = o.l ?? state.load; state.rows = Array.isArray(o.r) ? o.r : []; pullBack(); renderResults();
    if (Array.isArray(o.e) && EVERYDAY[o.e[0]]) { evPick(o.e[0]); ['u', 'v', 't'].forEach((k, i) => { $(`ev-${k}`).value = Number(o.e[i + 1]) || 0; }); ev.t = Math.max(0, Math.min(evT(), Number(o.e[4]) || 0)); renderEveryday(); } },
};
