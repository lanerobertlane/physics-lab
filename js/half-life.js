// Half-life: each undecayed nucleus decays at random with probability 1 − 2^(−dt / T½)
// in each small time step, so the number left halves (on average) every half-life.

PK.header({
  title: 'Half-life',
  answers: true,
  spec: [
    { code: '4.4.2.1', text: 'Radioactive decay is random; activity is the rate at which unstable nuclei decay (becquerel, Bq)' },
    { code: '4.4.2.3', text: 'Half-lives and the random nature of radioactive decay; finding the half-life from a graph' },
    { code: '4.4.2.3', text: 'The net decline, as a ratio, after a given number of half-lives', ht: true },
  ],
});

const $ = (id) => document.getElementById(id);
const grid = $('grid'), gctx = grid.getContext('2d');
const curve = $('curve'), cctx = curve.getContext('2d');

const state = { tab: 'nuclei', n0: 400, half: 5, running: false, t: 0, nuclei: [], history: [], recent: [], expected: true };

function reset() {
  state.running = false;
  $('play').textContent = '▶ Start';
  state.t = 0;
  state.nuclei = Array.from({ length: state.n0 }, () => ({ decayed: false, flash: 0 }));
  state.history = [{ t: 0, n: state.n0 }];
  state.recent = [];
}

const left = () => state.nuclei.reduce((a, q) => a + (q.decayed ? 0 : 1), 0);

function step(dt) {
  const p = 1 - Math.pow(2, -dt / state.half);
  for (const q of state.nuclei) {
    if (!q.decayed && Math.random() < p) { q.decayed = true; q.flash = 1; state.recent.push(state.t); }
    if (q.flash > 0) q.flash -= dt * 2;
  }
  state.t += dt;
  while (state.recent.length && state.recent[0] < state.t - 1) state.recent.shift();
  const lastH = state.history[state.history.length - 1];
  if (state.t - lastH.t >= 0.25) state.history.push({ t: state.t, n: left() });
  if (left() === 0) { state.running = false; $('play').textContent = '▶ Start'; }
}

let GW = 440, GH = 265;   // the size to draw the graph at
function sizeCanvases() {
  if (!grid.clientWidth) return;
  PK.fitScene(grid);   // drawn straight in the canvas's own pixels
  [GW, GH] = PK.fitGraph(curve);
}

function drawGrid() {
  const W = grid.width, H = grid.height, n = state.n0;
  gctx.fillStyle = PK.cssVar('--surface'); gctx.fillRect(0, 0, W, H);
  // The number of columns that lets the nuclei be drawn biggest, whatever the shape of the box
  let cols = 1, cell = 0;
  for (let c = 1; c <= n; c++) { const s = Math.min(W / c, H / Math.ceil(n / c)); if (s > cell) { cell = s; cols = c; } }
  const r = cell * 0.38, x0 = (W - cols * cell) / 2, y0 = (H - Math.ceil(n / cols) * cell) / 2;
  state.nuclei.forEach((q, i) => {
    const x = x0 + (i % cols + 0.5) * cell, y = y0 + (Math.floor(i / cols) + 0.5) * cell;
    gctx.fillStyle = q.decayed ? (q.flash > 0 ? '#ffd23f' : '#c4c9d0') : '#7b3fe4';
    gctx.beginPath(); gctx.arc(x, y, q.flash > 0 ? r * (1 + q.flash * 0.6) : r, 0, Math.PI * 2); gctx.fill();
  });
}

// The axes for either tab. half: the half-life they are marked in, for the smooth curve and its markers
function axes({ n0, tMax, step, xName, yName }) {
  const k = curve.width / GW;
  cctx.setTransform(k, 0, 0, k, 0, 0);
  const c = { surface: PK.cssVar('--surface'), text: PK.cssVar('--text'), muted: PK.cssVar('--muted'), grid: PK.cssVar('--grid'), line: PK.isDark() ? '#a98bff' : '#7b3fe4', mark: PK.cssVar('--f2'), font: PK.cssVar('--font-body') || 'sans-serif' };
  cctx.fillStyle = c.surface; cctx.fillRect(0, 0, GW, GH);
  const L = 56, R = 16, T = 12, B = 40, pw = GW - L - R, ph = GH - T - B;
  const X = (t) => L + (t / tMax) * pw, Y = (n) => T + ph - (n / n0) * ph;

  cctx.strokeStyle = c.grid; cctx.lineWidth = 1; cctx.fillStyle = c.muted; cctx.font = `600 13px ${c.font}`;
  cctx.textAlign = 'right'; cctx.textBaseline = 'middle';
  for (const f of [0, 0.25, 0.5, 0.75, 1]) { cctx.beginPath(); cctx.moveTo(L, Y(f * n0)); cctx.lineTo(L + pw, Y(f * n0)); cctx.stroke(); cctx.fillText(Math.round(f * n0), L - 6, Y(f * n0)); }
  cctx.textAlign = 'center'; cctx.textBaseline = 'top';
  for (let s = 0; s <= tMax; s += step) cctx.fillText(s, X(s), T + ph + 4);
  cctx.strokeStyle = c.text; cctx.lineWidth = 1.5;
  cctx.beginPath(); cctx.moveTo(L, T); cctx.lineTo(L, T + ph); cctx.lineTo(L + pw, T + ph); cctx.stroke();
  cctx.fillStyle = c.text; cctx.font = `700 13px ${c.font}`;
  cctx.fillText(xName, L + pw / 2, GH - 16);
  cctx.save(); cctx.translate(14, T + ph / 2); cctx.rotate(-Math.PI / 2); cctx.textBaseline = 'middle'; cctx.fillText(yName, 0, 0); cctx.restore();
  return { c, X, Y, L, T, ph, n0, tMax };
}
// Smooth curve N = N₀ × (½)^(t / T½), with the half-life construction lines
function smooth({ c, X, Y, L, T, ph, n0, tMax }, half) {
  cctx.strokeStyle = c.muted; cctx.setLineDash([6, 5]); cctx.lineWidth = 1.5;
  cctx.beginPath();
  for (let t = 0; t <= tMax; t += tMax / 200) { const y = Y(n0 * Math.pow(0.5, t / half)); t === 0 ? cctx.moveTo(X(t), y) : cctx.lineTo(X(t), y); }
  cctx.stroke();
  cctx.strokeStyle = c.mark;
  for (let k2 = 1; k2 <= 3; k2++) {
    const n = n0 / 2 ** k2, x = X(half * k2);
    cctx.beginPath(); cctx.moveTo(L, Y(n)); cctx.lineTo(x, Y(n)); cctx.lineTo(x, T + ph); cctx.stroke();
    // Named above the curve, where there's room however low the graph is
    cctx.fillStyle = c.mark; cctx.font = `700 13px ${c.font}`; cctx.textAlign = 'left'; cctx.textBaseline = 'bottom';
    cctx.fillText(`${k2} half-li${k2 > 1 ? 'ves' : 'fe'}`, x + 8, Y(n) - 5);
  }
  cctx.setLineDash([]);
}

function drawCurve() {
  const g = axes({ n0: state.n0, tMax: state.mystery ? 90 : state.half * 6, step: state.half, xName: 'time / s', yName: 'undecayed nuclei' });   // a mystery has a fixed axis, so its numbers don't give it away
  if (state.expected) smooth(g, state.half);
  // Measured
  cctx.strokeStyle = g.c.line; cctx.lineWidth = 2.5;
  cctx.beginPath();
  state.history.forEach((p, i) => (i ? cctx.lineTo(g.X(p.t), g.Y(p.n)) : cctx.moveTo(g.X(p.t), g.Y(p.n))));
  cctx.stroke();
}

function renderPanel() {
  const n = left(), halves = state.t / state.half;
  $('readout').innerHTML = `
    <dt>Time</dt><dd>${state.t.toFixed(1)} s</dd>
    <dt>Half-lives gone</dt><dd>${state.mystery ? '?' : PK.ans(halves.toFixed(2))}</dd>
    <dt>Undecayed nuclei</dt><dd>${n} of ${state.n0}</dd>
    <dt>Activity</dt><dd>${state.recent.length} Bq</dd>`;
  const whole = state.mystery ? 0 : Math.floor(halves + 1e-9);
  $('working').innerHTML = whole >= 1
    ? `<p>After ${whole} half-li${whole > 1 ? 'ves' : 'fe'} we expect ${state.n0} × (½)<sup>${whole}</sup> = <b>${PK.ans((state.n0 / 2 ** whole).toFixed(1))}</b> left (${PK.ans(`1/${2 ** whole}`)} of the start).</p><p class="note" style="margin-top:4px">The real number left varies because decay is random. With more nuclei it gets closer to the prediction.</p>`
    : state.mystery ? '<p>Read the time it takes for the number left to halve, then check it again from a later point on the graph.</p>' : '<p>Press Start. Watch how long it takes for half of the nuclei to decay.</p>';
}

let last = performance.now(), tick = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (state.tab === 'dice') { stepDice(dt); drawDice(); drawDiceGraph(); } else {
    if (state.running) step(dt);
    drawGrid();
    drawCurve();
    if ((tick += dt) > 0.15) { tick = 0; renderPanel(); }
  }
  requestAnimationFrame(frame);
}

$('play').addEventListener('click', () => {
  if (left() === 0) reset();
  state.running = !state.running;
  $('play').textContent = state.running ? '❚❚ Pause' : '▶ Start';
});
$('reset').addEventListener('click', () => { reset(); renderPanel(); });
$('count').addEventListener('change', (e) => { state.n0 = Number(e.target.value); reset(); renderPanel(); });
$('half').addEventListener('input', () => { state.half = PK.num('half'); reset(); renderPanel(); });
$('mystery').addEventListener('click', () => {
  state.mystery = !state.mystery;
  if (state.mystery) { state.half = 3 + Math.floor(Math.random() * 13); state.expected = false; $('expected').checked = false; PK.setNum('half', state.half); reset(); }
  $('half-row').hidden = state.mystery; $('mystery-note').hidden = !state.mystery; $('expected').disabled = state.mystery;
  $('mystery').textContent = state.mystery ? '👁 Reveal the half-life' : '❓ Mystery half-life';
  renderPanel();
});
$('expected').addEventListener('change', (e) => { state.expected = e.target.checked; });

// ---------- Dice as a model of decay ----------
// Each die is a nucleus and each throw is a length of time. A die that shows the chosen number has
// decayed, so it is taken out before the next throw.

const RULES = {
  6: { hit: (f) => f === 6, p: 1 / 6, name: 'a 6', chance: '1 in 6', axis: 20, step: 2 },
  56: { hit: (f) => f >= 5, p: 1 / 3, name: 'a 5 or a 6', chance: '2 in 6', axis: 10, step: 1 },
  246: { hit: (f) => f % 2 === 0, p: 1 / 2, name: 'an even number', chance: '3 in 6', axis: 8, step: 1 },
};
const PIPS = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [-1, 0], [-1, 1], [1, -1], [1, 0], [1, 1]] };
const ROLL = 0.7, LOOK = 0.75, TAKE = 0.5;   // seconds: rolling, showing which have decayed, taking them out
const dice = { n: 100, rule: 6, list: [], h: [100], runs: [], phase: 'still', t: 0, auto: false, smooth: false };
const rule = () => RULES[dice.rule], halfThrows = () => Math.log(0.5) / Math.log(1 - rule().p);
const diceLeft = () => dice.h[dice.h.length - 1], throws = () => dice.h.length - 1;
const shuffled = (n) => { const a = Array.from({ length: n }, (_, i) => i); for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const jog = () => ({ dx: (Math.random() - 0.5) * 0.14, dy: (Math.random() - 0.5) * 0.14, a: (Math.random() - 0.5) * 0.8 });
const place = (slot) => ({ slot, ...jog() });

function resetDice(keep) {
  if (keep && throws() >= 3) dice.runs = [...dice.runs, dice.h].slice(-4); else if (!keep) dice.runs = [];
  const slots = shuffled(dice.n);
  dice.list = slots.map((s) => ({ face: 1 + Math.floor(Math.random() * 6), out: -1, now: place(s), was: null }));
  Object.assign(dice, { h: [dice.n], phase: 'still', t: 0, auto: false });
  renderDice();
}
function throwDice() {
  if (dice.phase !== 'still') settle();   // pressed again early: finish the last throw first
  if (!diceLeft()) return;
  const slots = shuffled(dice.n);
  dice.list.filter((d) => d.out < 0).forEach((d, i) => { d.was = d.now; d.now = place(slots[i]); d.face = 1 + Math.floor(Math.random() * 6); });
  dice.phase = 'roll'; dice.t = 0;
}
// The dice have stopped: count the ones that decayed
function count() {
  let gone = dice.n - diceLeft();
  for (const d of dice.list) if (d.out < 0 && rule().hit(d.face)) { d.out = gone++; d.fresh = true; }
  dice.h.push(dice.n - gone);
  renderDice();
}
function settle() {
  if (dice.phase === 'roll') count();
  for (const d of dice.list) d.fresh = false;
  dice.phase = 'still'; dice.t = 0;
  if (!diceLeft() && dice.auto) { dice.auto = false; renderDice(); }
}
function stepDice(dt) {
  dice.t += dt;
  if (dice.phase === 'roll' && dice.t > ROLL) { count(); dice.phase = 'look'; dice.t = 0; }
  else if (dice.phase === 'look' && dice.t > LOOK) { dice.phase = 'take'; dice.t = 0; }
  else if (dice.phase === 'take' && dice.t > TAKE) settle();
  else if (dice.phase === 'still' && dice.auto && dice.t > 0.25) throwDice();
}

function drawDie(x, y, s, a, face, body, pips) {
  gctx.save(); gctx.translate(x, y); gctx.rotate(a);
  gctx.fillStyle = body; gctx.beginPath(); gctx.roundRect(-s / 2, -s / 2, s, s, s * 0.2); gctx.fill();
  gctx.fillStyle = pips;
  for (const [px, py] of PIPS[face]) { gctx.beginPath(); gctx.arc(px * s * 0.27, py * s * 0.27, s * 0.095, 0, Math.PI * 2); gctx.fill(); }
  gctx.restore();
}
// The biggest squares that fit n of them in a box
function fitCells(n, w, h) {
  let cols = 1, cell = 0;
  for (let c = 1; c <= n; c++) { const s = Math.min(w / c, h / Math.ceil(n / c)); if (s > cell) { cell = s; cols = c; } }
  return { cols, cell, x0: (w - cols * cell) / 2, y0: (h - Math.ceil(n / cols) * cell) / 2 };
}
function drawDice() {
  const k = grid.width / grid.clientWidth, W = grid.clientWidth, H = grid.clientHeight;
  if (!W) return;
  gctx.setTransform(k, 0, 0, k, 0, 0);
  const dark = PK.isDark(), font = PK.cssVar('--font-body') || 'sans-serif', head = 30, split = Math.round(W * 0.7), pad = 8;
  gctx.fillStyle = PK.cssVar('--surface'); gctx.fillRect(0, 0, W, H);
  // Two trays: the dice still in play, and the ones that have decayed
  gctx.fillStyle = dark ? '#24303a' : '#eef3f8'; gctx.beginPath(); gctx.roundRect(0, head, split - 10, H - head, 12); gctx.fill();
  gctx.fillStyle = dark ? '#1e272f' : '#f5f6f8'; gctx.beginPath(); gctx.roundRect(split, head, W - split, H - head, 12); gctx.fill();
  const inPlay = diceLeft();
  gctx.font = `800 15px ${font}`; gctx.textBaseline = 'middle'; gctx.textAlign = 'left';
  gctx.fillStyle = PK.cssVar('--text'); gctx.fillText(`Undecayed: ${inPlay}`, 4, 13);
  gctx.fillStyle = PK.cssVar('--muted'); gctx.fillText(`Decayed: ${dice.n - inPlay}`, split + 4, 13);
  const A = fitCells(dice.n, split - 10 - pad * 2, H - head - pad * 2), B = fitCells(dice.n, W - split - pad * 2, H - head - pad * 2);
  const inTray = (q) => [pad + A.x0 + ((q.slot % A.cols) + 0.5 + q.dx) * A.cell, head + pad + A.y0 + (Math.floor(q.slot / A.cols) + 0.5 + q.dy) * A.cell];
  const outTray = (i) => [split + pad + B.x0 + ((i % B.cols) + 0.5) * B.cell, head + pad + B.y0 + (Math.floor(i / B.cols) + 0.5) * B.cell];
  const s = A.cell * 0.64, s2 = B.cell * 0.76, ease = (u) => 1 - (1 - u) ** 3;
  const on = dark ? '#8e5cf0' : '#7b3fe4';
  const late = [];
  dice.list.forEach((d, i) => {
    const [x, y] = inTray(d.now);
    if (d.out < 0 && dice.phase === 'roll') {
      // Tumbling across the tray: the face keeps changing until it stops
      const u = Math.min(1, dice.t / (ROLL * (0.75 + 0.25 * ((i * 7) % 10) / 10))), e = ease(u), [ox, oy] = inTray(d.was);
      late.push(() => drawDie(ox + (x - ox) * e, oy + (y - oy) * e - Math.sin(Math.PI * u) * 14, s * (1 + 0.18 * Math.sin(Math.PI * u)), d.now.a + (1 - e) * 9 * (i % 2 ? 1 : -1), u > 0.85 ? d.face : 1 + ((Math.floor(dice.t * 16) + i * 5) % 6), on, '#fff'));
    } else if (d.out < 0) drawDie(x, y, s, d.now.a, d.face, on, '#fff');
    else if (d.fresh) {
      const u = dice.phase === 'take' ? ease(Math.min(1, dice.t / TAKE)) : 0, [ox, oy] = outTray(d.out);
      late.push(() => {
        const X = x + (ox - x) * u, Y = y + (oy - y) * u;
        if (dice.phase === 'look') { gctx.fillStyle = 'rgba(255, 190, 0, .35)'; gctx.beginPath(); gctx.arc(X, Y, s * (0.75 + 0.2 * Math.sin(Math.min(1, dice.t / 0.3) * Math.PI)), 0, Math.PI * 2); gctx.fill(); }
        drawDie(X, Y, s + (s2 - s) * u, d.now.a * (1 - u), d.face, '#ffc42e', '#3a2c00');
      });
    } else { const [ox, oy] = outTray(d.out); drawDie(ox, oy, s2, 0, d.face, dark ? '#5d6873' : '#c4c9d0', dark ? '#c6ced6' : '#5b6470'); }
  });
  late.forEach((f) => f());
  gctx.setTransform(1, 0, 0, 1, 0, 0);
}

function drawDiceGraph() {
  const r = rule(), most = Math.max(r.axis, throws(), ...dice.runs.map((h) => h.length - 1));
  const g = axes({ n0: dice.n, tMax: most, step: most > 30 ? 5 : most > 12 ? 2 : 1, xName: 'number of throws', yName: 'undecayed dice' }), { c, X, Y } = g;
  // Earlier goes, faint, to compare
  cctx.strokeStyle = c.muted; cctx.globalAlpha = 0.45; cctx.lineWidth = 1.5;
  for (const h of dice.runs) { cctx.beginPath(); h.forEach((n, i) => (i ? cctx.lineTo(X(i), Y(n)) : cctx.moveTo(X(i), Y(n)))); cctx.stroke(); }
  cctx.globalAlpha = 1;
  if (dice.runs.length) { cctx.fillStyle = c.muted; cctx.font = `600 13px ${c.font}`; cctx.textAlign = 'right'; cctx.textBaseline = 'top'; cctx.fillText('grey: earlier goes', GW - 80, 14); }
  if (dice.smooth) smooth(g, halfThrows());
  cctx.strokeStyle = c.line; cctx.lineWidth = 2.5; cctx.lineCap = 'round';
  dice.h.forEach((n, i) => { const x = X(i), y = Y(n); cctx.beginPath(); cctx.moveTo(x - 4.5, y - 4.5); cctx.lineTo(x + 4.5, y + 4.5); cctx.moveTo(x + 4.5, y - 4.5); cctx.lineTo(x - 4.5, y + 4.5); cctx.stroke(); });
}

// How many throws it took to fall to a number, read between two points as you would on the graph
function throwsTo(n) {
  const i = dice.h.findIndex((v) => v <= n);
  return i < 1 ? null : i - 1 + (dice.h[i - 1] - n) / (dice.h[i - 1] - dice.h[i]);
}
function renderDice() {
  const N = dice.n, t = throws(), r = rule(), first = throwsTo(N / 2), second = throwsTo(N / 4), one = (x) => x.toFixed(1);
  $('dreadout').innerHTML = `
    <dt>Throws</dt><dd>${t}</dd>
    <dt>Undecayed dice</dt><dd>${diceLeft()} of ${N}</dd>`;
  $('dtable').innerHTML = t ? `<table class="results"><thead><tr><th>Throw</th><th>Decayed</th><th>Left</th></tr></thead><tbody>${dice.h.map((n, i) => (i ? `<tr><td>${i}</td><td>${dice.h[i - 1] - n}</td><td>${n}</td></tr>` : '')).reverse().join('')}</tbody></table>` : '';
  $('dworking').innerHTML = first === null
    ? `<p>Keep throwing until fewer than half of the dice are left. That’s ${N / 2}.</p>`
    : `<p>Half of ${N} is ${N / 2}. Read across from ${N / 2} on the graph, then down: the half-life is about <b>${PK.ans(one(first))}</b> throws.</p>${second !== null ? `<p>Going from ${N / 2} to ${N / 4} took another <b>${PK.ans(one(second - first))}</b> throws.</p>` : ''}<p class="note">Every go is a bit different, because it’s random. The average is ${PK.ans(one(halfThrows()))} throws.</p>`;
  $('drule-note').textContent = `Each dice has a ${r.chance} chance of decaying on every throw.`;
  $('drule-word').textContent = r.name;
  $('throw').disabled = $('auto').disabled = !diceLeft();
  $('auto').textContent = dice.auto ? '❚❚ Pause' : '▶ Keep throwing';
}

$('throw').addEventListener('click', () => { dice.auto = false; throwDice(); renderDice(); });
$('auto').addEventListener('click', () => { dice.auto = !dice.auto; if (dice.auto && dice.phase === 'still') throwDice(); renderDice(); });
$('dreset').addEventListener('click', () => resetDice(true));
$('dclear').addEventListener('click', () => resetDice(false));
$('dsmooth').addEventListener('change', (e) => { dice.smooth = e.target.checked; });
const pick = (id, set) => $(id).addEventListener('click', (e) => {
  const b = e.target.closest('.chip'); if (!b) return;
  for (const x of $(id).children) x.setAttribute('aria-pressed', String(x === b));
  set(Number(b.dataset.v)); resetDice(false);
});
pick('dcount', (v) => { dice.n = v; });
pick('drule', (v) => { dice.rule = v; });
PK.dragOn(grid, () => grid.clientWidth, () => grid.clientHeight, { hit: () => (state.tab === 'dice' && diceLeft() ? 'tray' : null), tap: () => $('throw').click() });
window.addEventListener('pk-answers', () => { renderDice(); renderPanel(); });

// ---------- Tabs ----------

const INTRO = { nuclei: $('intro').innerHTML, dice: 'Each dice is a nucleus. You can’t tell which ones will decay next, but the number left halves in about the same number of throws.' };
function showTab(t) {
  state.tab = t;
  document.querySelectorAll('#tabs .chip').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.t === t)));
  document.querySelectorAll('[data-for]').forEach((el) => { el.hidden = el.dataset.for !== t; });
  $('intro').innerHTML = INTRO[t];
  $('graph-title').textContent = t === 'dice' ? 'Number of undecayed dice against throws' : 'Number of undecayed nuclei against time';
  grid.setAttribute('aria-label', t === 'dice' ? 'A tray of dice. Tap it to throw them. The ones that have decayed move to a second tray.' : 'Grid of unstable nuclei');
  if (t === 'dice') { state.running = false; $('play').textContent = '▶ Start'; } else if (dice.auto) { dice.auto = false; renderDice(); }
  if (location.hash !== '#practice') history.replaceState(null, '', t === 'nuclei' ? location.pathname + location.search : `#${t}`);
  window.dispatchEvent(new Event('resize'));
}
document.querySelectorAll('#tabs .chip').forEach((b) => b.addEventListener('click', () => showTab(b.dataset.t)));

window.addEventListener('resize', sizeCanvases);
sizeCanvases();
reset();
renderPanel();
resetDice(false);
showTab(PK.initialHash === '#dice' ? 'dice' : 'nuclei');
requestAnimationFrame(frame);

// Share: the throws so far
PK.shareState = {
  get: () => (throws() ? { d: dice.h, r: dice.runs } : {}),
  set: (o) => {
    const ok = (h) => Array.isArray(h) && h[0] === dice.n && h.every((n, i) => Number.isInteger(n) && n >= 0 && (!i || n <= h[i - 1]));
    if (!ok(o.d)) return;
    dice.h = o.d; dice.runs = (Array.isArray(o.r) ? o.r : []).filter(ok).slice(-4);
    dice.list.forEach((d, i) => { d.out = i < dice.n - diceLeft() ? i : -1; });
    renderDice();
  },
};
