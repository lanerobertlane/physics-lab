// Moon lander: a lander goes down towards the Moon with two forces on it, its weight and the thrust of its engine.
// Pick the thrust to bring it down gently. The point to notice is that balanced forces don't stop it: they keep
// its speed the same. To slow down, the thrust has to be greater than the weight while it's still going down.
// The mass stays at 7500 kg (a real lander gets lighter as it burns fuel), so the weight is 7500 × 1.6 = 12 000 N.

PK.header({
  title: 'Moon lander',
  answers: true,
  spec: [
    { code: '4.5.1.4', text: 'Resultant forces: calculating the resultant of two forces in a straight line' },
    { code: '4.5.6.2.1', text: 'Newton’s first law: if the resultant force on a moving object is zero, it continues to move at the same speed and in the same direction' },
    { code: '4.5.6.2.2', text: 'Newton’s second law: the acceleration of an object is proportional to the resultant force on it. F = m a' },
    { code: '4.5.1.3', text: 'The weight of an object depends on the gravitational field strength at the point where the object is: W = m g' },
    { code: '4.5.6.1.5', text: 'Velocity–time graphs: the gradient is the acceleration' },
    { code: 'KS3', text: 'Forces: balanced and unbalanced forces, and how they change the speed of an object. Weight = mass × gravitational field strength' },
  ],
});

const $ = (id) => document.getElementById(id);
const M = 7500, G = 1.6, WEIGHT = M * G, H0 = 200, TOP = 250, SAFE = 3;   // SAFE: the fastest its legs are built to land at, in m/s
// h in metres above the surface, v in m/s downwards. phase: ready, flying, paused, landed, crashed or away (too high)
const sim = { phase: 'ready', t: 0, h: H0, v: 10, thrust: 0, log: [], marks: [], hit: 0 };
const down = () => sim.phase === 'landed' || sim.phase === 'crashed';
// Standing on the surface, the ground pushes up with whatever the thrust doesn't hold up
const normal = () => (down() ? Math.max(0, WEIGHT - sim.thrust) : 0);
const resultant = () => WEIGHT - sim.thrust - normal();   // downwards
const speedNow = () => (Math.abs(sim.v) < 0.05 ? 0 : Math.abs(sim.v));
const newtons = (n) => `${PK.big(n)} N`;

function reset() {
  Object.assign(sim, { phase: 'ready', t: 0, h: H0, v: PK.num('start'), log: [], marks: [], hit: 0 });
  setThrust(0);
}
function setThrust(n) {
  sim.thrust = n;
  if (sim.phase === 'landed' && n > WEIGHT) sim.phase = 'flying';   // taking off again
  render();
}
function step(dt) {
  if (sim.phase !== 'flying') return;
  if (!sim.log.length) { sim.log.push([0, sim.v]); sim.marks.push([H0, 0]); }
  const before = sim.v;
  sim.v += (resultant() / M) * dt;
  sim.h -= ((before + sim.v) / 2) * dt;
  // A dot every 2 seconds on the height scale, on the left going down and on the right going up
  if (Math.floor((sim.t + dt) / 2) > Math.floor(sim.t / 2)) sim.marks.push([sim.h, sim.v >= 0 ? 0 : 1]);
  sim.t += dt;
  if (sim.t - sim.log[sim.log.length - 1][0] > 0.2) sim.log.push([sim.t, sim.v]);
  if (sim.h <= 0 && sim.v >= 0) {
    sim.hit = sim.v;
    sim.log.push([sim.t, sim.v], [sim.t, 0]);
    Object.assign(sim, { h: 0, v: 0, phase: sim.hit <= SAFE ? 'landed' : 'crashed' });
    setThrust(0);   // the engine cuts out when the legs touch the ground
  } else if (sim.h > TOP) { sim.h = TOP; sim.phase = 'away'; render(); }
}

// ---------- Drawing ----------

const scene = $('scene'), ctx = scene.getContext('2d'), graph = $('graph'), gctx = graph.getContext('2d');
let W = 800, H = 420, GW = 440, GH = 290, wide = false;
function sizeAll() {
  if (!scene.clientWidth) return;
  wide = PK.isWide();
  [W, H] = PK.fitScene(scene, [800, 420], 310);
  [GW, GH] = PK.fitGraph(graph);
}
const SKY = '#0b1020', STARS = Array.from({ length: 120 }, (_, i) => [((i * 97.3) % 1000) / 1000, ((i * 53.7 + (i % 7) * 31) % 340) / 340, (i % 3) * 0.4 + 0.5]);
const { fill, stroke, poly, box } = FIG;
const ground = () => FIG.tone('#b0b0b0', '#5a6066'), hills = () => FIG.tone('#8d8d8d', '#474c52');
const white = (t, x, y, s = 14, a = 'center') => FIG.words(ctx, t, x, y, { s, a, col: '#ffffff', halo: SKY });   // with a dark edge, to show up over the stars and the grey ground

// The lander, standing on (x, y) and 122 × k tall, with a flame below its engine as long as the thrust is big
function lander(x, y, k, thrust, hard) {
  const gold = '#d9a441', dark = '#b07f2b', grey = '#d5dbe0', shade = '#aab4bc', leg = '#c3cad0';
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  if (thrust) {
    const wave = sim.phase === 'flying' ? 1 + 0.04 * Math.sin(sim.t * 40) : 1, len = Math.min((22 + thrust / 340) * wave, sim.h * PPM / k + 16);
    FIG.paint(ctx, [fill(`M-14 -16Q-17 ${-16 + len * 0.45} 0 ${-16 + len}Q17 ${-16 + len * 0.45} 14 -16Z`, '#ffb347'), fill(`M-8 -16Q-9 ${-16 + len * 0.3} 0 ${-16 + len * 0.68}Q9 ${-16 + len * 0.3} 8 -16Z`, '#ffe08a')]);
  }
  if (hard) { ctx.translate(-60, 0); ctx.rotate(-0.13); ctx.translate(60, 0); }
  FIG.paint(ctx, [
    fill(poly([-9, -34], [9, -34], [15, -16], [-15, -16]), '#5b6770'),
    ...[-1, 1].flatMap((s) => [stroke(FIG.line([s * 33, -57], [s * 61, hard && s > 0 ? -14 : -4]), leg, 4), stroke(FIG.line([s * 33, -38], [s * 50, -23]), leg, 3), fill(box(s * 61 - 10, hard && s > 0 ? -16 : -4, 20, 4, 2), leg)]),
    fill(poly([-37, -57], [-29, -64], [29, -64], [37, -57], [37, -39], [29, -32], [-29, -32], [-37, -39]), gold),
    fill(poly([12, -64], [29, -64], [37, -57], [37, -39], [29, -32], [12, -32]), dark),
    stroke(FIG.line([-37, -48], [37, -48]), '#8f6722', 1.2), stroke(FIG.line([-12, -64], [-12, -32]), '#8f6722', 1.2),
    stroke(FIG.line([17, -108], [23, -119]), shade, 2.5), stroke('M16 -121Q24 -112 32 -119', shade, 3),
    fill(poly([-25, -64], [-31, -78], [-26, -98], [-12, -108], [12, -108], [26, -98], [31, -78], [25, -64]), grey),
    fill(poly([10, -64], [10, -108], [12, -108], [26, -98], [31, -78], [25, -64]), shade),
    fill(poly([-21, -97], [-8, -97], [-11, -84]), '#2b3742'), fill(poly([21, -97], [8, -97], [11, -84]), '#2b3742'),
    fill(box(-7, -80, 14, 15, 2), '#8d99a3'),
  ]);
  ctx.restore();
}
const K = () => (wide ? 0.95 : 1.15), PPM = 16;   // PPM: how many px for a metre next to the lander

function drawScene() {
  const k = scene.width / W, F = FIG.forces(), F2 = resultant();
  ctx.setTransform(k, 0, 0, k, 0, 0);
  ctx.fillStyle = SKY; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(255, 255, 255, .7)';
  for (const [a, b, s] of STARS) { ctx.beginPath(); ctx.arc(a * W, b * H, s, 0, 2 * Math.PI); ctx.fill(); }
  FIG.earth(ctx, W - (wide ? 90 : 62), wide ? 74 : 96, wide ? 26 : 24);
  // The surface: hills in the distance, then the ground under the lander for the last few metres
  const S = 128, X = wide ? W * 0.5 : 470, feet = wide ? 236 : 316, far = Math.min(H - 14 + sim.h * 0.1, H + 30), gy = feet + sim.h * PPM;
  ctx.save(); ctx.beginPath(); ctx.rect(S, 0, W - S, H); ctx.clip();
  ctx.fillStyle = hills(); ctx.beginPath(); ctx.moveTo(S, H + 40);
  for (let x = S; x <= W + 20; x += 20) ctx.lineTo(x, Math.min(gy, far) - 16 - 9 * Math.sin(x / 71) - 6 * Math.sin(x / 29 + 1));
  ctx.lineTo(W + 20, H + 40); ctx.fill();
  if (gy < H + 20) {
    ctx.fillStyle = ground(); ctx.fillRect(S, gy, W - S, H - gy + 1);
    ctx.fillStyle = FIG.tone('#9a9a9a', '#4b5157');
    for (let i = 0; i < 14; i++) { ctx.beginPath(); ctx.ellipse(S + ((i * 173 + 60) % (W - S)), gy + 14 + ((i * 29) % 46), 16 + (i % 3) * 7, 4 + (i % 3) * 1.5, 0, 0, 2 * Math.PI); ctx.fill(); }
  }
  ctx.restore();
  lander(X, feet, K(), sim.thrust, sim.phase === 'crashed');

  // The forces, all to one scale. The weight and the thrust are drawn from the middle of the lander
  const px = (n) => (n / WEIGHT) * (wide ? 76 : 92), cy = feet - 60 * K();
  FIG.pointer(ctx, X, cy, X, cy + px(WEIGHT), F.weight, 7);
  white('weight', X + 18, cy + px(WEIGHT) - (down() ? 6 : 8), 16, 'left');
  if (sim.thrust) {
    FIG.pointer(ctx, X, cy, X, cy - px(sim.thrust), F.push, 7);
    white('thrust', X + 18, Math.min(cy - px(sim.thrust) + 10, cy - 62 * K()), 16, 'left');
  }
  if (normal()) {
    FIG.pointer(ctx, X - 34, feet, X - 34, feet - px(normal()), F.normal, 7);
    white('normal contact force', X - 78, feet - px(normal()) + 8, 16, 'right');
  }
  // The resultant force, off to the side
  const RX = X + (wide ? 215 : 205), shown = PK.answersShown();
  if (shown && F2) FIG.pointer(ctx, RX, cy, RX, cy + px(F2), F.sum, 7);
  white('resultant force', RX, F2 > 0 || !shown ? cy - 30 : cy + 22, 15);
  white(PK.ansText(F2 ? `${newtons(Math.abs(F2))} ${F2 > 0 ? 'down' : 'up'}` : '0 N'), RX, F2 > 0 || !shown ? cy - 11 : cy + 41, 15);

  // Height and speed, with which way it's going in words
  const dx = S + 28, dy = wide ? 34 : 40, gap = wide ? 0 : 92, across = wide ? 150 : 0;
  white('height', dx + 62, dy - 14); FIG.readout(ctx, dx, dy, 124, 42, `${sim.h < 9.95 ? sim.h.toFixed(1) : Math.round(sim.h)} m`, 20);
  white('speed', dx + across + 62, dy + gap - 14); FIG.readout(ctx, dx + across, dy + gap, 124, 42, `${speedNow().toFixed(1)} m/s`, 20);
  const way = !speedNow() ? 'not moving' : sim.v > 0 ? 'going down' : 'going up', change = !F2 ? 'steady speed' : (F2 > 0) === (sim.v >= 0) ? 'speeding up' : 'slowing down';
  white(way, dx + across + 62, dy + gap + 62, 16); if (!down() && !(way === 'not moving' && !F2)) white(change, dx + across + 62, dy + gap + 84, 16);
  // Beside the thrust arrow when that reaches the top of the picture
  const beside = wide && sim.phase === 'away';
  if (MESSAGE[sim.phase]) FIG.words(ctx, MESSAGE[sim.phase](), X + (beside ? 66 : 0), wide ? 28 : 40, { a: beside ? 'left' : 'center', s: 19, col: sim.phase === 'landed' ? '#8ee6a1' : '#ffb4a8', halo: SKY });

  // The way down, to scale, with a dot every 2 seconds
  const y0 = H - 26, y1 = 30, Y = (h) => y0 - (h / TOP) * (y0 - y1);
  ctx.fillStyle = 'rgba(11, 16, 32, .9)'; ctx.fillRect(0, 0, S, H);
  ctx.fillStyle = ground(); ctx.fillRect(0, y0, S, H - y0);
  ctx.strokeStyle = 'rgba(255, 255, 255, .55)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(56, Y(TOP)); ctx.lineTo(56, y0);
  for (let h = 0; h <= TOP; h += 50) { ctx.moveTo(50, Y(h)); ctx.lineTo(56, Y(h)); }
  ctx.moveTo(S, 0); ctx.lineTo(S, H); ctx.stroke();
  for (let h = 50; h <= TOP; h += 50) white(`${h} m`, 45, Y(h), 13, 'right');
  ctx.fillStyle = '#ffd54f';
  for (const [h, col] of sim.marks) { ctx.beginPath(); ctx.arc(73 + col * 36, Y(h), 2.6, 0, 2 * Math.PI); ctx.fill(); }
  FIG.paint(ctx, [fill(poly([82, Y(sim.h)], [86, Y(sim.h) - 6], [96, Y(sim.h) - 6], [100, Y(sim.h)]), '#c3cad0'), fill(box(85, Y(sim.h) - 9, 12, 5, 1), '#d9a441'), fill(box(87, Y(sim.h) - 14, 8, 6, 2), '#d5dbe0')]);
}
const MESSAGE = {
  landed: () => `Safe landing at ${sim.hit.toFixed(1)} m/s`,
  crashed: () => `Too fast! It hit the surface at ${sim.hit.toFixed(1)} m/s`,
  away: () => 'Too high! It’s climbing away from the Moon',
};

function drawGraph() {
  const k = graph.width / GW;
  gctx.setTransform(k, 0, 0, k, 0, 0);
  const c = { text: PK.cssVar('--text'), muted: PK.cssVar('--muted'), grid: PK.cssVar('--grid'), font: PK.cssVar('--font-body') || 'sans-serif' };
  gctx.fillStyle = PK.cssVar('--surface'); gctx.fillRect(0, 0, GW, GH);
  const L = 58, R = 18, T = 14, B = 40, pw = GW - L - R, ph = GH - T - B, vs = sim.log.map((p) => p[1]);
  const tMax = Math.max(30, Math.ceil(sim.t / 30) * 30), vMax = 30, vMin = Math.min(-10, Math.floor(Math.min(0, ...vs) / 10) * 10);
  const X = (t) => L + (t / tMax) * pw, Y = (v) => T + ((vMax - v) / (vMax - vMin)) * ph;
  gctx.fillStyle = PK.cssVar('--good-soft'); gctx.fillRect(L, Y(SAFE), pw, Y(0) - Y(SAFE));
  gctx.strokeStyle = c.grid; gctx.fillStyle = c.muted; gctx.font = `600 13px ${c.font}`; gctx.lineWidth = 1;
  gctx.textAlign = 'right'; gctx.textBaseline = 'middle';
  for (let v = vMin; v <= vMax; v += 10) { gctx.beginPath(); gctx.moveTo(L, Y(v)); gctx.lineTo(L + pw, Y(v)); gctx.stroke(); gctx.fillText(String(v).replace('-', '−'), L - 6, Y(v)); }
  gctx.textAlign = 'center'; gctx.textBaseline = 'top';
  for (let t = 0; t <= tMax; t += tMax > 150 ? 30 : tMax > 60 ? 10 : 5) { gctx.beginPath(); gctx.moveTo(X(t), T); gctx.lineTo(X(t), T + ph); gctx.stroke(); gctx.fillText(t, X(t), T + ph + 4); }
  gctx.strokeStyle = c.text; gctx.lineWidth = 1.5; gctx.beginPath(); gctx.moveTo(L, T); gctx.lineTo(L, T + ph); gctx.moveTo(L, Y(0)); gctx.lineTo(L + pw, Y(0)); gctx.stroke();
  gctx.fillStyle = c.text; gctx.font = `700 13px ${c.font}`; gctx.fillText('time / s', L + pw / 2, GH - 18);
  gctx.save(); gctx.translate(15, T + ph / 2); gctx.rotate(-Math.PI / 2); gctx.textBaseline = 'middle'; gctx.fillText('velocity down / m/s', 0, 0); gctx.restore();
  gctx.fillStyle = PK.cssVar('--good'); gctx.textAlign = 'right'; gctx.textBaseline = 'top'; gctx.fillText('slow enough to land', L + pw - 4, Y(0) + 4);
  if (vs.length) {
    const pts = sim.phase === 'flying' || sim.phase === 'paused' ? [...sim.log, [sim.t, sim.v]] : sim.log;
    gctx.strokeStyle = PK.cssVar('--accent'); gctx.lineWidth = 3; gctx.lineJoin = 'round';
    gctx.beginPath(); pts.forEach(([t, v], i) => (i ? gctx.lineTo(X(t), Y(v)) : gctx.moveTo(X(t), Y(v)))); gctx.stroke();
  }
}

// ---------- The words ----------

function explain() {
  const F = resultant(), v = speedNow() ? sim.v : 0;
  if (down()) {
    const legs = sim.phase === 'crashed' ? '<p>Its legs are only built to land at up to 3 m/s. Start again, and slow it down sooner.</p>' : '';
    if (!normal()) return '<p>The thrust is now the same size as the weight, so the ground doesn’t have to push. The forces are balanced, so the lander stays still.</p>';
    return `<p>The ground pushes up on the lander with a <b>normal contact force</b>.${sim.thrust ? ' That and the thrust balance' : ' It balances'} the weight, so the lander stays still.</p>${legs}`;
  }
  if (!F) return `<p>The thrust and the weight are <b>balanced</b>, so the resultant force is zero.</p><p>${v ? '<b>The speed stays the same.</b> It doesn’t stop.' : 'It isn’t moving, so it stays still.'}</p>`;
  const why = !sim.thrust ? 'The engine is off, so the weight is the only force. The resultant force is <b>downwards</b>.'
    : `The thrust is ${F > 0 ? 'less' : 'greater'} than the weight, so the resultant force is <b>${F > 0 ? 'downwards' : 'upwards'}</b>.`;
  const then = F > 0 ? (v < 0 ? 'It’s still going up, but it’s slowing down.' : 'It’s going down faster and faster.') : v > 0 ? 'It’s still going down, but it’s <b>slowing down</b>.' : 'It’s going up faster and faster.';
  return `<p>${why}</p><p>${then}</p>`;
}
let shownWords = '';
function render() {
  const F = resultant(), a = Math.abs(F) / M, way = F > 0 ? ' down' : F < 0 ? ' up' : '';
  $('readout').innerHTML = `
    <dt>Weight (7500 × 1.6)</dt><dd>${newtons(WEIGHT)}</dd>
    <dt>Thrust</dt><dd>${newtons(sim.thrust)}</dd>
    ${down() ? `<dt>Normal contact force</dt><dd>${newtons(normal())}</dd>` : ''}
    <dt>Resultant force</dt><dd>${PK.ans(`${newtons(Math.abs(F))}${way}`)}</dd>
    <dt>Acceleration (a = F ÷ m)</dt><dd>${PK.ans(`${Number(a.toFixed(2))} m/s²${way}`)}</dd>`;
  words();
  document.querySelectorAll('#thrust .chip').forEach((b) => { b.setAttribute('aria-pressed', String(Number(b.dataset.v) === sim.thrust)); b.disabled = sim.phase === 'crashed' || sim.phase === 'away'; });
  $('go').textContent = sim.phase === 'flying' ? '❚❚ Pause' : sim.phase === 'paused' ? '▶ Carry on' : '▶ Start';
  $('go').disabled = down() || sim.phase === 'away';
}
// Changes only when there's something new to say, so it can be read out
function words() { const html = explain(); if (html !== shownWords) { shownWords = html; $('info').innerHTML = html; } }

// ---------- Controls ----------

$('go').addEventListener('click', () => { sim.phase = sim.phase === 'flying' ? 'paused' : 'flying'; render(); });
$('again').addEventListener('click', reset);
$('start').addEventListener('input', reset);
PK.chips('thrust', setThrust);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  for (let i = 0; i < 4; i++) step(dt / 4);
  if (scene.width) { drawScene(); drawGraph(); }
  words();
  requestAnimationFrame(frame);
}
window.addEventListener('resize', sizeAll);
window.addEventListener('pk-answers', render);
// A shared link opens at the start, with the same starting speed and thrust
PK.shareState = { get: () => ({ f: sim.thrust }), set: (o) => { if ([...document.querySelectorAll('#thrust .chip')].some((b) => Number(b.dataset.v) === o.f)) setThrust(o.f); } };
sizeAll();
reset();
requestAnimationFrame(frame);
