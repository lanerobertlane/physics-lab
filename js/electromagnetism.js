// Electromagnets & the motor effect: the field around a wire, solenoids and electromagnets, the electric bell, the motor effect
// (F = B I l and Fleming's left-hand rule), the DC motor, and electromagnetic induction.
// Everything is a 3D picture (js/scene3d.js) that turns when it's dragged, with a left hand (js/hand3d.js)
// that twists to match. The current is orange dots flowing from + to −; there are no dots and crosses.
// Axes: x to the right, y up, z towards you. Forces come from F = I × B, fields from the right-hand grip rule.

PK.header({
  title: 'Electromagnets & the motor effect',
  answers: true,
  spec: [
    { code: '4.7.2.1', text: 'Electromagnetism: the field around a wire and a solenoid; electromagnets and iron cores' },
    { code: '4.7.2.1', text: 'Interpreting diagrams of electromagnetic devices, such as an electric bell, to explain how they work', po: true },
    { code: '4.7.2.2', text: "Fleming's left-hand rule and F = B I l", ht: true },
    { code: '4.7.2.3', text: 'Electric motors: a coil of wire carrying a current in a magnetic field tends to rotate', ht: true },
    { code: '4.7.3.1', text: 'Induced potential: a p.d. is induced when a conductor moves relative to a magnetic field', po: true, ht: true },
    { code: '4.7.3.2', text: 'Uses of the generator effect: alternators and dynamos', po: true, ht: true },
    { code: 'KS3', text: 'Magnetic effect of a current, electromagnets, D.C. motors (principles only)' },
  ],
});

const $ = (id) => document.getElementById(id);
const canvas = $('em'), ctx = canvas.getContext('2d');
const R3 = S3D.renderer();
const V = S3D;   // vectors and shapes
let W = 736, H = 480, Z = 1;   // the canvas in CSS px, and how much bigger labels are on a big screen
const RED = '#d93025', BLUE = '#1f5fd1', COPPER = '#c87533', FLOW = '#ff9800', STEEL = '#98a2ae', PLUS = '#d93025';
let MINUS = '#30363f';   // the black lead, grey on a dark background
const pressed = (id) => document.querySelector(`#${id} [aria-pressed="true"]`).dataset.v;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

const S = {
  mode: 'wire',
  on: true,                                   // the switch on the first two tabs
  wire: { dir: 1, compasses: [[-2.2, 1.3], [2.7, 0.3], [0.4, -1.8]] },
  sol: { dir: 1, compasses: [[-3.9, 1.1], [3.9, -1], [0.3, 2.6]] },
  motor: { flipI: false, flipB: false, lift: 0 },
  dc: { dir: 1, flipB: false, theta: 0.35, omega: 0, held: false, goal: null },
  bell: { on: false, p: 0, ring: 0, goal: null, wait: false, shown: -1 },   // goal: where Next step stops; wait: stopped there
  ind: { mx: -3.4, flip: false, phase: 0, lastFlux: null, emf: 0, needle: 0, t: 0, trace: [], pole: null },
};
let flow = 0, flowCoil = 0;   // how far the dots of current have moved

function colours() {
  const dark = PK.isDark();
  MINUS = dark ? '#8c95a3' : '#30363f';
  return {
    surface: PK.cssVar('--surface'), surface2: PK.cssVar('--surface-2'), text: PK.cssVar('--text'), muted: PK.cssVar('--muted'), border: PK.cssVar('--border'),
    line: PK.cssVar('--t-magnetism'), force: PK.cssVar('--f3'), current: PK.cssVar('--f2'), grid: PK.cssVar('--grid'),
    card: dark ? '#39404e' : '#efe9d8', north: dark ? '#ff7468' : RED, south: dark ? '#7fadff' : BLUE, font: PK.cssVar('--font-body') || 'sans-serif',
  };
}

// ---------- Labels, drawn on top of the 3D picture ----------
function tag(c, text, x, y, col, size = 14, align = 'center', weight = 700) {
  ctx.font = `${weight} ${size * Z}px ${c.font}`; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.lineWidth = 4 * Z; ctx.lineJoin = 'round'; ctx.strokeStyle = c.surface; ctx.strokeText(text, x, y);
  ctx.fillStyle = col; ctx.fillText(text, x, y);
}
const tagAt = (c, cam, text, p, col, dx = 0, dy = 0, size = 14, align = 'center') => { const q = cam.see(p); tag(c, text, q.x + dx * Z, q.y + dy * Z, col, size, align); };
// The colour of a pole's letter: plain when the answer is hidden, so the colour doesn't give it away
const poleCol = (c, n) => (!PK.answersShown() ? c.text : n ? c.north : c.south);
// A label off to one side, with a thin line to the thing it names
function pointTo(c, cam, text, p, x, y, align) {
  const q = cam.see(p);
  ctx.strokeStyle = c.muted; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(x, y - 9 * Z); ctx.lineTo(q.x, q.y); ctx.stroke();
  ctx.fillStyle = c.muted; ctx.beginPath(); ctx.arc(q.x, q.y, 2.5, 0, 7); ctx.fill();
  tag(c, text, x, y, c.text, 13, align);
}
// A letter painted on the face of a magnet: o is the middle of the face, u and v its directions
function paint(cam, text, o, u, v, size, face) {
  if (V.dot(V.sub(cam.eye, o), face) <= 0.05) return;
  const p = cam.see(o), a = cam.see(V.add(o, V.times(u, 0.1))), b = cam.see(V.add(o, V.times(v, 0.1)));
  ctx.save();
  ctx.transform((a.x - p.x) * 10, (a.y - p.y) * 10, (b.x - p.x) * -10, (b.y - p.y) * -10, p.x, p.y);
  ctx.font = `800 ${size * 100}px sans-serif`; ctx.scale(0.01, 0.01);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; ctx.fillText(text, 0, size * 6);
  ctx.restore();
}

// ---------- Shapes used on more than one tab ----------
const NEEDLE = [1, -1].map((s) => V.mesh([0, 0, -0.36 * s, 0.09, 0, 0, -0.09, 0, 0], [0, 1, 0, 0, 1, 0, 0, 1, 0], [0, 1, 2]));
const magnetShape = (w, h, d) => R3.keep(`mag${w.toFixed(2)},${h}`, `${w},${h},${d}`, () => V.block(w, h, d, 0.09));
// Orange dots along a wire. They show the current flowing from + to −.
function dots(path, offset, r, m, gap = 0.45) { return V.along(path, gap, offset).map((p) => V.dotAt(m ? V.apply(m, p) : p, r, FLOW, { flat: true })); }
// An arrowhead on a wire, pointing the way the current goes, so a still picture shows it too
const ontoWire = (p, d, r = 0.19, l = 0.62) => ({ g: V.CONE, m: V.between(V.sub(p, V.times(d, l / 2)), V.add(p, V.times(d, l / 2)), r), col: FLOW, shine: 0.2 });
// The end of a lead: red for +, black for −
const sleeve = (a, b, plus, r = 0.15) => V.rod(a, b, r, plus ? PLUS : MINUS);
const speedOf = (I) => (I ? 0.5 + I * 0.42 : 0);   // how fast the dots move

// Plotting compasses lying on a card. Each needle swings to the field, or to the north with no current.
function compassShapes(list, fieldAt, dt) {
  const out = [];
  for (const cp of list) {
    const b = fieldAt(cp[0], cp[1]);
    const want = b && Math.hypot(...b) > 1e-9 ? Math.atan2(-b[0], -b[1]) : 0;   // turn about y from pointing away (north)
    if (cp[2] == null) { cp[2] = want; cp[3] = 0; }
    const off = Math.atan2(Math.sin(want - cp[2]), Math.cos(want - cp[2]));
    cp[3] += (off * 60 - cp[3] * 7) * dt; cp[2] += cp[3] * dt;
    const m = V.mul(V.move(cp[0], 0.17, cp[1]), V.turn('y', cp[2]));
    out.push({ g: V.CYL, m: V.mul(V.move(cp[0], 0, cp[1]), V.scale(0.46, 0.12, 0.46)), col: '#59626f' }, { g: V.CYL, m: V.mul(V.move(cp[0], 0.02, cp[1]), V.scale(0.39, 0.125, 0.39)), col: '#ffffff', flat: true },
      { g: NEEDLE[0], m, col: RED, flat: true }, { g: NEEDLE[1], m, col: '#8a919b', flat: true });
  }
  return out;
}
function dragCompass(i, cam, p, list, room, keepOut) {
  const q = cam.onPlane(p.x, p.y, [0, 0, 0], [0, 1, 0]);
  if (!q) return;
  const [x, z] = keepOut(clamp(q[0], -room[0], room[0]), clamp(q[2], -room[1], room[1]));
  list[i][0] = x; list[i][1] = z;
}
const findCompass = (list, cam, p) => list.findIndex((cp) => { const q = cam.see([cp[0], 0.1, cp[1]]); return Math.hypot(q.x - p.x, q.y - p.y) < Math.max(24, q.px * 0.5); });
// Field lines as thin tubes with arrowheads, all in one shape. lines: lists of [x, y, z], already spaced out.
function lineShape(lines, r, every) {
  const parts = [];
  for (const { pts, closed } of lines) {
    if (pts.length < 3) continue;
    parts.push([V.tube(pts, r, 6, closed), null]);
    for (const [a, b] of arrowsOn(pts, every, closed)) parts.push([V.CONE, V.between(a, b, r * 3.6)]);
  }
  return parts.length ? V.merge(parts) : V.mesh([], [], []);
}
function arrowsOn(pts, every, closed) {
  let total = 0; const at = [0], n = closed ? pts.length : pts.length - 1, out = [];
  for (let i = 0; i < n; i++) at.push(total += V.len(V.sub(pts[(i + 1) % pts.length], pts[i])));
  const k = Math.max(1, Math.round(total / every));
  for (let j = 0; j < k; j++) {
    const s = (total * (j + 0.5)) / k; let i = 0;
    while (at[i + 1] < s) i++;
    const a = pts[i], d = V.unit(V.sub(pts[(i + 1) % pts.length], a)), mid = V.add(a, V.times(d, s - at[i]));
    out.push([V.sub(mid, V.times(d, 0.11)), V.add(mid, V.times(d, 0.13))]);
  }
  return out;
}

// ---------- Fleming's left-hand rule ----------
// B, I and F are directions along the axes. The hand turns to the new position the short way round.
const handTurn = { now: null, from: null, to: null, f: 1, key: '' };
const quat = {
  of(x, y, z) {   // from three directions at right angles
    const m = [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]], t = m[0] + m[4] + m[8];
    if (t > 0) { const s = Math.sqrt(t + 1) * 2; return [(m[7] - m[5]) / s, (m[2] - m[6]) / s, (m[3] - m[1]) / s, s / 4]; }
    if (m[0] > m[4] && m[0] > m[8]) { const s = Math.sqrt(1 + m[0] - m[4] - m[8]) * 2; return [s / 4, (m[1] + m[3]) / s, (m[2] + m[6]) / s, (m[7] - m[5]) / s]; }
    if (m[4] > m[8]) { const s = Math.sqrt(1 + m[4] - m[0] - m[8]) * 2; return [(m[1] + m[3]) / s, s / 4, (m[5] + m[7]) / s, (m[2] - m[6]) / s]; }
    const s = Math.sqrt(1 + m[8] - m[0] - m[4]) * 2; return [(m[2] + m[6]) / s, (m[5] + m[7]) / s, s / 4, (m[3] - m[1]) / s];
  },
  mix(a, b, f) {
    let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
    if (d < 0) { b = b.map((v) => -v); d = -d; }
    if (d > 0.9995) return b;
    const t = Math.acos(d), s = Math.sin(t);
    return a.map((v, i) => (v * Math.sin((1 - f) * t) + b[i] * Math.sin(f * t)) / s);
  },
  matrix([x, y, z, w]) {
    return V.basis([1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w)], [2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w)], [2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y)]);
  },
};
function drawHand(c, rect, view, B, I, dt, side) {
  const F = V.cross(I, B), key = [B, I].join();
  if (key !== handTurn.key) {
    handTurn.key = key; handTurn.to = quat.of(B, F, I);
    handTurn.from = handTurn.now || handTurn.to; handTurn.f = handTurn.now ? 0 : 1;
  }
  handTurn.f = Math.min(1, handTurn.f + dt / 0.9);
  const e = handTurn.f * handTurn.f * (3 - 2 * handTurn.f);
  handTurn.now = quat.mix(handTurn.from, handTurn.to, e);
  // Its own softly coloured box
  ctx.fillStyle = c.surface2; ctx.beginPath(); ctx.roundRect(rect.x + 4, rect.y + 8, rect.w - 12, rect.h - 16, 12); ctx.fill();
  const box = { ...c, surface: c.surface2 }, mid = rect.x + rect.w / 2 - 2;
  tag(box, 'Fleming’s left-hand rule', rect.x + 18, rect.y + 27 * Z, c.text, 14, 'left');
  if (side) tag(box, side, rect.x + 18, rect.y + 47 * Z, c.muted, 13, 'left', 600);
  const top = (side ? 62 : 42) * Z;
  if (!PK.answersShown()) {
    tag(box, 'Use your own left hand.', mid, rect.y + rect.h / 2 - 12 * Z, c.muted, 14);
    tag(box, 'Show the answers to check.', mid, rect.y + rect.h / 2 + 12 * Z, c.muted, 14);
    return null;
  }
  const m = quat.matrix(handTurn.now), T = HAND3D.TIPS, turn = (p) => V.apply(m, p);
  const cam = V.camera({ ...view, at: turn([0.2, 0.25, 0.35]), half: [2.35, 2.35], rect: { x: rect.x, y: rect.y + top, w: rect.w - 4, h: rect.h - top - 16 } });
  const ar = (tip, d, l, col) => V.arrow(turn(V.add(tip, V.times(d, 0.13))), turn(V.add(tip, V.times(d, l))), 0.05, col);
  const list = [...HAND3D.shapes(m), ...ar(T.first, [1, 0, 0], 0.85, c.line), ...ar(T.second, [0, 0, 1], 0.95, c.current), ...ar(T.thumb, [0, 1, 0], 0.8, c.force)];
  return { cam, list, after() {
    if (handTurn.f < 1) return;
    // Each label just past the end of its arrow, kept inside the box
    for (const [tip, d, l, a, b, col] of [[T.first, [1, 0, 0], 1.0, 'First finger:', 'Field', c.line], [T.second, [0, 0, 1], 1.1, 'seCond finger:', 'Current', c.current], [T.thumb, [0, 1, 0], 0.95, 'thuMb:', 'Motion (force)', c.force]]) {
      const q = cam.see(turn(V.add(tip, V.times(d, l)))), o = cam.see(turn(tip)), up = q.y < o.y, at = Math.hypot(q.x - o.x, q.y - o.y) < 24;   // at: pointing straight at you
      ctx.font = `700 ${13 * Z}px ${c.font}`;
      const half = Math.max(ctx.measureText(a).width, ctx.measureText(b).width) / 2 + 8;
      const x = clamp(q.x, rect.x + half + 4, rect.x + rect.w - half - 8), y = clamp(q.y + (at ? 42 : up ? -20 : 12) * Z, rect.y + top + 8 * Z, rect.y + rect.h - 34 * Z);
      tag(box, a, x, y, col, 13); tag(box, b, x, y + 16 * Z, col, 13);
    }
  } };
}

// ---------- 1. Field around a wire ----------
const wireMode = {
  intro: 'A current in a wire makes a magnetic field around it: circles, with the wire in the middle. Drag the compasses around it.',
  flat: ['From above', 0, Math.PI / 2], start: [0.32, 0.5],
  label: 'A wire passing up through a card, with compasses on the card showing the circular magnetic field around it',
  cam: (view) => V.camera({ ...view, half: [4.85, 3.35], rect: { x: 0, y: 0, w: W, h: H } }),
  I: () => (S.on ? PK.num('w-i') * S.wire.dir : 0),   // + is up the wire
  shapes(c, dt) {
    const I = this.I(), a = Math.abs(I);
    const out = [{ g: R3.keep('card1', 1, () => V.block(8.4, 0.08, 5.7, 0.04)), m: V.move(0, -0.045, 0), col: c.card, flat: true }];
    // Circles at equal steps of field strength: B ∝ I / r, so they are closer together near the wire
    if (a) {
      out.push({ g: R3.keep('circles', I, () => {
        const lines = [];
        for (let n = 1; n < 14; n++) {
          const r = (1.25 * a) / n;
          if (r > 2.7) continue;
          if (r < 0.5) break;
          const N = 72; const pts = Array.from({ length: N }, (_, i) => { const t = ((I > 0 ? 1 : -1) * i * 2 * Math.PI) / N; return [r * Math.cos(t), 0.04, -r * Math.sin(t)]; });
          lines.push({ pts, closed: true });
        }
        return V.merge(lines.flatMap(({ pts }, k) => [[V.tube(pts, 0.026, 6, true), null], ...(pts[0][0] > 1.2 ? [0, 18, 36, 54] : [0, 36]).map((i) => [V.CONE, V.between(pts[(i + k * 5) % 72], V.add(pts[(i + k * 5) % 72], V.times(V.unit(V.sub(pts[(i + k * 5 + 1) % 72], pts[(i + k * 5) % 72])), 0.24)), 0.09)])]));
      }), col: c.line });
    }
    const top = S.wire.dir < 0;   // the + end is where the current goes in
    out.push(V.rod([0, -3, 0], [0, 3, 0], 0.1, COPPER, { shine: 0.3 }), sleeve([0, 2.5, 0], [0, 3.1, 0], top), sleeve([0, -3.1, 0], [0, -2.5, 0], !top));
    if (a) out.push(...dots([[0, -2.5, 0], [0, 2.5, 0]], flow * S.wire.dir, 0.135), ontoWire([0, 1.55, 0], [0, S.wire.dir, 0], 0.24));
    out.push(...compassShapes(S.wire.compasses, (x, z) => (a ? [(I * z), -(I * x)] : null), dt));
    return out;
  },
  after(c, cam, flat) {
    const top = S.wire.dir < 0, I = this.I();
    if (!flat) {
      tagAt(c, cam, top ? '+' : '−', [0, 3.1, 0], top ? c.north : c.text, 24, 0, 24);
      if (cam.back[1] < 0.6) tagAt(c, cam, top ? '−' : '+', [0, -3, 0], top ? c.text : c.north, 24, 0, 24);
      if (I) tagAt(c, cam, `current ${I > 0 ? 'up' : 'down'}`, [0, 1.55, 0], c.current, 22, 0, 14, 'left');
    } else if (I) tag(c, `current ${I > 0 ? 'up, towards you' : 'down, away from you'}`, W - 14, H - 14 * Z, c.current, 14, 'right');
    if (I) tagAt(c, cam, 'magnetic field', [1.6, 0, 2.1], c.line, 0, 10);
  },
  hit(cam, p) { const i = findCompass(S.wire.compasses, cam, p); return i >= 0 ? { k: 'compass', i } : null; },
  drag(h, cam, p) { dragCompass(h.i, cam, p, S.wire.compasses, [3.7, 2.35], (x, z) => { const r = Math.hypot(x, z) || 1; return r < 0.85 ? [(x / r) * 0.85, (z / r) * 0.85] : [x, z]; }); },
  info() {
    if (!S.on) return '<p>The switch is <b>off</b>. With no current there’s no field around the wire, so the compasses all point <b>north</b>.</p><p>Switch the current on and watch the needles. This is how you can show that a current has a magnetic effect.</p>';
    const up = S.wire.dir > 0;
    return `<p>The current flows <b>${up ? 'up' : 'down'}</b> the wire, so the field goes <b>${PK.ans(up ? 'anticlockwise' : 'clockwise')}</b> when you look from above.</p>
      <p>The circles are closer together near the wire, where the field is <b>${PK.ans('stronger')}</b>. A bigger current makes the field stronger everywhere.</p>`;
  },
  explain: `<ul>
      <li>When a current flows through a wire, there’s a <b>magnetic field</b> around the wire. The field lines are <b>circles</b>, centred on the wire.</li>
      <li>The field is <b>strongest close to the wire</b> and gets weaker further away.</li>
      <li>A <b>bigger current</b> makes a stronger field. <b>Reversing</b> the current reverses the field.</li>
      <li>To show it: put the wire through a card, place plotting compasses around it and switch on. The needles turn to follow the circles.</li>
      <li class="beyond"><b>Right-hand grip rule:</b> point your right thumb along the current, and your fingers curl the way the field goes.</li>
    </ul>`,
};

// ---------- 2. Solenoid & electromagnet ----------
// The coil lies through a card. Its field on the card is worked out from the places where the wire crosses it.
const SOL_L = 4.6, SOL_R = 1.05;
const solI = () => (S.on ? PK.num('s-i') : 0);
const isBar = () => pressed('s-kind') === 'bar';
function solField(n, dir) {
  const cross = [];
  for (let i = 0; i < n; i++) cross.push([-SOL_L / 2 + (SOL_L * (i + 0.25)) / n, SOL_R, -dir], [-SOL_L / 2 + (SOL_L * (i + 0.75)) / n, -SOL_R, dir]);
  const at = (x, z) => { let bx = 0, bz = 0; for (const [cx, cz, I] of cross) { const dx = x - cx, dz = z - cz, r2 = dx * dx + dz * dz + 0.004; bx += (I * dz) / r2; bz -= (I * dx) / r2; } return [bx, bz]; };
  return { at, cross };
}
function solLines(n, dir, count) {
  const { at, cross } = solField(n, dir), lines = [];
  const trace = (z0) => {
    const run = (sign) => {
      const pts = []; let x = 0, z = z0;
      for (let i = 0; i < 1400; i++) {
        const [bx, bz] = at(x, z), m = Math.hypot(bx, bz) || 1;
        x += (sign * bx * 0.05) / m; z += (sign * bz * 0.05) / m;
        if (i % 4 === 3) pts.push([x, 0.045, z]);
        if (Math.abs(x) > 5.4 || Math.abs(z) > 3.7 || cross.some((q) => Math.hypot(x - q[0], z - q[1]) < 0.09)) return { pts, closed: false };
        if (i > 60 && Math.abs(x) < 0.06 && Math.abs(z - z0) < 0.16) return { pts, closed: true };
      }
      return { pts, closed: false };
    };
    const f = run(1);
    if (f.closed) return f;
    return { pts: [...run(-1).pts.reverse(), [0, 0.045, z0], ...f.pts], closed: false };
  };
  for (let k = 0; k < count; k++) lines.push(trace(-SOL_R * 0.8 + (k * SOL_R * 1.6) / (count - 1)));
  return lineShape(lines, 0.022, 2.6);
}
const strength = () => solI() * PK.num('s-n') * ($('s-core').checked ? 20 : 1);
const lineCount = () => 3 + 2 * Math.round(1.8 * Math.log10(Math.max(1, strength() / 2)));
const solenoidMode = {
  intro: 'Wind the wire into a coil (a solenoid) and the field gets much stronger. Add an iron core to make an electromagnet.',
  flat: ['From above', 0, Math.PI / 2], start: [0.2, 0.72],
  label: 'A coil of wire lying through a card, with its magnetic field shown on the card',
  cam: (view) => V.camera({ ...view, at: [0, 0.1, 0], half: [6.1, 3.95], rect: { x: 0, y: 0, w: W, h: H } }),
  shapes(c, dt) {
    const bar = isBar(), I = solI(), n = PK.num('s-n'), dir = S.sol.dir, out = [];
    const live = bar || I > 0, count = bar ? 9 : lineCount(), turns = bar ? 10 : n;
    out.push({ g: R3.keep('card2', 1, () => V.block(11, 0.06, 7.6, 0.03)), m: V.move(0, -0.035, 0), col: c.card, a: 0.82, flat: true });
    if (live) out.push({ g: R3.keep('solLines', [turns, dir, count].join(), () => solLines(turns, dir, count)), col: c.line });
    if (bar) {
      const g = magnetShape(SOL_L / 2, 1.3, 1.3);
      out.push({ g, m: V.move(SOL_L / 4, 0, 0), col: dir > 0 ? RED : BLUE, shine: 0.15 }, { g, m: V.move(-SOL_L / 4, 0, 0), col: dir > 0 ? BLUE : RED, shine: 0.15 });
    } else {
      const path = R3.keepPath('helix', n, () => {
        const pts = [[-SOL_L / 2, 3.1, 0], [-SOL_L / 2, SOL_R + 0.25, 0]], per = 32;
        for (let i = 0; i <= n * per; i++) { const f = (i / per) * 2 * Math.PI; pts.push([-SOL_L / 2 + (SOL_L * i) / (n * per), SOL_R * Math.cos(f), SOL_R * Math.sin(f)]); }
        pts.push([SOL_L / 2, SOL_R + 0.25, 0], [SOL_L / 2, 3.1, 0]);
        return pts;
      });
      out.push({ g: R3.keep('helix', n, () => V.tube(path, 0.062, 8)), col: COPPER, shine: 0.3 });
      out.push(sleeve([-SOL_L / 2, 2.5, 0], [-SOL_L / 2, 3.1, 0], dir > 0, 0.12), sleeve([SOL_L / 2, 2.5, 0], [SOL_L / 2, 3.1, 0], dir < 0, 0.12));
      if (I) out.push(...dots(path, flow * dir, 0.09, null, 0.62), ontoWire([-SOL_L / 2, 1.9, 0], [0, -dir, 0]), ontoWire([SOL_L / 2, 1.9, 0], [0, dir, 0]));
      if ($('s-core').checked) out.push(V.rod([-SOL_L / 2 - 0.55, 0, 0], [SOL_L / 2 + 0.55, 0, 0], 0.66, STEEL, { a: 0.62, shine: 0.4 }));
    }
    const { at } = R3.keepPath('solField', [turns, dir].join(), () => solField(turns, dir));
    out.push(...compassShapes(S.sol.compasses, (x, z) => (live ? at(x, z) : null), dt));
    return out;
  },
  after(c, cam, flat) {
    const bar = isBar(), dir = S.sol.dir, north = dir > 0 ? 1 : -1;
    if (bar) {
      for (const s of [1, -1]) {
        const t = s === north ? 'N' : 'S';
        paint(cam, t, [s * SOL_L * 0.32, 0.33, 0.66], [1, 0, 0], [0, 1, 0], 0.5, [0, 0, 1]);
        paint(cam, t, [s * SOL_L * 0.32, 0.66, 0], [1, 0, 0], [0, 0, -1], 0.8, [0, 1, 0]);
      }
      return;
    }
    if (!flat) for (const s of [-1, 1]) tagAt(c, cam, s === -dir ? '+' : '−', [s * SOL_L / 2, 2.8, 0], s === -dir ? c.north : c.text, 22, 0, 24);
    if (!solI()) return;
    for (const s of [1, -1]) tagAt(c, cam, PK.ansText(s === north ? 'N' : 'S'), [s * (SOL_L / 2 + ($('s-core').checked ? 1 : 0.7)), 0.1, 0], poleCol(c, s === north), 0, 0, 30);
  },
  hit(cam, p) { const i = findCompass(S.sol.compasses, cam, p); return i >= 0 ? { k: 'compass', i } : null; },
  drag(h, cam, p) {
    dragCompass(h.i, cam, p, S.sol.compasses, [4.9, 3.2], (x, z) => {
      const ex = SOL_L / 2 + 1, ez = SOL_R + 0.55;
      if (Math.abs(x) >= ex || Math.abs(z) >= ez) return [x, z];
      return ez - Math.abs(z) < ex - Math.abs(x) ? [x, Math.sign(z || 1) * ez] : [Math.sign(x || 1) * ex, z];
    });
  },
  info() {
    const dir = S.sol.dir;
    if (isBar()) return `<p>The field <b>outside</b> a coil has the same shape as the field around a bar magnet: out of the <b>north</b> pole and round to the <b>south</b> pole.</p><p>Tap <b>Coil of wire</b> to swap back and compare them. The coil has one big advantage: it can be switched off.</p>`;
    if (!S.on) return '<p>The switch is <b>off</b>, so there’s no field and the compasses all point <b>north</b>. An electromagnet can be turned on and off; a bar magnet can’t.</p>';
    const clips = Math.min(40, Math.round(PK.num('s-i') * PK.num('s-n') * ($('s-core').checked ? 0.6 : 0.03)));
    return `<dl class="readout"><dt>North pole</dt><dd>${PK.ans(dir > 0 ? 'right-hand end' : 'left-hand end')}</dd><dt>Paperclips it could hold</dt><dd>${PK.ans(String(clips))}</dd></dl>
      <p>${$('s-core').checked ? 'The iron core becomes a magnet too, so the field is much stronger: this is an <b>electromagnet</b>.' : 'Inside the coil the field lines are straight and evenly spaced: the field there is <b>strong and uniform</b>.'} More lines, closer together, mean a stronger field.</p>
      <p class="note">Try it with real paperclips in <a href="electromagnet.html">Electromagnet strength</a>.</p>`;
  },
  explain: `<ul>
      <li>A coil of wire carrying a current is called a <b>solenoid</b>. The fields from all the turns add together, so it’s stronger than a straight wire.</li>
      <li>The field <b>inside</b> is strong and <b>uniform</b> (the same strength and direction everywhere).</li>
      <li>The field <b>outside</b> has the same shape as a <b>bar magnet’s</b>, with a north pole at one end and a south pole at the other. Reversing the current swaps the poles.</li>
      <li>A solenoid with an <b>iron core</b> is an <b>electromagnet</b>. The iron makes it much stronger.</li>
      <li>To make it stronger: a <b>bigger current</b>, <b>more turns</b> or an <b>iron core</b>.</li>
      <li>It can be switched off, so electromagnets are used in electric bells, scrapyard cranes, door locks and relays.</li>
    </ul>`,
};

// ---------- 3. Electric bell ----------
// The current goes from the battery, through the switch, both coils, the springy strip and the armature, then
// across the contact to the screw and back. p is how far through one ring it is (0 to 1), and bend is how far
// the armature has swung: 0 when the contact is closed, and 1 when the hammer is on the gong.
const PIVOT = [-0.45, 2.6, 0], SWING = 0.2, BREAK = 0.35, BRASS = '#d6a92e', IRON = '#5b6671';
const STAGES = [0.24, 0.44, 0.62, 0.95];   // where each of the four steps ends
const bellMode = {
  intro: 'Push the switch and the electromagnet makes the hammer hit the gong over and over. Go one step at a time to see how.',
  flat: ['From the front', 0, 0], start: [0.3, 0.16],
  label: 'An electric bell: a battery, a switch, an electromagnet, an iron armature on a springy strip with a hammer, a contact and a gong',
  cam: (view) => V.camera({ ...view, at: [0.05, 0.02, 0], half: [5.6, 3.85], rect: { x: 0, y: 0, w: W, h: H } }),
  fast: () => pressed('b-speed') === 'fast',
  bend() {
    const p = S.bell.p, [a, b, c, d] = STAGES, u = clamp((p - a) / (b - a), 0, 1), v = clamp((p - c) / (d - c), 0, 1);
    return p < c ? u * u : 1 - v * v * (3 - 2 * v);
  },
  current() { return S.bell.on && this.bend() <= BREAK; },
  stage: () => (S.bell.p >= STAGES[3] ? 3 : STAGES.findIndex((s) => S.bell.p <= s + 1e-6)),
  move(dt) {
    const s = S.bell, was = s.p, fast = this.fast();
    if (s.on || s.p > 0) {
      s.p += dt / (fast ? 0.14 : 6);
      if (s.goal != null && s.p >= s.goal) { s.p = s.goal; s.goal = null; s.wait = true; }
      if (was < STAGES[1] && s.p >= STAGES[1]) { s.ring = 1; ding(); }
      if (s.p >= 1) s.p = s.on ? s.p % 1 : 0;
      if (!s.on && was < STAGES[0]) s.p = 0;   // let go before the armature moved
    }
    s.ring = Math.max(0, s.ring - dt / 1.2);
    const st = s.on ? this.stage() : -1;
    if (st !== s.shown) { s.shown = st; if (!fast) renderInfo(); }
  },
  // The parts of the circuit that don't move: from + of the battery to the strip, and from the screw back to −
  coil(y, back) {
    const pts = [], N = 8 * 24;
    for (let i = 0; i <= N; i++) { const f = i / N, a = f * 16 * Math.PI; pts.push([-3 + 1.6 * f, y + 0.47 * Math.cos(a), 0.47 * Math.sin(a)]); }
    return back ? pts.reverse() : pts;
  },
  wires() {
    return R3.keepPath('bellWires', 1, () => {
      const z = -0.3;
      return {
        a: V.bend([[3.75, -2.5, 0], [4.3, -2.5, z], [4.3, -0.05, z]], 0.2),
        b: [...V.bend([[4.3, 1.45, z], [4.3, 3.2, z], [-4.25, 3.2, z], [-4.25, 0.42, z], [-3.25, 0.42, z]], 0.2), ...this.coil(-0.05, false), ...this.coil(1.15, true), ...V.bend([[-3.1, 1.62, z], [-3.1, 2.75, z], [-0.7, 2.75, z]], 0.2)],
        c: V.bend([[1.35, 0.2, 0], [1.65, 0.2, z], [1.65, -2.5, z], [1.95, -2.5, 0]], 0.2),
      };
    });
  },
  shapes(c, dt) {
    const s = S.bell;
    if (!s.wait) this.move(dt);
    const th = this.bend() * SWING, on = this.fast() ? s.on : this.current(), w = this.wires(), out = [], z = -0.55;
    const m = V.mul(V.move(...PIVOT), V.turn('z', -th), V.move(-PIVOT[0], -PIVOT[1], 0)), at = (p) => V.apply(m, p);
    const wood = FIG.made().wood;
    out.push({ g: R3.keep('bellBoard', 1, () => V.block(10.1, 7.1, 0.2, 0.08)), m: V.move(0.05, 0, z), col: wood, flat: true });
    // Battery: two cells, with + on the right
    for (const x of [1.95, 2.85]) out.push(V.rod([x, -2.5, 0], [x + 0.5, -2.5, 0], 0.36, '#1b1e24'), V.rod([x + 0.5, -2.5, 0], [x + 0.84, -2.5, 0], 0.36, BRASS), V.rod([x + 0.84, -2.5, 0], [x + 0.92, -2.5, 0], 0.12, '#bfc5cf'));
    // Wires, the switch, and the coils on their iron cores
    for (const [k, path] of Object.entries(w)) out.push({ g: R3.keep(`bell-${k}`, 1, () => V.tube(path, 0.062, 8)), col: COPPER, shine: 0.3 });
    const open = s.on ? 0 : 0.6, tip = [4.3 - 1.5 * Math.sin(open), -0.05 + 1.5 * Math.cos(open), z + 0.3];
    out.push(V.rod([4.3, -0.05, z + 0.1], [4.3, -0.05, z + 0.45], 0.16, BRASS), V.rod([4.3, 1.45, z + 0.1], [4.3, 1.45, z + 0.3], 0.16, BRASS), V.rod([4.3, -0.05, z + 0.35], tip, 0.09, STEEL), V.dotAt(V.add(tip, [0, 0, 0.1]), 0.2, PLUS));
    for (const y of [1.15, -0.05]) out.push(V.rod([-3.2, y, 0], [-1.12, y, 0], 0.33, STEEL, { shine: 0.4 }));
    out.push({ g: R3.keep('yoke', 1, () => V.block(0.34, 2, 0.8, 0.05)), m: V.move(-3.3, 0.55, 0), col: STEEL, shine: 0.3 });
    // The gong, and the block that holds the top of the strip
    out.push({ g: R3.keep('gong', 1, () => V.ball(40)), m: V.mul(V.move(-2.86, -2.3, -0.15), V.scale(1.14, 1.14, 0.42)), col: BRASS, shine: 0.6 }, V.dotAt([-2.86, -2.3, 0.26], 0.12, STEEL));
    out.push({ g: R3.keep('holder', 1, () => V.block(0.6, 0.45, 0.7, 0.05)), m: V.move(PIVOT[0], PIVOT[1] + 0.15, -0.1), col: BRASS, shine: 0.3 });
    // The strip, armature and hammer swing together
    out.push({ g: R3.keep('strip', 1, () => V.block(0.07, 1.1, 0.5, 0.02)), m: V.mul(m, V.move(-0.45, 2.05, 0)), col: '#c3cad6', shine: 0.5 },
      { g: R3.keep('armature', 1, () => V.block(0.26, 2, 0.7, 0.05)), m: V.mul(m, V.move(-0.45, 0.55, 0)), col: IRON, shine: 0.3 },
      V.rod(at([-0.45, -0.45, 0]), at([-0.45, -2.1, 0]), 0.055, STEEL), V.dotAt(at([-0.45, -2.3, 0]), 0.26, IRON, { shine: 0.3 }));
    // A thin springy contact on the armature. It keeps touching the screw until the armature is part of the way over
    const face = at([-0.32, 0.2, 0]), touch = [Math.min(0, face[0] + 0.32 + BREAK * 2.4 * SWING), 0.2, 0], top = at([-0.32, 1.1, 0]);
    out.push(V.rod(top, touch, 0.05, BRASS), V.dotAt(touch, 0.11, '#e9edf1'));
    out.push(V.rod([0.1, 0.2, 0], [1.35, 0.2, 0], 0.11, BRASS, { shine: 0.3 }), { g: V.CONE, m: V.between([0.12, 0.2, 0], [0, 0.2, 0], 0.11), col: BRASS }, { g: R3.keep('post', 1, () => V.block(0.32, 0.75, 0.9, 0.05)), m: V.move(0.85, 0.2, -0.1), col: BRASS, shine: 0.3 });
    if (on) {
      const f = 0.42;
      const path = [...w.a, [4.3, -0.05, 0], [4.3, 1.45, 0], ...w.b, [-0.45, 2.75, f], ...[[-0.45, 2.3, f], [-0.45, 1.1, f]].map(at), [touch[0], 0.2, 0.12], [0.2, 0.2, 0.14], ...w.c];
      out.push(...dots(path, flow, 0.095, null, 0.55), ontoWire([0.4, 3.2, -0.3], [-1, 0, 0]));
      if (!this.fast() && this.stage() < 2) out.push(...V.arrow([-0.6 + (at([-0.45, 0.55, 0])[0] + 0.45), 0.55, 0.62], [-1.75, 0.55, 0.62], 0.075, c.force));
    }
    if (!this.fast() && s.on && this.stage() === 3) out.push(...V.arrow([at([-0.45, 0.55, 0])[0] + 0.1, 0.55, 0.62], [0.75, 0.55, 0.62], 0.075, c.force));
    return out;
  },
  after(c, cam) {
    const s = S.bell, name = (t, p, align = 'center', dx = 0) => tagAt(c, cam, t, p, c.text, dx, 0, 13, align);
    // Sound spreading from the gong
    const o = cam.see([-2.86, -2.3, 0]), r0 = o.px * 1.15, ring = this.fast() && s.on ? 0.7 : s.ring;
    if (ring) {
      ctx.save(); ctx.strokeStyle = c.force; ctx.lineWidth = 2.5 * Z; ctx.globalAlpha = Math.min(1, ring * 1.4);
      for (const k of [1, 2, 3]) { ctx.beginPath(); ctx.arc(o.x, o.y, r0 + 9 * k * Z, Math.PI * 0.82, Math.PI * 1.18); ctx.stroke(); }
      ctx.restore();
    }
    name('electromagnet', [-2.15, 2.12, 0]); name('springy strip', [-0.2, 2.2, 0], 'left'); name('iron armature', [-0.2, 1.5, 0], 'left');
    name('contact', [0.2, -0.3, 0]); name('hammer', [0, -2.3, 0], 'left', 4); name('gong', [-2.86, -2.75, 0.3]);
    name('battery', [2.85, -3.12, 0]); name('switch', [4.05, -0.4, 0], 'right');
    tagAt(c, cam, '−', [1.75, -2.05, 0], c.text, 0, 0, 20); tagAt(c, cam, '+', [3.98, -2.05, 0], c.north, 0, 0, 20);
  },
  hit(cam, p) { const q = cam.see([4.1, 0.75, 0]); return Math.abs(p.x - q.x) < q.px * 0.8 && Math.abs(p.y - q.y) < q.px ? { k: 'switch' } : null; },
  drag() {},
  tap: (h) => { if (h.k === 'switch') bellSwitch(!S.bell.on); },
  info() {
    const st = S.bell.on && !this.fast() ? this.stage() : -1;
    const steps = [
      `The switch is pushed, so the circuit is <b>${PK.ans('complete')}</b>. A current flows through the coils and the electromagnet is <b>on</b>.`,
      `The electromagnet <b>${PK.ans('attracts')}</b> the iron armature, and the hammer hits the gong.`,
      `The armature has moved away from the screw, so the contact is open and the circuit is <b>${PK.ans('broken')}</b>. The electromagnet is <b>${PK.ans('off')}</b>.`,
      `The <b>${PK.ans('springy strip')}</b> pulls the armature back. The contact closes, and it all happens again.`];
    return `<ol class="bell-steps">${steps.map((t, i) => `<li${i === st ? ' class="now"' : ''}>${t}</li>`).join('')}</ol><p class="note" style="margin:8px 0 0">This keeps going for as long as the switch is pushed.</p>`;
  },
  explain: `<ul>
      <li>The armature is made of <b>iron</b>, so it’s attracted to the electromagnet, but only while the current is on.</li>
      <li>The bell turns its own electromagnet off each time the hammer hits the gong. That’s what makes it ring over and over, instead of just once.</li>
      <li>A <b>stronger electromagnet</b> (a bigger current, or more turns on the coils) pulls the armature harder, so the bell is louder.</li>
      <li>It still works if the battery is turned round: iron is attracted to either pole of a magnet.</li>
    </ul>`,
};
function bellButtons() { $('bell-press').textContent = S.bell.on ? 'Let go of the switch' : 'Push the switch'; }
function bellSwitch(on) { Object.assign(S.bell, { on, goal: null, wait: false }); if (on) startSound(); bellButtons(); renderInfo(); }

// The sound of the gong. An iPad on silent only plays it with a silent clip running alongside
let bellAudio = null, quiet = null;
function silence() {
  const n = 8000, b = new DataView(new ArrayBuffer(44 + n)), put = (at, s) => [...s].forEach((ch, i) => b.setUint8(at + i, ch.charCodeAt(0)));
  put(0, 'RIFF'); b.setUint32(4, 36 + n, true); put(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true);
  b.setUint32(24, 8000, true); b.setUint32(28, 8000, true); b.setUint16(32, 1, true); b.setUint16(34, 8, true); put(36, 'data'); b.setUint32(40, n, true);
  for (let i = 0; i < n; i++) b.setUint8(44 + i, 128);
  return new Blob([b], { type: 'audio/wav' });
}
function startSound() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!$('b-sound').checked || !AC) return;
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* not supported */ }
  if (!quiet) { quiet = new Audio(URL.createObjectURL(silence())); quiet.loop = true; }
  quiet.play().catch(() => {});
  bellAudio = bellAudio || new AC();
  if (bellAudio.state === 'suspended') bellAudio.resume();
}
function ding() {
  if (!$('b-sound').checked || !bellAudio) return;
  const t = bellAudio.currentTime;
  for (const [f, v, d] of [[1250, 0.28, 0.9], [2510, 0.18, 0.6], [3720, 0.1, 0.35]]) {
    const o = bellAudio.createOscillator(), g = bellAudio.createGain();
    o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0005, t + d);
    o.connect(g); g.connect(bellAudio.destination); o.start(t); o.stop(t + d);
  }
}

// ---------- 4. The motor effect ----------
const GAP = 1.35;   // from the middle to each magnet
const motorMode = {
  intro: 'A wire carrying a current in a magnetic field feels a force. Your left hand shows which way, and F = B I l gives its size.',
  flat: ['From the front', 0, 0], start: [0.42, 0.34],
  label: 'A wire between the poles of two magnets, with a left hand showing the directions of the field, the current and the force',
  split: () => W * (W > 900 ? 0.64 : 0.6),
  cam(view) { return V.camera({ ...view, half: [3.3, 3.3], at: [0, 0, 0], rect: { x: 0, y: 0, w: this.split(), h: H } }); },
  dirs() {
    const B = [S.motor.flipB ? -1 : 1, 0, 0], I = [0, 0, S.motor.flipI ? -1 : 1];
    return { B, I, F: V.cross(I, B) };
  },
  force: () => PK.num('m-b') * PK.num('m-i') * PK.num('m-l'),
  shapes(c, dt, cam) {
    const s = S.motor, { B, I, F } = this.dirs(), f = this.force(), b = PK.num('m-b'), d = 1 + PK.num('m-l') * 8.8, shown = PK.answersShown();
    const want = f && shown ? F[1] * Math.min(0.75, 0.22 + f * 1.6) : 0;
    s.lift += (want - s.lift) * Math.min(1, dt * 4);
    const y = s.lift, end = 2.45, out = [];
    const g = magnetShape(1.4, 2.4, d), solid = Math.abs(cam.back[0]) > 0.55 ? Math.sign(cam.back[0]) : 0;   // seen from the side, look through the near magnet
    for (const k of [-1, 1]) out.push({ g, m: V.move(k * (GAP + 0.7), 0, 0), col: k * B[0] < 0 ? RED : BLUE, a: k === solid ? 0.4 : 1, shine: 0.12 });
    // The field between the poles: more lines for a bigger B
    if ($('m-comb').checked && PK.num('m-i')) out.push({ g: R3.keep('catapult', [b, PK.num('m-i'), s.flipI, s.flipB, Math.round(y * 25)].join(), () => combined(B[0], I[2], b, PK.num('m-i'), y)), col: c.line });
    else {
      const ny = 2 + Math.round(b * 5), nz = Math.max(2, Math.round(d / 0.8));
      out.push({ g: R3.keep('uniform', [ny, nz, d, B[0]].join(), () => {
        const parts = [];
        for (let i = 0; i < ny; i++) for (let j = 0; j < nz; j++) {
          const yy = -0.95 + (1.9 * i) / (ny - 1), z = (d - 0.4) * ((j + 0.5) / nz - 0.5);
          parts.push([V.CYL, V.between([-GAP, yy, z], [GAP, yy, z], 0.018)], [V.CONE, V.between([0.5 * B[0], yy, z], [0.74 * B[0], yy, z], 0.07)]);
        }
        return V.merge(parts);
      }), col: c.line });
    }
    // The wire, and loose leads that let it move: the back one goes up and the front one down, so both can be
    // seen. The + end is where the current goes in.
    out.push(V.rod([0, y, -end], [0, y, end], 0.09, COPPER, { shine: 0.3 }));
    for (const k of [-1, 1]) {
      const plus = k * I[2] < 0;
      out.push({ g: R3.keep(`lead${k}`, Math.round(y * 60), () => V.tube(V.bend([[0, y, k * end], [0, y, k * (end + 0.55)], [0, -1.75 * k, k * (end + 0.55)]], 0.5, 10), 0.06, 8)), col: plus ? PLUS : MINUS });
    }
    if (PK.num('m-i')) out.push(...dots([[0, y, -end], [0, y, end]], flow * I[2], 0.125), ontoWire([0, y, d / 2 + 0.5], I, 0.23, 0.8));
    if (f && shown) out.push(...V.arrow([0, y + F[1] * 0.12, 0], [0, y + F[1] * (0.85 + Math.min(1.1, f * 2)), 0], 0.075, c.force));
    return out;
  },
  after(c, cam, flat) {
    const { B, I, F } = this.dirs(), f = this.force(), y = S.motor.lift, shown = PK.answersShown(), d = 1 + PK.num('m-l') * 8.8;
    for (const k of [-1, 1]) paint(cam, k * B[0] < 0 ? 'N' : 'S', [k * (GAP + 0.7), 0, d / 2], [1, 0, 0], [0, 1, 0], 0.95, [0, 0, 1]);
    if (!flat) for (const k of [-1, 1]) tagAt(c, cam, k * I[2] < 0 ? '+' : '−', [0, -1.75 * k, k * 3], k * I[2] < 0 ? c.north : c.text, k < 0 ? 16 : 18, 0, 24);
    if (PK.num('m-i')) {
      if (flat) tagAt(c, cam, `current ${I[2] > 0 ? 'towards you' : 'away from you'}`, [0, -1.75 * F[1], d / 2], c.current, 12, 0, 14, 'left');
      else tagAt(c, cam, 'current', [0, y, d / 2 + 0.45], c.current, -16, -16, 14, 'right');
    }
    if (f) tagAt(c, cam, shown ? 'force' : 'force?', [0, y + F[1] * (shown ? 1 + Math.min(1.1, f * 2) : 0.6), 0], c.force, 0, -10 * F[1], 15);
    tagAt(c, cam, 'magnetic field', [0, -1.2 * (f && F[1] < 0 && shown ? -1 : 1), d / 2 - 0.3], c.line, 0, f && F[1] < 0 && shown ? -4 : 6, 13);
  },
  hand() { return PK.num('m-i') ? { ...this.dirs() } : null; },
  noHand: 'No current, so no force',
  hit: () => null,
  info() {
    const B = PK.num('m-b'), I = PK.num('m-i'), l = PK.num('m-l'), F = this.force(), up = this.dirs().F[1] > 0;
    return `<div class="working" style="margin:0 0 10px">F = B I l<br>F = ${B} × ${I} × ${l}<br>F = <b>${PK.ans(`${parseFloat(F.toFixed(4))} N`)}</b>${F ? ` ${PK.ans(up ? 'upwards' : 'downwards')}` : ''}</div>
      <p>Hold your <b>left</b> hand with your thumb and first two fingers at right angles:</p>
      <p><b class="k-field">F</b>irst finger: <b class="k-field">field</b>, from N to S<br>se<b class="k-current">C</b>ond finger: <b class="k-current">current</b>, from + to −<br>thu<b class="k-force">M</b>b: <b class="k-force">motion</b>, the way the force pushes</p>`;
  },
  explain: `<ul>
      <li>When a wire carrying a current is in a magnetic field, the wire and the magnet push on each other. This is the <b>motor effect</b>.</li>
      <li>The force is at <b>right angles</b> to both the field and the current. <b>Fleming’s left-hand rule</b> shows which way it acts.</li>
      <li>Reverse the current <b>or</b> the field and the force reverses. Reverse <b>both</b> and it’s the same as before.</li>
      <li>The force is bigger with a <b>stronger field</b> (B), a <b>bigger current</b> (I) or a <b>longer wire in the field</b> (l).</li>
      <li>F = B I l works when the wire is at right angles to the field. If the wire is <b>parallel</b> to the field, there’s no force.</li>
    </ul>`,
};
// The magnets' field and the wire's own field added together, on a slice across the middle of the wire
function combined(bx, iz, B, I, y) {
  const lines = [], B0 = bx * B * 2.2, k = iz * I * 0.26;
  for (let n = 0; n < 9; n++) {
    let x = -GAP, yy = -1.1 + (2.2 * n) / 8;
    const pts = [[x, yy, 0]];
    for (let i = 0; i < 400; i++) {
      const dx = x, dy = yy - y, r2 = dx * dx + dy * dy + 0.01;
      const fx = B0 - (k * dy) / r2, fy = (k * dx) / r2, m = Math.hypot(fx, fy) * Math.sign(B0) || 1;
      x += (fx / m) * 0.03; yy += (fy / m) * 0.03;
      if (x > GAP || x < -GAP - 0.01 || Math.hypot(x, yy - y) < 0.12) break;
      if (i % 3 === 2) pts.push([x, yy, 0]);
    }
    if (bx < 0) pts.reverse();
    lines.push({ pts, closed: false });
  }
  return lineShape(lines, 0.022, 1.5);
}

// ---------- 5. DC motor ----------
const COIL_R = 1.45, COIL_Z = 1.55, RING_Z = 2.35;   // half the coil's width and depth, and where the commutator starts
const GAP_ANGLE = 0.14;   // the brushes are over the gaps within this angle of upright
const dcMode = {
  intro: 'One side of the coil is pushed up and the other is pushed down, so it turns. Hold it still, or step it round, to see why.',
  flat: ['From the front', 0, 0], start: [0.34, 0.46],
  label: 'A DC motor: a coil on an axle between two magnets, joined to a battery by brushes and a commutator, with a left hand',
  split: () => (pressed('d-hand') === 'off' ? W : W * (W > 900 ? 0.66 : 0.62)),
  cam(view) { return V.camera({ ...view, half: [3.95, 3.5], at: [0, -0.62, 0.3], rect: { x: 0, y: 0, w: this.split(), h: H } }); },
  // Which way the current goes in the side of the coil that starts on the right: −1 is away from you
  sense() {
    const s = S.dc, cs = Math.cos(s.theta);
    if (pressed('d-ring') === 'slip') return -s.dir;
    if (Math.abs(cs) < Math.sin(GAP_ANGLE)) return 0;
    return cs > 0 ? -s.dir : s.dir;
  },
  push: () => PK.num('d-i') * PK.num('d-n') * Number(pressed('d-mag')),   // how big the forces are
  step(dt) {
    const s = S.dc, b = s.flipB ? -1 : 1, turning = this.sense() * b * Math.cos(s.theta) * this.push();   // up is + on the right-hand side
    if (s.goal != null) {
      const left = s.goal - s.theta, go = Math.sign(left) * Math.min(Math.abs(left), dt * 1.5);
      s.theta += go; s.omega = 0;
      if (Math.abs(s.goal - s.theta) < 1e-4) { s.theta = s.goal; s.goal = null; renderInfo(); }
    } else if (s.held) s.omega = 0;
    else { s.omega += (turning * 0.3 - s.omega * 0.8) * dt; s.theta += s.omega * dt; }
  },
  path() {
    const n = PK.num('d-n');
    return R3.keepPath('coil', n, () => {
      const pts = [[0.36, 0, RING_Z], [0.3, 0, COIL_Z + 0.4]];
      for (let k = 0; k < n; k++) {
        const r = COIL_R - k * 0.12, z = COIL_Z - k * 0.12;
        pts.push([r, 0, z], [r, 0, -z], [-r, 0, -z], [-r, 0, k === n - 1 ? COIL_Z : z]);
      }
      pts.push([-0.3, 0, COIL_Z + 0.4], [-0.36, 0, RING_Z]);
      return V.bend(pts, 0.12, 4);
    });
  },
  shapes(c, dt, cam) {
    this.step(dt);
    const s = S.dc, I = PK.num('d-i'), split = pressed('d-ring') === 'split', m = V.turn('z', s.theta), out = [], b = s.flipB ? -1 : 1, dir = this.sense();
    const g = magnetShape(1.4, 1.8, 3), near = Math.abs(cam.back[0]) > 0.5 ? Math.sign(cam.back[0]) : 0;
    for (const k of [-1, 1]) out.push({ g, m: V.move(k * 2.7, 0, -0.1), col: k * b < 0 ? RED : BLUE, a: k === near ? 0.35 : 1, shine: 0.12 });
    out.push({ g: R3.keep('dcField', b, () => {
      const parts = [];
      for (const y of [-0.6, 0, 0.6]) for (const z of [-1, 0.8]) parts.push([V.CYL, V.between([-2, y, z], [2, y, z], 0.014)], ...[-1.2, 1.2].map((x) => [V.CONE, V.between([x - 0.1 * b, y, z], [x + 0.13 * b, y, z], 0.06)]));
      return V.merge(parts);
    }), col: c.line });
    const path = this.path();
    out.push(V.rod([0, 0, -2.3], [0, 0, 3.5], 0.055, STEEL, { shine: 0.5 }), { g: R3.keep('coil', PK.num('d-n'), () => V.tube(path, 0.06, 8)), m, col: COPPER, shine: 0.3 });
    // Commutator halves (or two whole rings), brushes and battery
    if (split) {
      const half = R3.keep('half', 1, () => V.arc(0.3, 0.44, -Math.PI / 2 + 0.16, Math.PI / 2 - 0.16));
      out.push({ g: half, m: V.mul(m, V.move(0, 0, RING_Z), V.scale(1, 1, 0.6)), col: '#eab54d', shine: 0.5 }, { g: half, m: V.mul(m, V.turn('z', Math.PI), V.move(0, 0, RING_Z), V.scale(1, 1, 0.6)), col: '#7fa3bd', shine: 0.5 });
    } else {
      const ring = R3.keep('ring', 1, () => V.arc(0.3, 0.44, 0, 2 * Math.PI, 36));
      out.push({ g: ring, m: V.mul(V.move(0, 0, RING_Z), V.scale(1, 1, 0.24)), col: '#eab54d', shine: 0.5 }, { g: ring, m: V.mul(V.move(0, 0, RING_Z + 0.38), V.scale(1, 1, 0.24)), col: '#7fa3bd', shine: 0.5 });
    }
    const brushZ = (k) => (split ? RING_Z + 0.3 : RING_Z + (k > 0 ? 0.12 : 0.5));
    const brush = R3.keep('brush', split, () => V.block(0.3, 0.26, split ? 0.42 : 0.2, 0.04));
    for (const k of [1, -1]) {
      const z = brushZ(k), lead = R3.keepPath(`dcLead${k}`, split, () => V.bend([[k * 0.74, 0, z], [k * 1.2, 0, z], [k * 1.2, -1.95, RING_Z + 0.3], [k * 0.62, -1.95, RING_Z + 0.3]], 0.25, 6));
      const plus = k * s.dir > 0;
      out.push({ g: brush, m: V.move(k * 0.6, 0, z), col: '#3b4048' }, { g: R3.keep(`dcLeadShape${k}`, split, () => V.tube(lead, 0.045, 8)), col: plus ? PLUS : MINUS });
      if (I && dir) out.push(...dots(k > 0 ? lead.slice().reverse() : lead, flow * s.dir, 0.08));
    }
    const e = s.dir;   // the battery's + end is on the right when the current goes in at the right-hand brush
    out.push(V.rod([-0.6 * e, -1.95, RING_Z + 0.3], [0.3 * e, -1.95, RING_Z + 0.3], 0.25, '#3b4048'), V.rod([0.3 * e, -1.95, RING_Z + 0.3], [0.56 * e, -1.95, RING_Z + 0.3], 0.25, '#d9902f'), V.rod([0.56 * e, -1.95, RING_Z + 0.3], [0.66 * e, -1.95, RING_Z + 0.3], 0.09, STEEL));
    if (I && dir) out.push(...dots(path, flowCoil, 0.095, m), ...[1, -1].map((k) => ontoWire(V.apply(m, [k * COIL_R, 0, 0.75]), [0, 0, k * dir], 0.2)));
    // The force on each long side. F = I × B: a current towards you in a field to the right is pushed up.
    if (I && dir && PK.answersShown()) {
      const l = 0.5 + Math.min(0.8, this.push() * 0.05);
      for (const k of [1, -1]) { const p = V.apply(m, [k * COIL_R, 0, 0]), up = k * dir * b; out.push(...V.arrow(V.add(p, [0, up * 0.1, 0]), V.add(p, [0, up * (0.1 + l), 0]), 0.075, c.force)); }
    }
    return out;
  },
  after(c, cam, flat) {
    const s = S.dc, b = s.flipB ? -1 : 1;
    for (const k of [-1, 1]) {
      const t = k * b < 0 ? 'N' : 'S';
      paint(cam, t, [k * 2.7, 0, 1.4], [1, 0, 0], [0, 1, 0], 0.95, [0, 0, 1]); paint(cam, t, [k * 2.7, 0.9, 0.2], [1, 0, 0], [0, 0, -1], 0.95, [0, 1, 0]);
    }
    if (!flat) {
      const split = pressed('d-ring') === 'split', right = this.split() - 12, ring = cam.see([0, 0, RING_Z + 0.3]);
      pointTo(c, cam, split ? 'split-ring' : 'two whole', [0.3, -0.3, RING_Z + (split ? 0.6 : 0.62)], right, ring.y + 62 * Z, 'right');
      tag(c, split ? 'commutator' : 'rings', right, ring.y + 78 * Z, c.text, 13, 'right');
      pointTo(c, cam, 'brush', [-0.68, -0.05, RING_Z + 0.5], 12, ring.y + 44 * Z, 'left');
    }
    tagAt(c, cam, '+', [0.95 * s.dir, -1.95, RING_Z + 0.3], c.north, 0, 16, 20); tagAt(c, cam, '−', [-0.95 * s.dir, -1.95, RING_Z + 0.3], c.text, 0, 16, 20);
    if (this.push() && !PK.answersShown()) tag(c, 'Which way is each side pushed?', this.split() / 2, 26 * Z, c.force, 15);
  },
  // The hand shows the side of the coil that is on the left, or on the right
  hand() {
    const which = pressed('d-hand'), s = S.dc;
    if (which === 'off') return null;
    if (!PK.num('d-i') || (s.held && s.goal == null && !this.sense())) return null;
    let toYou = which === 'left' ? s.dir : -s.dir;
    if (pressed('d-ring') === 'slip' && Math.cos(s.theta) < 0) toYou = -toYou;
    return { B: [s.flipB ? -1 : 1, 0, 0], I: [0, 0, toYou], side: `for the ${which}-hand side of the coil` };
  },
  noHand: 'No current, so no force',
  hit(cam, p) {
    const m = V.turn('z', S.dc.theta);
    for (const k of [1, -1]) {
      const a = cam.see(V.apply(m, [k * COIL_R, 0, COIL_Z])), b = cam.see(V.apply(m, [k * COIL_R, 0, -COIL_Z]));
      const f = clamp(((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / (Math.hypot(b.x - a.x, b.y - a.y) ** 2 || 1), 0, 1);
      if (Math.hypot(p.x - a.x - (b.x - a.x) * f, p.y - a.y - (b.y - a.y) * f) < 24) return { k: 'coil', z: COIL_Z - 2 * COIL_Z * f };
    }
    return null;
  },
  drag(h, cam, p) {
    const q = cam.onPlane(p.x, p.y, [0, 0, h.z], [0, 0, 1]);
    if (!q) return;
    const a = Math.atan2(q[1], q[0]);
    if (h.a != null) S.dc.theta += Math.atan2(Math.sin(a - h.a), Math.cos(a - h.a));
    h.a = a;
    if (!S.dc.held) { S.dc.held = true; S.dc.goal = null; dcButtons(); }
  },
  drop() { renderInfo(); },
  // Clockwise from the front if the left-hand side is pushed up
  clockwise: () => S.dc.dir * (S.dc.flipB ? -1 : 1) > 0,
  info() {
    const s = S.dc, split = pressed('d-ring') === 'split', P = this.push(), up = this.clockwise();
    if (!P) return '<p>There’s no current, so there are no forces on the coil and it stays still.</p>';
    if (!split) return `<p><b>Without a split ring</b> the current always goes the same way round the coil. Once the coil passes upright, the forces push it <b>back</b>, so it rocks and then stops upright.</p><p>Tap <b>Split-ring commutator</b> to make it turn all the way round.</p>`;
    if (s.held && s.goal == null) {
      const cs = Math.abs(Math.cos(s.theta));
      if (cs < Math.sin(GAP_ANGLE)) return '<p><b>The coil is upright.</b> The brushes are over the gaps in the split ring, so for a moment there’s no current and no force.</p><p>The coil is already moving, so it carries on past this point. Then each half of the ring touches the <b>other</b> brush, and the current in the coil <b>reverses</b>.</p>';
      return `<p><b>${cs > 0.85 ? 'The coil is flat' : 'The coil is part way round'}.</b> The current in the left side flows ${s.dir > 0 ? 'towards' : 'away from'} you, and it’s pushed <b>${PK.ans(up ? 'up' : 'down')}</b>. The current in the right side flows the opposite way, and it’s pushed <b>${PK.ans(up ? 'down' : 'up')}</b>.</p>
        <p>The two forces turn the coil <b>${PK.ans(up ? 'clockwise' : 'anticlockwise')}</b>, seen from the front.${cs > 0.85 ? ' This is where their turning effect is biggest.' : ''}</p>`;
    }
    const rpm = ((P * 0.3 * 0.6) / 0.8 / (2 * Math.PI)) * 60;
    return `<dl class="readout"><dt>Turning (from the front)</dt><dd>${PK.ans(up ? 'clockwise' : 'anticlockwise')}</dd><dt>Speed</dt><dd>${PK.ans(`about ${Math.round(rpm)} turns a minute`)}</dd></dl>
      <p>The left side is always pushed <b>${PK.ans(up ? 'up' : 'down')}</b> and the right side <b>${PK.ans(up ? 'down' : 'up')}</b>, because the commutator swaps the current in the coil every half turn.</p>
      <p class="note">Hold the coil to stop it, or drag it round yourself.</p>`;
  },
  explain: `<ul>
      <li>The current flows <b>towards you</b> in one side of the coil and <b>away from you</b> in the other. In the same field, that makes the forces on the two sides act in <b>opposite directions</b>: one up, one down.</li>
      <li>The two forces turn the coil about its axle.</li>
      <li>The <b>split-ring commutator</b> turns with the coil. Every half turn, its two halves swap brushes, which <b>reverses the current</b> in the coil. So the side on the left is always pushed the same way, and the coil keeps turning.</li>
      <li>It turns <b>faster</b> with a bigger current, a stronger magnetic field or more turns on the coil.</li>
      <li>It turns the <b>other way</b> if you reverse the current or swap the magnets.</li>
    </ul>`,
};
function dcButtons() { $('hold').textContent = S.dc.held ? '▶ Let it turn' : '⏸ Hold the coil'; }

// ---------- 6. Induction ----------
const IND_X = 2.35, IND_L = 2.3, IND_R = 1.05, MAG = 2.7, TRACE_H = 84;
const inductionMode = {
  intro: 'Drag the magnet into and out of the coil. While it’s moving, a p.d. is induced and a current flows: the generator effect.',
  flat: ['From the front', 0, 0], start: [0.24, 0.26],
  label: 'A bar magnet being moved in and out of a coil that is joined to a meter, with a graph of the induced current',
  cam: (view) => V.camera({ ...view, half: [5.55, 2.85], at: [-0.35, 0.98, 0], rect: { x: 0, y: 0, w: W, h: H - TRACE_H * Z } }),
  flux: () => (S.ind.flip ? -1 : 1) * Number(pressed('i-mag')) / (1 + ((IND_X - S.ind.mx) / 1.5) ** 2) ** 1.5,
  path() {
    const n = PK.num('i-n');
    return R3.keepPath('ind', n, () => {
      const a = IND_X - IND_L / 2, b = IND_X + IND_L / 2, per = 28, pts = [[IND_X - 0.45, 2.1, 0], [IND_X - 0.45, 1.6, 0], [a, 1.6, 0], [a, IND_R + 0.1, 0]];
      for (let i = 0; i <= n * per; i++) { const f = (i / per) * 2 * Math.PI; pts.push([a + (IND_L * i) / (n * per), IND_R * Math.cos(f), IND_R * Math.sin(f)]); }
      pts.push([b, IND_R + 0.1, 0], [b, 1.6, 0], [IND_X + 0.45, 1.6, 0], [IND_X + 0.45, 2.1, 0]);
      return pts;
    });
  },
  shapes(c, dt) {
    const s = S.ind;
    s.t += dt;
    if ($('i-auto').checked && !(drag && drag.k === 'magnet')) { s.phase += 2 * Math.PI * PK.num('i-f') * dt; s.mx = -1.35 + 2.55 * Math.sin(s.phase); }
    const phi = this.flux(), rate = s.lastFlux == null || !dt ? 0 : (phi - s.lastFlux) / dt;
    s.lastFlux = phi;
    s.emf += (-PK.num('i-n') * rate * 0.35 - s.emf) * Math.min(1, dt * 12);
    const now = Math.tanh(s.emf * 0.19);   // levels off, so that the needle and the graph always fit
    s.needle += (now - s.needle) * Math.min(1, dt * 10);
    s.trace.push({ t: s.t, v: now });
    while (s.trace.length && s.trace[0].t < s.t - 8) s.trace.shift();
    flowCoil += now * 5 * dt;
    // The end of the coil facing the magnet becomes a pole that opposes the movement
    if (Math.abs(now) > 0.06) s.pole = { n: now < 0, t: s.t };
    const path = this.path(), face = s.flip ? BLUE : RED, back = s.flip ? RED : BLUE, g = magnetShape(MAG / 2, 0.85, 0.85);
    return [
      { g, m: V.move(s.mx + MAG / 4, 0, 0), col: face, shine: 0.15 }, { g, m: V.move(s.mx - MAG / 4, 0, 0), col: back, shine: 0.15 },
      { g: R3.keep('ind', PK.num('i-n'), () => V.tube(path, 0.06, 8)), col: COPPER, shine: 0.3 },
      ...(Math.abs(now) > 0.02 ? dots(path, flowCoil, 0.09, null, 0.62) : []),
      { g: R3.keep('meter', 1, () => V.block(2.3, 1.5, 0.5, 0.1)), m: V.move(IND_X, 2.8, 0), col: '#5d6875' },
      { g: R3.keep('dial', 1, () => V.block(2.0, 1.2, 0.06, 0.03)), m: V.move(IND_X, 2.8, 0.25), col: '#ffffff', flat: true },
    ];
  },
  after(c, cam) {
    const s = S.ind;
    // The meter's scale and needle
    const at = (a, r) => { const p = cam.see([IND_X + Math.sin(a) * r, 2.36 + Math.cos(a) * r, 0.29]); return [p.x, p.y]; };
    if (cam.back[2] > 0.1) {
      ctx.lineCap = 'round'; ctx.strokeStyle = '#444'; ctx.lineWidth = 1.5 * Z; ctx.beginPath();
      for (let k = -5; k <= 5; k++) { ctx.moveTo(...at(k * 0.17, 0.86)); ctx.lineTo(...at(k * 0.17, k % 5 ? 0.79 : 0.72)); }
      ctx.stroke();
      ctx.strokeStyle = '#d93025'; ctx.lineWidth = 3 * Z; ctx.beginPath(); ctx.moveTo(...at(0, 0)); ctx.lineTo(...at(s.needle * 0.85, 0.74)); ctx.stroke();
      const zero = cam.see([IND_X, 3.25, 0.29]); ctx.fillStyle = '#333'; ctx.font = `700 ${Math.max(11, zero.px * 0.2)}px ${c.font}`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillText('0', zero.x, zero.y - 1);
    }
    for (const [k, t] of [[1, s.flip ? 'S' : 'N'], [-1, s.flip ? 'N' : 'S']]) paint(cam, t, [s.mx + k * MAG * 0.33, 0, 0.43], [1, 0, 0], [0, 1, 0], 0.6, [0, 0, 1]);
    // Shown while the magnet is moved by hand. When it moves by itself the letter would flash too quickly to read.
    if (s.pole && s.t - s.pole.t < 0.7 && !$('i-auto').checked) tagAt(c, cam, PK.ansText(s.pole.n ? 'N' : 'S'), [IND_X - IND_L / 2 - 0.35, -IND_R - 0.1, 0], poleCol(c, s.pole.n), 0, 8, 24);
    if (!s.moved && !$('i-auto').checked) tagAt(c, cam, '⇔ drag the magnet', [s.mx, -0.45, 0.4], c.text, 0, 18);
    // Graph of the last few seconds
    const h = TRACE_H * Z, x0 = 14, y0 = H - h + 20 * Z, w = W - 28, gh = h - 30 * Z, mid = y0 + gh / 2;
    ctx.fillStyle = c.surface2; ctx.fillRect(x0, y0, w, gh);
    ctx.strokeStyle = c.muted; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x0, mid); ctx.lineTo(x0 + w, mid); ctx.stroke();
    ctx.strokeStyle = c.current; ctx.lineWidth = 2.5 * Z; ctx.lineJoin = 'round'; ctx.beginPath();
    s.trace.forEach((p, i) => { const x = x0 + w - ((s.t - p.t) / 8) * w, y = mid - p.v * (gh / 2 - 3); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
    ctx.stroke();
    tag(c, 'Induced current over the last 8 seconds', x0, y0 - 11 * Z, c.muted, 13, 'left');
  },
  hit(cam, p) {
    const a = cam.see([S.ind.mx - MAG / 2, 0, 0.4]), b = cam.see([S.ind.mx + MAG / 2, 0, 0.4]), r = a.px * 0.6 + 8;
    return p.x > Math.min(a.x, b.x) - 8 && p.x < Math.max(a.x, b.x) + 8 && Math.abs(p.y - (a.y + b.y) / 2) < r + Math.abs(a.y - b.y) / 2 ? { k: 'magnet' } : null;
  },
  drag(h, cam, p) {
    const q = cam.onPlane(p.x, p.y, [0, 0, 0.4], [0, 0, 1]);
    if (!q) return;
    S.ind.moved = true;
    if (h.dx == null) { h.dx = S.ind.mx - q[0]; if ($('i-auto').checked) $('i-auto').click(); }
    S.ind.mx = clamp(q[0] + h.dx, -4.3, IND_X + 0.1);
  },
  info() {
    if ($('i-auto').checked) return '<p>The magnet goes in and out over and over, so the current keeps <b>changing direction</b>: it’s an <b>alternating current</b>, as in a generator.</p><p>Change the speed, the turns or the magnet and watch the height of the graph.</p>';
    return `<p>Push the magnet in: the needle moves one way. Pull it out: it moves the <b>other</b> way. Hold it still, even inside the coil, and there’s <b>${PK.ans('no current')}</b>.</p>
      <p>Watch the end of the coil nearest the magnet. Pushing the magnet in makes it a pole that <b>${PK.ans('repels')}</b> the magnet; pulling it out makes it a pole that <b>${PK.ans('attracts')}</b> it. The induced current always <b>opposes</b> the movement.</p>`;
  },
  explain: `<ul>
      <li>If a wire moves in a magnetic field, or the field around it changes, a <b>potential difference is induced</b> across the ends of the wire. If the circuit is complete, a current flows. This is the <b>generator effect</b>.</li>
      <li>It only happens while something is <b>moving or changing</b>.</li>
      <li>The p.d. is <b>bigger</b> if you move faster, use a stronger magnet or put more turns on the coil.</li>
      <li>It <b>reverses</b> if you move the other way, or turn the magnet round.</li>
      <li>The induced current makes a magnetic field of its own, which <b>opposes the change</b> that made it. That’s why you have to push to get the magnet in.</li>
    </ul>`,
};

// ---------- Tabs, view, loop ----------
const MODES = { wire: wireMode, solenoid: solenoidMode, bell: bellMode, motor: motorMode, dcmotor: dcMode, induction: inductionMode };
// Paths and other worked-out things, kept until `sig` changes (like R3.keep, which is for shapes)
const keptPaths = {};
R3.keepPath = (name, sig, build) => { const k = keptPaths[name]; if (k && k.sig === sig) return k.v; keptPaths[name] = { sig, v: build() }; return keptPaths[name].v; };
const views = Object.fromEntries(Object.entries(MODES).map(([id, m]) => [id, { yaw: m.start[0], pitch: m.start[1], to: null }]));
let drag = null;

function renderInfo() { $('info').innerHTML = `<h2>What’s happening</h2>${MODES[S.mode].info()}`; }
function setMode(id) {
  S.mode = id;
  const m = MODES[id];
  document.querySelectorAll('#modes .chip').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === id)));
  document.querySelectorAll('[data-for]').forEach((el) => { el.hidden = !el.dataset.for.split(' ').includes(id); });
  $('intro').textContent = m.intro;
  $('explain').innerHTML = m.explain;
  $('view-flat').textContent = m.flat[0];
  canvas.setAttribute('aria-label', m.label);
  handTurn.now = null; handTurn.key = '';
  if (location.hash !== '#practice') history.replaceState(null, '', `#m=${id}`);
  renderInfo();
}
document.querySelectorAll('#modes .chip').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode)));

// Moves the camera smoothly to a view
const look = (yaw, pitch) => { views[S.mode].to = [yaw, pitch]; };
$('view-3d').addEventListener('click', () => look(...MODES[S.mode].start));
$('view-flat').addEventListener('click', () => look(MODES[S.mode].flat[1], MODES[S.mode].flat[2]));

// Set up
for (const id of ['w-i', 's-i', 's-n', 'm-b', 'm-i', 'm-l', 'd-i', 'd-n', 'i-n', 'i-f']) $(id).addEventListener('input', renderInfo);
for (const id of ['s-kind', 'b-speed', 'd-mag', 'd-ring', 'd-hand', 'i-mag']) {
  document.querySelectorAll(`#${id} .chip`).forEach((b) => b.addEventListener('click', () => {
    document.querySelectorAll(`#${id} .chip`).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    S.ind.lastFlux = null;
    syncKind(); renderInfo();
  }));
}
function syncKind() {
  const bar = isBar();
  $('s-coil').hidden = bar;
  $('s-dir').textContent = bar ? '⇄ Turn the magnet round' : '⇄ Reverse the current';
}
function setSwitch(on) { S.on = on; $('switch').textContent = on ? 'Switch off' : 'Switch on'; renderInfo(); }
$('switch').addEventListener('click', () => setSwitch(!S.on));
$('w-dir').addEventListener('click', () => { S.wire.dir *= -1; renderInfo(); });
$('s-dir').addEventListener('click', () => { S.sol.dir *= -1; renderInfo(); });
const freeSpot = (list, spots) => spots.find(([x, z]) => list.every((cp) => Math.hypot(cp[0] - x, cp[1] - z) > 0.95));
$('w-add').addEventListener('click', () => { const p = freeSpot(S.wire.compasses, [[1.1, 1.4], [-1.4, -1], [-3.3, -0.2], [2.3, -1.9], [3.5, 1.9], [-3.4, 2.2], [-0.6, 2.2], [3.6, -1], [-3.2, -2.1]]); if (p) S.wire.compasses.push(p.slice()); });
$('s-add').addEventListener('click', () => { const p = freeSpot(S.sol.compasses, [[-0.4, -2.6], [2.9, 2.5], [-2.8, -2.5], [3.9, 0.9], [-3.9, -0.9], [-2.6, 2.6], [2.7, -2.6]]); if (p) S.sol.compasses.push(p.slice()); });
$('s-core').addEventListener('change', renderInfo);
$('bell-press').addEventListener('click', () => bellSwitch(!S.bell.on));
$('bell-next').addEventListener('click', () => {
  const s = S.bell;
  if (bellMode.fast()) document.querySelector('#b-speed [data-v="slow"]').click();
  if (!s.on) { bellSwitch(true); s.p = 0; }
  const next = s.p >= STAGES[3] - 1e-6 ? 0 : STAGES.findIndex((x) => x > s.p + 1e-6);
  if (next === 0) s.p = 0;
  s.goal = STAGES[next]; s.wait = false; renderInfo();
});
$('b-sound').addEventListener('change', () => { if (S.bell.on) startSound(); });
$('m-fi').addEventListener('click', () => { S.motor.flipI = !S.motor.flipI; renderInfo(); });
$('m-fb').addEventListener('click', () => { S.motor.flipB = !S.motor.flipB; renderInfo(); });
$('d-dir').addEventListener('click', () => { S.dc.dir *= -1; renderInfo(); });
$('d-fb').addEventListener('click', () => { S.dc.flipB = !S.dc.flipB; renderInfo(); });
$('hold').addEventListener('click', () => { S.dc.held = !S.dc.held; S.dc.goal = null; dcButtons(); renderInfo(); });
$('step').addEventListener('click', () => {
  const s = S.dc, way = dcMode.clockwise() ? -1 : 1, q = Math.PI / 2;
  s.held = true;
  const from = s.goal == null ? s.theta : s.goal;
  s.goal = way > 0 ? (Math.floor(from / q + 0.02) + 1) * q : (Math.ceil(from / q - 0.02) - 1) * q;
  dcButtons(); renderInfo();
});
$('i-flip').addEventListener('click', () => { S.ind.flip = !S.ind.flip; S.ind.lastFlux = null; });
$('i-auto').addEventListener('change', () => { $('i-speed').hidden = !$('i-auto').checked; if ($('i-auto').checked) S.ind.phase = Math.asin(clamp((S.ind.mx + 1.35) / 2.55, -1, 1)); renderInfo(); });
window.addEventListener('pk-answers', renderInfo);

// Drag a compass, the coil or the magnet; anywhere else turns the view
const camNow = () => { const v = views[S.mode]; return MODES[S.mode].cam({ yaw: v.yaw, pitch: v.pitch }); };
PK.dragOn(canvas, () => W, () => H, {
  hit(p) { return MODES[S.mode].hit(camNow(), p) || { k: 'view', x: p.x, y: p.y }; },
  move(h, p) {
    drag = h;
    if (h.k !== 'view') { MODES[S.mode].drag(h, camNow(), p); return; }
    const v = views[S.mode];
    v.to = null;
    v.yaw = clamp(v.yaw - (p.x - h.x) * 0.008, -1.25, 1.25); v.pitch = clamp(v.pitch + (p.y - h.y) * 0.008, -0.1, Math.PI / 2);
    h.x = p.x; h.y = p.y;
  },
  end(h) { drag = null; if (h.k !== 'view' && MODES[S.mode].drop) MODES[S.mode].drop(); },
  tap(h) { if (MODES[S.mode].tap) MODES[S.mode].tap(h); },
});

function size() {
  if (!canvas.clientWidth) return;
  const dpr = window.devicePixelRatio || 1;
  W = canvas.clientWidth; H = canvas.clientHeight; Z = clamp(W / 720, 0.92, 1.3);
  canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
}
window.addEventListener('resize', size);

let lastT = performance.now();
function frame(now) {
  const dt = clamp((now - lastT) / 1000, 0, 0.05);
  lastT = now;
  requestAnimationFrame(frame);
  if (!canvas.clientWidth) return;
  if (canvas.clientWidth !== W || canvas.clientHeight !== H) size();
  const m = MODES[S.mode], v = views[S.mode], c = colours();
  if (v.to) {
    const f = 1 - Math.exp(-dt * 7);
    v.yaw += (v.to[0] - v.yaw) * f; v.pitch += (v.to[1] - v.pitch) * f;
    if (Math.abs(v.to[0] - v.yaw) + Math.abs(v.to[1] - v.pitch) < 0.002) { [v.yaw, v.pitch] = v.to; v.to = null; }
  }
  // How fast the dots go round
  const I = { wire: () => Math.abs(wireMode.I()), solenoid: solI, bell: () => (S.bell.on && (bellMode.fast() || bellMode.current()) ? 2 : 0), motor: () => PK.num('m-i'), dcmotor: () => PK.num('d-i'), induction: () => 0 }[S.mode]();
  flow += speedOf(I) * dt;
  if (S.mode === 'dcmotor') flowCoil -= dcMode.sense() * speedOf(I) * dt;   // the coil's path starts by going away from you
  const dpr = canvas.width / W, cam = m.cam({ yaw: v.yaw, pitch: v.pitch });
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = c.surface; ctx.fillRect(0, 0, W, H);
  R3.begin(W, H, dpr);
  R3.draw(cam, m.shapes(c, dt, cam));
  const split = m.split ? m.split() : W, rect = { x: split, y: 0, w: W - split, h: H };
  let hand = null;
  if (split < W) {
    const h = m.hand();
    if (h) hand = drawHand(c, rect, { yaw: v.yaw, pitch: v.pitch }, h.B, h.I, dt, h.side);
    else { ctx.fillStyle = c.surface2; ctx.beginPath(); ctx.roundRect(rect.x + 4, 8, rect.w - 12, H - 16, 12); ctx.fill(); tag({ ...c, surface: c.surface2 }, m.noHand, rect.x + rect.w / 2 - 2, H / 2, c.muted, 14); }
    if (hand) R3.draw(hand.cam, hand.list);
  }
  R3.show(ctx);
  const flat = Math.abs(v.yaw - m.flat[1]) + Math.abs(v.pitch - m.flat[2]) < 0.12;
  m.after(c, cam, flat);
  if (hand) hand.after();
  tag(c, { wire: 'Drag a compass, or drag the card to turn the view', solenoid: 'Drag a compass, or drag the card to turn the view', dcmotor: 'Drag the coil, or drag anywhere else to turn the view' }[S.mode] || 'Drag to turn the view', 14, ['motor', 'induction'].includes(S.mode) ? 16 * Z : H - 14 * Z, c.muted, 13, 'left', 600);
}

// Shared links also keep the directions, the compasses and the view
PK.shareState = {
  get() {
    const r = (x) => Math.round(x * 100) / 100, v = views[S.mode];
    return { on: S.on ? 1 : 0, w: S.wire.dir, wc: S.wire.compasses.map((p) => [r(p[0]), r(p[1])]), s: S.sol.dir, sc: S.sol.compasses.map((p) => [r(p[0]), r(p[1])]),
      m: [S.motor.flipI ? 1 : 0, S.motor.flipB ? 1 : 0], d: [S.dc.dir, S.dc.flipB ? 1 : 0, S.dc.held ? r(S.dc.theta % (2 * Math.PI)) : null], i: [S.ind.flip ? 1 : 0, r(S.ind.mx)], b: [S.bell.on ? 1 : 0, r(S.bell.p), S.bell.wait ? 1 : 0], v: [r(v.yaw), r(v.pitch)] };
  },
  set(o) {
    S.wire.dir = o.w; S.sol.dir = o.s; S.wire.compasses = o.wc.map((p) => p.slice()); S.sol.compasses = o.sc.map((p) => p.slice());
    [S.motor.flipI, S.motor.flipB] = o.m.map(Boolean);
    S.dc.dir = o.d[0]; S.dc.flipB = Boolean(o.d[1]);
    if (o.d[2] != null) { S.dc.held = true; S.dc.theta = o.d[2]; dcButtons(); }
    S.ind.flip = Boolean(o.i[0]); [, S.ind.mx] = o.i; S.ind.lastFlux = null;
    if (o.b) { S.bell.on = Boolean(o.b[0]); S.bell.p = o.b[1]; S.bell.wait = Boolean(o.b[2]); bellButtons(); }
    Object.assign(views[S.mode], { yaw: o.v[0], pitch: o.v[1], to: null });
    syncKind(); setSwitch(Boolean(o.on));
  },
};

size();
const wanted = new URLSearchParams(PK.initialHash.slice(1)).get('m');
setMode(MODES[wanted] ? wanted : 'wire');
// A link to another tab of this same page
window.addEventListener('hashchange', () => { const m = new URLSearchParams(location.hash.slice(1)).get('m'); if (MODES[m] && m !== S.mode) setMode(m); });
requestAnimationFrame(frame);
