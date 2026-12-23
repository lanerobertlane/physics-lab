// Specific heat capacity: a 1 kg block heated by a 50 W heater. The block warms as
// m c dθ/dt = P − k (θ − θ_room); without insulation k is bigger, so more energy is lost
// and the measured c comes out too high.

PK.header({
  title: 'Specific heat capacity',
  answers: true,
  spec: [
    { code: '4.1.1.3', text: 'Energy changes in systems: ΔE = m c Δθ; specific heat capacity' },
    { code: '4.1.1.3', text: 'Required practical: determine the specific heat capacity of one or more materials' },
    { code: '4.1.2.1', text: 'Reducing unwanted energy transfers with thermal insulation' },
    { code: '4.3.2.2', text: 'The temperature rise of a system depends on its mass, its material and the energy supplied: ΔE = m c Δθ' },
  ],
});

const $ = (id) => document.getElementById(id);
const MATS = {
  aluminium: { name: 'Aluminium', c: 900, col: '#c3c9d2' },
  copper: { name: 'Copper', c: 385, col: '#d08a52' },
  iron: { name: 'Iron', c: 450, col: '#8a8f98' },
  water: { name: 'Water', c: 4200, col: '#7fb8ff' },
};
const M = 1, P = 50, V = 12, ROOM = 20, BOIL = 100;
const state = { mat: 'aluminium', insulated: true, on: false, speed: 10, t: 0, E: 0, temp: ROOM, rows: [] };
const boiling = () => state.mat === 'water' && state.on && state.temp >= BOIL;

function step(dt) {
  const k = state.insulated ? 0.08 : 0.9;     // W per °C lost to the room
  const input = state.on ? P : 0;
  state.temp += ((input - k * (state.temp - ROOM)) / (M * MATS[state.mat].c)) * dt;
  if (state.mat === 'water') state.temp = Math.min(BOIL, state.temp);   // from here the energy boils the water instead
  state.E += input * dt;
  if (state.on || state.t > 0) state.t += dt;   // the timer starts with the heater, then runs until the reset
}

// ---------- Drawing ----------

const rig = $('rig'), ctx = rig.getContext('2d');
const W = 800, H = 380;
function sizeAll() {
  const dpr = window.devicePixelRatio || 1;
  rig.width = Math.round(rig.clientWidth * dpr); rig.height = Math.round(rig.clientWidth * (H / W) * dpr);
  const g = $('graph'); g.width = Math.round(g.clientWidth * dpr); g.height = Math.round(g.clientWidth * (220 / 270) * dpr);
}

function draw() {
  const k = rig.width / W;
  ctx.setTransform(k, 0, 0, k, 0, 0);
  const m = MATS[state.mat], muted = PK.cssVar('--muted'), say = (...a) => FIG.words(ctx, ...a);
  const bx = 150, by = 150, bw = 220, bh = 190, base = by + bh, mid = bx + bw / 2, wet = state.mat === 'water', hx = bx + 61, tx = bx + 157;
  FIG.room(ctx, W, H, base);
  if (state.insulated) FIG.jacket(ctx, mid, by - 10, base, bw, 22, wet ? FIG.made().room : null);

  // The block, with a hole for the heater and one for the thermometer. Water goes in a beaker
  const warm = Math.min(1, (state.temp - ROOM) / 40);
  if (wet) FIG.beaker(ctx, mid, base, bw, bh + 4, by + 16);
  else FIG.paint(ctx, [FIG.fill(FIG.box(bx, by, bw, bh, 4), m.col), FIG.stroke(FIG.box(bx, by, bw, bh, 4), 'rgba(0, 0, 0, .35)', 2), FIG.fill(FIG.box(hx - 13, by, 26, 124, 3), 'rgba(0, 0, 0, .22)'), FIG.fill(FIG.box(tx - 11, by, 22, 130, 11), 'rgba(0, 0, 0, .22)')]);
  ctx.fillStyle = `rgba(255, 80, 30, ${warm * 0.35})`; ctx.fillRect(bx, wet ? by + 16 : by, bw, wet ? bh - 16 : bh);
  if (boiling()) FIG.bubbles(ctx, hx, mid, bw, by + 16, base);
  say(`${boiling() ? 'Boiling water' : m.name} · 1 kg`, mid, base - 20, { s: 14, col: wet ? undefined : '#1c2430', halo: wet });

  // Joulemeter, and its wires to the heater
  const jx = 520, jw = 220, jy = base - 82, wire = FIG.tone('#c62828', '#ff8a80');
  FIG.paint(ctx, [FIG.stroke(`M${jx + 40} ${jy}C${jx + 40} 90 ${hx + 130} 16 ${hx + 4} ${by - 72}`, FIG.made().lead, 3), FIG.stroke(`M${jx + 66} ${jy}C${jx + 66} 66 ${hx + 130} -8 ${hx - 4} ${by - 72}`, wire, 3)]);
  FIG.supply(ctx, jx, base, jw, `${PK.big(Math.round(state.E))} J`, `joulemeter · heater ${P} W (${V} V)`, 22);
  FIG.heater(ctx, hx, by - 66, by + 120, 20, state.on);
  FIG.thermometer(ctx, tx, by - 110, by + 116, by + 106 - Math.min(1, state.temp / 100) * 200, 14);

  say(`${state.temp.toFixed(1)} °C`, tx + 18, by - 58, { s: 18, a: 'left' });   // beside the thermometer
  say(`time: ${Math.floor(state.t / 60)} min ${String(Math.floor(state.t % 60)).padStart(2, '0')} s`, jx + jw, jy - 18, { s: 14, a: 'right', col: muted });
}

// ---------- Panel, results, graph ----------

function renderPanel() {
  $('readout').innerHTML = `
    <dt>Temperature</dt><dd>${state.temp.toFixed(1)} °C</dd>
    <dt>Energy supplied</dt><dd>${PK.big(state.E)} J</dd>
    <dt>Heater</dt><dd>${state.on ? 'on' : 'off'}</dd>${boiling() ? '<dt>Water</dt><dd>boiling, so its temperature stays the same</dd>' : ''}`;
}

function renderResults() {
  const rows = state.rows, first = rows[0];
  // Changes are measured from the first reading.
  $('table').innerHTML = rows.length ? `<table class="results"><thead><tr><th>Time (s)</th><th>Energy (J)</th><th>Temp. (°C)</th><th>ΔE (J)</th><th>Δθ (°C)</th></tr></thead>
    <tbody>${rows.map((r) => `<tr><td>${Math.round(r.t)}</td><td class="n">${PK.big(r.E)}</td><td class="n">${r.T.toFixed(1)}</td>
      <td class="n">${PK.ans(PK.big(r.E - first.E))}</td><td class="n">${PK.ans((r.T - first.T).toFixed(1))}</td></tr>`).join('')}</tbody></table>` : '<p class="note">No readings yet.</p>';
  const lastRow = rows[rows.length - 1];
  const dE = rows.length >= 2 ? lastRow.E - first.E : 0, dT = rows.length >= 2 ? lastRow.T - first.T : 0;
  if (dE > 0 && dT > 0.05) {
    const cVal = dE / (M * dT), real = MATS[state.mat].c;
    $('answer').innerHTML = `Using the first and last readings:<br>c = ΔE ÷ (m Δθ) = ${PK.ans(PK.big(dE))} ÷ (${M} × ${PK.ans(dT.toFixed(1))}) = <b>${PK.ans(`${Math.round(cVal)} J/kg °C`)}</b><br>
      <span class="note hide-when-no-answers">Accepted value for ${MATS[state.mat].name.toLowerCase()}: ${real} J/kg °C (${cVal > real * 1.02 ? `${Math.round(((cVal - real) / real) * 100)}% too high: some energy ${state.mat === 'water' && lastRow.T >= BOIL ? 'boiled the water' : 'heated the surroundings'}` : 'good agreement'}).</span>`;
  } else $('answer').innerHTML = 'Record a reading at the start, then more while heating.';
  drawGraph();
}

function drawGraph() {
  const cv = $('graph'), g = cv.getContext('2d'), GW = 270, GH = 220, k = cv.width / GW;
  g.setTransform(k, 0, 0, k, 0, 0);
  const c = { surface: PK.cssVar('--surface'), text: PK.cssVar('--text'), muted: PK.cssVar('--muted'), grid: PK.cssVar('--grid'), point: PK.cssVar('--answer') || PK.cssVar('--accent'), font: PK.cssVar('--font-body') || 'sans-serif' };
  g.fillStyle = c.surface; g.fillRect(0, 0, GW, GH);
  const L = 40, R = 10, T = 10, B = 34, pw = GW - L - R, ph = GH - T - B;
  const eMax = Math.max(10000, Math.ceil(Math.max(0, ...state.rows.map((r) => r.E)) / 10000) * 10000);
  const tMax = Math.max(40, Math.ceil(Math.max(0, ...state.rows.map((r) => r.T)) / 10) * 10);
  const X = (e) => L + (e / eMax) * pw, Y = (t) => T + ph - ((t - 0) / tMax) * ph;
  g.strokeStyle = c.grid; g.fillStyle = c.muted; g.font = `600 13px ${c.font}`; g.lineWidth = 1;
  g.textAlign = 'right'; g.textBaseline = 'middle';
  for (let t = 0; t <= tMax; t += tMax / 4) { g.beginPath(); g.moveTo(L, Y(t)); g.lineTo(L + pw, Y(t)); g.stroke(); g.fillText(Math.round(t), L - 4, Y(t)); }
  g.textAlign = 'center'; g.textBaseline = 'top';
  for (let e = 0; e <= eMax; e += eMax / 4) { g.beginPath(); g.moveTo(X(e), T); g.lineTo(X(e), T + ph); g.stroke(); g.fillText(`${e / 1000}k`, X(e), T + ph + 3); }
  g.strokeStyle = c.text; g.lineWidth = 1.5; g.beginPath(); g.moveTo(L, T); g.lineTo(L, T + ph); g.lineTo(L + pw, T + ph); g.stroke();
  g.fillStyle = c.text; g.font = `700 13px ${c.font}`; g.fillText('energy supplied / J', L + pw / 2, GH - 15);
  g.save(); g.translate(10, T + ph / 2); g.rotate(-Math.PI / 2); g.textBaseline = 'middle'; g.fillText('temperature / °C', 0, 0); g.restore();
  g.strokeStyle = c.point; g.lineWidth = 2;
  for (const r of state.rows) { const x = X(r.E), y = Y(r.T); g.beginPath(); g.moveTo(x - 4, y - 4); g.lineTo(x + 4, y + 4); g.moveTo(x - 4, y + 4); g.lineTo(x + 4, y - 4); g.stroke(); }
}

// ---------- Controls & loop ----------

function resetAll() { Object.assign(state, { on: false, t: 0, E: 0, temp: ROOM, rows: [] }); $('heat').textContent = '🔥 Switch heater on'; renderPanel(); renderResults(); }
$('heat').addEventListener('click', () => { state.on = !state.on; $('heat').textContent = state.on ? '■ Switch heater off' : '🔥 Switch heater on'; });
$('reset').addEventListener('click', resetAll);
PK.chips('speed', (v) => { state.speed = v; });
$('mat').addEventListener('change', (e) => { state.mat = e.target.value; resetAll(); });
$('insulate').addEventListener('change', (e) => { state.insulated = e.target.checked; });
$('record').addEventListener('click', () => { state.rows.push({ t: state.t, E: state.E, T: state.temp }); renderResults(); });
$('clear').addEventListener('click', () => { state.rows = []; renderResults(); });

let last = performance.now(), tick = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const sim = dt * state.speed, n = Math.ceil(sim / 0.5);
  for (let i = 0; i < n; i++) step(sim / n);
  draw();
  if ((tick += dt) > 0.2) { tick = 0; renderPanel(); }
  requestAnimationFrame(frame);
}

window.addEventListener('resize', () => { sizeAll(); renderResults(); });
sizeAll();
renderPanel();
renderResults();
requestAnimationFrame(frame);

// Share: the results so far
PK.shareState = { get: () => ({ r: state.rows }), set: (o) => { if (Array.isArray(o.r)) { state.rows = o.r; renderResults(); } } };
