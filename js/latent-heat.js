// Specific latent heat. Heating graph: ice heated until it has all boiled away, with a graph of temperature
// against energy, which is flat during each change of state. Then L measured two ways. Melting ice: a heater
// in a funnel of ice, with a second funnel as a control to show how much the room melts. Boiling water: a
// heater in a beaker on a balance. Both use E = m L, so L is the gradient of a graph of energy against mass.

PK.header({
  title: 'Specific latent heat',
  answers: true,
  spec: [
    { code: '4.3.2.3', text: 'Changes of state and specific latent heat: E = m L; latent heat of fusion and of vaporisation' },
    { code: '4.3.2.3', text: 'Heating graphs that include changes of state: the temperature stays the same while the state changes' },
    { code: '4.3.2.3', text: 'The difference between specific heat capacity and specific latent heat' },
    { code: '4.3.1.2', text: 'Changes of state: melting and boiling, with mass conserved' },
    { code: '4.3.2.1', text: 'Internal energy: energy supplied during a change of state raises the internal energy but not the temperature' },
  ],
});

const $ = (id) => document.getElementById(id);
const L_FUSION = 334000, L_VAPOUR = 2260000;
const ROOM_HEAT = 7;                       // W: how quickly the room heats each funnel of ice
const LEAK = { true: 3, false: 32 };       // W lost by the hot beaker, with and without insulation
const ICE = 200, WATER = 400, GLASS = 150; // g
const fresh = () => ({ on: false, t: 0, E: 0, a: 0, b: 0, rows: [] });
const state = { tab: 'curve', rate: 30, power: { curve: 300, melt: 50, boil: 300 }, insulated: true, curve: fresh(), melt: fresh(), boil: fresh() };
const run = () => state[state.tab], melting = () => state.tab === 'melt', curving = () => state.tab === 'curve';
const tone = (light, dark) => (PK.isDark() ? dark : light);

// ---------- Physics ----------
// a: grams melted in the heated funnel, or boiled away. b: grams melted in the control.

// The heating graph: 0.1 kg of ice from −20 °C. PART holds the energy supplied by the end of each part:
// ice warming, melting, water warming, boiling. The energy lost to the room is left out.
const MASS = 0.1, COLD = -20, PART = [0, 4200, 37600, 79600, 305600];
function heated(E) {
  const i = E >= PART[4] ? 4 : PART.findIndex((_, n) => E < PART[n + 1]), u = i < 4 ? (E - PART[i]) / (PART[i + 1] - PART[i]) : 0;
  return { i, u, T: [COLD + u * -COLD, 0, u * 100, 100, 100][i], melted: i < 1 ? 0 : i > 1 ? 1 : u, gone: i < 3 ? 0 : i > 3 ? 1 : u };
}
const used = (r) => (r === state.curve ? r.E >= PART[4] : r === state.melt ? ICE - r.a < 25 : WATER - r.a < 110);
function step(dt) {
  const r = run(), P = state.power[state.tab];
  if (!r.on) return;
  r.t += dt; r.E += P * dt;
  if (curving()) r.E = Math.min(r.E, PART[4]);
  else if (melting()) { r.a += (1000 * (P + ROOM_HEAT) * dt) / L_FUSION; r.b += (1000 * ROOM_HEAT * dt) / L_FUSION; } else r.a += (1000 * (P - LEAK[state.insulated]) * dt) / L_VAPOUR;
  if (used(r)) { r.on = false; renderButtons(); if (curving()) drawGraph(); }
}
const g1 = (v) => (Math.round(v * 10) / 10).toFixed(1);   // a balance reads to 0.1 g

// ---------- The picture ----------

const scene = $('scene'), ctx = scene.getContext('2d');
let W = 800, H = 460, GW = 440, GH = 262, K = 1;
const paint = (...shapes) => FIG.paint(ctx, shapes.flat(2));
const words = (...a) => FIG.words(ctx, ...a);
function sizeAll() {
  if (!scene.clientWidth) return;
  [W, H] = PK.fitScene(scene, [800, 430], 320);
  K = Math.min(1.3, (H - 66) / 254);
  [GW, GH] = PK.fitGraph($('graph'));
  drawGraph();
}

function display(x, y, w, h, t, s = 16) {
  paint(FIG.fill(FIG.box(x, y, w, h, 3), '#cfe3c4'));
  words(t, x + w - 8, y + h / 2 + 1, { a: 'right', s, col: '#1c2a1c', halo: false });
}
// The power supply and joulemeter, with wires to the heater
function joulemeter(r, hx, hy, base) {
  const x = 18, w = 168, h = 74, y = base - h - 8, up = (v) => Math.max(6, hy - v), wire = tone('#c62828', '#ff8a80'), back = tone('#37474f', '#b0bec5');
  paint(FIG.stroke(`M${x + w - 34} ${y}C${x + w - 34} ${up(90)} ${hx - 60} ${up(50)} ${hx - 3} ${hy}`, wire, 3), FIG.stroke(`M${x + w - 18} ${y}C${x + w - 18} ${up(66)} ${hx - 44} ${up(32)} ${hx + 3} ${hy}`, back, 3),
    FIG.fill(FIG.box(x, y, w, h, 7), tone('#39414d', '#4a5563')), FIG.fill(FIG.box(x + 6, base - 8, 18, 8), '#22272e'), FIG.fill(FIG.box(x + w - 24, base - 8, 18, 8), '#22272e'));
  display(x + 12, y + 12, w - 24, 30, `${PK.big(Math.round(r.E))} J`, 18);
  words(`joulemeter · ${state.power[state.tab]} W`, x + w / 2, y + 58, { s: 13, col: '#ffffff', halo: false });
  const m = Math.floor(r.t / 60), s = Math.floor(r.t % 60);
  words(`time: ${m} min ${String(s).padStart(2, '0')} s`, x, y - 14, { a: 'left', s: 14, col: PK.cssVar('--muted') });
}
function balance(cx, base, w, reading) {
  const h = 32 * K;
  paint(FIG.fill(FIG.box(cx - w / 2, base - h, w, h, 5), tone('#8b99a4', '#5d6b76')), FIG.fill(FIG.box(cx - w / 2 + 6, base - h - 5, w - 12, 7, 3), tone('#c3ccd3', '#8a97a1')));
  display(cx - 46, base - h + 5, 92, h - 10, `${reading} g`, 16);
  return base - h - 5;
}
function beaker(cx, floor, w, h, fillTo, water) {
  const L = cx - w / 2, R = cx + w / 2;
  if (fillTo < floor) { ctx.fillStyle = water; ctx.fillRect(L, fillTo, w, floor - fillTo); ctx.strokeStyle = tone('#3c86bd', '#8cc4ee'); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(L, fillTo); ctx.lineTo(R, fillTo); ctx.stroke(); }
  paint(FIG.stroke(`M${L - 6} ${floor - h}L${L} ${floor - h + 6}L${L} ${floor}L${R} ${floor}L${R} ${floor - h}`, tone('#90a4b0', '#a9b8c2'), 3));
}
function heater(x, top, bottom, on) {
  const w = 13 * K;
  if (on) { const g = ctx.createRadialGradient(x, bottom - 24, 4, x, bottom - 24, 46 * K); g.addColorStop(0, 'rgba(255, 120, 40, .5)'); g.addColorStop(1, 'rgba(255, 120, 40, 0)'); ctx.fillStyle = g; ctx.fillRect(x - 60 * K, bottom - 24 - 50 * K, 120 * K, 100 * K); }
  paint(FIG.fill(FIG.box(x - w / 2, top, w, bottom - top, 5), on ? '#ff7043' : tone('#6b7680', '#8a97a1')), FIG.fill(FIG.box(x - w * 0.85, top - 6, w * 1.7, 13, 4), '#2b2f36'));
}

// Lumps of ice packed in a funnel. Each has a place, so the same ones disappear from the top as it melts.
const LUMPS = (() => {
  const out = []; let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let row = 0; row < 7; row++) { const y = row / 7, n = 2 + Math.round(row * 0.95); for (let i = 0; i < n; i++) out.push({ y: y + rnd() * 0.05, x: ((i + 0.5) / n) * 2 - 1, r: 0.8 + rnd() * 0.35, a: rnd() * 2, c: Math.floor(rnd() * 3) }); }
  return out;
})();
function funnel(cx, base, r, heated) {
  const top = base - 210 * K, wide = 62 * K, deep = 78 * K, stem = 6 * K, left = (ICE - (heated ? r.a : r.b)) / ICE, level = Math.sqrt(Math.max(0, left)), metal = tone('#8b99a4', '#71808b'), glass = tone('#90a4b0', '#a9b8c2'), sx = cx + 96 * K;
  // Clamp stand
  paint(FIG.fill(FIG.box(sx - 46 * K, base - 7, 62 * K, 7, 2), metal), FIG.fill(FIG.box(sx - 3, top - 26 * K, 6, base - top + 26 * K, 2), metal), FIG.fill(FIG.box(cx + wide * 0.8, top + 13 * K, sx - cx - wide * 0.8 + 8, 7, 3), metal));
  // Beaker of meltwater on its balance
  const floor = balance(cx, base, 132 * K, g1(heated ? r.a : r.b)), got = heated ? r.a : r.b;
  beaker(cx, floor, 80 * K, 70 * K, floor - (got / 260) * 70 * K, tone('rgba(86, 164, 226, .55)', 'rgba(78, 146, 204, .6)'));
  if (r.on || got > 0) {
    // Drips: quicker in the heated funnel
    const surface = floor - (got / 260) * 70 * K, from = top + deep + 22 * K, beat = heated ? 0.55 : 2.6, u = ((performance.now() / 1000) % beat) / 0.5;
    if (r.on && u < 1) paint(FIG.fill(FIG.circle(cx, from + (surface - from) * u * u, 3.2 * K), tone('#4a9bd4', '#8cc4ee')));
  }
  // Ice, drawn inside the funnel
  ctx.save(); ctx.beginPath(); ctx.moveTo(cx - wide, top - 14 * K); ctx.lineTo(cx + wide, top - 14 * K); ctx.lineTo(cx + wide, top); ctx.lineTo(cx + stem, top + deep); ctx.lineTo(cx - stem, top + deep); ctx.lineTo(cx - wide, top); ctx.closePath(); ctx.clip();
  for (const q of LUMPS) {
    if (q.y > level) continue;
    const y = top + deep - 8 * K - q.y * (deep - 2 * K), half = stem + (wide - stem) * ((top + deep - y) / deep), s = 10.5 * K * q.r, x = cx + q.x * (half - 4 * K);
    paint(lump(x, y, s, q));
  }
  ctx.restore();
  if (heated) heater(cx, top - 38 * K, top + 48 * K, r.on);
  paint(FIG.stroke(FIG.line([cx - wide, top], [cx - stem, top + deep], [cx - stem, top + deep + 20 * K]), glass, 3), FIG.stroke(FIG.line([cx + wide, top], [cx + stem, top + deep], [cx + stem, top + deep + 20 * K]), glass, 3));
  words(heated ? 'heater' : 'control: no heater', cx, base + 17, { s: 14 });
  return [cx, top - 44 * K];
}

function drawMelt(r, base) {
  const ax = Math.max(330, W * 0.42), bx = Math.min(W - 130 * K, ax + Math.max(270, W * 0.27));
  const top = base - 210 * K;
  joulemeter(r, ax, top - 44 * K, base);
  funnel(ax, base, r, true);
  funnel(bx, base, r, false);
  thermometer(ax + 62 * K + 30, top - 34 * K, ax + 20 * K, top + 26 * K, 0, r.on && 'not changing');
}
// z makes it bigger. says is written above it: whether the temperature is changing
function thermometer(x, y, px, py, T, says, z = 1) {
  paint(FIG.stroke(`M${x + 8} ${y + 14}Q${px + 14} ${y - 14} ${px} ${py}`, tone('#5d6b76', '#a9b4bd'), 3), FIG.fill(FIG.circle(px, py, 4), '#c62828'), FIG.fill(FIG.box(x, y, 78 * z, 32 * z, 6), '#2b343b'));
  display(x + 6 * z, y + 6 * z, 66 * z, 20 * z, `${String(Math.round(T) || 0).replace('-', '−')} °C`, 15 * z);
  if (says) words(says, x + 39 * z, y - 13, { s: 15, col: says === 'rising' ? undefined : PK.cssVar('--f4') });
}
// Bubbles rising through boiling water from x, and steam above it
function bubbles(x0, cx, w, level, floor) {
  const now = performance.now() / 1000;
  ctx.save(); ctx.beginPath(); ctx.rect(cx - w / 2 + 2, level, w - 4, floor - level); ctx.clip();
  for (let i = 0; i < 26; i++) { const u = (now * (0.5 + (i % 5) * 0.12) + i * 0.377) % 1, x = x0 + Math.sin(i * 12.99) * w * (0.12 + 0.36 * u) + Math.sin(now * 4 + i) * 3, from = Math.min(20, (floor - level) / 2); paint({ d: FIG.circle(x, floor - from - u * (floor - from - level), 2 + u * 4), fill: tone('#ffffff', '#cfe6f5'), op: 0.75 }); }
  ctx.restore();
  for (let i = 0; i < 9; i++) { const u = (now * 0.32 + i / 9) % 1; paint({ d: FIG.circle(cx + Math.sin(i * 7.3) * w * 0.3 + Math.sin(now + i) * 6, level - 12 - u * (level + 10), 7 + u * 17), fill: tone('#9fb2c0', '#d5e2ea'), op: 0.32 * (1 - u) }); }
}
const lump = (x, y, s, q) => ({ d: FIG.poly(...[0, 1, 2, 3, 4, 5].map((i) => [x + Math.cos(q.a + i * 1.047) * s * (i % 2 ? 0.92 : 1.08), y + Math.sin(q.a + i * 1.047) * s])), fill: tone(['#dff0fb', '#cbe5f6', '#eef8fe'][q.c], ['#9fc4dc', '#86b0cb', '#b4d3e6'][q.c]), stroke: tone('#a5cbe4', '#6592b0'), w: 1.2 });

// Ice in a beaker on an electric heater. at is the fraction melted when each lump has gone
const CUBES = (() => {
  const out = []; let seed = 11; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let row = 0; row < 5; row++) for (let i = 0; i < 6; i++) out.push({ x: ((i + 0.5 + (row % 2 ? 0.2 : -0.2)) / 6) * 2 - 1, y: (row + 0.5) / 5, r: 0.85 + rnd() * 0.3, a: rnd() * 2, c: Math.floor(rnd() * 3), at: 0.12 + 0.88 * rnd() });
  return out;
})();
function drawCurveScene(r, base) {
  const h = heated(r.E), cx = Math.max(400, W * 0.5), w = 150 * K, tall = 150 * K, floor = base - 34 * K, full = 0.72 * tall, plate = tone('#59656f', '#7d8b96');
  // The heater, lit up when it's on
  paint(FIG.fill(FIG.box(cx - 105 * K, base - 27 * K, 210 * K, 27 * K, 6), tone('#39414d', '#4a5563')), FIG.fill(FIG.box(cx - 88 * K, floor, 176 * K, 8 * K, 3), r.on ? '#ff7043' : plate));
  if (r.on) { const g = ctx.createLinearGradient(0, floor, 0, floor - 46 * K); g.addColorStop(0, 'rgba(255, 120, 40, .45)'); g.addColorStop(1, 'rgba(255, 120, 40, 0)'); ctx.fillStyle = g; ctx.fillRect(cx - 88 * K, floor - 46 * K, 176 * K, 46 * K); }
  joulemeter(r, cx - 105 * K, base - 13 * K, base);
  // The water comes up through the ice as it melts, then the ice that's left floats, with most of it under the
  // water. The level stays the same from then on, because floating ice makes room for the water it melts into.
  const thick = 1 - h.melted, rise = 0.66 * Math.min(1, h.melted / 0.22) * (1 - h.gone), under = Math.max(thick, rise + 0.15 * thick) - thick, level = floor - full * rise;
  beaker(cx, floor, w, tall, level, tone('rgba(86, 164, 226, .5)', 'rgba(78, 146, 204, .6)'));
  if (h.i < 2) for (const q of CUBES) {
    const s = 13.5 * K * q.r * Math.min(1, (q.at - h.melted) / 0.12);
    if (s > 1) paint(lump(cx + q.x * (w / 2 - 14 * K), floor - full * (under + thick * q.y), s, q));
  }
  if (r.on && h.i === 3) bubbles(cx, cx, w, level, floor);
  thermometer(cx + w / 2 + 34, floor - tall - 6 * K, cx + 26 * K, floor - 14 * K, h.T, r.on && (h.i % 2 ? 'not changing' : 'rising'), 1.6);
  words(['ice', 'ice and water', 'water', 'boiling water', 'empty beaker'][h.i], cx, base + 17, { s: 14 });
}

function drawBoil(r, base) {
  const cx = Math.max(400, W * 0.5), w = 150 * K, h = 150 * K, now = performance.now() / 1000;
  const floor = balance(cx, base, 210 * K, g1(GLASS + WATER - r.a)), level = floor - ((WATER - r.a) / 560) * h, top = floor - h;
  if (state.insulated) {
    paint(FIG.fill(FIG.box(cx - w / 2 - 17, top + 16, w + 34, h - 16, 7), tone('#f2e6c9', '#8f805c')));
    ctx.strokeStyle = tone('#d8c79c', '#a99a72'); ctx.lineWidth = 2;
    for (let i = 0; i * 15 < h - 30; i++) for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(cx + s * (w / 2 + 9), top + 28 + i * 15, 5, 0, Math.PI * 2); ctx.stroke(); }
    ctx.fillStyle = tone('#f1f6fa', '#1c262f'); ctx.fillRect(cx - w / 2, top, w, h);
  }
  joulemeter(r, cx - 30 * K, top - 32 * K, base);
  beaker(cx, floor, w, h, level, tone('rgba(86, 164, 226, .5)', 'rgba(78, 146, 204, .6)'));
  heater(cx - 30 * K, top - 26 * K, floor - 26 * K, r.on);
  if (r.on) {
    bubbles(cx - 30 * K, cx, w, level, floor);
    if (!state.insulated) { ctx.strokeStyle = PK.cssVar('--f4'); ctx.lineWidth = 3; for (const s of [-1, 1]) for (const q of [0.45, 0.7]) { ctx.beginPath(); for (let i = 0; i <= 34; i++) { const x = cx + s * (w / 2 + 12 + i), y = top + h * q + Math.sin(i * 0.5 - now * 6) * 4; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); } ctx.stroke(); } words('energy to the room', cx + w / 2 + 52, top + h * 0.58, { a: 'left', s: 13, col: PK.cssVar('--f4') }); }
  }
  thermometer(cx + w / 2 + 34, top - 8, cx + 34 * K, level + 30, 100, r.on && 'not changing');
  words('beaker and water', cx, base + 17, { s: 14 });
}

function drawScene() {
  const k = scene.width / W, base = H - 34;
  ctx.setTransform(k, 0, 0, k, 0, 0);
  ctx.fillStyle = tone('#f1f6fa', '#1c262f'); ctx.fillRect(0, 0, W, base);
  ctx.fillStyle = PK.cssVar('--surface-2'); ctx.fillRect(0, base, W, H - base);
  ctx.fillStyle = tone('#b98d62', '#8d6c4d'); ctx.fillRect(0, base, W, 5);
  if (curving()) drawCurveScene(run(), base); else if (melting()) drawMelt(run(), base); else drawBoil(run(), base);
}

// ---------- Results ----------

// The mass each reading says has changed state, in kg
const changed = (r) => (melting() ? r.a - r.b : GLASS + WATER - r.a) / 1000;
const kg = (m) => m.toFixed(4);
function renderResults() {
  if (curving()) { drawGraph(); return; }
  const rows = run().rows, last = [...rows].reverse().find((r) => changed(r) > 0.0005), fmt = (v) => v.toFixed(1), A = (t) => `<b>${PK.ans(t)}</b>`;
  $('table').innerHTML = !rows.length ? `<p class="note">${melting() ? 'Press Heat, then record a reading every minute or two.' : 'Record a reading before you start, then every minute or two.'}</p>`
    : `<table class="results"><thead><tr><th>Energy (J)</th>${melting() ? '<th>With heater (g)</th><th>Control (g)</th><th>Melted by the heater (g)</th>' : '<th>Balance (g)</th><th>Boiled away (g)</th>'}</tr></thead>
      <tbody>${rows.map((r) => `<tr><td>${PK.big(r.E)}</td><td>${fmt(r.a)}</td>${melting() ? `<td>${fmt(r.b)}</td>` : ''}<td>${PK.ans(fmt(changed(r) * 1000))}</td></tr>`).join('')}</tbody></table>`;
  $('table').scrollTop = $('table').scrollHeight;
  $('clear').disabled = !rows.length;
  const real = melting() ? L_FUSION : L_VAPOUR, name = melting() ? 'fusion' : 'vaporisation';
  if (!last) { $('working').innerHTML = `<p>Record a reading once some ${melting() ? 'ice has melted' : 'water has boiled away'}.</p>`; } else {
    const m = changed(last), L = last.E / m, off = Math.round(((L - real) / real) * 100);
    const verdict = Math.abs(off) < 3 ? 'Yours is close.' : m < 0.005 ? 'The mass is still too small to measure well, so keep heating.' : melting() || off < 0 ? `Yours is ${Math.abs(off)}% too ${off > 0 ? 'high' : 'low'}.` : `Yours is ${off}% too high, because some of the energy heated the room instead of boiling the water.`;
    $('working').innerHTML = `<p>Using your last reading:</p>
      <p>${melting() ? `Mass melted by the heater = ${fmt(last.a)} − ${fmt(last.b)}` : `Mass boiled away = ${fmt(GLASS + WATER)} − ${fmt(last.a)}`} = ${PK.ans(`${fmt(m * 1000)} g`)} = ${PK.ans(`${kg(m)} kg`)}</p>
      <p>E = m L, so L = E ÷ m = ${PK.big(last.E)} ÷ ${PK.ans(kg(m))} = ${A(`${PK.big(Number(L.toPrecision(3)))} J/kg`)}</p>
      <p class="note hide-when-no-answers" style="margin:0">Accepted value for the specific latent heat of ${name} of water: ${PK.big(real)} J/kg. ${verdict}</p>`;
  }
  drawGraph();
}

function ready(rows) {
  const ms = [...new Set(rows.map((r) => Math.round(changed(r) * 1e4)))].sort((a, b) => a - b), spread = ms[ms.length - 1] - ms[0];
  if (ms.length < 5) return `Record at least 5 readings for the line of best fit${ms.length ? ` (${ms.length} so far)` : ''}.`;
  if (spread < 100 || ms.some((m, i) => i && m - ms[i - 1] > spread / 2)) return 'Spread your readings out more for the line of best fit.';
  return '';
}
const nice = (most, n) => { const big = 10 ** Math.floor(Math.log10(most / n)); return [1, 2, 5, 10].map((v) => v * big).find((v) => most / v <= n + 0.01); };
function drawGraph() {
  const cv = $('graph'), g = cv.getContext('2d'), k = cv.width / GW;
  if (!cv.width) return;
  g.setTransform(k, 0, 0, k, 0, 0);
  if (curving()) { drawHeating(g); return; }
  const font = PK.cssVar('--font-body') || 'sans-serif', muted = PK.cssVar('--muted'), text = PK.cssVar('--text'), rows = run().rows;
  g.fillStyle = PK.cssVar('--surface'); g.fillRect(0, 0, GW, GH);
  const L = 72, R = 18, T = 10, B = 40, pw = GW - L - R, ph = GH - T - B;
  const mMost = Math.max(0.04, ...rows.map(changed)), eMost = Math.max(melting() ? 14000 : 90000, ...rows.map((r) => r.E));
  const mStep = nice(mMost, 6), eStep = nice(eMost, 5), mMax = Math.ceil((mMost * 1.2) / mStep) * mStep, eMax = Math.ceil(eMost / eStep + 0.02) * eStep;
  const X = (m) => L + (m / mMax) * pw, Y = (e) => T + ph - (e / eMax) * ph;
  g.font = `600 13px ${font}`; g.lineWidth = 1; g.strokeStyle = PK.cssVar('--grid'); g.fillStyle = muted; g.textAlign = 'center'; g.textBaseline = 'top';
  for (let m = 0; m <= mMax + 1e-9; m += mStep) { g.beginPath(); g.moveTo(X(m), T); g.lineTo(X(m), T + ph); g.stroke(); g.fillText(m ? m.toFixed(mStep < 0.01 ? 3 : 2) : '0', X(m), T + ph + 5); }
  g.textAlign = 'right'; g.textBaseline = 'middle';
  for (let e = 0; e <= eMax + 1; e += eStep) { g.beginPath(); g.moveTo(L, Y(e)); g.lineTo(L + pw, Y(e)); g.stroke(); g.fillText(PK.big(e), L - 6, Y(e)); }
  g.strokeStyle = text; g.lineWidth = 1.5; g.beginPath(); g.moveTo(L, T); g.lineTo(L, T + ph); g.lineTo(L + pw, T + ph); g.stroke();
  g.fillStyle = text; g.font = `700 13px ${font}`; g.textAlign = 'center'; g.textBaseline = 'bottom'; g.fillText(melting() ? 'mass melted by the heater / kg' : 'mass boiled away / kg', L + pw / 2, GH - 3);
  g.save(); g.translate(13, T + ph / 2); g.rotate(-Math.PI / 2); g.textBaseline = 'middle'; g.fillText('energy / J', 0, 0); g.restore();
  const wait = ready(rows);
  let slope = 0;
  if (!wait) {
    slope = rows.reduce((s, r) => s + changed(r) * r.E, 0) / rows.reduce((s, r) => s + changed(r) ** 2, 0);
    if (PK.answersShown()) { const end = Math.max(...rows.map(changed)); g.strokeStyle = PK.cssVar('--accent'); g.lineWidth = 2.5; g.beginPath(); g.moveTo(X(0), Y(0)); g.lineTo(X(end), Y(slope * end)); g.stroke(); }
  }
  g.strokeStyle = PK.cssVar('--answer') || PK.cssVar('--accent'); g.lineWidth = 2.5;
  for (const r of rows) { const x = X(changed(r)), y = Y(r.E); g.beginPath(); g.moveTo(x - 5, y - 5); g.lineTo(x + 5, y + 5); g.moveTo(x - 5, y + 5); g.lineTo(x + 5, y - 5); g.stroke(); }
  $('trend').innerHTML = wait || `E = m L, so the gradient is the specific latent heat: ${PK.ans(`${PK.big(Number(slope.toPrecision(3)))} J/kg`)}.`;
}

// Temperature against energy supplied, drawn as far as the heating has got
function drawHeating(g) {
  const font = PK.cssVar('--font-body') || 'sans-serif', muted = PK.cssVar('--muted'), text = PK.cssVar('--text'), slope = PK.cssVar('--accent'), flat = PK.cssVar('--f4'), E = state.curve.E, now = heated(E), show = PK.answersShown();
  g.fillStyle = PK.cssVar('--surface'); g.fillRect(0, 0, GW, GH);
  const L = 52, R = 18, T = 10, B = 40, pw = GW - L - R, ph = GH - T - B, eMax = 320000, eStep = GW > 520 ? 50000 : 100000;
  const X = (e) => L + (e / eMax) * pw, Y = (t) => T + ph - ((t + 20) / 140) * ph;
  // A tinted band behind each change of state
  for (const i of [1, 3]) if (E > PART[i]) { g.globalAlpha = 0.14; g.fillStyle = flat; g.fillRect(X(PART[i]), T, X(Math.min(E, PART[i + 1])) - X(PART[i]), ph); g.globalAlpha = 1; }
  g.font = `600 13px ${font}`; g.lineWidth = 1; g.strokeStyle = PK.cssVar('--grid'); g.fillStyle = muted; g.textAlign = 'center'; g.textBaseline = 'top';
  for (let e = 0; e <= eMax; e += eStep) { g.beginPath(); g.moveTo(X(e), T); g.lineTo(X(e), T + ph); g.stroke(); g.fillText(PK.big(e), X(e), T + ph + 5); }
  g.textAlign = 'right'; g.textBaseline = 'middle';
  for (let t = -20; t <= 120; t += 20) { g.beginPath(); g.moveTo(L, Y(t)); g.lineTo(L + pw, Y(t)); g.stroke(); g.fillText(String(t).replace('-', '−'), L - 6, Y(t)); }
  g.strokeStyle = text; g.lineWidth = 1.5; g.beginPath(); g.moveTo(L, T); g.lineTo(L, T + ph); g.lineTo(L + pw, T + ph); g.stroke();
  g.fillStyle = text; g.font = `700 13px ${font}`; g.textAlign = 'center'; g.textBaseline = 'bottom'; g.fillText('energy supplied / J', L + pw / 2, GH - 3);
  g.save(); g.translate(13, T + ph / 2); g.rotate(-Math.PI / 2); g.textBaseline = 'middle'; g.fillText('temperature / °C', 0, 0); g.restore();
  // The line, thicker and a different colour where it's flat
  g.lineCap = 'round';
  for (let i = 0; i < 4 && E > PART[i]; i++) { const e = Math.min(E, PART[i + 1]); g.strokeStyle = i % 2 ? flat : slope; g.lineWidth = i % 2 ? 4 : 3; g.beginPath(); g.moveTo(X(PART[i]), Y(heated(PART[i]).T)); g.lineTo(X(e), Y(i === 2 && e === PART[3] ? 100 : heated(e).T)); g.stroke(); }
  g.lineCap = 'butt'; g.fillStyle = now.i % 2 || now.i === 4 ? flat : slope; g.beginPath(); g.arc(X(E), Y(now.T), 5, 0, Math.PI * 2); g.fill();
  const label = (t, e, temp, col) => { g.font = `700 13px ${font}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.lineWidth = 4; g.lineJoin = 'round'; g.strokeStyle = PK.cssVar('--surface'); g.strokeText(t, X(e) + 6, Y(temp)); g.fillStyle = col; g.fillText(t, X(e) + 6, Y(temp)); };
  if (now.i > 0) label(show ? 'Melting: stays at 0 °C' : 'Melting', PART[1], -10, flat);
  if (now.i > 1) label('Water warming up', PART[2] + 21000, 44, slope);
  if (now.i > 2) label(show ? 'Boiling: stays at 100 °C' : 'Boiling', PART[3], 111, flat);
}
let shown = '';
function renderHeating() {
  const i = heated(state.curve.E).i, J = (n) => PK.big(PART[n]);
  const work = (what, n, L) => `<p>${what}: energy = ${J(n + 1)} − ${J(n)} = ${PK.ans(`${PK.big(PART[n + 1] - PART[n])} J`)}<br>L = E ÷ m = ${PK.ans(PK.big(PART[n + 1] - PART[n]))} ÷ ${MASS.toFixed(1)} = <b>${PK.ans(`${PK.big(L)} J/kg`)}</b></p>`;
  const html = `<p>The beaker holds ${MASS.toFixed(1)} kg of ice. Each flat part of the graph shows the energy that changes its state.</p>${i > 1 ? work('Melting', 1, L_FUSION) : ''}${i > 3 ? work('Boiling', 3, L_VAPOUR) : ''}`;
  if (html !== shown) { shown = html; $('working').innerHTML = html; $('trend').innerHTML = i ? PK.ans('The graph is flat during a change of state: energy is still being supplied, but the temperature stays the same.') : 'Press Heat and watch the temperature.'; }
}
const HEATING = [
  'The ice is warming up. The energy makes the particles vibrate more, so their <b>kinetic energy</b> and the temperature go up.',
  'The ice is melting. Energy is still being supplied, but the temperature <b>stays at 0 °C</b>. The energy breaks bonds between the particles, so their <b>potential energy</b> goes up, not their kinetic energy.',
  'All the ice has melted, so the temperature rises again. The energy makes the particles move faster: their <b>kinetic energy</b> goes up.',
  'The water is boiling. Energy is still being supplied, but the temperature <b>stays at 100 °C</b>. The energy separates the particles completely, so their <b>potential energy</b> goes up, not their kinetic energy.',
  'All the water has boiled away, so the heater has switched off. Press Start again for more ice.',
];

function renderInfo() {
  const r = run();
  if (curving()) {
    const h = heated(r.E), s = r.on || h.i === 4 ? HEATING[h.i] : r.t ? 'The heater is off. Switch it back on to carry on heating.' : 'The ice is at −20 °C, straight from the freezer. Heat it until it has all boiled away.';
    if ($('info').dataset.s !== s) { $('info').dataset.s = s; $('info').innerHTML = s; }
    renderHeating();
    return;
  }
  const s = used(r) ? (melting() ? 'There isn’t enough ice left to cover the heater. Press Start again for more ice.' : 'The water is getting too low to cover the heater. Press Start again for more water.')
    : melting() ? (r.on ? 'The temperature stays at 0 °C while the ice melts. The energy breaks bonds between the particles, so their <b>potential energy</b> goes up, not their kinetic energy.' : r.t ? 'The heater is off and the clock has stopped. Record a reading, or switch it back on.' : 'Both funnels hold ice at 0 °C. The warm room melts a little in each, so the control shows how much to take away.')
      : r.on ? 'The temperature stays at 100 °C while the water boils. The energy separates the particles completely, so the water leaves as a gas and the balance reading falls.' : r.t ? 'The heater is off and the clock has stopped. Record a reading, or switch it back on.' : 'The water is already at 100 °C, so all the energy from now on goes into boiling it.';
  if ($('info').dataset.s !== s) { $('info').dataset.s = s; $('info').innerHTML = s; }
}
function renderButtons() {
  const r = run(), out = used(r);
  $('heat').textContent = r.on ? '■ Stop' : '🔥 Heat';
  $('heat').disabled = out;
}

// ---------- Controls ----------

const HASH = { curve: '', melt: '#melt', boil: '#boil' };
function showTab(t) {
  for (const k of Object.keys(HASH)) state[k].on = false;
  state.tab = t;
  document.querySelectorAll('#tabs .chip').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.t === t)));
  document.querySelectorAll('.tool-page [data-for]').forEach((el) => { el.hidden = !el.dataset.for.split(' ').includes(t); });
  // On the heating graph, what's happening goes beside the graph, where the results are on the other tabs
  $('info').parentElement.classList.toggle('side1', t === 'curve');
  $('how-title').textContent = t === 'curve' ? 'Reading the graph' : 'Method';
  shown = '';
  if (location.hash !== '#practice') history.replaceState(null, '', HASH[t] || location.pathname + location.search);
  sizeAll(); renderButtons(); renderResults();
  window.dispatchEvent(new Event('resize'));
}
$('tabs').addEventListener('click', (e) => { const b = e.target.closest('[data-t]'); if (b) showTab(b.dataset.t); });
$('heat').addEventListener('click', () => { const r = run(); r.on = !r.on; renderButtons(); });
$('again').addEventListener('click', () => { Object.assign(run(), { ...fresh(), rows: run().rows }); renderButtons(); if (curving()) drawGraph(); });
PK.chips('rate', (v) => { state.rate = v; });
$('pcurve').addEventListener('input', () => { state.power.curve = PK.num('pcurve'); });
$('pmelt').addEventListener('input', () => { state.power.melt = PK.num('pmelt'); });
$('pboil').addEventListener('input', () => { state.power.boil = PK.num('pboil'); });
$('insulate').addEventListener('change', (e) => { state.insulated = e.target.checked; });
$('record').addEventListener('click', () => {
  const r = run();
  r.rows.push(melting() ? { E: Math.round(r.E), a: Number(g1(r.a)), b: Number(g1(r.b)) } : { E: Math.round(r.E), a: Number(g1(GLASS + WATER - r.a)) });
  renderResults();
});
$('clear').addEventListener('click', () => { run().rows = []; renderResults(); });

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000) * state.rate;
  last = now;
  step(dt);
  if (scene.clientWidth) { drawScene(); if (curving() && run().on) drawGraph(); }
  renderInfo();
  requestAnimationFrame(frame);
}

window.addEventListener('resize', sizeAll);
window.addEventListener('pk-answers', () => { shown = ''; renderResults(); });
window.addEventListener('pk-theme', drawGraph);

// Share: how far each experiment has got, and its results
const pack = (r) => ({ t: Math.round(r.t), E: Math.round(r.E), a: Number(r.a.toFixed(2)), b: Number(r.b.toFixed(2)), rows: r.rows });
PK.shareState = {
  get: () => ({ c: pack(state.curve), m: pack(state.melt), b: pack(state.boil) }),
  set: (o) => {
    for (const [key, name] of [['c', 'curve'], ['m', 'melt'], ['b', 'boil']]) if (o[key] && Array.isArray(o[key].rows)) {
      const n = (q, k) => Number(q[k]) || 0;
      Object.assign(state[name], { on: false, t: n(o[key], 't'), E: n(o[key], 'E'), a: n(o[key], 'a'), b: n(o[key], 'b'), rows: o[key].rows.map((r) => ({ E: n(r, 'E'), a: n(r, 'a'), b: n(r, 'b') })) });
    }
    renderButtons(); renderResults();
  },
};

showTab({ '#melt': 'melt', '#boil': 'boil' }[PK.initialHash] || 'curve');
requestAnimationFrame(frame);
