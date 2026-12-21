// Mains electricity, in three tabs.
// A.c. and d.c.: a battery circuit and a mains circuit, one above the other, with their electrons and
//   a live graph of each p.d. Time can be paused, or dragged along the graphs.
// Wire a plug: drag each wire to its terminal.
// Earth wire & fuse: a cut-open plug, cable and appliance, with the electrons in each wire, a fuse
//   that melts and a person who can touch the metal case.

PK.header({
  title: 'Mains electricity',
  answers: true,
  spec: [
    { code: '4.2.3.1', text: 'Direct and alternating potential difference; UK mains is a.c. at 50 Hz and about 230 V' },
    { code: '4.2.3.2', text: 'Mains electricity: live (brown), neutral (blue) and earth (green and yellow) wires; why the live wire is dangerous; the earth wire as a safety wire' },
    { code: '4.2.4.1', text: 'Power: P = V I' },
    { code: 'KS3', text: 'Domestic electricity: comparing the power ratings of appliances in watts and kilowatts' },
  ],
});

const $ = (id) => document.getElementById(id);
const font = () => PK.cssVar('--font-body') || 'sans-serif';
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

const TABS = ['acdc', 'plug', 'safe'];
const APPLIANCES = {
  kettle: { name: 'Kettle (2.3 kW)', P: 2300 },
  toaster: { name: 'Toaster (900 W)', P: 900 },
  cooker: { name: 'Slow cooker (200 W)', P: 200 },
  heater: { name: 'Fan heater (2.8 kW)', P: 2800 },
};
const state = {
  tab: 'acdc',
  T: 0, playing: true,                                             // the time in the a.c. and d.c. circuits, in ms
  wires: { L: null, N: null, E: null }, last: null,               // the plug: which wire is in each terminal, and the last one filled
  earth: true, touch: false, fuse: 13, appliance: 'kettle', on: false, fault: false,
  melt: 0, blown: null,                                            // melt: how close the fuse wire is to melting, from 0 to 1
};

// ---------- Drawing shared by the three tabs ----------

const BENCH = '#e8eef5', INK = '#1c2430', BLUE = '#1e4fc0', ORANGE = '#f57c00', COPPER = '#fbe9d7';   // the same in every theme
const COL = { live: '#8d5524', neutral: '#3d8fe0', earth: '#43a047', stripe: '#fdd835', red: '#d0392b', black: '#23272e' };

function text(c, s, x, y, o = {}) {
  c.font = `${o.w || 700} ${o.s || 15}px ${font()}`; c.textAlign = o.a || 'center'; c.textBaseline = 'middle';
  c.fillStyle = o.col || INK; c.fillText(s, x, y);
}
function trail(c, pts) { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); }
// A wire cut open along its length: coloured insulation with the copper inside, so the electrons show
function tube(c, pts, col, stripe) {
  c.save(); c.lineJoin = 'round'; c.lineCap = 'butt';
  c.strokeStyle = col; c.lineWidth = 24; trail(c, pts); c.stroke();
  if (stripe) { c.strokeStyle = stripe; c.setLineDash([12, 12]); trail(c, pts); c.stroke(); c.setLineDash([]); }
  c.strokeStyle = COPPER; c.lineWidth = 16; trail(c, pts); c.stroke();
  c.restore();
}
function electron(c, x, y, r, col = BLUE) {
  c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#fff'; c.lineWidth = Math.max(1.2, r * 0.27); c.beginPath(); c.moveTo(x - r * 0.5, y); c.lineTo(x + r * 0.5, y); c.stroke();
}
const lengthOf = (pts) => pts.slice(1).reduce((t, p, i) => t + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
function pointOn(pts, d) {
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i], seg = Math.hypot(bx - ax, by - ay);
    if (d <= seg || i === pts.length - 1) { const f = seg ? d / seg : 0; return [ax + (bx - ax) * f, ay + (by - ay) * f]; }
    d -= seg;
  }
  return pts[0];
}
function pointer(c, x, y, len, col) {   // an arrow centred on x, pointing right for a positive length
  const n = Math.abs(len), s = Math.sign(len);
  if (n < 5) return;
  const h = Math.min(11, n * 0.6);
  c.strokeStyle = c.fillStyle = col; c.lineWidth = 5; c.lineCap = 'butt';
  c.beginPath(); c.moveTo(x - (s * n) / 2, y); c.lineTo(x + s * (n / 2 - h), y); c.stroke();
  c.beginPath(); c.moveTo(x + (s * n) / 2, y); c.lineTo(x + s * (n / 2 - h), y - 8); c.lineTo(x + s * (n / 2 - h), y + 8); c.closePath(); c.fill();
}
function glow(c, x, y, r, rgb, a) {
  const g = c.createRadialGradient(x, y, 3, x, y, r);
  g.addColorStop(0, `rgba(${rgb}, ${a})`); g.addColorStop(1, `rgba(${rgb}, 0)`);
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
}
function box(c, x, y, w, h, r, fill, edge, lw = 2) {
  c.beginPath(); c.roundRect(x, y, w, h, r);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (edge) { c.strokeStyle = edge; c.lineWidth = lw; c.stroke(); }
}

// ---------- A.c. and d.c. ----------

const acv = $('acdc'), ac = acv.getContext('2d');
const W = 800, AH = 524, ROW = 250;
const PEAK = 325, CYCLE = 20, SPAN = 40, SLOWER = 250;   // V, ms, ms shown on the graphs, and how much slower than real time
const GX = 560, PX_MS = 5.6;                             // the graphs: left edge, and pixels per ms
const SWING = 34, DRIFT = 11;                            // how far the mains electrons swing (px), and how fast the battery's drift (px per ms)
const mainsV = (t) => PEAK * Math.sin((2 * Math.PI * t) / CYCLE);
// The loop the electrons follow: out along the top wire, through the lamp's filament, back along the bottom wire and through the supply
const loop = (y0) => [[122, y0 + 134], [430, y0 + 134], [430, y0 + 64], [454, y0 + 64], [454, y0 + 200], [122, y0 + 200], [107, y0 + 200], [107, y0 + 134], [122, y0 + 134]];
const LOOP_LEN = lengthOf(loop(0)), N_EL = 32, GAP = LOOP_LEN / N_EL, FOLLOW = 4;   // FOLLOW: the orange electron

function sign(x, y, v) {   // + or − at a terminal; v from −1 to 1
  const s = Math.abs(v) < 0.06 ? 0 : Math.sign(v);
  ac.fillStyle = s > 0 ? COL.red : s < 0 ? '#2456b8' : '#7b8494';
  ac.globalAlpha = s ? 0.35 + 0.65 * Math.abs(v) : 1;
  ac.beginPath(); ac.arc(x, y, 13, 0, Math.PI * 2); ac.fill(); ac.globalAlpha = 1;
  if (s) { ac.fillStyle = '#fff'; ac.fillRect(x - 7, y - 1.5, 14, 3); if (s > 0) ac.fillRect(x - 1.5, y - 7, 3, 14); } else text(ac, '0', x, y + 0.5, { s: 16, w: 800, col: '#fff' });
}
function lampAt(y0, b) {
  const x = 442, y = y0 + 68;
  glow(ac, x, y, 78, '255, 206, 74', 0.75 * b);
  box(ac, 408, y0 + 114, 68, 106, 7, '#cfd6df', '#7c8796');
  box(ac, 424, y0 + 98, 36, 18, 3, '#b9a46a');
  ac.fillStyle = `rgba(255, 240, 170, ${0.35 + 0.5 * b})`; ac.beginPath(); ac.arc(x, y, 37, 0, Math.PI * 2); ac.fill();
  ac.strokeStyle = '#7c8796'; ac.lineWidth = 1.8; ac.stroke();
  // The wires inside the lamp, up to the filament
  ac.strokeStyle = '#a7683a'; ac.lineWidth = 2.5; ac.lineJoin = 'round';
  trail(ac, [[408, y0 + 134], [430, y0 + 134], [430, y0 + 66]]); ac.stroke();
  trail(ac, [[454, y0 + 66], [454, y0 + 200], [408, y0 + 200]]); ac.stroke();
  ac.strokeStyle = '#ff7a00'; ac.lineWidth = 3;
  trail(ac, [[430, y0 + 66], [433, y0 + 58], [437, y0 + 68], [442, y0 + 58], [447, y0 + 68], [451, y0 + 58], [454, y0 + 66]]); ac.stroke();
}
function circuitRow(y0, kind) {
  const mains = kind === 'ac', yT = y0 + 134, yB = y0 + 200, t = state.T;
  const v = mains ? mainsV(t) / PEAK : 1;
  text(ac, mains ? 'Mains: alternating current (a.c.)' : 'Battery: direct current (d.c.)', 16, y0 + 24, { s: 19, w: 800, a: 'left' });
  const words = !PK.answersShown() ? ['Watch the orange electron.', 'What do you notice?']
    : mains ? ['The electrons move back and forth.', 'They don’t go round the circuit.'] : ['The electrons flow one way,', 'all the way round the circuit.'];
  words.forEach((s, i) => text(ac, s, 16, y0 + 50 + i * 19, { s: 15, w: 600, a: 'left' }));

  tube(ac, [[120, yT], [409, yT]], mains ? COL.live : COL.red);
  tube(ac, [[120, yB], [409, yB]], mains ? COL.neutral : COL.black);
  if (mains) {
    text(ac, 'Live wire', 134, yT + 22, { s: 13, a: 'left' });
    text(ac, 'Neutral wire', 134, yB - 21, { s: 13, a: 'left' });
  }
  lampAt(y0, mains ? 0.85 + 0.15 * v * v : 1);
  if (!mains) {   // the battery goes under the electrons, so they can be followed through it
    box(ac, 14, y0 + 100, 112, 134, 8, '#4a5260');
    ac.fillStyle = '#d6a92e'; ac.fillRect(26, y0 + 112, 58, 78); ac.fillStyle = '#1b1e24'; ac.fillRect(26, y0 + 156, 58, 34);
    text(ac, '12 V', 55, y0 + 134, { s: 17, w: 800 }); text(ac, 'battery', 55, y0 + 212, { s: 14, col: '#fff' });
  }

  // The electrons. They're negative, so they're pulled towards a positive terminal.
  const shift = mains ? SWING * Math.cos((2 * Math.PI * t) / CYCLE) : -DRIFT * t, path = loop(y0);
  if (mains) {   // where the orange electron started from, and how far it swings
    const x0 = 122 + FOLLOW * GAP;
    ac.strokeStyle = '#b85c00'; ac.lineWidth = 2;
    ac.beginPath(); ac.moveTo(x0 - SWING, yT - 24); ac.lineTo(x0 + SWING, yT - 24);
    for (const s of [-1, 1]) { ac.moveTo(x0 + s * SWING, yT - 29); ac.lineTo(x0 + s * SWING, yT - 19); }
    ac.stroke();
    ac.setLineDash([3, 3]); ac.lineWidth = 1.5; ac.beginPath(); ac.moveTo(x0, yT - 30); ac.lineTo(x0, yT + 8); ac.stroke(); ac.setLineDash([]);
  }
  for (let k = 0; k < N_EL; k++) {
    const d = (((k * GAP + shift) % LOOP_LEN) + LOOP_LEN) % LOOP_LEN, [x, y] = pointOn(path, d);
    electron(ac, x, y, x > 409 ? 5 : 7, k === FOLLOW ? ORANGE : BLUE);
  }
  pointer(ac, 345, yT - 24, -58 * v, BLUE);
  pointer(ac, 345, yB + 24, 58 * v, BLUE);

  if (mains) {   // the socket covers the electrons behind it
    box(ac, 14, y0 + 100, 112, 134, 8, '#fdfdfb', '#8b94a1');
    ac.fillStyle = '#3a414c'; ac.fillRect(43, yT - 2, 10, 20); ac.fillRect(26, yT + 34, 16, 9); ac.fillRect(54, yT + 34, 16, 9);
    text(ac, '230 V', 48, yB + 1, { s: 15, w: 800 }); text(ac, '50 Hz', 48, yB + 19, { s: 14 });
  }
  sign(107, yT, v); sign(107, yB, mains ? 0 : -1);
  pdGraph(y0, mains);
}
function pdGraph(y0, mains) {
  const top = y0 + 50, bot = y0 + 206, mid = (top + bot) / 2, w = SPAN * PX_MS, H1 = 56;   // H1: the height of the biggest p.d.
  const X = (t) => GX + t * PX_MS, Y = (t) => mid - H1 * (mains ? mainsV(t) / PEAK : 1), now = state.T - Math.floor(state.T / SPAN) * SPAN;
  ac.fillStyle = '#fff'; ac.fillRect(GX, top, w, bot - top);
  ac.strokeStyle = '#d5dde7'; ac.lineWidth = 1;
  for (let t = 0; t <= SPAN; t += 10) { ac.beginPath(); ac.moveTo(X(t), top); ac.lineTo(X(t), bot); ac.stroke(); text(ac, t, X(t), bot + 13, { s: 13, w: 600 }); }
  for (const s of mains ? [1, -1] : [1]) { ac.beginPath(); ac.moveTo(GX, mid - s * H1); ac.lineTo(GX + w, mid - s * H1); ac.stroke(); }
  ac.strokeStyle = INK; ac.lineWidth = 1.6; trail(ac, [[GX, top], [GX, bot]]); ac.stroke(); trail(ac, [[GX, mid], [GX + w, mid]]); ac.stroke();
  text(ac, 'P.d. of the supply (V)', GX - 44, y0 + 30, { s: 14, a: 'left' });
  text(ac, 'Time (ms)', GX + w / 2, bot + 31, { s: 14 });
  text(ac, '0', GX - 8, mid, { s: 13, a: 'right', w: 600 });
  text(ac, mains ? '+325' : '+12', GX - 8, mid - H1, { s: 13, a: 'right', w: 600 });
  if (mains) text(ac, '−325', GX - 8, mid + H1, { s: 13, a: 'right', w: 600 });
  const curve = (to) => { ac.beginPath(); for (let t = 0; t <= to + 1e-9; t += 0.25) (t ? ac.lineTo(X(t), Y(t)) : ac.moveTo(X(t), Y(t))); ac.lineTo(X(to), Y(to)); ac.stroke(); };
  ac.lineJoin = 'round'; ac.lineWidth = 3;
  ac.strokeStyle = 'rgba(208, 57, 43, 0.28)'; curve(SPAN);
  ac.strokeStyle = COL.red; curve(now);
  if (mains) {   // one whole cycle, from peak to peak
    ac.strokeStyle = INK; ac.lineWidth = 1.5; const y = mid - H1 - 10;
    trail(ac, [[X(5), y - 5], [X(5), y + 5]]); ac.stroke(); trail(ac, [[X(25), y - 5], [X(25), y + 5]]); ac.stroke(); trail(ac, [[X(5), y], [X(25), y]]); ac.stroke();
    box(ac, X(15) - 54, y - 9, 108, 18, 4, '#fff'); text(ac, `1 cycle: ${PK.ansText('20 ms')}`, X(15), y, { s: 13 });
  }
  ac.fillStyle = COL.red; ac.beginPath(); ac.arc(X(now), Y(now), 6.5, 0, Math.PI * 2); ac.fill();
  ac.strokeStyle = '#fff'; ac.lineWidth = 2; ac.stroke();
}
function drawAcdc() {
  ac.setTransform(acv.width / W, 0, 0, acv.width / W, 0, 0);
  ac.fillStyle = BENCH; ac.fillRect(0, 0, W, AH);
  circuitRow(0, 'dc');
  ac.strokeStyle = '#c3ccd8'; ac.lineWidth = 1.5; trail(ac, [[0, ROW], [GX - 50, ROW]]); ac.stroke();
  circuitRow(ROW, 'ac');
  // The time line, across both graphs, with its handle
  const now = state.T - Math.floor(state.T / SPAN) * SPAN, x = GX + now * PX_MS;
  ac.strokeStyle = INK; ac.lineWidth = 1.5; ac.setLineDash([5, 4]);
  trail(ac, [[x, 50], [x, 206]]); ac.stroke(); trail(ac, [[x, ROW + 74], [x, ROW + 206]]); ac.stroke(); ac.setLineDash([]);
  const hx = clamp(x, GX + 24, GX + SPAN * PX_MS - 24);
  box(ac, hx - 34, AH - 27, 68, 25, 12, INK); text(ac, state.playing ? '⇔ drag' : `${now.toFixed(1)} ms`, hx, AH - 14, { s: 14, col: '#fff' });
  // The key
  electron(ac, 24, AH - 14, 7); text(ac, 'Electrons (not to scale)', 37, AH - 13.5, { s: 14, a: 'left', w: 600 });
  electron(ac, 222, AH - 14, 7, ORANGE); text(ac, 'One electron to follow', 235, AH - 13.5, { s: 14, a: 'left', w: 600 });
}
$('versus').innerHTML = [
  ['Current', 'direct (d.c.)', 'alternating (a.c.)'],
  ['P.d.', '12 V here, always in the same direction', 'about 230 V, and it keeps changing direction'],
  ['Electrons', 'flow one way round the circuit', 'move back and forth'],
  ['Frequency', 'none: it doesn’t alternate', '50 Hz'],
].map(([h, d, a]) => `<tr><th>${h}</th><td>${PK.ans(d)}</td><td>${PK.ans(a)}</td></tr>`).join('');
$('freq').innerHTML = `time for one cycle = ${PK.ans('20 ms = 0.02 s')}<br>frequency = 1 ÷ time for one cycle = 1 ÷ ${PK.ans('0.02')} = <b>${PK.ans('50 Hz')}</b>`;
function setPlaying(on) { state.playing = on; $('play').textContent = on ? '⏸ Pause' : '▶ Play'; }
function setTime(x) { state.T = Math.floor(state.T / SPAN) * SPAN + clamp((x - GX) / PX_MS, 0, SPAN - 0.01); }
$('play').addEventListener('click', () => setPlaying(!state.playing));
PK.dragOn(acv, W, AH, {
  hit: (p) => (p.x > GX - 14 && p.x < GX + SPAN * PX_MS + 14 && p.y > 44 ? { x: p.x } : null),
  move: (h, p) => { setPlaying(false); setTime(p.x); },
  tap: (h) => { setPlaying(false); setTime(h.x); },
});
function acdcStatus() {
  if (state.playing) return 'Follow the orange electron in each circuit. Pause, or drag the time line along the graphs, to look at one instant. Time is slowed down 250 times.';
  const now = state.T - Math.floor(state.T / SPAN) * SPAN, v = mainsV(now), n = Math.round(Math.abs(v));
  const at = `<b>At ${now.toFixed(1)} ms</b>, `;
  const rest = ' In the battery circuit nothing has changed: the p.d. is still 12 V, and the electrons still flow the same way.';
  if (n < 20) return `${at}the mains p.d. is about zero. The electrons in the mains circuit are at the end of their swing: they’ve stopped for an instant, and are about to go back.${rest}`;
  return `${at}the live wire is at ${PK.ans(`${v > 0 ? '+' : '−'}${n} V`)}. Electrons are negative, so the live wire is ${v > 0 ? 'pulling them towards the supply' : 'pushing them away from the supply'}${n > 300 ? ', and they’re moving at their fastest' : ''}.${rest}`;
}

// ---------- Wire a plug ----------

const plugCv = $('plug'), pc = plugCv.getContext('2d');
const PH = 470;
const CORRECT = { L: 'brown', N: 'blue', E: 'gy' };
const TERM = {   // x, y: where the end of the wire goes
  E: { x: 400, y: 134, name: 'Earth' }, N: { x: 288, y: 276, name: 'Neutral' }, L: { x: 512, y: 306, name: 'Live' },
};
const FLEX = {   // gx: where each wire leaves the cable grip; x, y: where its end lies when it's loose
  brown: { gx: 382, x: 350, y: 272, col: COL.live, name: 'brown' },
  blue: { gx: 400, x: 402, y: 226, col: COL.neutral, name: 'blue' },
  gy: { gx: 418, x: 448, y: 284, col: COL.earth, stripe: COL.stripe, name: 'green and yellow' },
};
let heldWire = null;   // { id, x, y } while a wire is being dragged
const termOf = (id) => Object.keys(state.wires).find((k) => state.wires[k] === id);
function wireEnd(id) {
  if (heldWire && heldWire.id === id) return heldWire;
  const k = termOf(id);
  return k ? TERM[k] : FLEX[id];
}
function drawFlex(id) {
  const f = FLEX[id], e = wireEnd(id), y0 = 368, yE = e.y + 16;
  const bend = Math.max(36, (y0 - yE) * 0.55), curve = () => { pc.beginPath(); pc.moveTo(f.gx, y0); pc.bezierCurveTo(f.gx, y0 - bend, e.x, yE + bend, e.x, yE); };
  pc.lineCap = 'butt';
  pc.strokeStyle = 'rgba(20, 28, 40, 0.55)'; pc.lineWidth = 19; curve(); pc.stroke();
  pc.strokeStyle = f.col; pc.lineWidth = 16; curve(); pc.stroke();
  if (f.stripe) { pc.strokeStyle = f.stripe; pc.lineWidth = 16; pc.setLineDash([9, 11]); curve(); pc.stroke(); pc.setLineDash([]); }
  pc.strokeStyle = '#c87533'; pc.lineWidth = 7; trail(pc, [[e.x, yE], [e.x, e.y - 4]]); pc.stroke();
}
function screw(x, y) { pc.fillStyle = '#e9d59a'; pc.beginPath(); pc.arc(x, y, 10, 0, Math.PI * 2); pc.fill(); pc.strokeStyle = '#8a7433'; pc.lineWidth = 1.5; pc.stroke(); pc.lineWidth = 2.5; trail(pc, [[x - 6, y - 4], [x + 6, y + 4]]); pc.stroke(); }
function drawPlug() {
  pc.setTransform(plugCv.width / W, 0, 0, plugCv.width / W, 0, 0);
  pc.fillStyle = BENCH; pc.fillRect(0, 0, W, PH);
  // The cable, then the plastic case with its cover off
  box(pc, 368, 392, 64, 100, 0, '#5c6470', '#3d434c');
  const body = (d) => {
    pc.beginPath(); pc.moveTo(236 + d, 60 + d); pc.quadraticCurveTo(238 + d, 24 + d, 276, 24 + d); pc.lineTo(524, 24 + d); pc.quadraticCurveTo(562 - d, 24 + d, 564 - d, 60 + d);
    pc.lineTo(576 - d, 310); pc.quadraticCurveTo(576 - d, 346 - d, 546, 360 - d); pc.lineTo(462, 406 - d); pc.lineTo(338, 406 - d); pc.lineTo(254, 360 - d); pc.quadraticCurveTo(224 + d, 346 - d, 224 + d, 310); pc.closePath();
  };
  body(0); pc.fillStyle = '#fafaf7'; pc.fill(); pc.strokeStyle = '#5b6370'; pc.lineWidth = 3; pc.stroke();
  body(13); pc.fillStyle = '#e4e7ea'; pc.fill(); pc.strokeStyle = '#aab2bd'; pc.lineWidth = 1.5; pc.stroke();
  // Brass terminals
  for (const [k, x, y, w, h] of [['E', 372, 58, 56, 78], ['N', 262, 200, 52, 78], ['L', 486, 262, 52, 46]]) {
    box(pc, x, y, w, h, 5, '#d0ad55', '#8a7433');
    screw(x + w / 2, k === 'L' ? y + 24 : y + 52);
    if (k !== 'L') text(pc, k, x + w / 2, y + 20, { s: 20, w: 800 });
  }
  // The fuse, between the live terminal and the live pin
  box(pc, 494, 118, 36, 22, 4, '#c9ced6', '#7c8796'); box(pc, 494, 242, 36, 22, 4, '#c9ced6', '#7c8796');
  box(pc, 497, 136, 30, 110, 3, '#b5654a', '#7a3f2c');
  pc.save(); pc.translate(512, 191); pc.rotate(-Math.PI / 2); text(pc, `${state.fuse} A fuse`, 0, 1, { s: 16, w: 800, col: '#fff' }); pc.restore();
  // The wires (the one being dragged goes on top), then the cable grip that holds them
  Object.keys(FLEX).sort((a, b) => (heldWire?.id === a) - (heldWire?.id === b)).forEach(drawFlex);
  box(pc, 340, 360, 120, 26, 5, '#8d959f', '#5b6370');
  for (const x of [352, 448]) screw(x, 373);
  // Names, with a warning where the wrong wire is connected
  const names = { E: [356, 92, 'right'], N: [212, 236, 'right'], L: [590, 284, 'left'] };
  for (const [k, [x, y, a]] of Object.entries(names)) {
    text(pc, TERM[k].name, x, y, { s: 19, w: 800, a });
    if (state.wires[k] && state.wires[k] !== CORRECT[k] && PK.answersShown()) text(pc, 'Not safe', x, y + 23, { s: 16, w: 800, a, col: '#c62828' });
  }
  pc.strokeStyle = '#7c8796'; pc.lineWidth = 1.5;
  trail(pc, [[532, 190], [586, 190]]); pc.stroke(); text(pc, 'Fuse', 590, 190, { s: 16, a: 'left' });
  trail(pc, [[462, 373], [586, 392]]); pc.stroke(); text(pc, 'Cable grip', 590, 392, { s: 16, a: 'left' });
  text(pc, 'Cable', 444, 438, { s: 16, a: 'left' });
  // Where a dragged wire could go
  if (heldWire) for (const k of Object.keys(TERM)) { pc.strokeStyle = ORANGE; pc.lineWidth = 3; pc.setLineDash([6, 5]); pc.beginPath(); pc.arc(TERM[k].x, TERM[k].y, 30, 0, Math.PI * 2); pc.stroke(); pc.setLineDash([]); }
}
PK.dragOn(plugCv, W, PH, {
  hit: (p) => {
    let best = null, near = 36;
    for (const id of Object.keys(FLEX)) { const e = wireEnd(id), d = Math.hypot(p.x - e.x, p.y - e.y - 10); if (d < near) { near = d; best = id; } }
    return best ? { id: best } : null;
  },
  move: (h, p) => {
    if (!heldWire) { const k = termOf(h.id); if (k) state.wires[k] = null; state.last = null; }
    heldWire = { id: h.id, x: clamp(p.x, 150, 650), y: clamp(p.y - 10, 40, 340) };
    renderPlug();
  },
  end: (h) => {
    const p = heldWire; heldWire = null;
    const k = p && Object.keys(TERM).find((t) => Math.hypot(p.x - TERM[t].x, p.y - TERM[t].y) < 48);
    if (k) { state.wires[k] = h.id; state.last = k; }   // a wire that was already there comes loose
    renderPlug();
  },
});
const RIGHT = {
  L: '<b>Brown to live.</b> It carries 230 V from the socket, and goes through the fuse, so the fuse can cut it off.',
  N: '<b>Blue to neutral.</b> It completes the circuit back to the socket, and stays at or close to 0 V.',
  E: '<b>Green and yellow to earth</b>, the top pin. It joins the metal case of the appliance to the ground.',
};
function plugStatus() {
  const w = state.wires, n = Object.values(w).filter(Boolean).length, k = n === 3 ? Object.keys(w).find((t) => w[t] !== CORRECT[t]) : state.last;
  if (Object.keys(CORRECT).every((t) => w[t] === CORRECT[t])) return PK.ans('<b>The plug is wired safely.</b> Brown goes to live, through the fuse. Blue goes to neutral. Green and yellow goes to earth, the top pin.');
  if (!n) return 'The cover is off a three-pin plug. Drag the end of each coloured wire to its terminal.';
  if (!k || !w[k]) return `Drag the ${n === 2 ? 'other wire to its terminal' : 'other wires to their terminals'}.`;
  if (w[k] === CORRECT[k]) return PK.ans(RIGHT[k]);
  const swapped = '<b>Not safe.</b> The appliance’s switch is in the brown wire. With the brown and blue wires swapped, the appliance still works, but the parts inside it stay at 230 V even when it’s switched off.';
  return PK.ans({
    'brown E': '<b>Not safe.</b> The brown wire should carry 230 V to the appliance, so it must go to the live terminal.',
    'brown N': swapped, 'blue L': swapped,
    'blue E': '<b>Not safe.</b> With the blue wire in the earth terminal, the current would go back through the earth wiring, which isn’t meant to carry it.',
    'gy L': '<b>Dangerous!</b> The green and yellow wire is joined to the metal case. In the live terminal it would put the case at 230 V, and anyone who touched it would get an electric shock.',
    'gy N': '<b>Not safe.</b> The green and yellow wire must not be part of the circuit. It’s only there to carry a current if there’s a fault.',
  }[`${w[k]} ${k}`]);
}
function renderPlug() {
  $('plug-status').innerHTML = plugStatus();
  drawPlug();
}

// ---------- Earth wire & fuse ----------

const safeCv = $('safe'), sc = safeCv.getContext('2d');
const SH = 470, YL = 150, YN = 215, YE = 280, YG = 426;          // the live, neutral and earth wires, and the ground
const CX0 = 498, CX1 = 700, CY0 = 94, CY1 = 322;                 // the metal case
const PATHS = {
  normal: [[70, YL], [668, YL], [668, YN], [70, YN]],
  liveStub: [[70, YL], [508, YL], [534, 100]],
  neutral: [[668, YL + 30], [668, YN], [70, YN]],
  earth: [[62, YG + 20], [62, YE], [506, YE]],
  toEarth: [[70, YL], [508, YL], [534, CY0 + 3], [CX1 - 3, CY0 + 3], [CX1 - 3, CY1 - 3], [CX0 + 3, CY1 - 3], [CX0 + 3, YE], [62, YE], [62, YG + 20]],
  toPerson: [[70, YL], [508, YL], [534, CY0 + 3], [CX1 - 3, CY0 + 3], [CX1 - 3, 206], [748, 200], [748, 300], [740, YG]],
};
let swing = 0, phase = 0, lastKind = '';   // how far the electrons swing now, in px, and where they are in it
const amps = () => APPLIANCES[state.appliance].P / 230;
const appName = () => APPLIANCES[state.appliance].name.split(' (')[0].toLowerCase();

function situation() {
  if (state.blown) return state.fault ? 'cut' : state.blown === 'earth' ? 'mended' : 'overload';
  if (state.fault) return state.earth ? 'surge' : state.touch ? 'shock' : 'live';
  if (!state.on) return 'off';
  return amps() > state.fuse ? 'tooMuch' : 'ok';
}
function stepSafe(dt) {
  const k = situation();
  const want = { ok: clamp(9 * Math.sqrt(amps()), 5, 32), tooMuch: 32, surge: 46, shock: 12 }[k] || 0;
  swing += (want - swing) * Math.min(1, dt * 7);
  phase += dt * 2 * Math.PI * 0.8;
  if (k === 'surge' || k === 'tooMuch') {
    state.melt += dt / (k === 'surge' ? 2.2 : 3);
    if (state.melt >= 1) { state.blown = k === 'surge' ? 'earth' : 'overload'; swing = 0; }
  } else if (!state.blown) state.melt = Math.max(0, state.melt - dt * 2);
  if (situation() !== lastKind) renderSafe();
}
// Electrons along a path. skip(x, y) leaves out the ones in a gap.
function flowOn(pts, move, skip) {
  const len = lengthOf(pts), gap = len / Math.round(len / 30);
  for (let d = gap / 2; d < len; d += gap) {
    const e = d + move;
    if (e < 0 || e > len) continue;
    const [x, y] = pointOn(pts, e);
    if (skip && skip(x, y)) continue;
    electron(sc, x, y, x > CX0 - 2 && (y < YL - 12 || y > YE + 12 || x > CX1 - 10) ? 5.5 : 7);
  }
}
function applianceTop(working) {   // what makes each appliance look like itself, above and around its metal case
  const a = state.appliance;
  sc.strokeStyle = '#6b7683'; sc.lineWidth = 3;
  const waves = (xs, y) => { sc.strokeStyle = 'rgba(90, 105, 125, 0.7)'; sc.lineWidth = 3; sc.lineCap = 'round'; const s = Math.sin(phase * 0.6) * 3; for (const x of xs) { sc.beginPath(); sc.moveTo(x, y); sc.bezierCurveTo(x - 8 + s, y - 12, x + 8 + s, y - 22, x, y - 34); sc.stroke(); } };
  if (a === 'kettle') {
    sc.fillStyle = '#9aa6b3'; sc.beginPath(); sc.moveTo(CX0 + 2, 130); sc.lineTo(CX0 - 30, 98); sc.lineTo(CX0 - 14, 90); sc.lineTo(CX0 + 14, 98); sc.closePath(); sc.fill(); sc.stroke();
    box(sc, CX0 + 24, CY0 - 14, 154, 14, 5, '#3a414c'); box(sc, 586, CY0 - 26, 30, 13, 5, '#3a414c');
    if (working) waves([452, 470, 488], 80);
  } else if (a === 'toaster') {
    for (const x of [540, 608]) { box(sc, x, CY0 - 38, 54, 44, 10, '#d9a566', '#a8763a'); box(sc, x + 6, CY0 - 31, 42, 38, 6, '#f0cf9b'); }
    if (working) waves([530, 602, 672], 50);
  } else if (a === 'cooker') {
    sc.fillStyle = 'rgba(190, 212, 230, 0.75)'; sc.beginPath(); sc.moveTo(CX0 + 14, CY0 - 6); sc.quadraticCurveTo(599, CY0 - 52, CX1 - 14, CY0 - 6); sc.closePath(); sc.fill(); sc.stroke();
    box(sc, CX0 + 6, CY0 - 8, CX1 - CX0 - 12, 9, 4, '#3a414c'); box(sc, 586, CY0 - 42, 26, 13, 5, '#3a414c');
  } else {
    box(sc, CX0 + 40, CY0 - 12, 122, 12, 4, '#3a414c');
    if (working) waves([550, 580, 610, 640], 74);
  }
}
function person(shock) {
  const x = 748, skin = '#c98d62', top = shock ? '#7a4a4a' : '#4c6fa8';
  if (shock) glow(sc, x, 250, 120, '255, 80, 60', 0.45);
  sc.lineCap = 'round'; sc.lineJoin = 'round';
  sc.strokeStyle = '#39424f'; sc.lineWidth = 17; trail(sc, [[x - 8, 300], [x - 10, YG - 8]]); sc.stroke(); trail(sc, [[x + 9, 300], [x + 11, YG - 8]]); sc.stroke();
  box(sc, x - 20, 184, 40, 122, 14, top);
  sc.fillStyle = skin; sc.beginPath(); sc.arc(x, 160, 20, 0, Math.PI * 2); sc.fill();
  sc.fillStyle = '#4a3524'; sc.beginPath(); sc.arc(x, 156, 20, Math.PI, 0); sc.fill();
  const arm = state.touch ? [[x - 14, 200], [CX1 + 5, 206]] : [[x - 16, 202], [x - 24, 278]];
  sc.strokeStyle = top; sc.lineWidth = 14; trail(sc, arm); sc.stroke();
  sc.fillStyle = skin; sc.beginPath(); sc.arc(arm[1][0], arm[1][1], 8.5, 0, Math.PI * 2); sc.fill();
  sc.strokeStyle = top; sc.lineWidth = 14; trail(sc, [[x + 16, 202], [x + 24, 278]]); sc.stroke();
}
function drawSafe() {
  sc.setTransform(safeCv.width / W, 0, 0, safeCv.width / W, 0, 0);
  sc.fillStyle = BENCH; sc.fillRect(0, 0, W, SH);
  const k = situation(), flowing = ['ok', 'tooMuch', 'surge', 'shock'].includes(k), working = k === 'ok', dead = Boolean(state.blown);
  const caseLive = k === 'live' || k === 'shock';
  // The ground, joined to the earth wire
  sc.fillStyle = '#b7c49b'; sc.fillRect(0, YG, W, SH - YG);
  text(sc, 'The ground: 0 V', 400, YG + 23, { s: 16, w: 800 });
  tube(sc, [[62, 300], [62, YG + 20]], COL.earth, COL.stripe);

  // The appliance
  applianceTop(working);
  box(sc, CX0, CY0, CX1 - CX0, CY1 - CY0, 10, '#f4f7fa');
  if (caseLive) { sc.shadowColor = '#ff2a1a'; sc.shadowBlur = 22; }
  box(sc, CX0 + 3, CY0 + 3, CX1 - CX0 - 6, CY1 - CY0 - 6, 8, null, caseLive ? '#d3302f' : '#8d99a6', 13); sc.shadowBlur = 0;
  text(sc, APPLIANCES[state.appliance].name, 604, 258, { s: 16, w: 800 });
  text(sc, `Metal case: ${caseLive ? '230 V' : '0 V'}`, 604, 284, { s: 16, w: 800, col: caseLive ? '#c62828' : '#1b7a34' });

  // The cable, opened up
  box(sc, 256, 116, 236, 196, 8, '#d3d9e1');
  // The three wires
  if (state.fault) {
    tube(sc, [[110, YL], [508, YL], [530, 108]], COL.live);
    tube(sc, [[552, YL], [588, YL]], COL.live);
  } else tube(sc, [[110, YL], [588, YL]], COL.live);
  tube(sc, [[626, YL], [655, YL]], COL.live);
  tube(sc, [[110, YN], [655, YN]], COL.neutral);
  if (state.earth) tube(sc, [[110, YE], [508, YE]], COL.earth, COL.stripe);
  else { tube(sc, [[110, YE], [318, YE]], COL.earth, COL.stripe); tube(sc, [[438, YE], [508, YE]], COL.earth, COL.stripe); text(sc, 'not connected', 378, YE, { s: 15, w: 800, col: '#c62828' }); }
  // The heating element, between live and neutral
  if (working) glow(sc, 668, (YL + YN) / 2, 46, '255, 120, 30', 0.8);
  sc.strokeStyle = working ? '#ff6a00' : '#6b7280'; sc.lineWidth = 5; sc.lineJoin = 'round';
  trail(sc, [[652, YL], [668, YL], [660, YL + 9], [676, YL + 18], [660, YL + 27], [676, YL + 36], [660, YL + 45], [676, YL + 54], [668, YN], [652, YN]]); sc.stroke();

  // The switch, in the live wire
  sc.strokeStyle = '#39424f'; sc.lineWidth = 6; sc.lineCap = 'round';
  trail(sc, state.on ? [[588, YL], [626, YL]] : [[588, YL], [619, YL - 20]]); sc.stroke();
  for (const x of [588, 626]) { sc.fillStyle = '#39424f'; sc.beginPath(); sc.arc(x, YL, 6, 0, Math.PI * 2); sc.fill(); }
  text(sc, `Switch: ${state.on ? 'on' : 'off'}`, 607, YL + 22, { s: 14 });

  // The plug, opened up, with the fuse in the live wire
  sc.save(); sc.beginPath(); sc.rect(0, 0, W, SH); sc.rect(154, YL - 14, 78, 28); sc.clip('evenodd'); sc.restore();
  sc.strokeStyle = '#6b7280'; sc.lineWidth = 3; sc.beginPath(); sc.roundRect(118, 104, 138, 220, 14); sc.stroke();
  sc.fillStyle = BENCH; sc.fillRect(154, YL - 15, 78, 30);
  box(sc, 158, YL - 13, 70, 26, 4, '#f6efe0', '#8b94a1'); box(sc, 152, YL - 15, 16, 30, 3, '#b9c0ca', '#7c8796'); box(sc, 218, YL - 15, 16, 30, 3, '#b9c0ca', '#7c8796');
  const hot = clamp(state.melt, 0, 1);
  if (hot > 0 && !dead) glow(sc, 193, YL, 16 + 30 * hot, '255, 110, 20', 0.9 * hot);
  sc.strokeStyle = dead ? '#4b5563' : hot > 0 ? `rgb(${Math.round(80 + 175 * hot)}, ${Math.round(80 + 60 * hot)}, ${Math.round(80 - 60 * hot)})` : '#4b5563'; sc.lineWidth = 3;
  if (dead) { trail(sc, [[168, YL], [182, YL + 2]]); sc.stroke(); trail(sc, [[204, YL - 2], [218, YL]]); sc.stroke(); } else { trail(sc, [[168, YL], [218, YL]]); sc.stroke(); }
  text(sc, dead ? 'Fuse melted' : `${state.fuse} A fuse`, 193, YL + 27, { s: 15, w: 800, col: dead ? '#c62828' : INK });

  // The electrons
  const move = flowing ? swing * Math.cos(phase) : 0, none = 0;
  const fuseGap = (x, y) => y === YL && x > 150 && x < 236;
  if (state.fault) {
    const main = k === 'surge' ? PATHS.toEarth : k === 'shock' ? PATHS.toPerson : PATHS.liveStub;
    flowOn(main, move, fuseGap);
    flowOn(PATHS.neutral, none, (x) => x > 650);
    if (k !== 'surge') flowOn(PATHS.earth, none, (x) => !state.earth && x > 312 && x < 444);
  } else {
    flowOn(PATHS.normal, move, (x, y) => fuseGap(x, y) || (y === YL && x > 580 && x < 634) || x > 655);
    flowOn(PATHS.earth, none, (x) => !state.earth && x > 312 && x < 444);
  }

  // The socket on the wall, over the ends of the wires
  box(sc, 14, 104, 100, 220, 8, '#fdfdfb', '#8b94a1');
  text(sc, 'Mains', 64, 206, { s: 16, w: 800 }); text(sc, 'socket', 64, 226, { s: 16, w: 800 });
  text(sc, 'Plug, opened up', 187, 90, { s: 15 });
  text(sc, 'Cable, opened up', 374, 102, { s: 15 });
  sc.fillStyle = '#6b7280'; sc.beginPath(); sc.arc(CX0 + 14, YE, 7, 0, Math.PI * 2); sc.fill();   // the bolt that joins the earth wire to the case
  // What each wire is, and its p.d. to earth
  text(sc, dead ? 'Live: cut off, 0 V' : 'Live: 230 V', 374, YL - 21, { s: 15, w: 800, col: dead ? '#1b7a34' : '#7a3f10' });
  text(sc, 'Neutral: 0 V', 374, YN - 21, { s: 15, w: 800 });
  text(sc, 'Earth: 0 V', 374, YE - 21, { s: 15, w: 800 });
  if (state.fault && !dead) glow(sc, 534, CY0 + 6, 26, '255, 200, 0', 0.55 + 0.35 * Math.sin(phase * 5));
  if (state.fault) text(sc, 'loose live wire', 610, YL - 36, { s: 14, w: 800, col: '#c62828' });
  person(k === 'shock');
  if (k === 'shock') flowOn(PATHS.toPerson, move, (x) => x < CX1 - 1);
  // The state of things, top left
  const [col, words] = {
    off: ['#546274', 'Switched off'], ok: ['#1b7a34', 'Working normally'], tooMuch: ['#b45309', 'Current too big for this fuse'], overload: ['#b45309', 'The fuse has melted'],
    surge: ['#b45309', 'Fault: a very large current'], cut: ['#1b7a34', 'Safe: the fuse has cut off the live wire'], mended: ['#546274', 'Fault repaired: needs a new fuse'],
    live: ['#c62828', 'DANGER: the case is live'], shock: ['#c62828', 'ELECTRIC SHOCK'],
  }[k];
  sc.font = `800 17px ${font()}`; const wide = sc.measureText(words).width + 28;
  box(sc, 14, 16, wide, 34, 17, col); text(sc, words, 14 + wide / 2, 33.5, { s: 17, w: 800, col: '#fff' });
}
PK.dragOn(safeCv, W, SH, {
  hit: (p) => {
    if (p.x > 570 && p.x < 648 && p.y > YL - 40 && p.y < YL + 32) return { what: 'power' };
    if (state.blown && p.x > 146 && p.x < 240 && Math.abs(p.y - YL) < 40) return { what: 'replace' };
    if (p.x > 706 && p.y > 136 && p.y < YG) return { what: 'touch' };
    return null;
  },
  tap: (h) => $(h.what).click(),
});
function safeStatus() {
  const n = appName(), I = PK.ans(`${amps().toFixed(1)}\u00a0A`), hand = state.touch;
  return {
    off: `The ${n} is switched off, so no current flows. But the live wire is still at 230 V, all the way to the switch.`,
    ok: `The electrons in the live and neutral wires move back and forth, transferring energy to the ${n}. The current is ${I}. No current flows in the earth wire${hand ? ', and the case is at 0 V, so it’s safe to touch' : ''}.${state.fuse - amps() > 7 ? ` A ${state.fuse} A fuse is much bigger than it needs, though: a smaller one would protect the cable better.` : ''}`,
    tooMuch: `The ${n} needs ${I}, more than the ${state.fuse} A fuse allows. The fuse wire is getting hotter…`,
    overload: `The fuse melted because the ${n} needs ${I}, more than the ${state.fuse} A fuse allows. Choose a bigger fuse.`,
    surge: 'The live wire has come loose and is touching the metal case. The earth wire gives the current an easy path to the ground, so <b>a very large current</b> flows. It’s heating the fuse wire…',
    cut: `The very large current melted the fuse, which cut off the live wire. The case is at 0 V, so it’s <b>safe to touch</b>. Repair the fault before you replace the fuse, or the new one will melt too.`,
    mended: 'The fault has been repaired, but the fuse has melted, so nothing works. Replace the fuse.',
    live: `The loose live wire is touching the metal case and there’s no earth wire, so <b>the case is at 230 V</b>${state.on ? '' : `, even though the ${n} is switched off`}. No current is flowing, so the fuse doesn’t melt and nothing looks wrong. What happens if someone touches it?`,
    shock: 'A current flows from the live case, <b>through the person, to the ground</b>. It’s only about 0.1 A: enough to kill, but far too small to melt the fuse.',
  }[situation()];
}
function renderSafe() {
  const k = situation(), dead = Boolean(state.blown), I = amps(), A = PK.ans(`${I.toFixed(1)}\u00a0A`);
  lastKind = k;
  $('safe-status').innerHTML = safeStatus();
  $('fault').textContent = state.fault ? '↺ Repair the fault' : '⚡ Cause a fault';
  $('power').textContent = state.on ? '⏻ Switch off' : '⏻ Switch on';
  $('power').setAttribute('aria-pressed', String(state.on));
  $('replace').disabled = !dead;
  const run = k === 'ok' || k === 'tooMuch', big = 'very large', caseLive = k === 'live' || k === 'shock';
  $('wires-now').innerHTML = `<table class="wires"><thead><tr><th>Wire</th><th>P.d. to earth</th><th>Current</th></tr></thead><tbody>
    <tr><th><i style="background:${COL.live}"></i>Live</th><td>${dead ? '0 V' : '230 V'}</td><td>${run ? A : k === 'surge' ? big : k === 'shock' ? 'about 0.1 A' : '0 A'}</td></tr>
    <tr><th><i style="background:${COL.neutral}"></i>Neutral</th><td>0 V</td><td>${run ? A : '0 A'}</td></tr>
    <tr><th><i class="gy"></i>Earth</th><td>0 V</td><td>${k === 'surge' ? big : '0 A'}</td></tr></tbody></table>
    <p class="note" style="margin-bottom:0">${dead ? 'The live wire is at 0 V after the melted fuse. The socket is still live.' : `Metal case: <b>${caseLive ? '230 V' : '0 V'}</b>.`}</p>`;
  const next = [3, 5, 13].find((f) => f > I);
  $('fuse-working').innerHTML = `I = P ÷ V = ${APPLIANCES[state.appliance].P} ÷ 230 = <b>${A}</b>. Choose the fuse with the next rating above this: <b>${PK.ans(`${next}\u00a0A`)}</b>.`;
  document.querySelectorAll('#fuses .chip').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.f) === state.fuse)));
}
const newFuse = () => { state.blown = null; state.melt = 0; };
$('appliance').innerHTML = Object.entries(APPLIANCES).map(([id, a]) => `<option value="${id}">${a.name}</option>`).join('');
$('power').addEventListener('click', () => { state.on = !state.on; renderSafe(); });
$('fault').addEventListener('click', () => { state.fault = !state.fault; renderSafe(); });
$('replace').addEventListener('click', () => { newFuse(); renderSafe(); });
$('earth').addEventListener('change', (e) => { state.earth = e.target.checked; renderSafe(); });
$('touch').addEventListener('change', (e) => { state.touch = e.target.checked; renderSafe(); });
// A new appliance comes with its own plug and a good fuse, switched off
$('appliance').addEventListener('change', (e) => { state.appliance = APPLIANCES[e.target.value] ? e.target.value : 'kettle'; e.target.value = state.appliance; state.on = false; newFuse(); renderSafe(); });
// Picking a fuse means fitting a new one
document.querySelectorAll('#fuses .chip').forEach((b) => b.addEventListener('click', () => { state.fuse = Number(b.dataset.f); newFuse(); renderSafe(); }));

$('plug-show').addEventListener('click', () => { state.wires = { ...CORRECT }; state.last = null; renderPlug(); });
$('plug-clear').addEventListener('click', () => { state.wires = { L: null, N: null, E: null }; state.last = null; renderPlug(); });

// ---------- Tabs, sizes and the animation ----------

function sizeAll() {
  const dpr = window.devicePixelRatio || 1;
  for (const [cv, h] of [[acv, AH], [plugCv, PH], [safeCv, SH]]) {
    if (!cv.clientWidth) continue;
    cv.width = Math.round(cv.clientWidth * dpr); cv.height = Math.round(cv.clientWidth * (h / W) * dpr);
  }
}
function showTab(t) {
  state.tab = t;
  document.querySelectorAll('#tabs .chip').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.t === t)));
  document.querySelectorAll('[data-tab]').forEach((el) => { el.hidden = el.dataset.tab !== t; });
  sizeAll(); renderPlug(); renderSafe();
  history.replaceState(null, '', `#${t}`);
}
document.querySelectorAll('#tabs .chip').forEach((b) => b.addEventListener('click', () => showTab(b.dataset.t)));

let lastStatus = '', lastFrame = performance.now();
function frame(now) {
  const dt = clamp((now - lastFrame) / 1000, 0, 0.05); lastFrame = now;
  if (state.tab === 'acdc' && acv.width) {
    if (state.playing) state.T += (dt * 1000) / SLOWER;
    drawAcdc();
    const s = acdcStatus();
    if (s !== lastStatus) { lastStatus = s; $('acdc-status').innerHTML = s; }
  }
  if (state.tab === 'safe') { stepSafe(dt); drawSafe(); }
  requestAnimationFrame(frame);
}
window.addEventListener('resize', () => { sizeAll(); drawPlug(); });
window.addEventListener('pk-theme', () => { drawPlug(); renderSafe(); });
window.addEventListener('pk-answers', drawPlug);

const startTab = PK.initialHash.slice(1);
showTab(TABS.includes(startTab) ? startTab : 'acdc');
requestAnimationFrame(frame);

// Share: a paused moment, the plug's wiring, and what's switched on or broken
// (the tab, appliance, fuse and tick boxes are shared anyway)
PK.shareState = {
  get: () => ({ ...(state.playing ? {} : { t: Number((state.T % SPAN).toFixed(2)) }), w: state.wires, on: state.on ? 1 : 0, f: state.fault ? 1 : 0, b: state.blown }),
  set: (o) => {
    if (Number.isFinite(o.t)) { state.T = clamp(o.t, 0, SPAN - 0.01); setPlaying(false); }
    if (o.w) for (const k of Object.keys(state.wires)) state.wires[k] = FLEX[o.w[k]] ? o.w[k] : null;
    state.on = Boolean(o.on); state.fault = Boolean(o.f);
    newFuse(); if (o.b === 'earth' || o.b === 'overload') { state.blown = o.b; state.melt = 1; }
    renderPlug(); renderSafe();
  },
};
