// Free body diagrams: an everyday object on the left, moving, and its free body diagram on the right.
// Drag an arrow's tip to change that force, and the object speeds up or slows down to match.

PK.header({
  title: 'Free body diagrams',
  answers: true,
  spec: [
    { code: '4.5.1.4', text: 'Describing the forces acting on an isolated object or system', ht: true },
    { code: '4.5.1.4', text: 'Free body diagrams where several forces lead to a resultant force, including balanced forces when the resultant force is zero', ht: true },
  ],
});

const $ = (id) => document.getElementById(id);
const scv = $('scene'), sx = scv.getContext('2d'), fcv = $('fbd'), fx = fcv.getContext('2d');
const tone = (light, dark) => (PK.isDark() ? dark : light);
const bodyFont = () => PK.cssVar('--font-body') || 'sans-serif';
const newtons = (x) => `${Number.isInteger(x) || Math.abs(x) >= 1000 ? PK.big(x) : x.toFixed(1)}\u00a0N`;
const UP = [0, -1], DOWN = [0, 1], LEFT = [-1, 0], RIGHT = [1, 0];
const GREEN = () => PK.cssVar('--f3'), BLUE = () => PK.cssVar('--f1'), ORANGE = () => PK.cssVar('--f2'), PINK = () => PK.cssVar('--f4');
const BROWN = () => tone('#8b5e00', '#e0b354'), SUM = () => PK.cssVar('--resultant');

// ---------- The objects ----------
// forces: dir (which way it points), by (what causes it), max and snap (for dragging, in N), auto (worked
// out from the others), lab (which side its label goes). unit: newtons for each square.
// moments: name, the forces at that time, the speed then (m/s) and which way it's going.
// along: the way it moves. slow and fast: the speeds where the motion pauses, ready to play again. pace: how
// fast the clock runs. rise: how far it can go (m). The lift goes from the ground floor to the top floor and
// can turn round. Friction and air resistance can't send the others backwards.

const OBJECTS = [
  {
    id: 'book', name: 'Book', the: 'the book', mass: 1, unit: 2, still: true,
    forces: [
      { id: 'w', name: 'weight', dir: DOWN, col: GREEN, by: 'the Earth’s gravity', lab: 1 },
      { id: 'n', name: 'normal contact force', dir: UP, col: BLUE, by: 'the table, pushing up', auto: (F) => F.w + F.push - F.pull, lab: 1 },
      { id: 'push', name: 'push', dir: DOWN, col: ORANGE, by: 'the hand', max: 6, snap: 1, lab: -1 },
      { id: 'pull', name: 'tension', dir: UP, col: PINK, by: 'the string', max: 9, snap: 1, lab: -1 },
    ],
    moments: [['Lying still', { w: 10 }], ['A hand pushes down', { w: 10, push: 5 }], ['A string pulls up', { w: 10, pull: 4 }]],
    note: 'The normal contact force isn’t always the same size as the weight. It depends on what else is pushing or pulling on the book.',
  },
  {
    id: 'car', name: 'Car', the: 'the car', mass: 800, unit: 1000, along: RIGHT, slow: 1, fast: 28, pace: 1,
    forces: [
      { id: 'w', name: 'weight', dir: DOWN, col: GREEN, by: 'the Earth’s gravity', lab: 1 },
      { id: 'n', name: 'normal contact force', dir: UP, col: BLUE, by: 'the road, pushing up on the tyres', auto: (F) => F.w, lab: 1 },
      { id: 'drive', name: 'driving force', dir: RIGHT, col: ORANGE, by: 'the road, pushing forwards on the turning tyres', max: 6000, snap: 500, lab: -1 },
      { id: 'air', name: 'air resistance', dir: LEFT, col: PINK, by: 'the air the car moves through', max: 6000, snap: 500, lab: -1 },
      { id: 'brake', name: 'braking force', dir: LEFT, col: BROWN, by: 'friction, when the brakes are on', max: 6000, snap: 500, lab: 1 },
    ],
    moments: [['Speeding up', { w: 8000, drive: 5000, air: 2000 }, 4], ['Steady speed', { w: 8000, drive: 3000, air: 3000 }, 20], ['Braking', { w: 8000, air: 2000, brake: 5000 }, 26]],
    note: 'At a steady speed the car still needs a driving force, but only to balance the air resistance. The resultant force is zero.',
  },
  {
    id: 'lift', name: 'Lift', the: 'the lift', mass: 600, unit: 1000, along: UP, slow: 0.3, pace: 0.7, rise: 6.4,
    forces: [
      { id: 'w', name: 'weight', dir: DOWN, col: GREEN, by: 'the Earth’s gravity, on the lift and the people in it', lab: 1 },
      { id: 't', name: 'tension', dir: UP, col: ORANGE, by: 'the cable, pulling up', max: 8000, snap: 500, lab: 1 },
    ],
    moments: [['Up, speeding up', { w: 6000, t: 7000 }, 0, 1], ['Up, steady speed', { w: 6000, t: 6000 }, 2, 1], ['Up, slowing down', { w: 6000, t: 5000 }, 4.6, 1], ['Down, speeding up', { w: 6000, t: 5000 }, 0, -1], ['Down, steady speed', { w: 6000, t: 6000 }, 2, -1]],
    note: 'At a steady speed the tension is the same size as the weight, whether the lift is going up or down.',
  },
  {
    id: 'skydiver', name: 'Skydiver', the: 'the skydiver', mass: 80, unit: 200, along: DOWN, slow: 2, fast: 55, pace: 1,
    forces: [
      { id: 'w', name: 'weight', dir: DOWN, col: GREEN, by: 'the Earth’s gravity', lab: 1 },
      { id: 'air', name: 'air resistance', dir: UP, col: PINK, by: 'the air they fall through', max: 1600, snap: 100, lab: 1 },
    ],
    moments: [['Just jumped', { w: 800 }, 0], ['Speeding up', { w: 800, air: 400 }, 25], ['Terminal velocity', { w: 800, air: 800 }, 55], ['Parachute opens', { w: 800, air: 1500 }, 54], ['Under the parachute', { w: 800, air: 800 }, 6]],
    chute: 3,   // the moment the parachute opens
    note: 'Opening the parachute doesn’t send the skydiver back up. They are still falling, but slowing down.',
  },
  {
    id: 'football', name: 'Football', the: 'the ball', mass: 0.43, unit: 0.5, flight: true,
    forces: [
      { id: 'w', name: 'weight', dir: DOWN, col: GREEN, by: 'the Earth’s gravity', lab: 1 },
      { id: 'air', name: 'air resistance', dir: LEFT, col: PINK, by: 'the air the ball moves through', lab: 1 },
      { id: 'kick', name: 'kick force', dir: [Math.cos(0.94), -Math.sin(0.94)], col: ORANGE, by: 'the foot, but only while it touches the ball', lab: 1, long: true },
    ],
    moments: [['Being kicked', 'kick'], ['Just after the kick', 0.03], ['At the top', 'top'], ['Coming down', 0.88]],
    note: 'Nothing is kicking the ball now, so there is no kick force on the diagram. It carries on moving forwards without one.',
    kicked: 'The foot only touches the ball for about 0.02 s. As soon as the ball leaves the foot, the kick force is gone.',
  },
  {
    id: 'sledge', name: 'Sledge', the: 'the sledge', mass: 20, unit: 25, along: RIGHT, slow: 0.5, fast: 2.5, pace: 0.45,
    forces: [
      { id: 'w', name: 'weight', dir: DOWN, col: GREEN, by: 'the Earth’s gravity', lab: 1 },
      { id: 'n', name: 'normal contact force', dir: UP, col: BLUE, by: 'the snow, pushing up', auto: (F) => F.w - F.t * 0.6, lab: -1 },
      { id: 't', name: 'tension', dir: [0.8, -0.6], col: ORANGE, by: 'the rope', max: 150, snap: 25, lab: 1 },
      { id: 'fr', name: 'friction', dir: LEFT, col: PINK, by: 'the snow, rubbing on the runners', max: 150, snap: 10, lab: 1 },
    ],
    moments: [['Speeding up', { w: 200, t: 100, fr: 60 }, 0.6], ['Steady speed', { w: 200, t: 100, fr: 80 }, 1.5], ['Slowing down', { w: 200, t: 100, fr: 100 }, 2.4]],
    note: 'The rope pulls upwards a bit as well as forwards, so the normal contact force is smaller than the weight.',
    more: 'Split a force into its two parts in <a href="resultant-forces.html#t=resolve">Resolving forces</a>.',
  },
];

// o: the object, m: the moment (null once a force has been changed), F: the forces, v: speed, d: distance gone,
// way: 1 or -1 along its line, u: how far along its path the football is, kick: how far through the kick it
// is (null once it has left the foot), open: the parachute is open, end: the motion has got to its end
const st = { o: 0, m: 0, F: {}, v: 0, d: 0, way: 1, end: false, run: true, sum: true, u: 0, kick: null, open: false };
let altered = false;   // a force has been changed by dragging
const obj = () => OBJECTS[st.o];
const force = (id) => st.F[id] || 0;
function workOut() {
  const F = new Proxy(st.F, { get: (t, k) => t[k] || 0 });
  for (const f of obj().forces) if (f.auto) st.F[f.id] = Math.max(0, f.auto(F));
}

// ---------- The football's flight, worked out from its weight and the air resistance ----------

const FLIGHT = (() => {
  const g = 9.8, m = 0.43, k = 3 / 18 ** 2, h = 0.0025, path = [];
  let x = 0, y = 0.12, vx = 18 * Math.cos(0.94), vy = 18 * Math.sin(0.94);
  while (y >= 0.11) {
    const v = Math.hypot(vx, vy);
    path.push({ x, y, vx, vy, v, air: k * v * v });
    for (let j = 0; j < 4; j++) { const s = Math.hypot(vx, vy); vx -= ((k * s * vx) / m) * h; vy -= (g + (k * s * vy) / m) * h; x += vx * h; y += vy * h; }
  }
  const top = path.reduce((a, p, i) => (p.y > path[a].y ? i : a), 0);
  return { path, top: top / (path.length - 1), range: x, high: path[top].y };
})();
const ball = () => FLIGHT.path[Math.round(st.u * (FLIGHT.path.length - 1))];
// While the foot is on the ball: about 400 N for 0.02 s takes it from 0 to 18 m/s. Shown in slow motion
function setKick(q) {
  st.kick = q; st.u = 0; st.v = 18 * q;
  st.F = { w: 4.2, air: Math.round((3 / 18 ** 2) * st.v ** 2 * 10) / 10, kick: 400 };
  const [x, y] = obj().forces[2].dir; obj().forces[1].dir = [-x, -y];
}
function setBall(u) {
  st.kick = null; st.u = Math.max(0, Math.min(1, u));
  const b = ball();
  st.F = { w: 4.2, air: Math.round(b.air * 10) / 10 };
  obj().forces[1].dir = [-b.vx / b.v, b.vy / b.v];
  st.v = b.v;
}

// ---------- Adding up the forces, and the motion ----------

function resultant() {
  let x = 0, y = 0;
  for (const f of obj().forces) { x += f.dir[0] * force(f.id); y += f.dir[1] * force(f.id); }
  const size = Math.hypot(x, y);
  return { x, y, size: size < obj().unit * 0.02 ? 0 : size };
}
// The resultant in the direction it is moving: positive speeds it up
function net() {
  const o = obj(), r = resultant();
  return o.along ? (r.x * o.along[0] + r.y * o.along[1]) * st.way : 0;
}
const doing = () => { const n = net(), e = obj().unit * 0.02; return n > e ? 1 : n < -e ? -1 : 0; };

function choose(i) {
  const o = obj(), [, F, v, way] = o.moments[i];
  st.m = i; st.end = false; st.open = Boolean(o.chute) && i >= o.chute;
  if (o.flight) { if (F === 'kick') setKick(0.5); else setBall(F === 'top' ? FLIGHT.top : F); st.run = false; } else {
    st.F = { ...F }; st.v = v || 0; st.way = way || 1; workOut();
    if (o.rise) st.d = st.way > 0 ? 0 : o.rise;
  }
  render();
}
function chooseObject(i, m = 0) {
  st.o = i; st.d = 0; st.run = true;
  $('moments').innerHTML = obj().moments.map(([t], k) => `<button class="chip" data-m="${k}" aria-pressed="false">${t}</button>`).join('');
  document.querySelectorAll('#tabs .chip').forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)));
  choose(m);
  if (location.hash !== '#practice') history.replaceState(null, '', i ? `#${obj().id}` : location.pathname + location.search);
}

const turning = () => Boolean(obj().rise) && st.m === null;
const slowest = () => (st.open ? 6 : obj().slow);
const arrived = () => (st.way > 0 ? st.d >= obj().rise : st.d <= 0);   // the lift is as far as it can go
function finished() {
  const o = obj(), way = doing();
  if (o.rise && arrived()) return way > 0 || st.v > 0;
  return way > 0 ? st.v >= o.fast : way < 0 && !turning() && st.v <= slowest();
}
// From the beginning again: the moment that was picked, or with the forces as they are now
function replay() {
  const o = obj();
  st.end = false; st.run = true;
  if (o.flight) { st.m = null; setKick(0.02); } else if (st.m !== null) { const [, , v, way] = o.moments[st.m]; st.v = v || 0; st.way = way || 1; } else if (o.rise) { if (doing()) { st.way *= doing(); st.v = 0; } } else st.v = doing() > 0 ? slowest() : o.fast * 0.9;
  if (o.rise) st.d = st.way > 0 ? 0 : o.rise;
}
// A force has been changed. The motion carries on from where it is, unless it had already got to its end
function carryOn(done) {
  if (!st.end) return;
  if (obj().rise && arrived() && doing() <= 0) { st.end = false; st.v = 0; } else if (obj().rise && !arrived()) st.end = false; else if (done) { st.end = false; if (finished()) replay(); }
}
function step(dt) {
  const o = obj();
  if (!st.run || st.end || o.still) return;
  if (o.flight) {
    if (st.kick !== null) { const q = st.kick + dt / 2.4; if (q < 1) setKick(q); else setBall(0); } else if (st.u >= 1) { st.end = true; render(); } else setBall(st.u + dt / 4.5);
    st.m = null;
    return;
  }
  const t = dt * o.pace, v = st.v + (net() / o.mass) * t;
  // Slowed to a stop with the resultant force still pulling it back, so it sets off the other way
  if (v < 0 && turning()) { st.way = -st.way; st.v = -v; render(); } else st.v = Math.max(0, v);
  st.d += st.v * t * st.way;
  if (o.rise) st.d = Math.max(0, Math.min(o.rise, st.d));
  if (finished()) { if (!o.rise) st.v = doing() > 0 ? o.fast : slowest(); st.end = true; render(); }
}

// ---------- The picture ----------
// Drawn 400 high, and as wide as the screen gives it. GR is the ground.

const GR = 330;
let SW = 560, FW = 400, FH = 400;
function words(c, t, x, y, { s = 14, w = 700, col, a = 'center', halo = true } = {}) {
  c.font = `${w} ${s}px ${bodyFont()}`; c.textAlign = a; c.textBaseline = 'middle';
  if (halo) { c.lineWidth = 4; c.lineJoin = 'round'; c.strokeStyle = PK.cssVar('--surface'); c.strokeText(t, x, y); }
  c.fillStyle = col || PK.cssVar('--text'); c.fillText(t, x, y);
}
// An arrow with an outline, so it stands out on the picture
function pointer(c, x1, y1, x2, y2, col, w = 4) {
  const len = Math.hypot(x2 - x1, y2 - y1);
  if (len < 2) return;
  const ux = (x2 - x1) / len, uy = (y2 - y1) / len, h = Math.min(len, w * 2.6 + 3), bx = x2 - ux * h, by = y2 - uy * h, k = h * 0.52;
  const shaft = () => { c.beginPath(); c.moveTo(x1, y1); c.lineTo(bx, by); c.stroke(); };
  const head = () => { c.beginPath(); c.moveTo(x2, y2); c.lineTo(bx - uy * k, by + ux * k); c.lineTo(bx + uy * k, by - ux * k); c.closePath(); };
  c.lineCap = 'butt'; c.lineJoin = 'round';
  c.strokeStyle = PK.cssVar('--surface'); c.lineWidth = w + 4; shaft(); c.lineWidth = 4; head(); c.stroke();
  c.strokeStyle = col; c.fillStyle = col; c.lineWidth = w; shaft(); head(); c.fill();
}
// Things in the background going past. every: how far apart; k: pixels for each metre moved
function passing(every, k, draw) {
  const off = st.d * k, first = Math.floor(off / every) - 1;
  for (let i = first; i * every - off < SW + every; i++) draw(i * every - off, ((i % 7) + 7) % 7);
}
function backdrop(top, low) {
  const g = sx.createLinearGradient(0, 0, 0, 400); g.addColorStop(0, top); g.addColorStop(1, low);
  sx.fillStyle = g; sx.fillRect(0, 0, SW, 400);
}
const paint = (...shapes) => FIG.paint(sx, shapes.flat(2));
function firTree(x, y, s) {
  paint(FIG.fill(FIG.box(x - 4 * s, y - 16 * s, 8 * s, 16 * s), '#7a5a40'),
    [2, 1, 0].map((i) => FIG.fill(FIG.poly([x, y - (112 - i * 26) * s], [x + (17 + i * 7) * s, y - (66 - i * 26) * s], [x - (17 + i * 7) * s, y - (66 - i * 26) * s]), tone(i === 1 ? '#568669' : '#5d8f72', i === 1 ? '#385c4a' : '#3d6350'))));
}

const DRAW = {
  book(cx) {
    backdrop(tone('#eef3f8', '#1f2b36'), tone('#f9fbfd', '#2a3946'));
    const T = 250, L = cx - 92, B = T - 46, floor = 384, cover = tone('#a8465a', '#8c3c4d'), wood = tone('#bb8c63', '#94704f'), under = tone('#97704e', '#755640'), string = tone('#b59a63', '#c9b17d');
    paint(FIG.fill(FIG.box(0, floor - 24, SW, 400), tone('#dfe5ea', '#34424e')));
    // Someone behind the table, pushing down on the book or pulling up on a string tied round it
    const push = force('push') > 0, pull = force('pull') > 0, top = [cx + 6, 122];
    if (push || pull) {
      const rest = FIG.POSE.stand.arms, down = { to: [cx - 40, B - 4] }, up = { to: top };
      paint(FIG.person(pull ? cx - 72 : cx - 104, floor - 6, 290, { pose: { ...FIG.POSE.stand, arms: pull ? [up, push ? down : rest[1]] : [down, rest[1]] } }).shapes);
    }
    paint([-150, 134].map((x) => FIG.fill(FIG.poly([cx + x, T + 10], [cx + x + 16, T + 10], [cx + x + 13, floor], [cx + x + 3, floor]), under)), FIG.fill(FIG.box(cx - 158, T + 12, 316, 16), under), FIG.fill(FIG.box(cx - 174, T, 348, 15, 4), wood),
      [[-160, -60], [-20, 90], [40, 160]].map(([a, b], i) => FIG.stroke(FIG.line([cx + a, T + 5 + (i % 2) * 4], [cx + b, T + 5 + (i % 2) * 4]), tone('#a67a54', '#7d5e42'), 1.5)),
      FIG.fill(FIG.box(L + 8, B + 6, 172, 34), tone('#fbf5e4', '#cfc8b4')), [12, 17, 22, 27, 32].map((y) => FIG.stroke(FIG.line([L + 18, B + y], [L + 180, B + y]), tone('#e0d6bd', '#aaa38f'), 1.2)),
      FIG.fill(FIG.box(L, B, 184, 8, 3), cover), FIG.fill(FIG.box(L, B + 38, 184, 8, 3), cover), FIG.fill(FIG.box(L - 3, B, 17, 46, 6), tone('#8f3649', '#742d3c')));
    if (pull) paint(FIG.stroke(FIG.line([top[0], top[1] + 8], [top[0], T]), string, 3.5), FIG.fill(FIG.circle(top[0], B - 3, 5), string));
    return { x: cx, y: 0, still: true };
  },
  car(cx) {
    const k = 13;
    backdrop(tone('#cfe6f8', '#1d2a36'), tone('#f3f9fd', '#2b3b49'));
    passing(420, k * 0.18, (x, i) => paint(FIG.fill(FIG.oval(x, 292, 250, 70 + (i % 3) * 16), tone('#c2dcb6', '#36503a'))));
    paint(FIG.fill(FIG.box(0, 280, SW, 120), tone('#9fca85', '#456b3a')));
    passing(230, k * 0.55, (x, i) => paint(FIG.tree(x, 292, 0.9 + (i % 3) * 0.18, PK.isDark())));
    paint(FIG.fill(FIG.box(0, 300, SW, 70), tone('#69737d', '#3f4850')), FIG.fill(FIG.box(0, 300, SW, 4), tone('#dfe5ea', '#7d8790')));
    passing(120, k, (x) => paint(FIG.fill(FIG.box(x, 354, 58, 5), tone('#ffffff', '#aeb7bf'))));
    FIG.car(sx, cx, GR + 4, { spin: (st.d * k) / 21, brake: force('brake') > 0, dark: PK.isDark() });
    return { x: cx, y: GR - 122 };
  },
  // A building with three floors, and the lift going up and down in its shaft
  lift(mid) {
    const cx = SW < 440 ? mid - 14 : mid, floors = 3, gap = 109, ground = 386, k = gap / 3.2, w = 104, h = 98, half = 62, L = cx - half, R = cx + half, roof = ground - floors * gap, slab = tone('#aab6c0', '#4b5963'), y = ground - st.d * k, T = y - h;
    const wall = tone('#eef2f5', '#2a353e'), shaft = tone('#c3ccd4', '#1b242b');
    backdrop(tone('#cfe6f8', '#16212b'), tone('#cfe6f8', '#16212b'));
    paint(FIG.fill(FIG.box(0, roof, SW, 400 - roof), wall), FIG.fill(FIG.box(L, roof, R - L, 400 - roof), shaft));
    for (let i = 0; i < floors; i++) {
      const f = ground - i * gap;
      paint(FIG.fill(FIG.box(0, f, L, 9), slab), FIG.fill(FIG.box(R, f, SW - R, 9), slab));
      if (L > 150) paint(FIG.fill(FIG.box(16, f - 78, 38, 78, 2), tone('#c9a27c', '#6d5642')), FIG.fill(FIG.circle(47, f - 38, 3), tone('#f2e6c8', '#c9b98f')));
      words(sx, i ? `Floor ${i}` : 'Ground', L > 150 ? 66 : 12, f - gap / 2 + 8, { s: 14, a: 'left', col: PK.cssVar('--muted'), halo: false });
    }
    // The roof, and the drum that winds the cable
    paint(FIG.fill(FIG.box(0, roof - 8, SW, 8), slab), FIG.fill(FIG.box(cx - 26, roof - 14, 52, 7, 2), '#5d6b76'), FIG.stroke(FIG.line([cx, T], [cx, roof - 26]), '#4d5a64', 4), FIG.fill(FIG.circle(cx, roof - 27, 14), '#5d6b76'), FIG.fill(FIG.circle(cx, roof - 27, 5), '#cfd6dc'));
    paint(FIG.fill(FIG.box(cx - 18, T - 7, 36, 9, 3), '#5d6b76'), FIG.fill(FIG.box(cx - w / 2, T, w, h, 5), tone('#8292a0', '#5b6975')), FIG.fill(FIG.box(cx - w / 2 + 7, T + 7, w - 14, h - 14, 2), tone('#f6efe0', '#3d4750')), FIG.fill(FIG.box(cx - 20, T + 7, 40, 5, 2), tone('#fff6c9', '#e8dca0')),
      FIG.person(cx - 20, y - 7, 78, { pose: FIG.POSE.stand }).shapes, FIG.person(cx + 22, y - 7, 74, { ...FIG.LOOK.b, face: -1, pose: FIG.POSE.stand }).shapes);
    return { x: R + 20, y: y - h / 2, beside: true };
  },
  skydiver(cx) {
    const k = 7, every = 190, off = st.d * k, first = Math.floor(off / every) - 1;
    backdrop(tone('#5fa9e4', '#16283a'), tone('#c4e2f8', '#2c4a63'));
    for (let i = first; i < first + 5; i++) {
      const y = i * every - off + 60, x = SW * [0.14, 0.82, 0.3, 0.92, 0.55][((i % 5) + 5) % 5];
      paint([[0, 0, 44, 15], [-26, 7, 30, 11], [30, 8, 34, 11], [8, -11, 25, 13]].map(([a, b, p, q]) => FIG.fill(FIG.oval(x + a, y + b, p, q), tone('#ffffff', '#7f97ab'), { op: 0.8 })));
    }
    if (!st.open) {
      paint(FIG.person(cx - 12, 212, 172, { pose: FIG.POSE.skydive }).shapes);
      return { x: Math.min(cx + 140, SW - 56), y: 212, vertical: true };
    }
    const T = 116, w = 104, edge = (a, b) => `Q${cx + ((a + b) / 2) * w} ${T - 12} ${cx + b * w} ${T}`;
    paint(FIG.fill(`M${cx - w} ${T}A${w} ${w * 0.8} 0 0 1 ${cx + w} ${T}${edge(1, 0.34)}${edge(0.34, -0.34)}${edge(-0.34, -1)}Z`, '#e53935'),
      FIG.fill(`M${cx - w * 0.34} ${T}Q${cx - w * 0.3} ${T - 66} ${cx} ${T - w * 0.8}Q${cx + w * 0.3} ${T - 66} ${cx + w * 0.34} ${T}${edge(0.34, -0.34)}Z`, '#ffffff'),
      [-1, -0.34, 0.34, 1].map((s) => FIG.stroke(FIG.line([cx + s * w, T], [cx + 4, 218]), tone('#37474f', '#b0bec5'), 1.5)),
      FIG.person(cx, 262, 150, { pose: FIG.POSE.hang }).shapes);
    return { x: Math.min(cx + 140, SW - 56), y: 262, vertical: true };
  },
  football() {
    const { X, Y } = pitch(), b = ball(), x = X(b.x), y = Y(b.y), r = 15, turn = st.u * 9, foot = st.kick !== null;
    backdrop(tone('#cfe6f8', '#1d2a36'), tone('#f3f9fd', '#2b3b49'));
    paint(FIG.fill(FIG.box(0, GR, SW, 400 - GR), tone('#8cc070', '#456b3a')), FIG.fill(FIG.box(0, GR, SW, 6), tone('#7db361', '#3c5e33')), [0, 2, 4, 6, 8].map((i) => FIG.fill(FIG.box((SW / 9) * i, GR + 6, SW / 9, 64), tone('#96c97a', '#4b733f'))),
      // The player, with a foot on the ball, and just after kicking it
      FIG.person(X(0) - 42, GR + 4, 118, { pose: foot ? { lean: -0.16, hip: 0.49, legs: [{ to: [X(0) - 24, GR - 5], foot: 0.1 }, [-0.12, 0.05]], arms: [[-0.8, 0.4], [0.7, 0.5]] } : { lean: -0.12, legs: [[0.85, 0.15], [-0.08, 0.05]], arms: [[-0.7, 0.4], [0.6, 0.5]] } }).shapes);
    sx.strokeStyle = tone('#5f7384', '#93a7b7'); sx.lineWidth = 2; sx.setLineDash([3, 7]); sx.lineCap = 'round'; sx.beginPath();
    FLIGHT.path.forEach((p, i) => (i ? sx.lineTo(X(p.x), Y(p.y)) : sx.moveTo(X(p.x), Y(p.y)))); sx.stroke(); sx.setLineDash([]);
    const patch = (px, py, s, a) => FIG.fill(FIG.poly(...[0, 1, 2, 3, 4].map((i) => [px + Math.cos(a + i * 1.2566) * s, py + Math.sin(a + i * 1.2566) * s])), '#263238');
    paint(FIG.fill(FIG.circle(x, y, r), '#ffffff'));
    sx.save(); sx.beginPath(); sx.arc(x, y, r, 0, Math.PI * 2); sx.clip();
    paint(patch(x, y, 5.5, turn), [0, 1, 2, 3, 4].map((i) => { const a = turn + i * 1.2566, c = Math.cos(a), s = Math.sin(a); return [FIG.stroke(FIG.line([x + c * 5.5, y + s * 5.5], [x + c * 11, y + s * 11]), '#263238', 1.2), patch(x + c * 14.5, y + s * 14.5, 5, a)]; }));
    sx.restore();
    paint(FIG.stroke(FIG.circle(x, y, r), '#37474f', 1.5));
    return { x, y, free: true };
  },
  sledge(cx) {
    const k = 105, Y = GR - 6, X = cx - 64, front = X + 58, hx = front + 80, hy = Y - 84;
    backdrop(tone('#d3e4f2', '#1d2a36'), tone('#f2f7fb', '#33465a'));
    passing(460, k * 0.12, (x, i) => paint(FIG.fill(FIG.oval(x, 310, 270, 90 + (i % 3) * 22), tone('#e3ecf4', '#41566a'))));
    passing(170, k * 0.45, (x, i) => firTree(x, 296, 0.85 + (i % 3) * 0.2));
    paint(FIG.fill(FIG.box(0, 290, SW, 110), tone('#ffffff', '#8ba0b3')));
    passing(130, k, (x, i) => paint(FIG.stroke(FIG.line([x, Y + 14 + (i % 3) * 14], [x + 34 + i * 4, Y + 14 + (i % 3) * 14]), tone('#d5e2ec', '#758b9f'), 3)));
    const walk = FIG.POSE.walk(((st.d * k) / (FIG.STEP * 172)) * Math.PI);
    // Runners, seat, the two bags on it, and the rope at 37° to the ground
    paint(FIG.fill(FIG.oval(X, Y + 3, 74, 4), '#000', { op: 0.12 }), [-44, -4, 34].map((d) => FIG.stroke(FIG.line([X + d, Y - 2], [X + d, Y - 22]), '#8a5a35', 5)), FIG.stroke(`M${X - 62} ${Y}L${X + 44} ${Y}Q${front + 8} ${Y} ${front + 3} ${Y - 24}`, '#c0392b', 5), FIG.fill(FIG.box(X - 62, Y - 29, 116, 8, 3), '#b07a4a'),
      FIG.fill(FIG.box(X - 50, Y - 66, 50, 38, 7), tone('#3f8f6b', '#357a5b')), FIG.stroke(FIG.line([X - 25, Y - 66], [X - 25, Y - 29]), tone('#2f6f53', '#285d46'), 3), FIG.stroke(`M${X + 17} ${Y - 58}Q${X + 25} ${Y - 72} ${X + 33} ${Y - 58}`, tone('#a87417', '#8b6421'), 3), FIG.fill(FIG.box(X + 5, Y - 58, 40, 30, 7), tone('#e0a030', '#b98528')),
      FIG.stroke(FIG.line([front + 3, Y - 26], [hx, hy]), tone('#8a6a45', '#cbb083'), 3),
      FIG.person(hx + 38, Y + 2, 172, { hair: 'hat', look: { top: '#c2477f' }, pose: { ...walk, lean: 0.14, arms: [{ to: [hx, hy], bend: -1 }, walk.arms[1]] } }).shapes);
    return { x: X - 8, y: Y - 104 };
  },
};
// The football's path, fitted to the width of the picture
function pitch() {
  const k = Math.min((SW - 150) / FLIGHT.range, 232 / FLIGHT.high), x0 = Math.max(92, (SW - FLIGHT.range * k) / 2 + 26);
  return { X: (x) => x0 + x * k, Y: (y) => GR - 12 - y * k };
}

function drawScene() {
  if (!scv.clientWidth) return;
  const k = scv.height / 400;
  SW = scv.width / k;
  sx.setTransform(k, 0, 0, k, 0, 0);
  const o = obj(), at = DRAW[o.id](SW / 2), r = resultant();
  if (st.sum) drawSum(o, at, r);
  if (!o.still) words(sx, `Speed: ${o.fast > 10 || o.flight ? Math.round(st.v) : st.v.toFixed(1)} m/s`, 14, 22, { s: 16, w: 800, a: 'left' });
  const still = o.rise && !doing() && st.v < 0.005, also = [o.rise && (still ? 'not moving' : st.way > 0 ? 'going up' : 'going down'), o.flight && st.kick !== null && 'being kicked, in slow motion', (st.end || !st.run) && !o.still && !o.flight && 'paused'].filter(Boolean).join(', ');
  if (also) words(sx, also, 14, 43, { s: 15, a: 'left' });
}
// The resultant force goes on the picture. It isn't one of the forces on a free body diagram.
function drawSum(o, at, r) {
  const L = r.size ? Math.max(34, Math.min(120, (r.size / o.unit) * (at.free ? 7 : 26))) : 0, ux = r.size ? r.x / r.size : 0, uy = r.size ? r.y / r.size : 0;
  const size = PK.ansText(o.flight && st.kick !== null ? 'about 400 N' : newtons(Math.round(r.size * 10) / 10)), big = { s: 15, w: 800, col: SUM() };
  if (at.still) words(sx, `resultant force: ${size}`, SW / 2, 40, big);
  else if (at.free) {
    pointer(sx, at.x, at.y, at.x + ux * L, at.y + uy * L, SUM(), 7);
    words(sx, `resultant force: ${size}`, SW / 2, GR + 42, big);
  } else if (at.beside) {
    // Next to the lift, and going up and down with it
    const y = Math.max(70 + Math.max(27, L / 2), Math.min(388 - Math.max(27, L / 2), at.y));
    if (L) pointer(sx, at.x, y - (uy * L) / 2, at.x, y + (uy * L) / 2, SUM(), 8);
    ['resultant', 'force', size].forEach((t, i) => words(sx, t, at.x + 16, y + (i - 1) * 18, { ...big, a: 'left' }));
  } else if (at.vertical) {
    if (L) pointer(sx, at.x, at.y - (uy * L) / 2, at.x, at.y + (uy * L) / 2, SUM(), 8);
    const y = at.y - L / 2 - 52;
    ['resultant', 'force', size].forEach((t, i) => words(sx, t, at.x, y + i * 18, big));
  } else {
    if (L) pointer(sx, at.x - (ux * L) / 2, at.y, at.x + (ux * L) / 2, at.y, SUM(), 8);
    words(sx, `resultant force: ${size}`, at.x, at.y - 22, big);
  }
}

// ---------- The free body diagram ----------

const square = () => Math.min(FW / 2 / 7.6, (FH - 46) / 2 / 8.6);
const middle = () => [FW / 2, FH / 2 + 7];
const upright = (f) => Math.abs(f.dir[1]) > 0.95;
// Two forces the same way are drawn side by side
function offsetOf(f) {
  const twin = obj().forces.some((g) => g !== f && g.dir[0] === f.dir[0] && g.dir[1] === f.dir[1] && force(g.id) > 0);
  return twin && force(f.id) > 0 ? f.lab * 8 : 0;
}
function arrowOf(f) {
  const [ox, oy] = middle(), [ux, uy] = f.dir, L = f.long && force(f.id) ? Math.min((oy - 74) / Math.abs(uy), (FW - ox - 60) / ux) : (force(f.id) / obj().unit) * square(), k = offsetOf(f), x1 = ox + (upright(f) ? k : 0), y1 = oy + (upright(f) ? 0 : k);
  return { x1, y1, x2: x1 + ux * L, y2: y1 + uy * L, ux, uy };
}
// Where to take hold of a force: just past its tip, or a plus sign when there isn't one yet
function gripOf(f) {
  if (!f.max) return null;
  const a = arrowOf(f), [ox, oy] = middle();
  if (force(f.id)) return { x: a.x2 + a.ux * 11, y: a.y2 + a.uy * 11 };
  return { x: ox + f.dir[0] * 44 + (upright(f) ? f.lab * 40 : 0), y: oy + f.dir[1] * 44 + (upright(f) ? 0 : f.lab * 40), plus: true };
}
function drawFbd() {
  if (!fcv.clientWidth) return;
  const k = fcv.width / FW, q = square(), [ox, oy] = middle(), o = obj(), muted = PK.cssVar('--muted');
  fx.setTransform(k, 0, 0, k, 0, 0);
  fx.fillStyle = PK.cssVar('--surface'); fx.fillRect(0, 0, FW, FH);
  fx.strokeStyle = PK.cssVar('--grid'); fx.lineWidth = 1; fx.beginPath();
  for (let x = ox % q; x < FW; x += q) { fx.moveTo(x, 0); fx.lineTo(x, FH); }
  for (let y = oy % q; y < FH; y += q) { fx.moveTo(0, y); fx.lineTo(FW, y); }
  fx.stroke();
  words(fx, `Free body diagram: ${o.name.toLowerCase()}`, 12, 20, { s: 15, w: 800, a: 'left' });
  words(fx, `1 square = ${newtons(o.unit)}`, 12, FH - 16, { s: 13, a: 'left', col: muted });
  for (const f of o.forces) {
    const a = arrowOf(f), F = force(f.id), col = f.col(), g = gripOf(f), name = PK.ansText(f.name), size = `${f.long ? 'about ' : ''}${newtons(F)}`;
    if (F > 0) pointer(fx, a.x1, a.y1, a.x2, a.y2, col, 5);
    if (F > 0 && f.long) {
      // A break in the arrow shows that it isn't to scale
      const mx = (a.x1 + a.x2) / 2, my = (a.y1 + a.y2) / 2, slash = (d, c, w) => { const x = mx + a.ux * d, y = my + a.uy * d; fx.strokeStyle = c; fx.lineWidth = w; fx.beginPath(); fx.moveTo(x - 9, y - 1); fx.lineTo(x + 9, y + 1); fx.stroke(); };
      slash(0, PK.cssVar('--surface'), 7); slash(-5, col, 2.5); slash(5, col, 2.5);
      words(fx, 'Kick not to scale', 12, FH - 36, { s: 13, a: 'left', col });
    }
    if (g) {
      fx.beginPath(); fx.arc(g.x, g.y, 9, 0, Math.PI * 2); fx.fillStyle = PK.cssVar('--surface'); fx.fill();
      fx.strokeStyle = col; fx.lineWidth = 2.5; if (g.plus) fx.setLineDash([4, 3]); fx.stroke(); fx.setLineDash([]);
      if (g.plus) { fx.lineWidth = 2; fx.beginPath(); fx.moveTo(g.x - 4, g.y); fx.lineTo(g.x + 4, g.y); fx.moveTo(g.x, g.y - 4); fx.lineTo(g.x, g.y + 4); fx.stroke(); }
    }
    // Its name with its size underneath, kept inside the diagram
    if (!F) { if (g) words(fx, name, g.x + f.dir[0] * 16 + (upright(f) ? f.lab * 16 : 0), g.y, { s: 13, col, a: (upright(f) ? f.lab : f.dir[0]) > 0 ? 'left' : 'right' }); continue; }
    fx.font = `800 14px ${bodyFont()}`;
    const wide = Math.max(fx.measureText(name).width, fx.measureText(size).width);
    let x, y, al;
    if (upright(f)) { al = f.lab > 0 ? 'left' : 'right'; x = a.x2 + f.lab * 16; y = a.y2 - 9 + a.uy * (g ? 6 : -4); }
    else if (Math.abs(a.uy) < 0.05) { al = a.ux > 0 ? 'left' : 'right'; x = ox + a.ux * 14; y = oy + f.lab * 24 + (f.lab < 0 ? -18 : 0); }   // beside the arrow, from the dot outwards
    else { al = a.ux > 0 ? 'left' : 'right'; x = a.x2 + a.ux * 14 + Math.sign(a.ux) * (g ? 12 : 0); y = a.y2 + a.uy * 14 - 9; }
    const left = al === 'left' ? x : x - wide;
    x += Math.max(0, 6 - left) - Math.max(0, left + wide - FW + 6); y = Math.max(44, Math.min(FH - 50, y));
    words(fx, name, x, y, { w: 800, col, a: al }); words(fx, size, x, y + 18, { w: 800, col, a: al });
  }
  // The object, drawn as a dot
  fx.beginPath(); fx.arc(ox, oy, 6.5, 0, Math.PI * 2); fx.fillStyle = PK.cssVar('--text'); fx.fill(); fx.strokeStyle = PK.cssVar('--surface'); fx.lineWidth = 2; fx.stroke();
}

PK.dragOn(fcv, () => FW, () => FH, {
  hit: (p) => {
    let best = null, far = 26;
    for (const f of obj().forces) { const g = gripOf(f), d = g ? Math.hypot(p.x - g.x, p.y - g.y) : far; if (d < far) { far = d; best = f; } }
    return best;
  },
  move: (f, p) => {
    const [ox, oy] = middle(), along = (p.x - ox) * f.dir[0] + (p.y - oy) * f.dir[1] - 11;
    const F = Math.max(0, Math.min(f.max, Math.round(((along / square()) * obj().unit) / f.snap) * f.snap));
    if (F === force(f.id)) return;
    st.F[f.id] = F; st.m = null; altered = true; workOut(); carryOn(false); render();
  },
  end: () => { if (altered) carryOn(true); altered = false; render(); },
  tap: (f) => { if (!force(f.id)) { st.F[f.id] = Math.max(f.snap, Math.round(obj().unit / f.snap) * f.snap); st.m = null; workOut(); carryOn(true); render(); } },   // a plus sign adds one square
});
PK.dragOn(scv, () => SW, () => 400, {
  hit: (p) => { if (!obj().flight) return null; const { X, Y } = pitch(), b = ball(); return Math.hypot(p.x - X(b.x), p.y - Y(b.y)) < 34 ? 'ball' : null; },
  move: (_, p) => {
    const { X, Y } = pitch(); let best = 0, far = 1e9;
    FLIGHT.path.forEach((q, i) => { const d = Math.hypot(p.x - X(q.x), p.y - Y(q.y)); if (d < far) { far = d; best = i; } });
    st.run = false; st.end = false; st.m = null; setBall(best / (FLIGHT.path.length - 1)); render();
  },
});

// ---------- The words ----------

const capital = (t) => t[0].toUpperCase() + t.slice(1);
// "4000 N − 1000 N = 3000 N forwards", with the bigger side first
function sumLine(dirA, dirB, wayA, wayB) {
  const side = (d) => obj().forces.filter((f) => f.dir === d && force(f.id) > 0).map((f) => force(f.id));
  const add = (a) => a.reduce((s, x) => s + x, 0), show = (a) => (a.length > 1 ? `(${a.map(newtons).join(' + ')})` : newtons(a[0] || 0));
  let a = side(dirA), b = side(dirB), way = wayA;
  if (add(b) > add(a)) { [a, b] = [b, a]; way = wayB; }
  const D = add(a) - add(b);
  return `${show(a)} − ${show(b)} = <b>${newtons(D)}</b>${D ? ` ${way}` : ''}`;
}
function explain(o, r) {
  if (o.flight && st.kick !== null) return [['The kick force is about <b>100 times</b> as big as the weight, so the resultant force is almost the same as the kick force: <b>about 400 N</b>.'], 'The resultant force points the way the ball is kicked, so the ball speeds up that way.'];
  if (o.flight) {
    return [[`The two forces aren’t in line, so they add up to one force in between them: <b>${newtons(Math.round(r.size * 10) / 10)}</b>.`],
      st.u < FLIGHT.top - 0.02 ? 'The ball is still going up, but the resultant force points down and back. It slows down and its path curves.'
        : st.u > FLIGHT.top + 0.02 ? 'The resultant force is mostly downwards, so the ball speeds up as it falls.'
          : 'At the top the ball is only moving sideways. The resultant force pulls it down, so its path curves.'];
  }
  const lines = [], way = doing(), they = o.id === 'skydiver', s = they ? '' : 's', it = they ? 'they' : 'it';
  if (o.id === 'sledge') {
    const across = force('t') * 0.8, up = force('t') * 0.6, [a, b] = across >= force('fr') ? [across, force('fr')] : [force('fr'), across];
    if (up) lines.push(`The tension pulls forwards with ${newtons(across)} and upwards with ${newtons(up)}.`);
    lines.push(`Up and down: ${newtons(force('n'))}${up ? ` + ${newtons(up)}` : ''} − ${newtons(force('w'))} = <b>0 N</b>`, `Along the snow: ${newtons(a)} − ${newtons(b)} = <b>${newtons(a - b)}</b>${a === b ? '' : a === across ? ' forwards' : ' backwards'}`);
  } else {
    lines.push(`Up and down: ${sumLine(UP, DOWN, 'upwards', 'downwards')}`);
    if (o.id === 'car') lines.push(`Along the road: ${sumLine(RIGHT, LEFT, 'forwards', 'backwards')}`);
  }
  if (o.rise && !way && st.v < 0.005) return [lines, 'The forces are balanced. The resultant force is zero, so the lift stays still.'];
  return [lines, o.still ? 'The forces are balanced. The resultant force is zero, so the book stays still.'
    : way > 0 ? `The resultant force points the same way as ${o.the} is moving, so ${it} speed${s} up.`
      : way < 0 ? `The resultant force points the opposite way to how ${o.the} is moving, so ${it} slow${s} down.`
        : `The forces are balanced. The resultant force is zero, so ${it} keep${s} moving at a steady speed.`];
}
function render() {
  const o = obj(), [lines, effect] = explain(o, resultant());
  $('moments').querySelectorAll('.chip').forEach((b, i) => b.setAttribute('aria-pressed', String(i === st.m)));
  $('run').hidden = Boolean(o.still);
  $('run').textContent = st.end ? '↻ Play again' : st.run ? '❚❚ Pause' : '▶ Play';
  $('drag-note').textContent = o.flight ? 'Drag the ball along its path. The air resistance always points the opposite way to how the ball is moving.' : 'Drag a circle on the diagram to change that force.';
  $('table-title').textContent = `The forces on ${o.the}`;
  $('table').innerHTML = `<table class="results"><thead><tr><th>Force</th><th>Size</th><th>What causes it</th></tr></thead><tbody>${o.forces.filter((f) => force(f.id) > 0).map((f) => `<tr><td><span class="dot" style="background:${f.col()}"></span>${PK.ans(capital(f.name))}</td><td>${f.long ? 'about ' : ''}${newtons(force(f.id))}</td><td>${PK.ans(capital(f.by))}</td></tr>`).join('')}</tbody></table>`;
  $('info').innerHTML = `${PK.answersShown() ? lines.map((l) => `<p>${l}</p>`).join('') : ''}<p>${PK.ans(effect)}</p>${PK.answersShown() ? `<p class="note">${st.kick !== null && o.kicked ? o.kicked : o.note}${o.more ? ` ${o.more}` : ''}</p>` : ''}`;
}

// ---------- Start ----------

$('tabs').innerHTML = OBJECTS.map((o, i) => `<button class="chip" data-o="${i}" aria-pressed="${i === 0}">${o.name}</button>`).join('');
$('tabs').addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (b) chooseObject(Number(b.dataset.o)); });
$('moments').addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (b) { st.run = true; choose(Number(b.dataset.m)); } });
$('run').addEventListener('click', () => { if (st.end) replay(); else st.run = !st.run; render(); });
$('sum').addEventListener('change', (e) => { st.sum = e.target.checked; });
for (const e of ['pk-answers', 'pk-theme']) window.addEventListener(e, render);

function size() {
  if (!scv.clientWidth) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  for (const c of [scv, fcv]) { c.width = Math.round(c.clientWidth * dpr); c.height = Math.round(c.clientHeight * dpr); }
  FW = fcv.clientWidth; FH = fcv.clientHeight;
}
window.addEventListener('resize', size);

let last = performance.now(), since = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000), was = st.m;
  last = now;
  step(dt);
  // While the ball flies, the numbers in the panels are brought up to date a few times a second
  if (was !== st.m || (obj().flight && st.run && (since += dt) > 0.2)) { since = 0; render(); }
  drawScene(); drawFbd();
  requestAnimationFrame(frame);
}
size();
chooseObject(Math.max(0, OBJECTS.findIndex((o) => `#${o.id}` === PK.initialHash)));
requestAnimationFrame(frame);

// Share: the object, the moment, and any forces that have been changed
PK.shareState = {
  get: () => ({ o: obj().id, m: st.m, F: st.F, u: Number(st.u.toFixed(3)), k: st.kick === null ? null : Number(st.kick.toFixed(2)), w: st.way, p: st.open ? 1 : 0 }),
  set: (s) => {
    const i = OBJECTS.findIndex((o) => o.id === s.o);
    if (i < 0) return;
    const o = OBJECTS[i], num = (x) => Number(x) || 0;
    chooseObject(i, Math.max(0, Math.min(num(s.m), o.moments.length - 1)));
    if (s.m !== null) return;
    if (o.flight) { st.run = false; if (s.k == null) setBall(num(s.u)); else setKick(Math.max(0, Math.min(1, num(s.k)))); } else {
      for (const f of o.forces) if (f.max) st.F[f.id] = Math.max(0, Math.min(f.max, num(s.F?.[f.id])));
      st.way = s.w === -1 ? -1 : 1; st.open = Boolean(o.chute && s.p); workOut();
    }
    st.m = null; if (o.rise) replay(); render();
  },
};
