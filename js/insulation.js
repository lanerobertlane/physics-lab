// Thermal insulation practical: each beaker cools following Newton's law of cooling,
// dθ/dt = −k (θ − θ_room). A better insulator (lower thermal conductivity, more layers,
// a lid) has a smaller k, so its water stays hot for longer.
// House tab: two houses with the heating off. Energy goes out through the walls at a rate of G (θ − θ_outside),
// where G gets smaller with thicker walls and with a lower thermal conductivity. Everything else is the same.

PK.header({
  title: 'Thermal insulation',
  answers: true,
  spec: [
    { code: '4.1.2.1', text: 'Required practical: investigate the effectiveness of different materials as thermal insulators, and the factors that affect this (such as thickness)', po: true },
    { code: '4.1.2.1', text: 'The higher the thermal conductivity of a material, the higher the rate of energy transfer by conduction' },
    { code: '4.1.2.1', text: 'How the rate of cooling of a building is affected by the thickness and thermal conductivity of its walls' },
  ],
});

const $ = (id) => document.getElementById(id);
const MATERIALS = {
  none: { name: 'Nothing', k: 0.045, col: null },
  paper: { name: 'Newspaper', k: 0.031, col: '#d9d4c7' },
  foil: { name: 'Aluminium foil', k: 0.034, col: '#c9ced6' },
  bubble: { name: 'Bubble wrap', k: 0.022, col: 'rgba(200, 230, 255, .8)' },
  cotton: { name: 'Cotton wool', k: 0.016, col: '#fbfbf7' },
};
const WALLS = {
  stone: { name: 'Stone', k: 1.7, col: ['#a9a59c', '#7f7c75'] },
  brick: { name: 'Brick', k: 0.7, col: ['brick', 'brick'] },
  wood: { name: 'Wood', k: 0.15, col: ['#b98d62', '#8d6c4d'] },
  straw: { name: 'Straw bales', k: 0.06, col: ['#e0c064', '#b0964c'] },
};
const ROOM = 20, START = 80, T_END = 20 * 60, EVERY = 120;
const state = { picks: ['none', 'paper', 'bubble', 'cotton'], layers: 2, lid: false, running: false, t: 0, temps: [START, START, START, START], log: [], speed: 30 };

// Cooling constant per minute for one beaker
function kOf(i) {
  const m = MATERIALS[state.picks[i]];
  let k = m.k;
  if (state.picks[i] !== 'none') k = m.k / (1 + 0.5 * (state.layers - 1));
  if (state.lid) k *= 0.7;
  return k / 60;   // per second
}

function reset() {
  Object.assign(state, { running: false, t: 0, temps: [START, START, START, START] });
  state.log = [{ t: 0, temps: [...state.temps] }];
  $('go').textContent = '▶ Start the stopwatch';
  render();
}

function step(dt) {
  state.temps = state.temps.map((T, i) => T - kOf(i) * (T - ROOM) * dt);
  const prev = state.t;
  state.t += dt;
  if (Math.floor(state.t / EVERY) > Math.floor(prev / EVERY)) { state.log.push({ t: Math.floor(state.t / EVERY) * EVERY, temps: [...state.temps] }); render(); }
  if (state.t >= T_END) { state.running = false; $('go').textContent = '▶ Start the stopwatch'; render(); }
}

// ---------- The two houses ----------
// Each is the same size (120 m² of wall), with the same roof and windows, and takes 6 MJ to warm by 1 °C
const WARM = 20, NIGHT = 12 * 3600, NIGHT_IN = 18, AREA = 120, REST = 30, STORE = 6e6;   // °C, s, s of real time, m², W/°C, J/°C
const home = { t: 0, running: false, temps: [WARM, WARM], log: [] };
let tab = 'practical';
const wall = (i) => ({ id: $(['wa', 'wb'][i]).value, cm: PK.num(['ta', 'tb'][i]), ...WALLS[$(['wa', 'wb'][i]).value] });
const lossOf = (i) => { const w = wall(i); return AREA / (0.17 + w.cm / 100 / w.k) + REST; };   // W for each °C warmer than outside
const powerOf = (i) => lossOf(i) * (home.temps[i] - PK.num('out'));
const sigW = (P) => PK.big(P >= 1000 ? Math.round(P / 100) * 100 : Math.round(P / 10) * 10);

function homeReset() { Object.assign(home, { t: 0, running: false, temps: [WARM, WARM] }); home.log = [[0, WARM, WARM]]; homeButton(); renderHome(); }
function homeButton() { $('off').textContent = home.running ? '❚❚ Pause' : home.t > 0 && home.t < NIGHT ? '▶ Carry on' : '▶ Turn the heating off'; }
function homeStep(dt) {
  const out = PK.num('out');
  home.temps = home.temps.map((T, i) => out + (T - out) * Math.exp((-lossOf(i) * dt) / STORE));
  home.t = Math.min(NIGHT, home.t + dt);
  if (home.t - home.log[home.log.length - 1][0] >= 600) home.log.push([home.t, ...home.temps]);
  if (home.t >= NIGHT) { home.running = false; homeButton(); }
  renderHome();
}
const hoursText = (s) => `${Math.floor(s / 3600)} h ${String(Math.floor((s % 3600) / 60)).padStart(2, '0')} min`;

function drawHouses() {
  const k = bc.width / W, G = 280, K = 1.85, big = W > 800;
  bctx.setTransform(k, 0, 0, k, 0, 0);
  FIG.country(bctx, W, G, { trees: 0 });
  bctx.fillStyle = PK.isDark() ? '#456b3a' : '#9fca85'; bctx.fillRect(0, G, W, H - G);
  if (W > 1000) for (const x of [50, W - 50]) FIG.paint(bctx, FIG.tree(x, G, 1.1, PK.isDark()));
  const out = PK.num('out'), dark = PK.isDark() ? 1 : 0;
  [0, 1].forEach((i) => {
    const x = W * (i ? 0.73 : 0.27), w = wall(i), t = w.cm * 0.9, f = Math.max(0, Math.min(1, (home.temps[i] - out) / (WARM - out))), P = powerOf(i);
    const mix = (a, b) => `rgb(${a.map((v, j) => Math.round(b[j] + (v - b[j]) * f)).join(', ')})`;
    FIG.house(bctx, x, G, K, { t, wall: w.col[dark], room: dark ? mix([112, 72, 44], [40, 62, 86]) : mix([255, 222, 184], [205, 225, 243]) });
    // A heater and a thermometer in the room
    FIG.radiant(bctx, x + 22, G - 4, 34, 62, home.t === 0);
    FIG.thermometer(bctx, x - 24, G - 100, G - 16, G - 28 - (home.temps[i] / 25) * 62, 10);
    FIG.words(bctx, `${home.temps[i].toFixed(1)} °C`, x, G - 118, { s: 19 });
    FIG.words(bctx, `House ${'AB'[i]}: ${w.name.toLowerCase()}, ${w.cm} cm thick`, x, 18, { s: big ? 16 : 14, col: FIG.ink(COLS[i]) });
    // Energy going out through the walls: a longer, thicker arrow for a bigger rate
    const len = 12 + Math.min(52, P / 130), wide = 4 + Math.min(12, P / 500);
    if (P > 0) for (const s of [-1, 1]) FIG.pointer(bctx, x + s * (90 - t), G - 40, x + s * (96 + len), G - 40, '#ff7043', wide);
  });
  FIG.words(bctx, 'outside', W / 2, 96, { s: 14 }); FIG.words(bctx, `${out} °C`, W / 2, 118, { s: 19 });
  FIG.words(bctx, home.t ? `heating off for ${hoursText(home.t)}` : 'heating on', W / 2, H - 9, { s: big ? 15 : 13 });
}

function drawNight() {
  const k = cc.width / GW;
  cctx.setTransform(k, 0, 0, k, 0, 0);
  const c = { surface: PK.cssVar('--surface'), text: PK.cssVar('--text'), muted: PK.cssVar('--muted'), grid: PK.cssVar('--grid'), font: PK.cssVar('--font-body') || 'sans-serif' };
  cctx.fillStyle = c.surface; cctx.fillRect(0, 0, GW, GH);
  const L = 52, R = 136, T = 12, B = 42, pw = GW - L - R, ph = GH - T - B, out = PK.num('out');
  const X = (t) => L + (t / NIGHT) * pw, Y = (v) => T + ph - ((v + 5) / 30) * ph;
  cctx.strokeStyle = c.grid; cctx.fillStyle = c.muted; cctx.font = `600 13px ${c.font}`; cctx.lineWidth = 1;
  cctx.textAlign = 'right'; cctx.textBaseline = 'middle';
  for (let v = -5; v <= 25; v += 5) { cctx.beginPath(); cctx.moveTo(L, Y(v)); cctx.lineTo(L + pw, Y(v)); cctx.stroke(); cctx.fillText(String(v).replace('-', '−'), L - 6, Y(v)); }
  cctx.textAlign = 'center'; cctx.textBaseline = 'top';
  for (let h = 0; h <= 12; h += 2) { cctx.beginPath(); cctx.moveTo(X(h * 3600), T); cctx.lineTo(X(h * 3600), T + ph); cctx.stroke(); cctx.fillText(h, X(h * 3600), T + ph + 4); }
  cctx.strokeStyle = c.text; cctx.lineWidth = 1.5; cctx.beginPath(); cctx.moveTo(L, T); cctx.lineTo(L, T + ph); cctx.lineTo(L + pw, T + ph); cctx.stroke();
  cctx.fillStyle = c.text; cctx.font = `700 13px ${c.font}`; cctx.fillText('time / hours', L + pw / 2, GH - 16);
  cctx.save(); cctx.translate(14, T + ph / 2); cctx.rotate(-Math.PI / 2); cctx.textBaseline = 'middle'; cctx.fillText('temperature / °C', 0, 0); cctx.restore();
  cctx.strokeStyle = c.muted; cctx.setLineDash([6, 5]); cctx.beginPath(); cctx.moveTo(L, Y(out)); cctx.lineTo(L + pw, Y(out)); cctx.stroke(); cctx.setLineDash([]);
  cctx.textAlign = 'left'; cctx.textBaseline = 'middle'; cctx.fillStyle = c.muted; cctx.fillText('outside', L + 8, Y(out) + (out > -3 ? 10 : -9));
  const pts = [...home.log, [home.t, ...home.temps]];
  [0, 1].forEach((i) => {
    cctx.strokeStyle = FIG.ink(COLS[i]); cctx.lineWidth = 2.5;
    cctx.beginPath(); pts.forEach((p, j) => (j ? cctx.lineTo(X(p[0]), Y(p[i + 1])) : cctx.moveTo(X(p[0]), Y(p[i + 1])))); cctx.stroke();
    cctx.fillStyle = FIG.ink(COLS[i]); cctx.font = `700 13px ${c.font}`;
    cctx.fillText(`House ${'AB'[i]}`, L + pw + 8, T + 8 + i * 40); cctx.fillText(`${wall(i).name}, ${wall(i).cm} cm`, L + pw + 8, T + 24 + i * 40);
  });
}

function renderHome() {
  const w = [0, 1].map(wall), P = [0, 1].map(powerOf), row = (h, f) => `<tr><th>${h}</th>${[0, 1].map((i) => `<td>${f(i)}</td>`).join('')}</tr>`;
  $('homes').innerHTML = `<table class="results"><thead><tr><th></th><th style="color:${FIG.ink(COLS[0])}">House A</th><th style="color:${FIG.ink(COLS[1])}">House B</th></tr></thead><tbody>
    ${row('Walls', (i) => `${w[i].name}, ${w[i].cm} cm`)}${row('Thermal conductivity (W/m °C)', (i) => w[i].k)}${row('Temperature now', (i) => `${home.temps[i].toFixed(1)} °C`)}${row('Energy out each second at the start', (i) => `${sigW(lossOf(i) * (WARM - PK.num('out')))} J`)}${row('Energy out each second now', (i) => `${sigW(P[i])} J`)}</tbody></table>`;
  const [a, b] = [0, 1].map(lossOf), same = Math.abs(a - b) < 0.5, slow = a < b ? 0 : 1, fast = 1 - slow;
  if (home.t < NIGHT) { $('home-note').textContent = 'Turn the heating off and see which house cools more slowly. The arrows show the energy going out through the walls.'; return; }
  const why = [w[slow].k < w[fast].k && 'its walls have a lower thermal conductivity', w[slow].cm > w[fast].cm && 'its walls are thicker'].filter(Boolean).join(' and ');
  const but = w[slow].k > w[fast].k ? 'thicker walls made up for their higher thermal conductivity' : w[slow].cm < w[fast].cm ? 'the lower thermal conductivity made up for its thinner walls' : '';
  $('home-note').innerHTML = same ? PK.ans('Both houses cooled at the same rate.') : PK.ans(`<b>House ${'AB'[slow]} cooled more slowly</b>${why ? `, because ${why}` : ''}${but ? `: the ${but.replace(/^the /, '')}` : ''}.`);
}

function showTab(t) {
  tab = t;
  document.querySelectorAll('#tabs .chip').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.t === t)));
  document.querySelectorAll('[data-for]').forEach((el) => { el.hidden = el.dataset.for !== t; });
  $('intro').textContent = t === 'house' ? 'Two houses on a cold day. The thickness and thermal conductivity of the walls change how quickly each one cools.' : 'Four beakers of hot water, each wrapped in a different material. The best insulator keeps the water hot for longest.';
  bc.setAttribute('aria-label', t === 'house' ? 'Two houses cut open, with different walls, cooling down on a cold day' : 'Four beakers of hot water with different insulation');
  if (location.hash !== '#practice') history.replaceState(null, '', t === 'house' ? '#house' : location.pathname + location.search);
  window.dispatchEvent(new Event('resize'));
}

// ---------- Drawing ----------

const bc = $('beakers'), bctx = bc.getContext('2d');
const cc = $('curve'), cctx = cc.getContext('2d');
const COLS = ['#e53935', '#1e88e5', '#43a047', '#8e24aa'];
let W = 800, GW = 440, GH = 290;   // sizes to draw at; the beakers are always drawn 300 high
const H = 300;
function sizeAll() {
  if (!bc.clientWidth) return;
  [W] = PK.fitScene(bc, [800, H], H);
  [GW, GH] = PK.fitGraph(cc);
}

function drawBeakers() {
  const k = bc.width / W, label = W > 800 ? 15 : 13;
  bctx.setTransform(k, 0, 0, k, 0, 0);
  const c = { surface: PK.cssVar('--surface'), text: PK.cssVar('--text'), muted: PK.cssVar('--muted'), font: PK.cssVar('--font-body') || 'sans-serif' };
  FIG.room(bctx, W, H, 240);
  state.picks.forEach((p, i) => {
    const cx = W / 8 + (i * W) / 4, top = 90, bw = W > 800 ? 130 : 100, bh = 150;
    const m = MATERIALS[p];
    if (m.col) {
      const pad = 6 + state.layers * 5;
      FIG.paint(bctx, [FIG.fill(FIG.box(cx - bw / 2 - pad, top + 10, bw + pad * 2, bh - 10, 5), m.col), FIG.stroke(FIG.box(cx - bw / 2 - pad, top + 10, bw + pad * 2, bh - 10, 5), 'rgba(0, 0, 0, .25)', 1)]);
      bctx.fillStyle = FIG.made().room; bctx.fillRect(cx - bw / 2, top + 10, bw, bh - 10);
      if (p === 'bubble') { bctx.strokeStyle = 'rgba(120, 170, 220, .8)'; for (let y = top + 20; y < top + bh - 4; y += 14) for (let x = cx - bw / 2 - pad + 6; x < cx + bw / 2 + pad; x += 14) { bctx.beginPath(); bctx.arc(x, y, 4, 0, Math.PI * 2); bctx.stroke(); } }
    }
    // Water: colour shows how hot it is
    const f = (state.temps[i] - ROOM) / (START - ROOM);
    FIG.beaker(bctx, cx, top + bh, bw, bh, top + 40, `rgb(${Math.round(90 + 165 * f)}, ${Math.round(150 - 60 * f)}, ${Math.round(230 - 170 * f)})`);
    if (state.lid) FIG.paint(bctx, [FIG.fill(FIG.box(cx - bw / 2 - 8, top - 10, bw + 16, 11, 4), FIG.made().wood)]);
    // Thermometer
    FIG.thermometer(bctx, cx + 27, top - 50, top + 116, top + 106 - (state.temps[i] / 100) * 146, 11);
    bctx.fillStyle = FIG.ink(COLS[i]); bctx.font = `800 18px ${c.font}`; bctx.textAlign = 'center'; bctx.textBaseline = 'top';
    bctx.fillText(`${state.temps[i].toFixed(1)} °C`, cx, top + bh + 12);
    bctx.fillStyle = c.text; bctx.font = `700 ${label}px ${c.font}`;
    bctx.fillText(`${'ABCD'[i]}: ${m.name}`, cx, 16);
  });
  bctx.fillStyle = c.muted; bctx.font = `600 ${label}px ${c.font}`; bctx.textAlign = 'right'; bctx.textBaseline = 'top';
  bctx.fillText(`stopwatch: ${Math.floor(state.t / 60)} min ${String(Math.floor(state.t % 60)).padStart(2, '0')} s`, W - 10, H - 22);
}

function drawCurve() {
  const k = cc.width / GW;
  cctx.setTransform(k, 0, 0, k, 0, 0);
  const c = { surface: PK.cssVar('--surface'), text: PK.cssVar('--text'), muted: PK.cssVar('--muted'), grid: PK.cssVar('--grid'), font: PK.cssVar('--font-body') || 'sans-serif' };
  cctx.fillStyle = c.surface; cctx.fillRect(0, 0, GW, GH);
  const L = 52, R = 136, T = 12, B = 42, pw = GW - L - R, ph = GH - T - B;
  const X = (t) => L + (t / T_END) * pw, Y = (v) => T + ph - ((v - 20) / 65) * ph;
  cctx.strokeStyle = c.grid; cctx.fillStyle = c.muted; cctx.font = `600 13px ${c.font}`; cctx.lineWidth = 1;
  cctx.textAlign = 'right'; cctx.textBaseline = 'middle';
  for (let v = 20; v <= 80; v += 10) { cctx.beginPath(); cctx.moveTo(L, Y(v)); cctx.lineTo(L + pw, Y(v)); cctx.stroke(); cctx.fillText(v, L - 6, Y(v)); }
  cctx.textAlign = 'center'; cctx.textBaseline = 'top';
  for (let m = 0; m <= 20; m += pw < 300 ? 4 : 2) { cctx.beginPath(); cctx.moveTo(X(m * 60), T); cctx.lineTo(X(m * 60), T + ph); cctx.stroke(); cctx.fillText(m, X(m * 60), T + ph + 4); }
  cctx.strokeStyle = c.text; cctx.lineWidth = 1.5; cctx.beginPath(); cctx.moveTo(L, T); cctx.lineTo(L, T + ph); cctx.lineTo(L + pw, T + ph); cctx.stroke();
  cctx.fillStyle = c.text; cctx.font = `700 13px ${c.font}`; cctx.fillText('time / minutes', L + pw / 2, GH - 16);
  cctx.save(); cctx.translate(14, T + ph / 2); cctx.rotate(-Math.PI / 2); cctx.textBaseline = 'middle'; cctx.fillText('temperature / °C', 0, 0); cctx.restore();
  const pts = [...state.log, { t: state.t, temps: state.temps }];
  for (let i = 0; i < 4; i++) {
    cctx.strokeStyle = FIG.ink(COLS[i]); cctx.lineWidth = 2.5;
    cctx.beginPath(); pts.forEach((p, j) => (j ? cctx.lineTo(X(p.t), Y(p.temps[i])) : cctx.moveTo(X(p.t), Y(p.temps[i])))); cctx.stroke();
    cctx.fillStyle = FIG.ink(COLS[i]); cctx.font = `700 13px ${c.font}`; cctx.textAlign = 'left'; cctx.textBaseline = 'middle';
    cctx.fillText(`${'ABCD'[i]}: ${MATERIALS[state.picks[i]].name}`, L + pw + 10, T + 14 + i * 20);
  }
}

// ---------- Panel ----------

function render() {
  $('layers').textContent = state.layers;
  const rows = state.log;
  $('table').innerHTML = `<table class="results"><thead><tr><th>Time (min)</th>${state.picks.map((p, i) => `<th style="color:${FIG.ink(COLS[i])}">${'ABCD'[i]}</th>`).join('')}</tr></thead>
    <tbody>${rows.map((r) => `<tr><td>${r.t / 60}</td>${r.temps.map((T) => `<td class="n">${T.toFixed(1)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  if (state.t >= T_END) {
    const drops = state.temps.map((T) => START - T);
    const best = drops.indexOf(Math.min(...drops));
    $('verdict').innerHTML = `Temperature drop in 20 minutes: ${drops.map((d, i) => `${'ABCD'[i]} ${PK.ans(`${d.toFixed(1)} °C`)}`).join(', ')}.<br><span class="hide-when-no-answers"><b>Best insulator: ${'ABCD'[best]} (${MATERIALS[state.picks[best]].name.toLowerCase()})</b>.${['cotton', 'bubble', 'paper'].includes(state.picks[best]) ? ' It traps air, which is a poor conductor of heat.' : ''}</span>`;
  } else $('verdict').textContent = 'Readings are taken every 2 minutes for 20 minutes.';
}

function renderPicks() {
  const opts = Object.entries(MATERIALS).map(([id, m]) => `<option value="${id}">${m.name}</option>`).join('');
  $('picks').innerHTML = state.picks.map((p, i) => `<label><span class="sr-only">Beaker ${'ABCD'[i]}</span><select class="select" data-i="${i}">${opts}</select></label>`).join('');
  $('picks').querySelectorAll('select').forEach((s) => { s.value = state.picks[Number(s.dataset.i)]; s.addEventListener('change', () => { state.picks[Number(s.dataset.i)] = s.value; reset(); }); });
}

$('go').addEventListener('click', () => {
  if (state.t >= T_END) reset();
  state.running = !state.running;
  $('go').textContent = state.running ? '❚❚ Pause' : '▶ Start the stopwatch';
});
$('reset').addEventListener('click', reset);
PK.chips('speed', (v) => { state.speed = v; });
$('less').addEventListener('click', () => { state.layers = Math.max(1, state.layers - 1); reset(); });
$('more').addEventListener('click', () => { state.layers = Math.min(4, state.layers + 1); reset(); });
$('lid').addEventListener('change', (e) => { state.lid = e.target.checked; reset(); });

$('off').addEventListener('click', () => {
  if (home.t >= NIGHT) homeReset();
  home.running = !home.running; homeButton();
});
$('on').addEventListener('click', homeReset);
for (const id of ['wa', 'wb']) $(id).innerHTML = Object.entries(WALLS).map(([v, w]) => `<option value="${v}">${w.name}</option>`).join('');
$('wa').value = 'brick'; $('wb').value = 'brick';
for (const id of ['wa', 'wb', 'ta', 'tb', 'out']) $(id).addEventListener(id[0] === 'w' ? 'change' : 'input', homeReset);
document.querySelectorAll('#tabs .chip').forEach((b) => b.addEventListener('click', () => showTab(b.dataset.t)));
window.addEventListener('pk-answers', renderHome);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (state.running) { const sim = dt * state.speed, n = Math.ceil(sim); for (let i = 0; i < n; i++) if (state.running) step(sim / n); }
  if (home.running) homeStep((dt * NIGHT) / NIGHT_IN);
  if (tab === 'house') { drawHouses(); drawNight(); } else { drawBeakers(); drawCurve(); }
  requestAnimationFrame(frame);
}

window.addEventListener('resize', sizeAll);
sizeAll();
renderPicks();
reset();
homeReset();
showTab(PK.initialHash === '#house' ? 'house' : 'practical');
requestAnimationFrame(frame);

// Share: how long the houses have been cooling, the number of layers, the material on each beaker, and the readings from a run
PK.shareState = {
  get: () => ({ ...(home.t ? { h: Math.round(home.t) } : {}), L: state.layers, p: state.picks, ...(state.t ? { t: Number(state.t.toFixed(1)), T: state.temps.map((x) => Number(x.toFixed(4))), log: state.log.map((r) => [r.t, ...r.temps.map((x) => Number(x.toFixed(1)))]) } : {}) }),
  set: (o) => {
    if (o.h) { homeReset(); while (home.t < o.h) homeStep(Math.min(600, o.h - home.t)); }
    if (o.L) state.layers = o.L;
    if (Array.isArray(o.p)) { state.picks = o.p; $('picks').querySelectorAll('select').forEach((s) => { s.value = state.picks[Number(s.dataset.i)]; }); }
    reset();
    if (Array.isArray(o.log) && o.log.length) {
      state.log = o.log.map(([t, ...temps]) => ({ t: Number(t), temps: temps.map(Number) }));
      state.t = Number(o.t) || 0;
      if (Array.isArray(o.T)) state.temps = o.T.map(Number);
      render();
    }
  },
};
