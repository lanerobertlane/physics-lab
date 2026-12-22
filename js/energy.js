// Energy stores. The bouncing ball, skate ramp and pendulum go on and on: kinetic (Ek = ½ m v²),
// gravitational potential (Ep = m g h) and thermal energy dissipated by friction and air resistance.
// The ball thrown upwards, the car (speeding up, braking or hitting a wall) and the kettle are the
// examples in the specification. They run once and stop.

PK.header({
  title: 'Energy stores',
  answers: true,
  spec: [
    { code: '4.1.1.1', text: 'Energy stores and systems: an object projected upwards, hitting an obstacle, accelerated by a constant force, a vehicle slowing down, and boiling water in an electric kettle' },
    { code: '4.1.1.2', text: 'Changes in energy: Ek = ½ m v² and Ep = m g h' },
    { code: '4.1.2.1', text: 'Energy transfers in a system: energy is conserved, and wasted energy is dissipated to the surroundings' },
    { code: 'KS3', text: 'Energy changes and transfers; comparing the starting and finishing energy of a system; dissipation' },
  ],
});

const $ = (id) => document.getElementById(id);
const G = 9.8;
// Sizes to draw at, and where things go: PLACES[1] is the wide, short version for wide screens
let W = 800, H = 460, GW = 440, GH = 262;
const PLACES = [
  { ball: { ground: 430, ppm: 37 }, ramp: { ground: 420, tall: 360 }, pend: { y: 40, ppm: 70 }, throw: { ground: 424, ppm: 68 } },
  { ball: { ground: 272, ppm: 24 }, ramp: { ground: 266, tall: 234 }, pend: { y: 24, ppm: 47 }, throw: { ground: 266, ppm: 42 } },
];
let place = PLACES[0];
const rampPpm = () => Math.min(60, place.ramp.tall / state.h0);
const rampHx = () => Math.min(110, (W / 2 - 80) / RAMP_L);   // pixels for each metre along
const RAMP_L = 5, PEND_L = 5;

const SCENES = {
  ball: { name: 'Bouncing ball' },
  ramp: { name: 'Skate ramp' },
  pendulum: { name: 'Pendulum' },
  throw: { name: 'Ball thrown upwards' },
  car: { name: 'Car' },
  kettle: { name: 'Kettle' },
};
const ONCE = ['throw', 'car', 'kettle'], once = () => ONCE.includes(state.scene);
const ROOM = 20, C_WATER = 4200, KETTLE_X = 20;   // the kettle is shown this many times faster than real life
const CRUMPLE = 0.6, WALL = 1;   // the car's front is pushed in 0.6 m, after 1 s of driving

const state = { scene: 'ball', m: 2, h0: 5, friction: false, speed: 1, running: false, showGraph: true,
  up: 8, mode: 'brake', cm: 1200, cv: 20, cf: 6000, wm: 1, kp: 2400 };
const sim = { t: 0, y: 0, v: 0, x: 0, u: 0, th: 0, w: 0, resting: false, d: 0, E: 0, T: ROOM, peak: 0, wait: 0, done: false };
let plan = null;   // for the scenes that run once: how long it takes, how far it goes, the energy used
let trace = [];   // energy readings over time for the graph

// ---------- Physics ----------

const rampH = (x) => state.h0 * (x / RAMP_L) ** 2;

function reset() {
  Object.assign(sim, { t: 0, resting: false, d: 0, E: 0, T: ROOM, peak: 0, wait: 0, done: false });
  if (state.scene === 'ball') { sim.y = state.h0; sim.v = 0; }
  if (state.scene === 'ramp') { sim.x = -RAMP_L; sim.u = 0; }
  if (state.scene === 'pendulum') { sim.th = -Math.acos(1 - state.h0 / PEND_L); sim.w = 0; }
  if (state.scene === 'throw') { sim.y = 0; sim.v = state.up; }
  if (state.scene === 'car') sim.v = state.mode === 'up' ? 0 : state.cv;
  plan = once() ? planAhead() : null;
  trace = [];
  record();
}

// Runs the whole thing quickly, to find how long the graph needs to be and how much energy it takes
function planAhead() {
  const keep = { ...sim }, dt = state.scene === 'kettle' ? 0.25 : 0.004;
  let t = 0;
  while (!sim.done && t < 4000) { step(dt); t += dt; }
  const out = { t, d: sim.d, E: sim.E, peak: sim.peak };
  Object.assign(sim, keep);
  return out;
}

function height() {
  if (state.scene === 'car' || state.scene === 'kettle') return 0;
  if (state.scene === 'ball' || state.scene === 'throw') return Math.max(0, sim.y);
  if (state.scene === 'ramp') return rampH(sim.x);
  return PEND_L * (1 - Math.cos(sim.th));
}

function speed() {
  if (state.scene === 'kettle') return 0;
  if (state.scene === 'ball' || state.scene === 'throw' || state.scene === 'car') return Math.abs(sim.v);
  if (state.scene === 'ramp') return Math.abs(sim.u);
  return Math.abs(sim.w) * PEND_L;
}

// The energy in each store now, and e0: the biggest total there will be
function energies() {
  if (state.scene === 'throw') {
    const e0 = 0.5 * state.m * state.up ** 2, ek = 0.5 * state.m * sim.v ** 2, ep = state.m * G * sim.y;
    return state.friction ? { e0, ek, ep, eth: Math.max(0, e0 - ek - ep), total: e0 } : { e0, ek: e0 - ep, ep, eth: 0, total: e0 };
  }
  if (state.scene === 'car') {
    const ek = 0.5 * state.cm * sim.v ** 2;
    if (state.mode === 'up') { const e0 = plan ? plan.E : 1; return { e0, chem: Math.max(0, e0 - sim.E), ek, eth: state.friction ? Math.max(0, sim.E - ek) : 0, total: e0 }; }
    const e0 = 0.5 * state.cm * state.cv ** 2;
    return { e0, ek, eth: e0 - ek, total: e0 };
  }
  if (state.scene === 'kettle') {
    const water = state.wm * C_WATER * (sim.T - ROOM);
    return { e0: plan ? plan.E : 1, water, eth: Math.max(0, sim.E - water), total: sim.E };
  }
  const e0 = state.m * G * state.h0;
  const ek = 0.5 * state.m * speed() ** 2;
  const ep = state.m * G * height();
  const eth = state.friction ? Math.max(0, e0 - ek - ep) : 0;
  return { e0, ek, ep, eth };
}

function step(dt) {
  const m = state.m, fr = state.friction;
  if (sim.done) return;
  if (state.scene === 'throw') {
    sim.v -= (G + (fr ? (0.025 * sim.v * Math.abs(sim.v)) / m : 0)) * dt;
    sim.y += sim.v * dt; sim.peak = Math.max(sim.peak, sim.y);
    if (sim.y <= 0 && sim.v < 0) { sim.y = 0; sim.done = true; if (!fr) sim.v = -state.up; }
  } else if (state.scene === 'car') {
    if (state.mode === 'up') {
      sim.d += sim.v * dt; sim.E += state.cf * sim.v * dt;
      sim.v += ((state.cf - (fr ? 200 + 0.6 * sim.v ** 2 : 0)) / state.cm) * dt;
      if (sim.v >= state.cv) { sim.v = state.cv; sim.done = true; }
      if (!fr) { sim.E = 0.5 * state.cm * sim.v ** 2; sim.d = sim.E / state.cf; }
    } else {
      const hit = state.mode === 'crash' && sim.d >= state.cv * WALL, a = state.mode === 'brake' ? state.cf / state.cm : hit ? state.cv ** 2 / (2 * CRUMPLE) : 0;
      const v = Math.max(0, sim.v - a * dt);
      sim.d += ((sim.v + v) / 2) * dt; sim.v = v;
      if (!v && (sim.wait += dt) > 0.6) sim.done = true;
    }
  } else if (state.scene === 'kettle') {
    const waste = fr ? 60 + 2.5 * (sim.T - ROOM) : 0;
    sim.E += state.kp * dt; sim.T += ((state.kp - waste) * dt) / (state.wm * C_WATER);
    if (sim.T >= 100) { sim.T = 100; sim.done = true; if (!fr) sim.E = state.wm * C_WATER * (100 - ROOM); }
  } else if (state.scene === 'ball') {
    if (sim.resting) return;
    const drag = fr ? 0.06 * sim.v * Math.abs(sim.v) / m : 0;
    sim.v += (-G - drag) * dt;
    sim.y += sim.v * dt;
    if (sim.y < 0) {
      sim.y = -sim.y;
      sim.v = -sim.v * (fr ? 0.8 : 1);   // a bounce loses energy to sound and heating when friction is on
      if (fr && sim.v < 0.4) { sim.v = 0; sim.y = 0; sim.resting = true; }
    }
  } else if (state.scene === 'ramp') {
    if (sim.resting) return;
    const slope = (2 * state.h0 * sim.x) / RAMP_L ** 2;
    const th = Math.atan(slope);
    let a = -G * Math.sin(th);
    if (fr) {
      const mu = 0.04;
      if (Math.abs(sim.u) < 0.03 && Math.abs(G * Math.sin(th)) <= mu * G * Math.cos(th)) { sim.u = 0; sim.resting = true; return; }
      a -= Math.sign(sim.u || -slope) * (mu * G * Math.cos(th) + 0.03 * sim.u * sim.u / m);
    }
    sim.u += a * dt;
    sim.x += sim.u * Math.cos(th) * dt;
    if (sim.x > RAMP_L) { sim.x = RAMP_L; sim.u = -Math.abs(sim.u); }
    if (sim.x < -RAMP_L) { sim.x = -RAMP_L; sim.u = Math.abs(sim.u); }
  } else {
    const a = -(G / PEND_L) * Math.sin(sim.th) - (fr ? 0.12 * sim.w : 0);
    sim.w += a * dt;
    sim.th += sim.w * dt;
  }
}

function record() {
  const e = energies();
  trace.push({ t: sim.t, ...e });
  if (trace.length > 3000) trace.shift();
}

// ---------- Scene drawing ----------

const canvas = $('scene');
const ctx = canvas.getContext('2d');

function sizeCanvases() {
  if (!canvas.clientWidth) return;
  [W, H] = PK.fitScene(canvas, [800, 460], 300);
  place = PLACES[PK.isWide() ? 1 : 0];
  if (state.showGraph) [GW, GH] = PK.fitGraph($('graph'));
}

function colours() {
  return {
    surface: PK.cssVar('--surface'), surface2: PK.cssVar('--surface-2'), text: PK.cssVar('--text'), muted: PK.cssVar('--muted'),
    border: PK.cssVar('--border-strong'), art: PK.cssVar('--art'), grid: PK.cssVar('--grid'),
    ek: PK.cssVar('--f2'), ep: PK.cssVar('--f1'), eth: PK.cssVar('--f4'), total: PK.cssVar('--f8'),
    font: PK.cssVar('--font-body') || 'sans-serif',
  };
}

function ruler(c, x, groundY, pxPerM, maxM) {
  ctx.strokeStyle = c.muted;
  ctx.fillStyle = c.muted;
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(x, groundY); ctx.lineTo(x, groundY - maxM * pxPerM); ctx.stroke();
  ctx.font = `600 13px ${c.font}`;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (let mtr = 0; mtr <= maxM + 1e-9; mtr++) {
    const y = groundY - mtr * pxPerM;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 8, y); ctx.stroke();
    ctx.fillText(`${mtr} m`, x - 4, y);
  }
}

function drawScene() {
  const k = canvas.width / W;
  ctx.setTransform(k, 0, 0, k, 0, 0);
  const c = colours();
  ctx.fillStyle = c.surface;
  ctx.fillRect(0, 0, W, H);

  if (state.scene === 'ball') {
    const { ground, ppm } = place.ball;
    ctx.fillStyle = c.surface2;
    ctx.fillRect(0, ground, W, H - ground);
    ctx.strokeStyle = c.art; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, ground); ctx.lineTo(W, ground); ctx.stroke();
    ruler(c, 90, ground, ppm, 10);
    dashedLine(c, 100, ground - state.h0 * ppm, W - 100, ground - state.h0 * ppm, 'start height');
    const by = ground - sim.y * ppm - 16;
    ctx.fillStyle = 'rgba(0,0,0,.12)';
    ctx.beginPath(); ctx.ellipse(W / 2, ground + 4, 18 - Math.min(10, sim.y), 4, 0, 0, Math.PI * 2); ctx.fill();
    ball(W / 2, by, 16, c);
  } else if (state.scene === 'ramp') {
    // Fixed width; the height scale shrinks for tall ramps so they still fit.
    const ground = place.ramp.ground, ppm = rampPpm(), hx = rampHx(), cx = W / 2;
    const X = (x) => cx + x * hx;
    const Y = (h) => ground - h * ppm;
    ctx.fillStyle = c.surface2;
    ctx.beginPath();
    ctx.moveTo(X(-RAMP_L), ground + 20);
    for (let x = -RAMP_L; x <= RAMP_L + 1e-9; x += 0.1) ctx.lineTo(X(x), Y(rampH(x)));
    ctx.lineTo(X(RAMP_L), ground + 20);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = c.art; ctx.lineWidth = 4;
    ctx.beginPath();
    for (let x = -RAMP_L; x <= RAMP_L + 1e-9; x += 0.1) (x === -RAMP_L ? ctx.moveTo(X(x), Y(rampH(x))) : ctx.lineTo(X(x), Y(rampH(x))));
    ctx.stroke();
    ruler(c, X(-RAMP_L) - 40, ground, ppm, Math.floor(state.h0));
    dashedLine(c, X(-RAMP_L) - 30, Y(state.h0), X(RAMP_L) + 40, Y(state.h0), 'start height', cx);   // in the middle, clear of the ball at the ends
    // Skater: a ball sitting on the track, offset along the surface normal.
    const slope = (2 * state.h0 * sim.x) / RAMP_L ** 2;
    const sx = X(sim.x), sy = Y(rampH(sim.x));
    const nx = -slope * ppm, ny = -hx;   // upward normal to the track on screen (unnormalised)
    const nl = Math.hypot(nx, ny);
    ball(sx + (nx / nl) * 16, sy + (ny / nl) * 16, 15, c);
  } else if (state.scene === 'throw') drawThrow(c);
  else if (state.scene === 'car') drawCar(c);
  else if (state.scene === 'kettle') drawKettle(c);
  else {
    const px = W / 2, py = place.pend.y, ppm = place.pend.ppm;
    const bx = px + Math.sin(sim.th) * PEND_L * ppm, by = py + Math.cos(sim.th) * PEND_L * ppm;
    const lowest = py + PEND_L * ppm;
    ctx.fillStyle = c.art;
    ctx.fillRect(px - 60, py - 10, 120, 10);
    dashedLine(c, px - 250, lowest, px + 250, lowest, 'lowest point');
    dashedLine(c, px - 250, lowest - state.h0 * ppm, px + 250, lowest - state.h0 * ppm, 'start height');
    ctx.strokeStyle = c.text; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(bx, by); ctx.stroke();
    ball(bx, by, 18, c);
  }

  // Readout
  ctx.fillStyle = c.text;
  ctx.font = `700 16px ${c.font}`;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'bottom';
  const speedText = `v = ${speed().toFixed(2)} m/s`, timeText = `t = ${sim.t.toFixed(1)} s`;
  ctx.fillText((state.scene === 'kettle' ? [`temperature = ${sim.T.toFixed(0)} °C`, `t = ${Math.round(sim.t)} s`]
    : state.scene === 'car' ? [`distance = ${sim.d.toFixed(1)} m`, speedText, timeText] : [`h = ${height().toFixed(2)} m`, speedText, timeText]).join('    '), W - 16, H - 8);
  if (!state.running && sim.t === 0) {
    ctx.fillStyle = c.muted; ctx.font = `700 16px ${c.font}`; ctx.textAlign = 'left'; ctx.textBaseline = once() ? 'bottom' : 'top';
    // At the bottom, clear of the scale and of whatever is waiting at the top
    const hint = { throw: 'Drag the arrow to throw it faster', car: state.mode === 'up' ? '' : 'Drag the speed arrow', kettle: 'Drag the water level' }[state.scene];
    ctx.fillText(hint ?? 'Drag it up or down to change the starting height', once() ? 16 : 130, once() ? H - 8 : H - 26);
  }
}

const tone = (light, dark) => (PK.isDark() ? dark : light);
const paint = (...shapes) => FIG.paint(ctx, shapes.flat(2));
const words = (...a) => FIG.words(ctx, ...a), pointer = (...a) => FIG.pointer(ctx, ...a), gripRing = (...a) => FIG.ring(ctx, ...a);
const waiting = () => !state.running && sim.t === 0;
function sky(low, top, bottom) {
  const g = ctx.createLinearGradient(0, 0, 0, low); g.addColorStop(0, top); g.addColorStop(1, bottom);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, low);
}

// The arrow for how fast the ball leaves the hand: from the ball to the ring that drags it
const upScale = () => (PK.isWide() ? 10 : 16);
function drawThrow(c) {
  const { ground, ppm } = place.throw, hand = ground - 1.2 * ppm, x = W / 2, r = Math.max(7, 0.16 * ppm), y = hand - sim.y * ppm - r, tall = 1.75 * ppm;
  sky(ground, tone('#d6eaf9', '#1d2a36'), tone('#f6fafd', '#2b3b49'));
  ctx.fillStyle = tone('#8cc070', '#456b3a'); ctx.fillRect(0, ground, W, 5);
  ctx.fillStyle = c.surface2; ctx.fillRect(0, ground + 5, W, H - ground);
  ruler(c, 90, hand, ppm, 4);
  dashedLine(c, 100, hand, W - 100, hand, 'hand');
  if (sim.v <= 0) dashedLine(c, 100, hand - sim.peak * ppm, W - 100, hand - sim.peak * ppm, 'highest point');
  const held = waiting() || sim.done, near = [x, hand];
  paint(FIG.person(x - 0.44 * ppm, ground, tall, { pose: { ...FIG.POSE.stand, arms: [held ? { to: near } : [2.3, 0.35], held ? { to: near } : [2.1, 0.4]] } }).shapes);
  const go = tone('#2e7d32', '#81c784'), len = sim.v * upScale();
  if (Math.abs(sim.v) > 0.4 && !sim.done) {
    const tip = y - Math.sign(sim.v) * (r + 2) - len;
    pointer(x, y - Math.sign(sim.v) * r, x, tip, go, 4);
    if (waiting()) { gripRing(x, tip - 10, go); words(`${state.up} m/s`, x + 16, tip - 10, { col: go, a: 'left' }); } else words('velocity', x + 14, tip, { col: go, a: 'left' });
  }
  ball(x, y, r, c);
}

// ---------- The car ----------
const K_CAR = 20, FRONT = 109;   // pixels for each metre along the road, and from the middle of the car to its front
const carAt = () => ({ x: Math.max(150, W * 0.36), y: H - 62, arrow: H - 184 });
const speedLen = (v) => v * 6;
function drawCar(c) {
  const { x, y, arrow: ay } = carAt(), dark = PK.isDark(), e = energies(), top = y - 32, mode = state.mode;
  const passing = (every, k, draw) => { const off = sim.d * k, first = Math.floor(off / every) - 1; for (let i = first; i * every - off < W + every; i++) draw(i * every - off, ((i % 7) + 7) % 7); };
  sky(top, tone('#cfe6f8', '#1d2a36'), tone('#f3f9fd', '#2b3b49'));
  passing(420, K_CAR * 0.15, (px, i) => paint(FIG.fill(FIG.oval(px, top + 6, 250, 60 + (i % 3) * 14), tone('#c2dcb6', '#36503a'))));
  paint(FIG.fill(FIG.box(0, top - 8, W, 10), tone('#9fca85', '#456b3a')));
  passing(230, K_CAR * 0.5, (px, i) => paint(FIG.tree(px, top, 0.8 + (i % 3) * 0.15, dark)));
  paint(FIG.fill(FIG.box(0, top, W, 62), tone('#69737d', '#3f4850')), FIG.fill(FIG.box(0, top, W, 3), tone('#dfe5ea', '#7d8790')));
  ctx.fillStyle = c.surface2; ctx.fillRect(0, H - 32, W, 32);
  // Distance marks along the edge of the road, measured from where the front of the car started
  for (let m = Math.max(0, Math.floor((sim.d - (x + FRONT) / K_CAR) / 10) * 10); ; m += 10) {
    const px = x + FRONT + (m - sim.d) * K_CAR;
    if (px > W + 20) break;
    if (px < -20) continue;
    ctx.fillStyle = '#ffffff'; ctx.fillRect(px - 1.5, H - 46, 3, 14); words(`${m} m`, px + 6, H - 40, { col: '#ffffff', a: 'left', s: 13, halo: false });
  }
  const hitAt = state.cv * WALL, crush = mode === 'crash' ? Math.max(0, Math.min(1, (sim.d - hitAt) / CRUMPLE)) : 0;
  if (mode === 'crash') {
    const wx = crush ? x + FRONT - crush * 30 : x + FRONT + (hitAt - sim.d) * K_CAR, wh = 104;
    paint(FIG.fill(FIG.box(wx, y - wh, 46, wh + 6, 2), tone('#b5583f', '#8f4735')));
    ctx.strokeStyle = tone('#d9a795', '#5e2f24'); ctx.lineWidth = 2;
    for (let i = 1; i * 15 < wh + 6; i++) { const by = y - wh + i * 15, bx = wx + (i % 2 ? 15 : 31); ctx.beginPath(); ctx.moveTo(wx, by); ctx.lineTo(wx + 46, by); ctx.moveTo(bx, by - 15); ctx.lineTo(bx, by); ctx.stroke(); }
  }
  const hot = mode === 'up' ? 0 : e.eth / e.e0;
  FIG.car(ctx, x, y, { spin: (Math.min(sim.d, mode === 'crash' ? hitAt : Infinity) * K_CAR) / 21, brake: mode === 'brake' && sim.t > 0 && sim.v > 0, dark, crush });
  if (mode === 'brake' && hot > 0.05) {
    for (const w of [-62, 64]) { ctx.strokeStyle = `rgba(255, 112, 32, ${0.25 + 0.7 * hot})`; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(x + w, y - 19, 14, 0, Math.PI * 2); ctx.stroke(); }
    if (hot > 0.3) words('hot brakes', x, y - 4, { col: c.eth, s: 13 });
  }
  if (crush > 0 && sim.v > 0) {
    ctx.strokeStyle = tone('#f59b00', '#ffc247'); ctx.lineWidth = 3;
    for (let i = 0; i < 9; i++) { const a = Math.PI / 2 + (i / 8) * Math.PI, cx = x + FRONT - crush * 30, cy = y - 40; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * 16, cy + Math.sin(a) * 16); ctx.lineTo(cx + Math.cos(a) * 34, cy + Math.sin(a) * 34); ctx.stroke(); }
  }
  // The force on the car, and how fast it's going
  const f = 34 + state.cf / 160;
  if (mode === 'up' && !sim.done) { pointer(x + 112, y - 34, x + 112 + f, y - 34, c.text); words('driving force', x + 118 + f, y - 34, { a: 'left' }); }
  if (mode === 'brake' && sim.v > 0 && sim.t > 0) { const l = Math.min(f, x - 124); pointer(x - 112, y - 6, x - 112 - l, y - 6, c.text); words('braking force', x - 112 - l / 2, y - 24, { s: 13 }); }
  if (sim.v > 0.3) {
    const go = tone('#2e7d32', '#81c784'), end = x + speedLen(sim.v), ring = waiting() && mode !== 'up';
    pointer(x, ay, end, ay, go);
    if (ring) gripRing(end + 10, ay, go);
    words(ring ? `${state.cv} m/s` : 'velocity', end + (ring ? 26 : 8), ay, { col: go, a: 'left' });
  }
}

// ---------- The kettle ----------
// A see-through kettle on a worktop. level: how high the water comes, which can be dragged
function kettleAt() {
  const base = H - 46, h = Math.min(260, H - 118), w = h * 0.86, x = W * 0.46, floor = base - 14, full = h * 0.78;
  return { base, h, w, x, floor, full, level: floor - 10 - (state.wm / 1.8) * full };
}
function drawKettle(c) {
  const { base, h, w, x, floor, level } = kettleAt(), on = state.running && !sim.done, now = performance.now() / 1000, warm = (sim.T - ROOM) / 80, top = floor - h;
  ctx.fillStyle = tone('#eef3f7', '#222d36'); ctx.fillRect(0, 0, W, base);
  ctx.fillStyle = tone('#c9ab86', '#6f5a43'); ctx.fillRect(0, base, W, 14);
  ctx.fillStyle = c.surface2; ctx.fillRect(0, base + 14, W, H - base);
  const side = (y) => (w / 2) * (0.84 + 0.16 * ((y - top) / h));   // narrower at the top
  // The socket, plug and wire: the current's path
  const px0 = Math.min(W - 70, x + w / 2 + Math.max(130, W * 0.2)), sy = base - Math.min(120, h * 0.5), low = base - 6, end = x + w * 0.42;
  paint(FIG.fill(FIG.box(px0 - 32, sy - 30, 64, 62, 6), tone('#ffffff', '#dfe5ea')), FIG.stroke(FIG.box(px0 - 32, sy - 30, 64, 62, 6), tone('#b8c4cd', '#8a97a1'), 1.5),
    FIG.fill(FIG.box(px0 - 8, sy - 25, 16, 13, 2), on ? '#c62828' : '#cfd6dc'), FIG.fill(FIG.box(px0 - 15, sy - 4, 30, 30, 5), '#3a4148'),
    FIG.stroke(FIG.line([px0, sy + 20], [px0, low], [end, low]), tone('#3a4148', '#a9b4bd'), 7));
  if (on) {
    // Mains current is alternating, so the electrons only move backwards and forwards
    const sway = Math.sin(now * 5) * 7, down = low - sy - 20; ctx.fillStyle = '#ffb300';
    for (let s = 14; s < down + px0 - end - 6; s += 26) { const q = s + sway; ctx.beginPath(); ctx.arc(q < down ? px0 : px0 - (q - down), q < down ? sy + 20 + q : low, 3, 0, Math.PI * 2); ctx.fill(); }
  }
  // Water, with the heating element at the bottom
  ctx.save(); ctx.beginPath(); ctx.moveTo(x - side(level), level); ctx.lineTo(x + side(level), level); ctx.lineTo(x + side(floor), floor); ctx.lineTo(x - side(floor), floor); ctx.closePath();
  ctx.fillStyle = tone('rgba(86, 164, 226, .55)', 'rgba(78, 146, 204, .6)'); ctx.fill();
  ctx.fillStyle = `rgba(240, 90, 40, ${0.22 * warm})`; ctx.fill(); ctx.clip();
  if (warm > 0.45 && (on || sim.done)) {
    const many = Math.round((warm - 0.4) * 46); ctx.fillStyle = 'rgba(255, 255, 255, .75)';
    for (let i = 0; i < many; i++) { const u = (now * (0.35 + (i % 5) * 0.09) + i * 0.377) % 1, bx = x + Math.sin(i * 12.99) * w * 0.38 + Math.sin(now * 3 + i) * 3, by = floor - 14 - u * (floor - 14 - level); ctx.beginPath(); ctx.arc(bx, by, 1.6 + u * 3.4, 0, Math.PI * 2); ctx.fill(); }
  }
  ctx.restore();
  ctx.strokeStyle = tone('#3c86bd', '#8cc4ee'); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - side(level), level); ctx.lineTo(x + side(level), level); ctx.stroke();
  paint(FIG.stroke(FIG.line([x - w * 0.36, floor - 9], [x + w * 0.36, floor - 9]), on ? '#ff6d2e' : tone('#7d8a94', '#9aa7b0'), 7));
  // The kettle itself: glass sides, lid, spout, handle and base
  const steel = tone('#8b99a4', '#71808b'), trim = tone('#3a4148', '#c2ccd3'), neck = side(top);
  paint(FIG.stroke(FIG.line([x - neck, top], [x - side(floor), floor], [x + side(floor), floor], [x + neck, top]), steel, 5),
    FIG.fill(FIG.poly([x - neck - 2, top + 34], [x - neck - 32, top + 6], [x - neck, top + 2]), steel), FIG.fill(FIG.box(x - neck - 3, top - 12, neck * 2 + 6, 15, 5), steel), FIG.fill(FIG.box(x - 16, top - 22, 32, 11, 5), trim),
    FIG.stroke(`M${x + neck} ${top + 14}Q${x + w * 0.8} ${top + 16} ${x + w * 0.74} ${top + h * 0.42}Q${x + w * 0.7} ${top + h * 0.68} ${x + side(top + h * 0.72)} ${top + h * 0.72}`, trim, 13),
    FIG.fill(FIG.box(x - w * 0.5, floor + 2, w, 13, 4), tone('#3a4148', '#59666f')));
  // Steam from the spout
  if (warm > 0.7 && (on || sim.done)) for (let i = 0; i < 5; i++) { const u = (now * 0.4 + i / 5) % 1, k = 0.42 * (1 - u) * (warm - 0.5) * 2; ctx.fillStyle = tone(`rgba(150, 168, 182, ${k})`, `rgba(220, 232, 240, ${k})`); ctx.beginPath(); ctx.arc(x - neck - 36 - u * 40, top - u * 44, 6 + u * 14, 0, Math.PI * 2); ctx.fill(); }
  // Thermometer with a probe in the water
  const tx = Math.max(16, x - w / 2 - 176), ty = top + h * 0.4, bulb = level + 15;
  ctx.strokeStyle = tone('#5d6b76', '#a9b4bd'); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(tx + 47, ty + 6); ctx.bezierCurveTo(tx + 47, top - 26, x - w * 0.2, top - 66, x - w * 0.2, top - 10); ctx.lineTo(x - w * 0.2, bulb); ctx.stroke();
  paint(FIG.fill(FIG.circle(x - w * 0.2, bulb, 5), '#c62828'), FIG.fill(FIG.box(tx, ty, 94, 42, 7), '#2b343b'), FIG.fill(FIG.box(tx + 7, ty + 7, 80, 28, 3), '#cfe3c4'));
  words(`${Math.round(sim.T)} °C`, tx + 47, ty + 22, { col: '#1c2a1c', s: 18, halo: false });
  words(`${state.wm} kg of water`, x, Math.max(level + 32, floor - 28), { s: 14, halo: PK.isDark(), col: tone('#153a57', '#ffffff') });
  if (waiting()) gripRing(x + side(level) - 26, level, tone('#1f6fa8', '#8cc4ee'));
  words(on ? 'transferred by the current' : 'mains socket', Math.min(px0, W - 100), sy - 44, { s: 13 });
  // Energy that heats the room instead
  if (state.friction && warm > 0.12) {
    ctx.strokeStyle = c.eth; ctx.lineWidth = 3;
    for (const dy of [0.72, 0.86]) { const y0 = top + h * dy, x0 = x - side(y0) - 12; ctx.beginPath(); for (let i = 0; i <= 34; i++) { const a = x0 - i, b = y0 + Math.sin(i * 0.5 - now * 6) * 4; if (i) ctx.lineTo(a, b); else ctx.moveTo(a, b); } ctx.stroke(); }
  }
}

// Where the object is drawn, and how many pixels make a metre when it is dragged
function objectAt() {
  if (state.scene === 'ball') { const { ground, ppm } = place.ball; return { x: W / 2, y: ground - sim.y * ppm - 16, ppm }; }
  if (state.scene === 'ramp') return { x: W / 2 + sim.x * rampHx(), y: place.ramp.ground - rampH(sim.x) * rampPpm() - 16, ppm: 40 };
  const { y, ppm } = place.pend;
  return { x: W / 2 + Math.sin(sim.th) * PEND_L * ppm, y: y + Math.cos(sim.th) * PEND_L * ppm, ppm };
}

function ball(x, y, r, c) {
  const g = ctx.createRadialGradient(x - r / 3, y - r / 3, 2, x, y, r);
  g.addColorStop(0, '#ffd27a');
  g.addColorStop(1, '#e8890c');
  ctx.fillStyle = g;
  ctx.strokeStyle = c.text;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
}

function dashedLine(c, x1, y1, x2, y2, label, mid) {
  ctx.strokeStyle = c.muted;
  ctx.lineWidth = 1.5;
  ctx.setLineDash([6, 6]);
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = c.muted;
  ctx.font = `600 13px ${c.font}`;
  ctx.textAlign = mid ? 'center' : 'left';
  ctx.textBaseline = 'bottom';
  ctx.fillText(label, mid ? mid : x2 + 4 > W - 90 ? x2 - 80 : x2 + 4, y1 - 3);
}

// ---------- Bars, working, transfer sentence ----------

// The stores each scene uses: [its value in energies(), name, colour, short name for the graph]
const TOTAL = ['total', 'Total', '--f8', 'Total'], EK = ['ek', 'Kinetic', '--f2', 'Kinetic'];
function stores() {
  if (state.scene === 'kettle') return [['water', 'Thermal: water', '--f2', 'Water'], ['eth', 'Thermal: surroundings', '--f4', 'Surroundings'], ['total', 'Supplied by the mains', '--f8', 'Supplied']];
  if (state.scene === 'car') {
    const heat = { up: 'Thermal (dissipated)', brake: 'Thermal: brakes', crash: 'Thermal: car and wall' }[state.mode];
    return [...(state.mode === 'up' ? [['chem', 'Chemical: fuel', '--f3', 'Chemical']] : []), EK, ['eth', heat, '--f4', 'Thermal'], TOTAL];
  }
  return [EK, ['ep', 'Gravitational potential', '--f1', 'Grav. potential'], ['eth', 'Thermal (dissipated)', '--f4', 'Thermal'], TOTAL];
}
function buildBars() {
  const list = stores();
  $('bars').innerHTML = list.map(([key, , colour]) => `<div class="bar"><div class="fill" id="bar-${key}" style="background: var(${colour})"></div></div>`).join('');
  $('bar-labels').innerHTML = list.map(([key, name]) => `<div>${name}<span class="val" id="val-${key}"></span></div>`).join('');
  for (const id of ['bars', 'bar-labels']) $(id).style.gridTemplateColumns = `repeat(${list.length}, 1fr)`;
}

// +1 if the object is going up, −1 if going down, 0 if (almost) still.
function rising() {
  let rate;
  if (state.scene === 'ball') rate = sim.v;
  else if (state.scene === 'ramp') rate = sim.x * sim.u;              // height grows as |x| grows
  else rate = Math.sin(sim.th) * sim.w;
  return Math.abs(rate) < 1e-3 ? 0 : Math.sign(rate);
}

const inK = () => state.scene === 'car' || state.scene === 'kettle';   // these have thousands of joules
const fmtJ = (e) => { const v = inK() ? e / 1000 : e; return `${v >= 100 ? Math.round(v) : v.toFixed(1)}\u00a0${inK() ? 'kJ' : 'J'}`; };

// What is happening to the energy now, for the scenes that run once
function onceSentence() {
  const start = sim.t === 0 && !state.running;
  if (state.scene === 'throw') {
    if (start) return 'The thrower’s muscles (a chemical store) have just filled the ball’s kinetic store.';
    if (sim.done) return state.friction ? 'Back at the hand, but slower. Some energy has been dissipated to the thermal store of the air.' : 'Back at the hand, as fast as it left. All the energy is in the kinetic store again.';
    if (Math.abs(sim.v) < 0.35) return 'At the top it stops for a moment. The gravitational potential store is as full as it gets.';
    return `${sim.v > 0 ? 'Kinetic store → gravitational potential store' : 'Gravitational potential store → kinetic store'}${state.friction ? ', with some dissipated to the thermal store' : ''}.`;
  }
  if (state.scene === 'kettle') {
    if (start) return `The water is at ${ROOM} °C. Press Play to switch the kettle on.`;
    if (sim.done) return 'The water has reached 100 °C, so the kettle switches itself off.';
    return `The current transfers energy to the heating element, which heats the water${state.friction ? '. Some energy is wasted, heating the surroundings' : ''}.`;
  }
  if (state.mode === 'up') {
    if (start) return 'Not moving yet. The energy is in the chemical store of the fuel.';
    if (sim.done) return `The driving force has done work on the car. ${state.friction ? 'Most of the energy' : 'The energy'} is now in the car’s kinetic store.`;
    return `Chemical store of the fuel → kinetic store of the car${state.friction ? ', with some dissipated to the thermal store' : ''}.`;
  }
  if (start || (state.mode === 'crash' && sim.v === state.cv)) return 'Driving along. The energy is in the car’s kinetic store.';
  if (sim.v > 0) return state.mode === 'brake' ? 'Kinetic store of the car → thermal store of the brakes. Friction does the work.' : 'Kinetic store of the car → thermal store of the car and the wall.';
  return state.mode === 'brake' ? 'Stopped. The energy in the hot brakes soon spreads to the thermal store of the surroundings.' : 'Stopped. The crushed metal is warmer, and sound carried a little of the energy away.';
}

function onceWorking(e) {
  const A = (t) => `<b>${PK.ans(t)}</b>`;
  if (state.scene === 'kettle') return `
    <p>Supplied: E = P t = ${state.kp} × ${Math.round(sim.t)} = ${A(fmtJ(e.total))}</p>
    <p>Water: ΔE = m c Δθ = ${state.wm} × 4200 × ${(sim.T - ROOM).toFixed(1)} = ${A(fmtJ(e.water))}</p>
    ${state.friction ? `<p>Wasted, heating the surroundings = ${A(fmtJ(e.eth))}</p>` : ''}`;
  const ek = `<p>E<sub>k</sub> = ½ m v² = ½ × ${state.cm} × ${sim.v.toFixed(1)}² = ${A(fmtJ(e.ek))}</p>`, total = `<p>Total = ${A(fmtJ(e.e0))}. It never changes.</p>`;
  if (state.mode === 'up') return `<p>Work done by the driving force: W = F s = ${PK.big(state.cf)} × ${sim.d.toFixed(1)} = ${A(fmtJ(sim.E))}</p>${ek}${state.friction ? `<p>Thermal (dissipated) = ${A(fmtJ(e.eth))}</p>` : ''}${total}`;
  if (state.mode === 'brake') return `${ek}<p>Work done by the brakes: W = F s = ${PK.big(state.cf)} × ${sim.d.toFixed(1)} = ${A(fmtJ(e.eth))}</p>${total}`;
  const crushed = sim.d > state.cv * WALL && !sim.v;
  return `${ek}<p>Thermal = ${A(fmtJ(e.eth))}</p>${total}${crushed ? `<p>The car stopped in only ${CRUMPLE} m, so the force was huge: F = W ÷ s = ${PK.big(Math.round(e.e0))} ÷ ${CRUMPLE} = ${A(`${PK.big(Math.round(e.e0 / CRUMPLE / 1000) * 1000)}\u00a0N`)}</p>` : ''}`;
}

function renderPanel() {
  const e = energies();
  const total = once() ? e.total : e.ek + e.ep + e.eth;
  const vals = { ...e, total: once() ? e.total : state.friction ? e.e0 : total };
  for (const [key] of stores()) {
    $('bar-' + key).style.height = `${Math.min(100, (vals[key] / e.e0) * 92)}%`;
    $('val-' + key).innerHTML = PK.ans(fmtJ(vals[key]));
  }

  // Which way is energy going?
  let sentence;
  const dEp = rising();
  if (once()) sentence = onceSentence();
  else if (sim.resting || (e.ek < 0.005 * e.e0 && e.eth > 0.95 * e.e0)) {
    sentence = state.friction && e.eth > 0.5 * e.e0
      ? 'At rest. All the energy has been dissipated to the thermal store of the surroundings.'
      : 'At rest.';
  } else if (!state.running && sim.t === 0) {
    sentence = 'At the start, all the energy is in the gravitational potential store.';
  } else if (dEp < 0) {
    sentence = `Gravitational potential store → kinetic store${state.friction ? ', with some dissipated to the thermal store' : ''}.`;
  } else if (dEp > 0) {
    sentence = `Kinetic store → gravitational potential store${state.friction ? ', with some dissipated to the thermal store' : ''}.`;
  } else {
    sentence = 'Momentarily still: all the energy (that is left) is in the gravitational potential store.';
  }
  $('transfer').textContent = sentence;

  const h = height(), v = speed();
  $('working').innerHTML = inK() ? onceWorking(e) : `
    <p>E<sub>p</sub> = m g h = ${state.m} × 9.8 × ${h.toFixed(2)} = <b>${PK.ans(fmtJ(e.ep))}</b></p>
    <p>E<sub>k</sub> = ½ m v² = ½ × ${state.m} × ${v.toFixed(2)}² = <b>${PK.ans(fmtJ(e.ek))}</b></p>
    ${state.friction ? `<p>Thermal (dissipated) = <b>${PK.ans(fmtJ(e.eth))}</b></p>` : ''}
    <p>Total = <b>${PK.ans(fmtJ(state.friction ? e.e0 : total))}</b>. It never changes.</p>`;
}

// ---------- Energy–time graph ----------

function drawGraph() {
  if (!state.showGraph) return;
  const cv = $('graph');
  const g = cv.getContext('2d');
  const k = cv.width / GW;
  g.setTransform(k, 0, 0, k, 0, 0);
  const c = colours();
  g.fillStyle = c.surface;
  g.fillRect(0, 0, GW, GH);

  const L = 52, R = GW > 500 ? 146 : 12, T = GW > 500 ? 10 : 34, B = 38;
  const pw = GW - L - R, ph = GH - T - B;
  const e0 = energies().e0, div = inK() ? 1000 : 1;
  // The scenes that run once show all of it. The others show the last 10 s.
  const every = [0.5, 1, 2, 5, 10, 20, 50, 100, 200].find((s) => (plan ? plan.t : 10) / s <= 7) || 500, span = plan ? Math.ceil(plan.t / every - 0.02) * every : 10;
  const tEnd = Math.max(span, plan ? 0 : sim.t), tStart = tEnd - span;
  const X = (t) => L + ((t - tStart) / span) * pw;
  const Y = (e) => T + ph - (e / (e0 * 1.1)) * ph;

  g.strokeStyle = c.grid; g.lineWidth = 1;
  g.fillStyle = c.muted;
  g.font = `600 13px ${c.font}`;
  g.textAlign = 'right'; g.textBaseline = 'middle';
  const big = 10 ** Math.floor(Math.log10(e0 / 4)), gap = [1, 2, 5, 10].map((v) => v * big).find((v) => e0 / v <= 5.4);
  for (let e = 0; e <= e0 * 1.08; e += gap) {
    g.beginPath(); g.moveTo(L, Y(e)); g.lineTo(L + pw, Y(e)); g.stroke();
    g.fillText(parseFloat((e / div).toPrecision(3)), L - 6, Y(e));
  }
  g.textAlign = 'center'; g.textBaseline = 'top';
  for (let t = plan ? 0 : Math.ceil(tStart); t <= tEnd + 1e-9; t += every) {
    g.beginPath(); g.moveTo(X(t), T); g.lineTo(X(t), T + ph); g.stroke();
    g.fillText(t, X(t), T + ph + 4);
  }
  g.strokeStyle = c.text; g.lineWidth = 1.5;
  g.beginPath(); g.moveTo(L, T); g.lineTo(L, T + ph); g.lineTo(L + pw, T + ph); g.stroke();
  g.fillStyle = c.text;
  g.font = `700 13px ${c.font}`;
  g.fillText('time / s', L + pw / 2, GH - 16);
  g.save(); g.translate(14, T + ph / 2); g.rotate(-Math.PI / 2); g.textBaseline = 'middle'; g.fillText(div > 1 ? 'energy / kJ' : 'energy / J', 0, 0); g.restore();

  const series = stores().filter(([key]) => key !== 'eth' || state.friction || (state.scene === 'car' && state.mode !== 'up'))
    .map(([key, , css, name]) => ({ key: key === 'total' && !once() ? 'e0' : key, col: PK.cssVar(css), name, dash: key === 'total' }));
  const pts = trace.filter((p) => p.t >= tStart);
  g.save();
  g.beginPath(); g.rect(L, T, pw, ph); g.clip();
  for (const s of series) {
    g.strokeStyle = s.col; g.lineWidth = 2.5;
    g.setLineDash(s.dash ? [6, 5] : []);
    g.beginPath();
    pts.forEach((p, i) => (i ? g.lineTo(X(p.t), Y(p[s.key])) : g.moveTo(X(p.t), Y(p[s.key]))));
    g.stroke();
  }
  g.restore();
  g.setLineDash([]);
  g.textAlign = 'left'; g.textBaseline = 'middle';
  g.font = `700 13px ${c.font}`;
  let keyX = L;
  series.forEach((s, i) => {
    // The key goes beside the graph, or in a row along the top when there's no room there
    const beside = GW > 500, x = beside ? L + pw + 12 : keyX, y = beside ? T + 12 + i * 20 : 14;
    g.strokeStyle = s.col; g.lineWidth = 3; g.setLineDash(s.dash ? [6, 5] : []);
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + 18, y); g.stroke();
    g.setLineDash([]);
    g.fillStyle = c.text; g.fillText(s.name, x + 24, y);
    keyX += g.measureText(s.name).width + 40;
  });
}

// ---------- Loop ----------

let lastT = performance.now();
let sinceRecord = 0;

function frame(now) {
  const dt = Math.min(0.05, (now - lastT) / 1000) * state.speed;
  lastT = now;
  if (state.running) {
    const n = 40, sdt = dt * (state.scene === 'kettle' ? KETTLE_X : 1);
    for (let i = 0; i < n && !sim.done; i++) { step(sdt / n); sim.t += sdt / n; }
    sinceRecord += dt;
    if (sinceRecord > 0.03 || sim.done || (state.mode === 'crash' && state.scene === 'car')) { record(); sinceRecord = 0; }
    if (sim.done) setRunning(false);
  }
  drawScene();
  renderPanel();
  drawGraph();
  requestAnimationFrame(frame);
}

// ---------- Controls ----------

function stopAndReset() { reset(); setRunning(false); }
function setRunning(on) {
  state.running = on;
  canvas.classList.toggle('drag', !on);   // the page can scroll over the picture while it plays
  $('play').textContent = on ? '❚❚ Pause' : sim.done ? '▶ Play again' : '▶ Play';
}

$('play').addEventListener('click', () => { if (sim.done) reset(); setRunning(!state.running); });
$('reset').addEventListener('click', stopAndReset);
PK.chips('speed', (v) => { state.speed = v; });
$('friction').addEventListener('change', (e) => { state.friction = e.target.checked; setRunning(false); reset(); saveHash(); });
$('show-graph').addEventListener('change', (e) => { state.showGraph = e.target.checked; $('graph-panel').hidden = !state.showGraph; sizeCanvases(); });

// Number boxes for the scenes that run once: [id, the setting it changes]
const BOXES = [['up', 'up'], ['car-mass', 'cm'], ['car-speed', 'cv'], ['car-force', 'cf'], ['water', 'wm'], ['power', 'kp']];
for (const [id, key] of BOXES) $(id).addEventListener('input', () => { state[key] = PK.num(id); stopAndReset(); saveHash(); });
$('car-mode').addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (b) { state.mode = b.dataset.v; setScene('car'); } });

function syncSliders() {
  for (const [id, key] of BOXES) $(id).value = state[key];
  const hs = $('height');
  hs.max = state.scene === 'pendulum' ? PEND_L : 10;
  state.h0 = Math.min(state.h0, Number(hs.max));
  hs.value = state.h0;
  $('mass').value = state.m;
}

$('mass').addEventListener('input', () => { state.m = PK.num('mass'); setRunning(false); reset(); saveHash(); });
PK.dragOn(canvas, () => W, () => H, {
  hit: (p) => {
    if (state.running) return null;
    if (once()) {
      if (sim.t > 0) return null;
      if (state.scene === 'throw') { const { ground, ppm } = place.throw; return Math.abs(p.x - W / 2) < 40 && p.y < ground - 1.2 * ppm + 10 ? { up: state.up } : null; }
      if (state.scene === 'car') { const { x, arrow } = carAt(); return state.mode !== 'up' && Math.abs(p.y - arrow) < 30 && p.x > x - 20 && p.x < x + speedLen(state.cv) + 40 ? { cv: state.cv } : null; }
      const k = kettleAt(); return Math.abs(p.x - k.x) < k.w / 2 && Math.abs(p.y - k.level) < 34 ? { wm: state.wm } : null;
    }
    const o = objectAt(); return Math.hypot(p.x - o.x, p.y - o.y) < 48 ? { h: state.h0, ppm: o.ppm } : null; },
  move: (d, p, s) => {
    if (once()) {
      const [key, id, v] = 'up' in d ? ['up', 'up', Math.round(d.up + (s.y - p.y) / upScale())] : 'cv' in d ? ['cv', 'car-speed', Math.round(d.cv + (p.x - s.x) / speedLen(1))] : ['wm', 'water', Math.round((d.wm + ((s.y - p.y) / kettleAt().full) * 1.8) * 10) / 10];
      PK.setNum(id, v);
      if (PK.num(id) !== state[key]) { state[key] = PK.num(id); reset(); saveHash(); }
      return;
    }
    const h = Math.max(1, Math.min(Number($('height').max), Math.round((d.h + (s.y - p.y) / d.ppm) * 2) / 2));
    if (h !== state.h0) { state.h0 = h; PK.setNum('height', h); reset(); saveHash(); }
  },
});
$('height').addEventListener('input', () => { state.h0 = PK.num('height'); setRunning(false); reset(); saveHash(); });

$('scenes').innerHTML = Object.entries(SCENES).map(([id, s]) => `<button class="btn" data-scene="${id}">${s.name}</button>`).join('');
$('scenes').addEventListener('click', (e) => {
  const b = e.target.closest('[data-scene]');
  if (!b) return;
  setScene(b.dataset.scene);
});

function setScene(id) {
  state.scene = id;
  canvas.dataset.copyAt = id === 'pendulum' ? 'bl' : 'tr';   // the pendulum swings up into the top corners
  document.querySelectorAll('#scenes .btn').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.scene === id)));
  // What this scene (and what the car is doing) needs: its own number boxes, notes and buttons
  const shown = id === 'car' ? [id, `car-${state.mode}`] : [id];
  document.querySelectorAll('.tool-layout [data-for]').forEach((el) => { el.hidden = !el.dataset.for.split(' ').some((f) => shown.includes(f)); });
  document.querySelectorAll('#car-mode .chip').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === state.mode)));
  $('friction-word').textContent = { throw: 'Air resistance', kettle: 'Some energy heats the surroundings' }[id] || 'Friction & air resistance';
  $('car-speed-word').textContent = state.mode === 'up' ? 'Final speed' : 'Speed';
  $('car-force-word').textContent = state.mode === 'up' ? 'Driving force' : 'Braking force';
  buildBars();
  syncSliders();
  stopAndReset();
  saveHash();
  window.dispatchEvent(new Event('resize'));   // moves the Copy button
}

function saveHash() {
  const p = new URLSearchParams(state.scene === 'throw' ? { s: 'throw', m: state.m, u: state.up } : state.scene === 'kettle' ? { s: 'kettle', w: state.wm, p: state.kp }
    : state.scene === 'car' ? { s: 'car', c: state.mode, m: state.cm, v: state.cv, F: state.cf } : { s: state.scene, m: state.m, h: state.h0 });
  if (state.friction) p.set('f', '1');
  history.replaceState(null, '', '#' + p.toString());
}

function loadHash() {
  const p = new URLSearchParams(location.hash.slice(1));
  if (SCENES[p.get('s')]) state.scene = p.get('s');
  const m = Number(p.get('m')), h = Number(p.get('h'));
  if (m >= 0.5 && m <= 5) state.m = m;
  if (['up', 'brake', 'crash'].includes(p.get('c'))) state.mode = p.get('c');
  for (const [key, name, lo, hi] of [['up', 'u', 2, 9], ['wm', 'w', 0.5, 1.7], ['kp', 'p', 1000, 3000], ['cm', 'm', 800, 2000], ['cv', 'v', 5, 30], ['cf', 'F', 2000, 10000]]) { const v = Number(p.get(name)); if (v >= lo && v <= hi) state[key] = v; }
  if (h >= 1 && h <= 10) state.h0 = h;
  state.friction = p.get('f') === '1';
  $('friction').checked = state.friction;
}

window.addEventListener('resize', sizeCanvases);

loadHash();
sizeCanvases();
setScene(state.scene);
requestAnimationFrame(frame);
