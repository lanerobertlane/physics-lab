// Electromagnet strength. A coil of insulated wire is wound round an iron nail, held in a clamp on a
// stand. Crocodile clips connect the ends of the wire to a power supply, with an ammeter in series.
// Lower the electromagnet into a dish of paperclips, lift it out and count how many it holds. More
// turns or a bigger current make it stronger. As in the real practical, the count varies a little
// from one trial to the next, so each set-up can be repeated three times and a mean worked out.

PK.header({
  title: 'Electromagnet strength',
  answers: true,
  spec: [
    { code: '4.7.2.1', text: 'Shaping a wire to form a solenoid increases the strength of the magnetic field created by a current through the wire' },
    { code: '4.7.2.1', text: 'The magnetic effect of a solenoid can be increased by adding an iron core. A solenoid with an iron core is called an electromagnet' },
    { code: 'KS3', text: 'Magnetic effect of a current, electromagnets, D.C. motors (principles only)' },
  ],
});

const $ = (id) => document.getElementById(id);
const font = () => PK.cssVar('--font-body') || 'sans-serif';
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const tenth = (x) => Math.round(x * 10) / 10;
const turns = () => PK.num('turns');
const amps = () => tenth(PK.num('amps'));
const powerOn = () => $('power').querySelector('[aria-pressed="true"]')?.dataset.v !== 'off';

// How many paperclips it picks up, on average. It's roughly in proportion to the number of turns
// times the current. The nail can only be magnetised so much, so it rises a little more slowly for the
// strongest set-ups. Each trial is a little different, because the paperclips lie differently each time.
const MAX_CLIPS = 20, TOTAL = 44;
const meanClips = (N, I) => Math.max(0, 45 * (1 - Math.exp(-(N * I) / 300)) - 0.3);
function pickUp() {
  if (!powerOn()) return 0;
  const m = meanClips(turns(), amps()), spread = 0.7 + 0.07 * m;
  return clamp(Math.round(m + (Math.random() * 2 - 1) * spread), 0, MAX_CLIPS);
}
const canHold = () => (powerOn() ? Math.round(meanClips(turns(), amps()) + 1) : 0);

// tip: the y of the nail's point. last: the most recent lift out of the paperclips, ready to record.
const UP = 236, DOWN = 386, IN_PILE = 372;
const state = { tip: UP, held: 0, falling: [], anim: null, last: null, rows: [], moved: false };

// ---------- The bench ----------

const cv = $('bench'), c = cv.getContext('2d');
const W = 800, H = 440, BY = 404;      // BY: the top of the bench
const RX = 82, MX = 300;               // the stand's rod, and the nail
const PX = 560, PW = 210, PY = 300;    // the power supply
const AX = 660, AY = 258, MW = 150;    // the ammeter, sitting on the power supply
const RED = '#d0392b', BLACK = '#23272e', INK = '#1c2430', COIL = '#2f8f4e', COPPER = '#c87533', WALL = '#e8eef5';   // the same in every theme
function label(s, x, y, o = {}) {
  c.font = `${o.w || 700} ${o.s || 15}px ${font()}`; c.textAlign = o.a || 'center'; c.textBaseline = o.b || 'middle';
  c.fillStyle = o.col || INK; c.fillText(s, x, y);
}
function hint(s, x, y) {
  c.font = `800 16px ${font()}`;
  const w = c.measureText(s).width + 18;
  c.fillStyle = '#fff'; c.globalAlpha = 0.93; c.beginPath(); c.roundRect(x - w / 2, y - 14, w, 28, 8); c.fill(); c.globalAlpha = 1;
  label(s, x, y, { s: 16, w: 800 });
}
function lead(x1, y1, cx1, cy1, cx2, cy2, x2, y2, col) {
  c.strokeStyle = col; c.lineWidth = 3.5; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x1, y1); c.bezierCurveTo(cx1, cy1, cx2, cy2, x2, y2); c.stroke(); c.lineCap = 'butt';
}

// A paperclip, hanging from its top end at (x, y), turned by a. s scales it.
function paperclip(x, y, a, s = 1) {
  c.save(); c.translate(x, y); c.rotate(a); c.scale(s, s);
  c.strokeStyle = '#66707c'; c.lineWidth = 1.8; c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); c.roundRect(-4, 0, 8, 24, 4); c.stroke();
  c.beginPath(); c.moveTo(1.7, 5); c.lineTo(1.7, 17.5); c.arc(0, 17.5, 1.7, 0, Math.PI); c.lineTo(-1.7, 8); c.stroke();
  c.restore();
}

// Where the paperclips hang: a clump at the point of the nail, with more clips hanging from those.
// Made once with a fixed random seed so the clump looks the same every time.
function seeded(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
const SLOTS = (() => {
  const r = seeded(11), out = [];
  [3, 4, 4, 3, 3, 2, 1].forEach((k, row) => {
    const order = [...Array(k).keys()].sort((a, b) => Math.abs(a - (k - 1) / 2) - Math.abs(b - (k - 1) / 2) || a - b);
    for (const j of order) {
      const off = j - (k - 1) / 2;
      out.push(row === 0
        ? { x: off * 2, y: -3, a: -off * 0.5 + (r() - 0.5) * 0.15 }
        : { x: off * 12 + (r() - 0.5) * 5, y: 20 + (row - 1) * 18 + (r() - 0.5) * 3, a: (r() - 0.5) * 0.9 });
    }
  });
  return out;
})();
const clumpDepth = (n) => (n ? Math.max(...SLOTS.slice(0, n).map((p) => p.y)) + 26 : 0);
// The heap of paperclips in the dish
const PILE = (() => {
  const r = seeded(5);
  return Array.from({ length: TOTAL }, () => ({ x: MX + (r() - 0.5) * 128, y: 380 + r() * 14, a: r() * Math.PI * 2 }));
})();

function stand(armY) {
  c.fillStyle = '#3d434d'; c.beginPath(); c.roundRect(30, BY - 12, 160, 12, 3); c.fill();
  const g = c.createLinearGradient(RX - 4, 0, RX + 4, 0); g.addColorStop(0, '#8a929d'); g.addColorStop(0.5, '#d5dae0'); g.addColorStop(1, '#8a929d');
  c.fillStyle = g; c.fillRect(RX - 4, 22, 8, BY - 34);
  // The clamp's arm, from the boss on the rod to the jaws round the nail
  c.fillStyle = '#9aa2ad'; c.fillRect(RX + 10, armY - 3, MX - RX - 26, 6);
  c.fillStyle = '#2f343c'; c.beginPath(); c.roundRect(RX - 12, armY - 15, 26, 30, 4); c.fill();
  c.fillRect(RX - 24, armY - 2, 12, 4); c.beginPath(); c.arc(RX - 26, armY, 6, 0, Math.PI * 2); c.fill();
  for (const s of [-1, 1]) {
    c.fillStyle = '#3a3f49'; c.fillRect(MX + s * 8 - (s < 0 ? 9 : 0), armY - 10, 9, 20);
    c.fillStyle = '#c9a06a'; c.fillRect(MX + s * 6 - (s < 0 ? 2 : 0), armY - 10, 2, 20);   // the cork lining
  }
}

// The iron nail, point down, with its coil. The coil is spread along the same length of nail
// whatever the number of turns, so more turns are packed closer together.
function nail(headY, tipY, N) {
  const g = c.createLinearGradient(MX - 6, 0, MX + 6, 0); g.addColorStop(0, '#6f7782'); g.addColorStop(0.45, '#c4cad2'); g.addColorStop(1, '#5f6670');
  c.fillStyle = g;
  c.fillRect(MX - 6, headY, 12, tipY - 16 - headY);
  c.beginPath(); c.moveTo(MX - 6, tipY - 16); c.lineTo(MX, tipY); c.lineTo(MX + 6, tipY - 16); c.closePath(); c.fill();
  c.fillStyle = '#5f6670'; c.beginPath(); c.roundRect(MX - 15, headY - 6, 30, 7, 2); c.fill();
  const top = headY + 44, bot = headY + 160, pitch = (bot - top) / N;
  c.lineCap = 'round';
  for (let i = 0; i < N; i++) {
    const y = top + i * pitch;
    c.strokeStyle = COIL; c.lineWidth = Math.min(3.4, pitch * 0.9);
    c.beginPath(); c.moveTo(MX - 9, y); c.quadraticCurveTo(MX, y + pitch * 0.5 + 3, MX + 9, y + pitch * 0.5); c.stroke();
    if (pitch > 5) { c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1; c.beginPath(); c.moveTo(MX - 6, y + 0.5); c.quadraticCurveTo(MX, y + pitch * 0.5 + 2.5, MX + 5, y + pitch * 0.5); c.stroke(); }
  }
  c.lineCap = 'butt';
  return { top, bot };
}

// The ends of the coil, with their insulation stripped off, gripped by crocodile clips.
// The jaws are at x and point left; it returns where the lead joins the clip.
function croc(x, y, col) {
  const back = x + 30;
  c.fillStyle = col;
  c.beginPath(); c.roundRect(back, y - 11, 14, 22, 3); c.fill();
  for (const s of [-1, 1]) { c.beginPath(); c.moveTo(back, y + s * 11); c.lineTo(x, y + s * 4); c.lineTo(x, y + s * 1.5); c.lineTo(back, y + s * 3); c.closePath(); c.fill(); }
  c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 1;
  for (let k = 0; k < 4; k++) { const tx = x + 4 + k * 6; c.beginPath(); c.moveTo(tx, y - 3); c.lineTo(tx + 3, y - 1); c.stroke(); }
  return { x: back + 14, y };
}
function coilEnd(fromY, endY, col) {
  c.strokeStyle = COIL; c.lineWidth = 3.4; c.lineCap = 'round';
  c.beginPath(); c.moveTo(MX + 8, fromY); c.bezierCurveTo(MX + 34, fromY, MX + 46, endY, MX + 68, endY); c.stroke();
  c.strokeStyle = COPPER; c.lineWidth = 2; c.beginPath(); c.moveTo(MX + 68, endY); c.lineTo(MX + 84, endY); c.stroke();
  c.lineCap = 'butt';
  return croc(MX + 76, endY, col);
}

function meter(cx, cy, name, value, unit) {
  const h = 78;
  c.fillStyle = '#343a45'; c.beginPath(); c.roundRect(cx - MW / 2, cy - h / 2, MW, h, 9); c.fill();
  c.fillStyle = '#cfe6c4'; c.fillRect(cx - 60, cy - 30, 120, 40);
  c.fillStyle = '#17231a'; c.font = `800 26px ui-monospace, Consolas, monospace`; c.textAlign = 'right'; c.textBaseline = 'middle';
  c.fillText(value, cx + 26, cy - 9);
  c.font = `800 22px ${font()}`; c.textAlign = 'left'; c.fillText(unit, cx + 30, cy - 9);
  label(name, cx, cy + 25, { s: 14, col: '#fff' });
  for (const [x, col] of [[cx - MW / 2, BLACK], [cx + MW / 2, RED]]) { c.fillStyle = col; c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.beginPath(); c.arc(x, cy, 6, 0, Math.PI * 2); c.fill(); c.stroke(); }
}

// A low-voltage d.c. power supply. Its knob turns with the current that's set.
const TERM = { plus: { x: PX + 160, y: PY + 72 }, minus: { x: PX + 190, y: PY + 72 } };
// The knob's pointer goes from −135° (0 A) round to +135° (3 A), measured clockwise from straight up
const KNOB = { x: PX + 98, y: PY + 60 };
function knobTo(p) {
  const a = clamp(Math.atan2(p.x - KNOB.x, KNOB.y - p.y), -2.36, 2.36);
  const I = clamp(tenth(((a + 2.36) / 4.71) * 3), 0.5, 3);
  if (I !== amps()) { PK.setNum('amps', I); $('amps').dispatchEvent(new Event('input', { bubbles: true })); }
}
function powerSupply(on, I) {
  c.fillStyle = '#d9dde3'; c.strokeStyle = '#8a929e'; c.lineWidth = 1.5;
  c.beginPath(); c.roundRect(PX, PY, PW, BY - PY, 8); c.fill(); c.stroke();
  c.fillStyle = '#3b4250'; c.beginPath(); c.roundRect(PX, PY, PW, 22, [8, 8, 0, 0]); c.fill();
  label('Power supply (d.c.)', PX + PW / 2, PY + 11, { s: 13, w: 800, col: '#fff' });
  // The on/off switch, with its light
  const sx = PX + 34, sy = PY + 62;
  c.fillStyle = '#23272e'; c.beginPath(); c.roundRect(sx - 15, sy - 20, 30, 40, 5); c.fill();
  c.fillStyle = on ? '#e04a3a' : '#69707b'; c.beginPath(); c.roundRect(sx - 11, on ? sy - 17 : sy - 3, 22, 20, 3); c.fill();
  label(on ? 'On' : 'Off', sx, sy + 32, { s: 13, w: 800 });
  if (on) {
    const g = c.createRadialGradient(sx, PY + 34, 1, sx, PY + 34, 12); g.addColorStop(0, 'rgba(80, 230, 110, 0.9)'); g.addColorStop(1, 'rgba(80, 230, 110, 0)');
    c.fillStyle = g; c.beginPath(); c.arc(sx, PY + 34, 12, 0, Math.PI * 2); c.fill();
  }
  c.fillStyle = on ? '#3be36a' : '#4b525d'; c.beginPath(); c.arc(sx, PY + 34, 4, 0, Math.PI * 2); c.fill();
  // The current knob, with a scale round it
  const kx = KNOB.x, ky = KNOB.y, ang = -2.36 + (I / 3) * 4.71;
  c.strokeStyle = '#4b525d'; c.lineWidth = 1.5;
  for (let i = 0; i <= 6; i++) { const a = -2.36 + i * 0.785; c.beginPath(); c.moveTo(kx + Math.sin(a) * 23, ky - Math.cos(a) * 23); c.lineTo(kx + Math.sin(a) * 27, ky - Math.cos(a) * 27); c.stroke(); }
  c.fillStyle = '#2f343c'; c.beginPath(); c.arc(kx, ky, 18, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#fff'; c.lineWidth = 3; c.lineCap = 'round';
  c.beginPath(); c.moveTo(kx + Math.sin(ang) * 5, ky - Math.cos(ang) * 5); c.lineTo(kx + Math.sin(ang) * 14, ky - Math.cos(ang) * 14); c.stroke(); c.lineCap = 'butt';
  label('Current', kx, ky + 36, { s: 12, w: 700 });
  for (const [t, col, s, side] of [[TERM.plus, RED, '+', -1], [TERM.minus, BLACK, '−', 1]]) {
    c.fillStyle = col; c.beginPath(); c.arc(t.x, t.y, 8, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#c9ced6'; c.beginPath(); c.arc(t.x, t.y, 3, 0, Math.PI * 2); c.fill();
    label(s, t.x + side * 15, t.y - 1, { s: 18, w: 800 });   // beside it, clear of the leads
  }
}

// The dish of paperclips: the back of it, the heap inside, then (drawn later) its glass front
function dishBack(inPile) {
  c.fillStyle = '#dfe9ee'; c.beginPath(); c.ellipse(MX, 381, 86, 7, 0, 0, Math.PI * 2); c.fill();
  for (let i = 0; i < inPile; i++) paperclip(PILE[i].x, PILE[i].y, PILE[i].a, 0.85);
}
function dishFront() {
  c.fillStyle = 'rgba(190, 220, 230, 0.35)'; c.strokeStyle = '#7fa6b6'; c.lineWidth = 1.5;
  c.beginPath(); c.moveTo(MX - 86, 381); c.lineTo(MX - 82, BY); c.lineTo(MX + 82, BY); c.lineTo(MX + 86, 381); c.closePath(); c.fill(); c.stroke();
  c.beginPath(); c.ellipse(MX, 381, 86, 7, 0, 0, Math.PI); c.stroke();
}

function drawBench() {
  c.setTransform(cv.width / W, 0, 0, cv.width / W, 0, 0);
  c.fillStyle = WALL; c.fillRect(0, 0, W, H);
  c.fillStyle = '#b9c2cd'; c.fillRect(0, BY, W, H - BY);
  c.strokeStyle = '#97a1ae'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, BY); c.lineTo(W, BY); c.stroke();
  const on = powerOn(), I = amps(), N = turns(), tip = state.tip, head = tip - 190, n = state.held;

  dishBack(TOTAL - n - state.falling.length);
  stand(head + 22);
  const coil = nail(head, tip, N);
  for (let i = 0; i < n; i++) paperclip(MX + SLOTS[i].x, tip + SLOTS[i].y, SLOTS[i].a);
  for (const f of state.falling) paperclip(f.x, f.y, f.a);
  dishFront();
  label('Paperclips', MX, BY + 18, { s: 14, w: 800 });
  label(`Coil: ${N} turns`, MX - 22, (coil.top + coil.bot) / 2, { s: 16, w: 800, a: 'right' });
  label('Iron nail', MX - 22, coil.bot + 16, { s: 14, w: 700, a: 'right' });
  if (n && tip <= IN_PILE) label(`${n} paperclip${n === 1 ? '' : 's'}`, MX - 40, tip + 30, { s: 16, w: 800, a: 'right' });

  // The circuit: power supply +, ammeter, coil, back to the power supply −
  powerSupply(on, I);
  meter(AX, AY, 'Ammeter', on ? I.toFixed(2) : '0.00', 'A');
  const e1 = coilEnd(coil.top + 1, coil.top - 18, RED), e2 = coilEnd(coil.bot - 1, coil.bot + 8, BLACK);
  lead(TERM.plus.x, TERM.plus.y, TERM.plus.x - 6, TERM.plus.y - 50, AX + MW / 2 + 30, AY + 10, AX + MW / 2, AY, RED);
  lead(AX - MW / 2, AY, AX - MW / 2 - 50, AY, e1.x + 70, e1.y, e1.x, e1.y, RED);
  lead(TERM.minus.x, TERM.minus.y, TERM.minus.x + 4, BY + 70, PX - 40, BY + 60, e2.x, e2.y, BLACK);   // down the front of the bench, below the power supply

  if (!on) { if (!state.moved) hint('Tap the switch on the power supply to turn it on', 560, 186); }
  else if (!state.moved) hint('Drag the electromagnet down into the paperclips', 545, 40);
}

// ---------- Moving the electromagnet ----------

function setTip(y) {
  const was = state.tip;
  state.tip = clamp(y, UP, DOWN);
  if (was <= IN_PILE && state.tip > IN_PILE) {          // into the paperclips: any it's holding go back in
    state.held = 0; state.last = null;
  } else if (was > IN_PILE && state.tip <= IN_PILE) {   // out again, with as many as it can pick up
    state.held = pickUp();
    state.last = powerOn() ? { N: turns(), I: amps(), n: state.held, done: false } : null;
  }
}
// Paperclips drop off when it gets weaker: the last ones to be picked up fall first
function drop(k) {
  k = clamp(k, 0, state.held);
  for (let i = state.held - k; i < state.held; i++) {
    const s = SLOTS[i];
    state.falling.push({ x: MX + s.x, y: state.tip + s.y, a: s.a, vy: 0, va: (Math.random() - 0.5) * 6 });
  }
  state.held -= k;
}
function step(dt) {
  const a = state.anim;
  if (a) {
    if (a.wait > 0) a.wait -= dt;
    else {
      const d = a.to - state.tip, mv = Math.sign(d) * Math.min(Math.abs(d), 320 * dt);
      setTip(state.tip + mv);
      if (Math.abs(a.to - state.tip) < 0.5) state.anim = a.to === DOWN ? { to: UP, wait: 0.35 } : null;
    }
  }
  for (const f of state.falling) { f.vy += 1800 * dt; f.y += f.vy * dt; f.a += f.va * dt; }
  state.falling = state.falling.filter((f) => f.y < 384);
}

const onMagnet = (p) => {
  const head = state.tip - 190;
  return (p.x > MX - 34 && p.x < MX + 44 && p.y > head - 14 && p.y < state.tip + clumpDepth(state.held) + 8)
    || (p.x > RX - 34 && p.x < MX && Math.abs(p.y - (head + 22)) < 18);
};
PK.dragOn(cv, W, H, {
  hit: (p) => {
    if (onMagnet(p)) return { what: 'magnet', t0: state.tip };
    if (Math.hypot(p.x - KNOB.x, p.y - KNOB.y) < 32) return { what: 'knob' };
    if (p.x > PX && p.x < PX + 64 && p.y > PY + 22 && p.y < BY) return { what: 'power' };   // the on/off switch
    return null;
  },
  move: (h, p, start) => {
    if (h.what === 'magnet') { state.anim = null; state.moved = true; setTip(h.t0 + p.y - start.y); }
    else if (h.what === 'knob') knobTo(p);
  },
  tap: (h) => {
    if (h.what === 'power') setPower(!powerOn());
    else if (h.what === 'magnet') { state.moved = true; state.anim = { to: state.tip > IN_PILE ? UP : DOWN, wait: 0 }; }
  },
});

function setPower(on) {
  $('power').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.v === 'on') === on)));
  if (!on) drop(state.held);   // no current, so the nail isn't a magnet any more
}
$('power').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) setPower(b.dataset.v === 'on'); });
// A new number of turns means winding the coil again, so the paperclips come off. A smaller current
// makes it weaker, so it may drop some. Either way, it's a new set-up, so the last lift can't be recorded.
$('turns').addEventListener('input', () => { drop(state.held); state.last = null; drawGraph(); renderTrend(); });
$('amps').addEventListener('input', () => { drop(state.held - canHold()); state.last = null; drawGraph(); renderTrend(); });
$('amps').addEventListener('change', () => PK.setNum('amps', amps()));   // to the nearest 0.1 A

// ---------- The circuit diagram ----------

const dia = $('diagram'), dd = dia.getContext('2d');
let diagramKey = '';
function drawDiagram() {
  const key = `${dia.width}|${PK.cssVar('--text')}`;
  if (key === diagramKey || !dia.width) return;
  diagramKey = key;
  const DW = 270, DH = 160, k = dia.width / DW, S = window.CircuitSymbols, col = PK.cssVar('--text');
  dd.setTransform(k, 0, 0, k, 0, 0);
  dd.fillStyle = PK.cssVar('--surface'); dd.fillRect(0, 0, DW, DH);
  const L = 24, R = 246, T = 30, B = 112;
  const w = (x1, y1, x2, y2) => S.place(dd, 'wire', x1, y1, x2, y2, col);
  S.place(dd, 'battery', L, T, R, T, col);
  S.text(dd, 'd.c. supply', 135, T + 30, col, 13);
  w(L, T, L, B); w(R, T, R, B);
  // The electromagnet: a coil, with two lines for its iron core
  w(L, B, 62, B);
  dd.strokeStyle = col; dd.lineWidth = 2.5;
  for (let i = 0; i < 4; i++) { dd.beginPath(); dd.arc(71 + i * 18, B, 9, Math.PI, 0); dd.stroke(); }
  for (const y of [B - 16, B - 21]) { dd.beginPath(); dd.moveTo(60, y); dd.lineTo(144, y); dd.stroke(); }
  S.text(dd, 'electromagnet', 98, B + 22, col, 13);
  w(134, B, 172, B);
  S.place(dd, 'ammeter', 172, B, 222, B, col); S.text(dd, 'A', 197, B, col, 15);
  w(222, B, R, B);
}

// ---------- Results ----------

const mean = (t) => t.reduce((a, b) => a + b, 0) / t.length;
const plural = (n, s) => `${n} ${s}${n === 1 ? '' : 's'}`;
$('rec').addEventListener('click', () => {
  const L = state.last;
  if (!L) {
    PK.toast(!powerOn() ? 'Switch on the power supply, then lower the electromagnet into the paperclips and lift it out.'
      : state.tip > IN_PILE ? 'Lift the electromagnet out of the paperclips first.'
        : 'Lower the electromagnet into the paperclips and lift it out, then record how many it picks up.');
    return;
  }
  if (L.done) { PK.toast('You’ve recorded that one. Lower the electromagnet into the paperclips again for another trial.'); return; }
  let row = state.rows.find((r) => r.N === L.N && r.I === L.I);
  if (row && row.t.length >= 3) { PK.toast(`You’ve done three trials with ${L.N} turns and ${L.I.toFixed(1)} A. Change the number of turns or the current.`); return; }
  if (!row) {
    if (state.rows.length >= 15) { PK.toast('The table is full. Clear it to carry on.'); return; }
    row = { N: L.N, I: L.I, t: [] }; state.rows.push(row);
  }
  row.t.push(L.n); L.done = true;
  renderResults();
});
function renderResults() {
  const rows = [...state.rows].sort((a, b) => a.N - b.N || a.I - b.I);
  $('table').innerHTML = rows.length
    ? `<table class="results"><thead><tr><th rowspan="2">Turns</th><th rowspan="2">Current (A)</th><th colspan="4">Paperclips picked up</th><th rowspan="2"><span class="sr-only">Delete</span></th></tr>
      <tr><th>1</th><th>2</th><th>3</th><th>Mean</th></tr></thead>
      <tbody>${rows.map((r) => `<tr><td>${r.N}</td><td>${r.I.toFixed(1)}</td>${[0, 1, 2].map((i) => `<td>${r.t[i] ?? ''}</td>`).join('')}<td>${PK.ans(mean(r.t).toFixed(1))}</td><td><button class="del" data-key="${r.N}|${r.I}" aria-label="Delete the results for ${r.N} turns and ${r.I.toFixed(1)} A">✕</button></td></tr>`).join('')}</tbody></table>`
    : '<p class="note">No results yet.</p>';
  drawGraph(); renderTrend();
}
$('clear').addEventListener('click', () => { state.rows = []; renderResults(); });
$('table').addEventListener('click', (e) => {
  const b = e.target.closest('.del');
  if (b) { state.rows = state.rows.filter((r) => `${r.N}|${r.I}` !== b.dataset.key); renderResults(); }
});

// ---------- The graph ----------
// Mean paperclips against the number of turns (at the current that's set) or against the current
// (with the number of turns that's set), so only one thing changes. Like a student, it waits for a
// line of best fit until the readings show the pattern: five or more values, spread out, with no big gap.

const AXES = {
  turns: { max: 50, step: 10, title: 'Number of turns', spread: 20, fmt: (x) => `${x} turns`,
    more: (k) => `Take readings with ${k} more different number${k > 1 ? 's' : ''} of turns to draw the line of best fit.` },
  current: { max: 3, step: 0.5, title: 'Current (A)', spread: 1, fmt: (x) => `${x.toFixed(1)} A`,
    more: (k) => `Take readings at ${k} more current${k > 1 ? 's' : ''} to draw the line of best fit.` },
};
const FIT_MIN = 5;
const axisKey = () => ($('gx').querySelector('[aria-pressed="true"]')?.dataset.v === 'current' ? 'current' : 'turns');
$('gx').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  $('gx').querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  drawGraph(); renderTrend();
});
// The readings to plot: one point per row, for the rows where the other variable is the one that's set
function plotted() {
  const key = axisKey(), I = amps(), N = turns();
  return state.rows.filter((r) => (key === 'turns' ? r.I === I : r.N === N))
    .map((r) => ({ x: key === 'turns' ? r.N : r.I, y: mean(r.t) })).sort((a, b) => a.x - b.x);
}
function notYet(pts, ax) {
  const more = FIT_MIN - pts.length;
  if (more > 0) return ax.more(more);
  const lo = pts[0].x, hi = pts[pts.length - 1].x;
  if (hi - lo < ax.spread - 1e-9) return `Your readings are bunched together, between ${ax.fmt(lo)} and ${ax.fmt(hi)}. Spread them out over at least ${ax.fmt(ax.spread)} to draw the line of best fit.`;
  for (let i = 1; i < pts.length; i++) {
    if (pts[i].x - pts[i - 1].x > (hi - lo) / 2 + 1e-9) return `There’s a big gap between ${ax.fmt(pts[i - 1].x)} and ${ax.fmt(pts[i].x)}. Take a reading in between to draw the line of best fit.`;
  }
  return '';
}
// A straight line of best fit, by least squares, drawn only between the readings
function lineFit(pts) {
  const n = pts.length, sx = pts.reduce((s, p) => s + p.x, 0), sy = pts.reduce((s, p) => s + p.y, 0);
  const sxx = pts.reduce((s, p) => s + p.x * p.x, 0), sxy = pts.reduce((s, p) => s + p.x * p.y, 0);
  const m = (n * sxy - sx * sy) / (n * sxx - sx * sx), b = (sy - m * sx) / n;
  return { lo: pts[0].x, hi: pts[n - 1].x, at: (x) => m * x + b };
}
const graph = $('graph'), g = graph.getContext('2d');
const Y_MAX = 20, Y_STEP = 4;
function drawGraph() {
  if (!graph.width) return;
  const GW = 800, GH = 340, k = graph.width / GW, ax = AXES[axisKey()];
  g.setTransform(k, 0, 0, k, 0, 0);
  const col = { surface: PK.cssVar('--surface'), text: PK.cssVar('--text'), muted: PK.cssVar('--muted'), grid: PK.cssVar('--grid'), point: PK.cssVar('--answer') || PK.cssVar('--accent'), line: PK.cssVar('--accent') };
  const f = font(), pts = plotted();
  g.fillStyle = col.surface; g.fillRect(0, 0, GW, GH);
  const L = 70, R = 24, T = 16, B = 58, pw = GW - L - R, ph = GH - T - B;
  const X = (x) => L + (x / ax.max) * pw, Y = (y) => T + ph - (y / Y_MAX) * ph;
  g.lineWidth = 1; g.font = `600 15px ${f}`;
  g.textAlign = 'center'; g.textBaseline = 'top';
  for (let x = 0; x <= ax.max + 1e-9; x += ax.step) { g.strokeStyle = col.grid; g.beginPath(); g.moveTo(X(x), T); g.lineTo(X(x), T + ph); g.stroke(); g.fillStyle = col.muted; g.fillText(ax.step < 1 ? x.toFixed(1) : x, X(x), T + ph + 6); }
  g.textAlign = 'right'; g.textBaseline = 'middle';
  for (let y = 0; y <= Y_MAX; y += Y_STEP) { g.strokeStyle = col.grid; g.beginPath(); g.moveTo(L, Y(y)); g.lineTo(L + pw, Y(y)); g.stroke(); g.fillStyle = col.muted; g.fillText(y, L - 8, Y(y)); }
  g.strokeStyle = col.text; g.lineWidth = 1.5; g.beginPath(); g.moveTo(L, T); g.lineTo(L, T + ph); g.lineTo(L + pw, T + ph); g.stroke();
  g.fillStyle = col.text; g.font = `700 16px ${f}`; g.textAlign = 'center'; g.textBaseline = 'bottom';
  g.fillText(ax.title, L + pw / 2, GH - 6);
  g.save(); g.translate(18, T + ph / 2); g.rotate(-Math.PI / 2); g.textBaseline = 'middle'; g.fillText('Mean number of paperclips', 0, 0); g.restore();
  if (!notYet(pts, ax) && PK.answersShown()) {
    const fit = lineFit(pts);
    g.save(); g.beginPath(); g.rect(L, T, pw, ph); g.clip();
    g.strokeStyle = col.line; g.lineWidth = 2.5;
    g.beginPath(); g.moveTo(X(fit.lo), Y(fit.at(fit.lo))); g.lineTo(X(fit.hi), Y(fit.at(fit.hi))); g.stroke();
    g.restore();
  }
  g.strokeStyle = col.point; g.lineWidth = 2.5;
  for (const p of pts) { const x = X(p.x), y = Y(p.y); g.beginPath(); g.moveTo(x - 6, y - 6); g.lineTo(x + 6, y + 6); g.moveTo(x - 6, y + 6); g.lineTo(x + 6, y - 6); g.stroke(); }
}
function renderTrend() {
  const key = axisKey(), ax = AXES[key], pts = plotted();
  if (!state.rows.length) { $('trend').textContent = 'Your mean results will be plotted here.'; return; }
  const kept = key === 'turns' ? `at ${amps().toFixed(1)} A` : `with ${turns()} turns`;
  let s = pts.length ? `Showing your results ${kept}.` : `You haven’t recorded any results ${kept} yet.`;
  const others = state.rows.length - pts.length;
  if (others) {
    s += key === 'turns'
      ? ` ${others === 1 ? 'One result at another current isn’t' : `${others} results at other currents aren’t`} shown, so only the number of turns changes. Change the current in Set-up to see ${others === 1 ? 'it' : 'them'}.`
      : ` ${others === 1 ? 'One result with another number of turns isn’t' : `${others} results with other numbers of turns aren’t`} shown, so only the current changes. Change the number of turns in Set-up to see ${others === 1 ? 'it' : 'them'}.`;
  }
  if (pts.length >= 2) {
    const lo = pts[0], hi = pts[pts.length - 1];
    const way = hi.y > lo.y ? 'went up' : hi.y < lo.y ? 'went down' : 'stayed the same';
    s += ` From ${ax.fmt(lo.x)} to ${ax.fmt(hi.x)}, the mean number of paperclips ${way}${way === 'stayed the same' ? '' : ` from ${PK.ans(lo.y.toFixed(1))} to ${PK.ans(hi.y.toFixed(1))}`}.`;
  }
  const why = pts.length ? notYet(pts, ax) : '';
  if (why) s += ` ${why}`;
  $('trend').innerHTML = s;
}

// ---------- Start ----------

function statusNow() {
  const L = state.last;
  if (!powerOn()) return '<b>The power supply is off</b>, so no current flows. The nail isn’t a magnet, so it can’t hold any paperclips. Tap the switch on the power supply to turn it on.';
  if (state.tip > IN_PILE) return 'The electromagnet is in the paperclips. Now lift it out.';
  if (L && !L.done) {
    return L.n
      ? `<b>It’s holding ${plural(L.n, 'paperclip')}.</b> Press <b>Record reading</b>, then lower it into the paperclips again for the next trial.`
      : '<b>It didn’t pick up any paperclips.</b> It’s too weak: try more turns or a bigger current. You can still record the 0.';
  }
  if (L && L.done) {
    const row = state.rows.find((r) => r.N === L.N && r.I === L.I), done = row ? row.t.length : 0;
    return done < 3
      ? `Recorded: that’s trial ${done} of 3 with ${L.N} turns and ${L.I.toFixed(1)} A. Lower it into the paperclips again for the next trial.`
      : `That’s three trials with ${L.N} turns and ${L.I.toFixed(1)} A. Now change the number of turns or the current, and do three more.`;
  }
  return 'Drag the electromagnet down into the paperclips, then lift it out. Or tap it to do both. Count how many paperclips it picks up.';
}
function sizeAll() {
  const dpr = window.devicePixelRatio || 1;
  for (const [el, w, h] of [[cv, W, H], [graph, 800, 340], [dia, 270, 160]]) {
    if (!el.clientWidth) continue;
    el.width = Math.round(el.clientWidth * dpr); el.height = Math.round(el.clientWidth * (h / w) * dpr);
  }
  diagramKey = '';
}
let lastStatus = '', lastFrame = performance.now();
function frame(now) {
  const dt = Math.min(0.05, Math.max(0, now - lastFrame) / 1000); lastFrame = now;
  step(dt);
  drawBench();
  drawDiagram();
  const s = statusNow();
  if (s !== lastStatus) { lastStatus = s; $('status').innerHTML = s; }
  requestAnimationFrame(frame);
}
window.addEventListener('resize', () => { sizeAll(); drawGraph(); });
window.addEventListener('pk-theme', () => { diagramKey = ''; drawGraph(); });
window.addEventListener('pk-answers', () => { drawGraph(); renderTrend(); });
sizeAll();
renderResults();
requestAnimationFrame(frame);

// Share: the results table (the turns, current, power and graph axis are shared anyway)
PK.shareState = {
  get: () => ({ r: state.rows.map((r) => [r.N, r.I, r.t]) }),
  set: (o) => {
    if (Array.isArray(o.r)) {
      state.rows = o.r.filter((x) => Array.isArray(x) && Array.isArray(x[2]))
        .map(([N, I, t]) => ({ N: Number(N), I: tenth(Number(I)), t: t.slice(0, 3).map(Number).filter((v) => Number.isFinite(v) && v >= 0) }))
        .filter((r) => r.N > 0 && r.I > 0 && r.t.length);
    }
    state.moved = true;
    renderResults();
  },
};
