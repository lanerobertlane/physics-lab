// People, everyday objects, places and lab equipment, drawn as shapes. A picture is a list of shapes (a path, a fill, a
// line), so the same drawing can go on a canvas with FIG.paint(ctx, shapes) or into an SVG with
// FIG.svg(shapes). Anything that appears in more than one tool
// is drawn here, so that it always looks the same.

const FIG = (() => {
  const n = (v) => Math.round(v * 100) / 100;
  const line = (...pts) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${n(x)} ${n(y)}`).join('');
  const poly = (...pts) => `${line(...pts)}Z`;
  const circle = (x, y, r) => `M${n(x - r)} ${n(y)}a${n(r)} ${n(r)} 0 1 0 ${n(2 * r)} 0a${n(r)} ${n(r)} 0 1 0 ${n(-2 * r)} 0Z`;
  const oval = (x, y, rx, ry) => `M${n(x - rx)} ${n(y)}a${n(rx)} ${n(ry)} 0 1 0 ${n(2 * rx)} 0a${n(rx)} ${n(ry)} 0 1 0 ${n(-2 * rx)} 0Z`;
  const box = (x, y, w, h, r = 0) => { r = Math.min(r, w / 2, h / 2); return `M${n(x + r)} ${n(y)}h${n(w - 2 * r)}a${r} ${r} 0 0 1 ${r} ${r}v${n(h - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${r}h${n(-(w - 2 * r))}a${r} ${r} 0 0 1 ${-r} ${-r}v${n(-(h - 2 * r))}a${r} ${r} 0 0 1 ${r} ${-r}Z`; };
  const fill = (d, col, o) => ({ d, fill: col, ...o });
  const stroke = (d, col, w, o) => ({ d, stroke: col, w, ...o });
  // A lighter (k > 0) or darker (k < 0) version of a colour
  function shade(hex, k) {
    const v = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).map((c) => Math.round(k < 0 ? c * (1 + k) : c + (255 - c) * k));
    return `#${v.map((c) => c.toString(16).padStart(2, '0')).join('')}`;
  }

  function paint(ctx, shapes) {
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const all = ctx.globalAlpha;
    for (const s of shapes) {
      const p = new Path2D(s.d);
      if (s.op !== undefined) ctx.globalAlpha = all * s.op;
      if (s.fill) { ctx.fillStyle = s.fill; ctx.fill(p); }
      if (s.stroke) { ctx.strokeStyle = s.stroke; ctx.lineWidth = s.w; ctx.lineCap = s.butt ? 'butt' : 'round'; ctx.stroke(p); }
      if (s.op !== undefined) ctx.globalAlpha = all;
    }
    ctx.restore();
  }
  const svg = (shapes) => `<g stroke-linecap="round" stroke-linejoin="round">${shapes.map((s) => `<path d="${s.d}" fill="${s.fill || 'none'}"${s.stroke ? ` stroke="${s.stroke}" stroke-width="${n(s.w)}"` : ''}${s.butt ? ' stroke-linecap="butt"' : ''}${s.op !== undefined ? ` opacity="${s.op}"` : ''}/>`).join('')}</g>`;

  // ---------- People, seen from the side ----------
  // Angles are measured from straight down, and are positive forwards (the way the person faces).
  // Each leg is [thigh, knee bend, foot]; each arm is [upper arm, elbow bend], or { to: [x, y] } to
  // put the hand or foot at a place in the picture. The first of each is the near one. A person's
  // feet stand on the height y, whatever the pose, unless pose.hip says how high the hips are.
  const POSE = {
    stand: { legs: [[0.06, 0.04], [-0.08, 0.04]], arms: [[-0.06, 0.25], [0.1, 0.25]] },
    // Face down, falling: arms and legs bent up by the air
    skydive: { hip: 0, lean: 1.5, head: 0.5, legs: [[-1.35, 0.95, -2.1], [-1.65, 0.75, -2.2]], arms: [[1.75, 0.75], [2.1, 0.6]] },
    dive: { hip: 0, lean: Math.PI, head: 2.7, legs: [[Math.PI + 0.05, 0, 2.2], [Math.PI - 0.08, 0, 2.2]], arms: [[-0.05, 0.05], [0.1, 0.05]] },
    // Hanging under a parachute, holding the lines
    hang: { hip: 0, legs: [[0.14, 0.2, -0.5], [-0.1, 0.25, -0.5]], arms: [[2.5, 0.75], [2.75, 0.5]] },
    // p is how far through the walk they are: one step for each half turn (π)
    walk: (p, k = 1) => ({
      legs: [p, p + Math.PI].map((q) => [0.42 * k * Math.sin(q), 0.08 + 0.75 * k * Math.max(0, Math.cos(q)) ** 1.2]),
      arms: [p + Math.PI, p].map((q) => [0.38 * k * Math.sin(q), 0.3]),
    }),
    run: (p) => ({
      lean: 0.16, lift: 0.03 + 0.03 * Math.cos(2 * p),
      legs: [p, p + Math.PI].map((q) => [0.12 + 0.72 * Math.sin(q), 0.25 + 1.35 * Math.max(0, Math.cos(q + 0.35)) ** 1.1]),
      arms: [p + Math.PI, p].map((q) => [0.75 * Math.sin(q), 1.5]),
    }),
  };
  const STEP = 0.38, RUN = 0.8;   // how far one step takes them, as a fraction of their height
  // Two people who always look the same: a is the person on their own, b is the second person
  const LOOK = { a: {}, b: { hair: 'long', look: { top: '#e8695a', hair: '#7b4a22', skin: '#eec3a0', legs: '#5a5470' } } };
  // The middle joint of an arm or leg that has to reach from p to q
  function bendTo(p, q, l1, l2, side) {
    const dx = q[0] - p[0], dy = q[1] - p[1], d0 = Math.hypot(dx, dy) || 1, d = Math.min(d0, (l1 + l2) * 0.999), ux = dx / d0, uy = dy / d0;
    const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), k = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    return [[p[0] + ux * a - uy * k * side, p[1] + uy * a + ux * k * side], [p[0] + ux * d, p[1] + uy * d]];
  }
  function person(x, y, h, o = {}) {
    const f = o.face || 1, pose = o.pose || POSE.stand, lean = pose.lean || 0;
    const C = { skin: '#d99a6c', hair: '#4a3428', top: '#2f7fd0', legs: '#46566b', shoes: '#2b2f36', ...o.look };
    const step = (p, a, l) => [p[0] + f * Math.sin(a) * l, p[1] + Math.cos(a) * l];
    const legs = pose.legs.map((g) => {
      let [t, k, foot] = g.to ? [0, 0, g.foot || 0] : g, knee, ankle;
      if (g.to) [knee, ankle] = bendTo([0, 0], [g.to[0] - x, g.to[1] - (y - pose.hip * h) - 0.042 * h], 0.245 * h, 0.215 * h, -f);
      else { knee = step([0, 0], t, 0.245 * h); ankle = step(knee, t - k, 0.215 * h); }
      const a = foot ?? Math.max(-0.8, Math.min(0.3, (t - k) * 0.6)), F = [f * Math.cos(a), -Math.sin(a)], D = [f * Math.sin(a), Math.cos(a)];
      const at = (u, v) => [ankle[0] + (F[0] * u + D[0] * v) * h, ankle[1] + (F[1] * u + D[1] * v) * h];
      const sole = o.skates ? 0.075 : 0.042;
      return { knee, ankle, at, low: Math.max(at(-0.035, sole)[1], at(0.095, sole)[1]) };
    });
    const hip = [x, pose.hip !== undefined ? y - pose.hip * h : y - Math.max(...legs.map((l) => l.low)) - (pose.lift || 0) * h];
    const mv = ([a, b]) => [a + hip[0], b + hip[1]];
    const up = (l, side = 0) => [hip[0] + (f * Math.sin(lean) * l + f * Math.cos(lean) * side) * h, hip[1] - (Math.cos(lean) * l - Math.sin(lean) * side) * h];
    const S = [], at = { hip, chest: up(0.2) };
    const leg = (i) => {
      const l = legs[i], far = i ? -0.22 : 0, knee = mv(l.knee), ankle = mv(l.ankle), p = (u, v) => mv(l.at(u, v));
      if (o.skates) S.push(stroke(line(p(-0.05, 0.075), p(0.105, 0.075)), '#b0bec5', 0.014 * h), stroke(`${line(p(-0.02, 0.04), p(-0.02, 0.072))}${line(p(0.065, 0.04), p(0.065, 0.072))}`, '#90a4ae', 0.012 * h));
      const heel = p(-0.036, 0.042), toe = p(0.1, 0.042), top = p(0.03, -0.022), tip = p(0.1, 0.008);
      S.push({ d: `${line(p(-0.034, -0.03), heel, toe)}Q${n(tip[0])} ${n(tip[1])} ${n(p(0.06, 0.004)[0])} ${n(p(0.06, 0.004)[1])}L${n(top[0])} ${n(top[1])}Z`, fill: shade(C.shoes, far), stroke: shade(C.shoes, far), w: 0.012 * h });
      S.push(stroke(line(knee, mv([l.ankle[0], l.ankle[1] - 0.012 * h])), shade(C.legs, far), 0.066 * h), stroke(line(hip, knee), shade(C.legs, far), 0.084 * h));
      at[i ? 'foot2' : 'foot1'] = p(0.03, 0.042); at[i ? 'knee2' : 'knee1'] = knee; at[i ? 'shin2' : 'shin1'] = [(knee[0] + ankle[0]) / 2, (knee[1] + ankle[1]) / 2];
    };
    const arm = (i) => {
      const g = pose.arms[i], far = i ? -0.2 : 0, sh = up(0.272), sleeve = shade(C.coat || C.top, far);
      let elbow, hand;
      if (g.to) [elbow, hand] = bendTo(sh, g.to, 0.148 * h * (o.arm || 1), 0.155 * h * (o.arm || 1), f * (g.bend || 1));
      else { elbow = step(sh, g[0], 0.148 * h); hand = step(elbow, g[0] + g[1], 0.155 * h); }
      const wrist = [elbow[0] + (hand[0] - elbow[0]) * 0.88, elbow[1] + (hand[1] - elbow[1]) * 0.88];
      S.push(stroke(line(elbow, wrist), sleeve, 0.044 * h), stroke(line(sh, elbow), sleeve, 0.056 * h), fill(circle(...hand, 0.027 * h), shade(C.skin, far)));
      at[i ? 'hand2' : 'hand1'] = hand;
    };
    arm(1); leg(1); leg(0);
    // Neck, body and a coat's skirt
    S.push(stroke(line(up(0.27), up(0.37)), shade(C.skin, -0.12), 0.05 * h));
    if (C.coat) {
      const down = legs.map((l) => mv([l.knee[0] * 0.95, l.knee[1] * 0.95])), back = Math.min(...down.map((p) => p[0] * f)) * f, front = Math.max(...down.map((p) => p[0] * f)) * f, yy = Math.max(...down.map((p) => p[1]));
      S.push({ d: poly(up(0.05, -0.06), up(0.05, 0.06), [front + f * 0.03 * h, yy], [back - f * 0.03 * h, yy]), fill: C.coat, stroke: C.coat, w: 0.02 * h });
    }
    const body = C.coat || C.top;
    S.push({ d: poly(up(0, -0.045), up(0, 0.045), up(0.17, 0.058), up(0.272, 0.036), up(0.272, -0.04), up(0.17, -0.055)), fill: body, stroke: body, w: 0.045 * h });
    if (C.coat) S.push(fill(poly(up(0.294, 0.004), up(0.292, 0.05), up(0.2, 0.066)), C.top), stroke(line(up(0.2, 0.072), up(-0.1, 0.066)), shade(C.coat, -0.2), 0.007 * h));
    // Head
    const hd = up(0.417, 0.004), r = 0.075 * h, tip = f * (pose.head ?? lean * 0.5), ct = Math.cos(tip), st = Math.sin(tip), deg = n((tip * 180) / Math.PI);
    const H = (u, v) => [hd[0] + (f * u * ct - v * st) * r, hd[1] + (f * u * st + v * ct) * r], c = (u, v) => H(u, v).map(n).join(' '), sw = f > 0 ? 0 : 1;
    if (o.hair === 'long') S.push({ d: `M${c(0.3, -0.9)}Q${c(-1.1, -1.25)} ${c(-1.12, 0.4)}L${c(-1.35, 1.7)}L${c(-0.35, 1.5)}L${c(0, 0)}Z`, fill: C.hair, stroke: C.hair, w: r * 0.2 });
    S.push(fill(circle(...H(0.98, 0.14), r * 0.17), C.skin), fill(circle(hd[0], hd[1], r), C.skin));
    if (o.hair === 'hat') {
      S.push(fill(circle(...H(-0.15, -1.45), r * 0.3), '#ffffff'), fill(`M${c(1.02, -0.3)}A${n(r * 1.06)} ${n(r * 1.12)} ${deg} 0 ${sw} ${c(-1.05, -0.12)}Z`, C.hat || '#2b5c8f'), stroke(line(H(1, -0.3), H(-1.03, -0.1)), shade(C.hat || '#2b5c8f', 0.35), r * 0.3));
    } else if (o.hair !== 'none') {
      S.push(fill(`M${c(0.82, -0.62)}A${n(r * 1.07)} ${n(r * 1.07)} ${deg} 0 ${sw} ${c(-0.98, 0.52)}L${c(-0.6, 0.42)}Q${c(-0.42, -0.42)} ${c(0.2, -0.42)}Q${c(0.6, -0.42)} ${c(0.82, -0.62)}Z`, C.hair));
      if (o.hair === 'bun') S.push(fill(circle(...H(-0.95, -0.75), r * 0.42), C.hair));
    }
    S.push(fill(circle(...H(-0.2, 0.12), r * 0.2), shade(C.skin, -0.14)), fill(circle(...H(0.52, 0), r * 0.12), '#2b2017'), stroke(`M${c(0.42, 0.5)}Q${c(0.62, 0.64)} ${c(0.82, 0.48)}`, '#7a3b2e', r * 0.09));
    arm(0);
    at.head = hd; at.top = H(0, -1.15); at.r = r;
    return { shapes: S, at };
  }

  // Someone riding a bike. x is the middle of the bike, y the road, h their height standing up
  function cyclist(x, y, h, o = {}) {
    const f = o.face || 1, p = o.p || 0, R = 0.19 * h, X = (v) => x + f * v * h, Y = (v) => y - v * h, bb = [X(-0.02), Y(0.2)], seat = [X(-0.13), Y(0.5)], bar = [X(0.24), Y(0.56)], back = [X(-0.3), y - R], front = [X(0.32), y - R];
    const pedal = (q) => [bb[0] + f * Math.sin(q) * 0.085 * h, bb[1] - Math.cos(q) * 0.085 * h], S = [];
    for (const w of [back, front]) { S.push(stroke(circle(...w, R), PK.isDark() ? '#93a1aa' : '#37474f', 0.022 * h)); for (let i = 0; i < 4; i++) { const a = (p * f) / 2 + (i * Math.PI) / 4; S.push(stroke(line([w[0] - Math.cos(a) * R, w[1] - Math.sin(a) * R], [w[0] + Math.cos(a) * R, w[1] + Math.sin(a) * R]), '#90a4ae', 0.006 * h)); } }
    const rider = person(X(-0.13), y, h, { ...o, pose: { hip: 0.555, lean: 0.62, head: 0.1, legs: [{ to: [pedal(p)[0], pedal(p)[1] + 0.01 * h] }, { to: [pedal(p + Math.PI)[0], pedal(p + Math.PI)[1] + 0.01 * h] }], arms: [{ to: bar }, { to: bar }] } });
    const frame = [stroke(line(back, bb, [X(-0.105), Y(0.42)], back), '#c62828', 0.024 * h), stroke(line([X(-0.105), Y(0.42)], [X(0.21), Y(0.43)], bb), '#c62828', 0.024 * h), stroke(line(front, [X(0.21), Y(0.43)], [X(0.19), Y(0.55)], bar), '#546e7a', 0.022 * h), stroke(line([X(-0.105), Y(0.42)], seat), '#546e7a', 0.02 * h), stroke(line([X(-0.19), Y(0.505)], [X(-0.08), Y(0.5)]), '#263238', 0.034 * h), stroke(line(pedal(p), pedal(p + Math.PI)), '#455a64', 0.018 * h)];
    return { shapes: [...S, ...frame, ...rider.shapes], at: rider.at };
  }

  // Drawn instead of the emoji for a walker, a runner, a cyclist or a car, size px tall and centred on y.
  // along: how far they've gone (px), which moves their legs. Says false for any other icon.
  function icon(ctx, name, x, y, size, along = 0, face = 1) {
    const paintwork = { '🚗': '#d6453d', '🚙': '#2f7fd0' }[name];
    if (paintwork) { const k = size * 0.0072; car(ctx, x, y + 46 * k, { k, dir: face, body: paintwork, spin: Math.abs(along) / (21 * k), dark: PK.isDark() }); return true; }
    const kind = { '🚶': 'walk', '🏃': 'run', '🚴': 'bike' }[name];
    if (!kind) return false;
    const h = size * 1.25, foot = y + h / 2;
    if (kind === 'bike') paint(ctx, cyclist(x, foot, h, { face, p: Math.abs(along) / (0.3 * h) }).shapes);
    else paint(ctx, person(x, foot, h, { face, pose: !along ? POSE.stand : POSE[kind]((Math.abs(along) / ((kind === 'run' ? RUN : STEP) * h)) * Math.PI) }).shapes);
    return true;
  }
  // Just the head, for a small picture beside a name
  function face(ctx, x, y, r) {
    const p = person(0, 0, r / 0.075); ctx.save(); ctx.beginPath(); ctx.arc(x, y, r * 1.3, 0, Math.PI * 2); ctx.clip(); ctx.translate(x - p.at.head[0], y - p.at.head[1]); paint(ctx, p.shapes); ctx.restore();
  }

  // The car, drawn straight on to a canvas with its wheels on the road at y. spin turns the wheels,
  // brake lights it up at the back, and crush (0 to 1) is how far the front has been pushed in. It is
  // 213 px long, from 105 behind x to 108 in front, unless k makes it smaller; dir -1 turns it round.
  function car(ctx, x, y, { spin = 0, brake = false, dark = false, crush = 0, k = 1, dir = 1, body = '#d6453d', shadow = true } = {}) {
    ctx.save(); ctx.translate(x, y); ctx.scale(k * dir, k);
    paint(ctx, carBody({ brake, dark, crush, body, shadow }));
    if (brake) paint(ctx, [fill(circle(-103, -39, 20), '#ff4a3d', { op: 0.3 })]);
    face(ctx, 28, -67, 7.5);
    paint(ctx, carWheels(spin, crush));
    ctx.restore();
  }
  function carBody({ brake, dark, crush = 0, body = '#d6453d', shadow }) {
    const red = dark ? shade(body, -0.09) : body, deep = shade(body, dark ? -0.33 : -0.21), glass = dark ? '#8fb0c4' : '#cfe8f7', c = crush * 30, up = crush * 9;
    return [fill(oval(-c / 2, 1, 112 - c / 2, 6), '#000', { op: shadow ? 0.25 : 0 }),
      fill(`M-104 -22Q-108 -46 -84 -51L-58 -56Q-38 -90 -8 -92L22 -92Q48 -90 68 -57L${n(82 - c / 2)} ${n(-54 - up)}L${n(94 - c)} -51Q${n(110 - c)} -46 ${n(109 - c)} -24Q${n(109 - c)} -15 ${n(100 - c)} -15L-96 -15Q-104 -15 -104 -22Z`, red), fill(`M-105 -28L${n(109 - c)} -28Q${n(110 - c)} -15 ${n(100 - c)} -15L-96 -15Q-105 -15 -105 -28Z`, deep),
      fill('M-46 -57Q-30 -82 -8 -84L4 -84L4 -57Z', glass), fill('M12 -57L12 -84L22 -84Q40 -82 56 -57Z', glass), stroke(line([8, -54], [8, -28]), deep, 2), stroke(line([14, -45], [26, -45]), deep, 3),
      fill(box(97 - c, -44, 11, 9, 4), crush > 0.3 ? '#9a9275' : '#fff3b0'), fill(box(-105, -45, 9, 12, 3), brake ? '#ff5a4d' : '#7d211c')];
  }
  const carWheels = (spin, crush = 0) => [-62, 64 - crush * 13.5].flatMap((w) => [fill(circle(w, -19, 21), '#23292f'), fill(circle(w, -19, 12), '#cfd6dc'), ...[0, 1, 2, 3, 4].map((i) => stroke(line([w, -19], [w + Math.cos(spin + i * 1.2566) * 11, -19 + Math.sin(spin + i * 1.2566) * 11]), '#7b868f', 3))]);
  // A tree standing on the ground at y; s is its size
  const tree = (x, y, s, dark) => [fill(box(x - 4 * s, y - 40 * s, 8 * s, 40 * s), dark ? '#5f4934' : '#8a6848'), fill(circle(x, y - 62 * s, 28 * s), dark ? '#50793e' : '#83b863'),
    fill(circle(x - 17 * s, y - 48 * s, 19 * s), dark ? '#486e38' : '#76ab57'), fill(circle(x + 18 * s, y - 46 * s, 18 * s), dark ? '#486e38' : '#76ab57')];

  // The same car from behind, with its wheels on the road at y: 122 px wide, unless k makes it bigger
  function carBack(ctx, x, y, { brake = false, dark = false, k = 1, body = '#d6453d', plate = '' } = {}) {
    const red = dark ? shade(body, -0.09) : body, deep = shade(body, dark ? -0.33 : -0.21), glass = dark ? '#8fb0c4' : '#cfe8f7', lamp = brake ? '#ff5a4d' : '#7d211c';
    ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
    paint(ctx, [fill(oval(0, 1, 68, 6), '#000', { op: 0.25 }), ...[-55, 37].map((w) => fill(box(w, -23, 18, 23, 4), '#23292f')),
      fill('M-48 -53Q-43 -86 -26 -91Q0 -94 26 -91Q43 -86 48 -53Z', red), fill('M-39 -56Q-35 -80 -23 -84Q0 -86.500 23 -84Q35 -80 39 -56Z', glass)]);
    // The driver, on the right, and the tops of the seats
    ctx.save(); ctx.beginPath(); ctx.rect(-40, -86, 80, 30); ctx.clip();
    paint(ctx, [fill(box(-28, -65, 17, 16, 5), '#5b6771'), fill(circle(19.5, -69, 7.5), '#4a3428'), fill(circle(12, -68, 1.6), '#d99a6c'), fill(circle(27, -68, 1.6), '#d99a6c'), fill(box(11, -64, 17, 16, 5), '#5b6771')]);
    ctx.restore();
    paint(ctx, [fill('M-61 -26L-61 -41Q-60 -55 -46 -57L46 -57Q60 -55 61 -41L61 -26Z', red), fill('M-62 -28L62 -28Q62 -12 54 -12L-54 -12Q-62 -12 -62 -28Z', deep), stroke(line([-34, -31], [34, -31]), deep, 1.5),
      fill(box(-15, -89, 30, 3.5, 1.5), lamp), fill(box(-57, -50, 16, 13, 3), lamp), fill(box(41, -50, 16, 13, 3), lamp)]);
    if (brake) {
      for (const [gx, gy, gr] of [[-49, -43, 44], [49, -43, 44], [0, -87, 26]]) { const g = ctx.createRadialGradient(gx, gy, 3, gx, gy, gr); g.addColorStop(0, 'rgba(255, 60, 40, .95)'); g.addColorStop(1, 'rgba(255, 60, 40, 0)'); ctx.fillStyle = g; ctx.fillRect(gx - gr, gy - gr, 2 * gr, 2 * gr); }
      paint(ctx, [fill(box(-15, -89, 30, 3.5, 1.5), '#ffd9d2'), fill(box(-57, -50, 16, 13, 3), '#ff3b2c'), fill(box(41, -50, 16, 13, 3), '#ff3b2c'), fill(box(-53, -47, 8, 7, 3), '#ffd9d2'), fill(box(45, -47, 8, 7, 3), '#ffd9d2')]);
    }
    if (plate) { paint(ctx, [fill(box(-21, -47, 42, 11, 1.5), '#ffd83a')]); ctx.fillStyle = '#111111'; ctx.font = `800 9px ${PK.cssVar('--font-body') || 'sans-serif'}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(plate, 0, -41); }
    ctx.restore();
  }
  // Pictures for a diagram that is an SVG. Each fits a 64 × 64 square centred on (0, 0)
  const small = {
    car: () => `<g transform="translate(0 15) scale(.31)">${svg([...carBody({ dark: PK.isDark() }), fill(circle(28, -67, 8), LOOK.skin), fill('M20 -69A8 8 0 0 1 36 -69L33 -72L22 -71Z', LOOK.hair), ...carWheels(0)])}</g>`,
    football: () => `<clipPath id="fb"><circle r="31"/></clipPath><g clip-path="url(#fb)">${svg([fill(circle(0, 0, 31), '#ffffff'), pentagon(0, 0, 11.4, -1.571), ...[0, 1, 2, 3, 4].flatMap((i) => { const a = -1.571 + i * 1.2566, c = Math.cos(a), s = Math.sin(a); return [stroke(line([c * 11.4, s * 11.4], [c * 23, s * 23]), '#263238', 2.4), pentagon(c * 30, s * 30, 10.4, a)]; })])}</g>${svg([stroke(circle(0, 0, 30), '#37474f', 2)])}`,
    crate: () => svg(crateShapes(0, 32, 64, 64)),
    rocket: () => { const red = tone('#c0473f', '#a13c35'), body = 'M0 -33C9 -21 10 -8 10 2L9.5 28L-9.5 28L-10 2C-10 -8 -9 -21 0 -33Z'; return svg([fill(poly([-9.5, 14], [-19, 33], [-8.5, 28]), red), fill(poly([9.5, 14], [19, 33], [8.5, 28]), red), fill(poly([-6.5, 28], [6.5, 28], [8.5, 32], [-8.5, 32]), '#5b6770'), fill(body, tone('#f7fafc', '#c9d2da')), stroke(body, tone('#9fb0bd', '#7d8c98'), 1.2), fill('M0 -33C4.5 -28 7 -22 8.5 -16L-8.5 -16C-7 -22 -4.5 -28 0 -33Z', red), fill(circle(0, -8, 4.4), '#5b6770'), fill(circle(0, -8, 3), tone('#8ec9ee', '#6ba6cb'))]); },
  };
  const pentagon = (x, y, r, a) => fill(poly(...[0, 1, 2, 3, 4].map((i) => [x + Math.cos(a + i * 1.2566) * r, y + Math.sin(a + i * 1.2566) * r])), '#263238');
  // A bar magnet lying on something at y + h: a lighter top, and its ends in the usual red (N) and blue (S).
  // flip: with its north pole on the right. The letters are added by the tool
  function magnet(x, y, w, h, flip = false) {
    const d = h * 0.2, N = [tone('#d93025', '#bd3a30'), tone('#e8726e', '#c95450')], S = [tone('#1f5fd1', '#2f62bd'), tone('#6f9fe0', '#5583c2')], [a, b] = flip ? [S, N] : [N, S];
    return [fill(oval(x + w / 2, y + h + 1, w * 0.52, 5), '#000', { op: 0.16 }),
      fill(box(x, y, w / 2, h, 3), a[0]), fill(box(x + w / 2, y, w / 2, h, 3), b[0]), fill(box(x, y, w / 2, d, 3), a[1]), fill(box(x + w / 2, y, w / 2, d, 3), b[1])];
  }
  // A table with its top at y, 304 wide and 117 high
  const table = (x, y) => [fill(oval(x, y + 119, 150, 7), '#000', { op: 0.14 }),
    fill(poly([x - 128, y + 14], [x - 112, y + 14], [x - 116, y + 117], [x - 125, y + 117]), tone('#8a6242', '#6d4e36')), fill(poly([x + 112, y + 14], [x + 128, y + 14], [x + 125, y + 117], [x + 116, y + 117]), tone('#8a6242', '#6d4e36')),
    fill(box(x - 136, y + 13, 272, 13), tone('#97704e', '#755640')), fill(box(x - 152, y, 304, 15, 4), tone('#bb8c63', '#94704f')),
    stroke(line([x - 138, y + 6], [x - 20, y + 6]), tone('#a67a54', '#7d5e42'), 1.5), stroke(line([x + 10, y + 9], [x + 138, y + 9]), tone('#a67a54', '#7d5e42'), 1.5)];
  // A hardback book lying flat on y, 136 wide and 37 high, with its spine on the left
  const book = (x, y) => [fill(box(x - 60, y - 33, 122, 30), tone('#fbf5e4', '#cfc8b4')), ...[27, 22, 17, 12, 7].map((d) => stroke(line([x - 52, y - d], [x + 62, y - d]), tone('#e0d6bd', '#aaa38f'), 1)),
    fill(box(x - 66, y - 37, 134, 6, 2), tone('#a8465a', '#8c3c4d')), fill(box(x - 66, y - 5, 134, 6, 2), tone('#a8465a', '#8c3c4d')), fill(box(x - 68, y - 37, 13, 38, 5), tone('#8f3649', '#742d3c'))];
  // A red balloon, r in radius. The knot is at the bottom, or at the top if it hangs
  function balloon(ctx, x, y, r, hangs = false) {
    const k = r / 44, g = ctx.createRadialGradient(x - 14 * k, y - 18 * k, 4 * k, x, y, r + 8 * k), up = hangs ? -1 : 1;
    g.addColorStop(0, '#ff8a80'); g.addColorStop(1, '#d32f2f');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, r - 4 * k, r + 6 * k, 0, 0, Math.PI * 2); ctx.fill();
    paint(ctx, [fill(poly([x - 6 * k, y + up * (r + 8 * k)], [x + 6 * k, y + up * (r + 8 * k)], [x, y + up * (r + k)]), '#b71c1c')]);
  }
  // A football, r in radius, turned through an angle
  function football(ctx, x, y, r, turn = 0) {
    const k = r / 15, patch = pentagon;
    paint(ctx, [fill(circle(x, y, r), '#ffffff')]);
    ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
    paint(ctx, [patch(x, y, 5.5 * k, turn), ...[0, 1, 2, 3, 4].flatMap((i) => { const a = turn + i * 1.2566, c = Math.cos(a), s = Math.sin(a); return [stroke(line([x + c * 5.5 * k, y + s * 5.5 * k], [x + c * 11 * k, y + s * 11 * k]), '#263238', 1.2 * k), patch(x + c * 14.5 * k, y + s * 14.5 * k, 5 * k, a)]; })]);
    ctx.restore();
    paint(ctx, [stroke(circle(x, y, r), '#37474f', Math.max(1, 1.5 * k))]);
  }
  // A brick wall, w wide and h high, standing on y; course is the height of one row of bricks
  function wall(ctx, x, y, w, h, course = 17) {
    const dark = PK.isDark();
    paint(ctx, [fill(box(x, y - h, w, h, 2), dark ? '#8f4735' : '#b5583f')]);
    ctx.save(); ctx.beginPath(); ctx.rect(x, y - h, w, h); ctx.clip();
    ctx.strokeStyle = dark ? '#5e2f24' : '#d9a795'; ctx.lineWidth = course > 13 ? 2 : 1.5; ctx.beginPath();
    for (let i = 1; (i - 1) * course < h; i++) { const by = y - h + i * course; ctx.moveTo(x, by); ctx.lineTo(x + w, by); for (let bx = x + course * (i % 2 ? 1.05 : 2.2) - 2.3 * course; bx < x + w; bx += 2.3 * course) { ctx.moveTo(bx, by - course); ctx.lineTo(bx, by); } }
    ctx.stroke(); ctx.restore();
  }

  // ---------- Places ----------
  // The colours of the outdoors
  const land = () => (PK.isDark() ? { sky: ['#1d2a36', '#2b3b49'], hill: '#36503a', grass: '#456b3a', road: '#3f4850', kerb: '#7d8790', line: '#aeb7bf' } : { sky: ['#cfe6f8', '#f3f9fd'], hill: '#c2dcb6', grass: '#9fca85', road: '#69737d', kerb: '#dfe5ea', line: '#ffffff' });
  // Things going past as you move: every so many px, with the view moved along by off
  function passing(W, every, off, draw) { const first = Math.floor(off / every) - 1; for (let i = first; i * every - off < W + every; i++) draw(i * every - off, ((i % 7) + 7) % 7); }
  // Sky, hills and trees down to the height y. moved: how far the nearest things have gone past (px); trees: their size
  function country(ctx, W, y, { moved = 0, trees = 0.8, every = 230, hills = 60 } = {}) {
    const C = land(), g = ctx.createLinearGradient(0, 0, 0, y); g.addColorStop(0, C.sky[0]); g.addColorStop(1, C.sky[1]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, y);
    if (hills) {   // only their tops: the rest would show below a narrow road
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, y); ctx.clip();
      passing(W, 420, moved * 0.15, (x, i) => paint(ctx, [fill(oval(x, y + 6, 250, hills * (1 + (i % 3) * 0.23)), C.hill)]));
      ctx.restore();
    }
    ctx.fillStyle = C.grass; ctx.fillRect(0, y - Math.min(8, y * 0.1), W, 10);
    if (trees) passing(W, every, moved * 0.5, (x, i) => paint(ctx, tree(x, y, trees * (1 + (i % 3) * 0.19), PK.isDark())));
  }
  // A road from y1 to y2 seen from the side, with white dashes along it at the height at
  function road(ctx, W, y1, y2, { at = (y1 + y2) / 2, every = 120, dash = 58, moved = 0, thick = 5 } = {}) {
    const C = land();
    ctx.fillStyle = C.road; ctx.fillRect(0, y1, W, y2 - y1); ctx.fillStyle = C.kerb; ctx.fillRect(0, y1, W, 3);
    ctx.fillStyle = C.line; if (every) passing(W, every, moved, (x) => ctx.fillRect(x, at - thick / 2, dash, thick));
  }

  // A house standing on y, 126 wide and 128 high when k is 1. cut: draw it cut open, { t: how thick its walls
  // are (px), wall: their colour or 'brick', room: the colour of the room }
  function house(ctx, x, y, k = 1, cut = null) {
    const X = (u) => x + u * k, Y = (v) => y + v * k, pane = tone('#bfe0f5', '#ffe08a');
    if (cut) {
      if (cut.wall === 'brick') wall(ctx, X(-50), y, 100 * k, 82 * k, 9); else paint(ctx, [fill(box(X(-50), Y(-82), 100 * k, 82 * k), cut.wall)]);
      const room = box(X(-50) + cut.t, Y(-74), 100 * k - 2 * cut.t, 74 * k);
      paint(ctx, [stroke(box(X(-50), Y(-82), 100 * k, 82 * k), 'rgba(0, 0, 0, .3)', 1), fill(room, cut.room), stroke(room, 'rgba(0, 0, 0, .3)', 1), fill(poly([X(-63), Y(-78)], [X(0), Y(-128)], [X(63), Y(-78)]), tone('#b5583f', '#8f4735'))]);
      return;
    }
    paint(ctx, [fill(box(X(-50), Y(-82), 100 * k, 82 * k), tone('#f0dfc6', '#a8977d')), fill(poly([X(-63), Y(-78)], [X(0), Y(-128)], [X(63), Y(-78)]), tone('#b5583f', '#8f4735')), fill(box(X(-12), Y(-46), 24 * k, 46 * k), '#6b4a35'), ...[-40, 18].map((u) => fill(box(X(u), Y(-66), 22 * k, 20 * k), pane))]);
  }

  // Labels and arrows with an outline, so they stand out on top of a picture
  const css = (name) => PK.cssVar(name);
  function words(ctx, t, x, y, { col, s = 14, a = 'center', halo = true } = {}) {
    ctx.font = `700 ${s}px ${css('--font-body') || 'sans-serif'}`; ctx.textAlign = a; ctx.textBaseline = 'middle';
    if (halo) { ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.strokeStyle = halo === true ? css('--surface') : halo; ctx.strokeText(t, x, y); }
    ctx.fillStyle = col || css('--text'); ctx.fillText(t, x, y);
  }
  function pointer(ctx, x1, y1, x2, y2, col, w = 5) {
    const len = Math.hypot(x2 - x1, y2 - y1);
    if (len < 3) return;
    const ux = (x2 - x1) / len, uy = (y2 - y1) / len, h = Math.min(len, w * 2.6 + 3), bx = x2 - ux * h, by = y2 - uy * h, k = h * 0.52;
    const head = () => { ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(bx - uy * k, by + ux * k); ctx.lineTo(bx + uy * k, by - ux * k); ctx.closePath(); };
    const shaft = () => { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(bx, by); ctx.stroke(); };
    ctx.lineCap = 'butt'; ctx.lineJoin = 'round';
    ctx.strokeStyle = css('--surface'); ctx.lineWidth = w + 4; shaft(); ctx.lineWidth = 4; head(); ctx.stroke();
    ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = w; shaft(); head(); ctx.fill();
  }
  // The ring on anything that can be dragged
  function ring(ctx, x, y, col) { ctx.strokeStyle = col; ctx.lineWidth = 2.5; ctx.fillStyle = css('--surface'); ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }

  // ---------- Lab equipment ----------
  const tone = (light, dark) => (PK.isDark() ? dark : light);
  // A colour to write in: in the dark theme, it's made light enough to read on a dark background
  const bright = (hex) => [1, 3, 5].reduce((sum, i, j) => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return sum + [0.2126, 0.7152, 0.0722][j] * (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); }, 0);
  const inks = new Map(), isHex = (v) => /^#[0-9a-f]{6}$/i.test(v);
  function ink(col, back = '#1c262f') {
    if (!PK.isDark() || !isHex(col) || !isHex(back)) return col;
    const key = col + back;
    if (!inks.has(key)) {
      const b = bright(back); let k = 0;
      if (b < 0.18) while (k < 0.9 && (bright(shade(col, k)) + 0.05) / (b + 0.05) < 5) k += 0.05;
      inks.set(key, shade(col, k));
    }
    return inks.get(key);
  }
  // What things are made of, the same in every tool
  const made = () => ({
    room: tone('#f1f6fa', '#1c262f'), wood: tone('#b98d62', '#8d6c4d'), deep: tone('#94704f', '#6b523b'),
    case: tone('#39414d', '#4a5563'), metal: tone('#7d8a94', '#9aa7b0'), iron: tone('#4b5661', '#7b8894'), lead: tone('#37474f', '#b0bec5'),
    glass: tone('#8aa0ad', '#a9b8c2'), water: tone('rgba(86, 164, 226, .5)', 'rgba(78, 146, 204, .6)'), top: tone('#3c86bd', '#8cc4ee'),
    hot: '#ff7043', red: '#e53935', rule: '#f6e7a3', ruleEdge: '#94802f', ruleInk: '#3a3016', steam: tone('#9fb2c0', '#d5e2ea'),
  });
  // Floors to slide things across, with the colour of their marks
  const floors = () => ({ ice: [tone('#cfe9f5', '#37566a'), tone('#9cc9dd', '#56798f')], wood: [tone('#cda67b', '#6d553b'), tone('#a87b47', '#533f2a')], carpet: [tone('#b5696c', '#6b4044'), tone('#8d5149', '#4f2f31')] });
  // A room with a bench across it. The top of the bench is at the height y
  function room(ctx, W, H, y) {
    const m = made();
    ctx.fillStyle = m.room; ctx.fillRect(0, 0, W, y);
    ctx.fillStyle = css('--surface-2'); ctx.fillRect(0, y, W, H - y);
    ctx.fillStyle = m.wood; ctx.fillRect(0, y, W, 5);
  }
  // The green display on every meter, balance and timer
  function display(ctx, x, y, w, h, t, s = 16, a = 'right') {
    const font = (z) => `800 ${z}px ui-monospace, Consolas, monospace`;
    paint(ctx, [fill(box(x, y, w, h, 3), '#cfe3c4')]);
    ctx.font = font(s); const wide = ctx.measureText(t).width;
    if (wide > w - 10) ctx.font = font((s * (w - 10)) / wide);
    ctx.fillStyle = '#1c2a1c'; ctx.textAlign = a; ctx.textBaseline = 'middle'; ctx.fillText(t, a === 'right' ? x + w - 6 : x + w / 2, y + h / 2 + 1);
  }
  // A small case with a display in it: a timer, or a thermometer with a probe
  function readout(ctx, x, y, w, h, t, s) { paint(ctx, [fill(box(x, y, w, h, 6), made().case)]); display(ctx, x + 6, y + 6, w - 12, h - 12, t, s); }
  // An ammeter or voltmeter, with a socket on each side for the leads
  function meter(ctx, x, y, name, value, unit, w = 150, sockets = true) {
    paint(ctx, [fill(box(x - w / 2, y - 39, w, 78, 9), '#39414d')]);
    display(ctx, x - w / 2 + 14, y - 30, w - 28, 40, `${value} ${unit}`, 26);
    words(ctx, name, x, y + 25, { col: '#ffffff', halo: false });
    if (sockets) for (const [sx, col] of [[x - w / 2, '#23272e'], [x + w / 2, '#d0392b']]) paint(ctx, [fill(circle(sx, y, 6), col), stroke(circle(sx, y, 6), '#ffffff', 1.5)]);
  }
  // A power supply or joulemeter standing on the bench: a display with its name underneath
  function supply(ctx, x, base, w, t, name, s = 18) {
    const y = base - 82;
    paint(ctx, [fill(box(x, y, w, 74, 7), made().case), fill(box(x + 6, base - 8, 18, 8), '#22272e'), fill(box(x + w - 24, base - 8, 18, 8), '#22272e')]);
    display(ctx, x + 12, y + 12, w - 24, 30, t, s);
    words(ctx, name, x + w / 2, y + 58, { s: 13, col: '#ffffff', halo: false });
    return y;
  }
  // A balance. Returns the height of its pan
  function balance(ctx, x, base, w, t, k = 1) {
    const h = 32 * k, z = Math.max(1, k * 0.95), dh = Math.min(h - 10, 24 * z);
    paint(ctx, [fill(box(x - w / 2, base - h, w, h, 5), tone('#8b99a4', '#5d6b76')), fill(box(x - w / 2 + 6, base - h - 5, w - 12, 7, 3), tone('#c3ccd3', '#8a97a1'))]);
    display(ctx, x - 48 * z, base - (h + dh) / 2, 96 * z, dh, t, 16 * z);
    return base - h - 5;
  }
  // Bubbles rising through boiling water from x0, and steam above it. The water is centred on cx, from level down to floor
  function bubbles(ctx, x0, cx, w, level, floor) {
    const now = performance.now() / 1000;
    ctx.save(); ctx.beginPath(); ctx.rect(cx - w / 2 + 2, level, w - 4, floor - level); ctx.clip();
    for (let i = 0; i < 26; i++) { const u = (now * (0.5 + (i % 5) * 0.12) + i * 0.377) % 1, x = x0 + Math.sin(i * 12.99) * w * (0.12 + 0.36 * u) + Math.sin(now * 4 + i) * 3, from = Math.min(20, (floor - level) / 2); paint(ctx, [fill(circle(x, floor - from - u * (floor - from - level), 2 + u * 4), tone('#ffffff', '#cfe6f5'), { op: 0.75 })]); }
    ctx.restore();
    for (let i = 0; i < 9; i++) { const u = (now * 0.32 + i / 9) % 1; paint(ctx, [fill(circle(cx + Math.sin(i * 7.3) * w * 0.3 + Math.sin(now + i) * 6, level - 12 - u * (level + 10), 7 + u * 17), tone('#9fb2c0', '#d5e2ea'), { op: 0.32 * (1 - u) })]); }
  }
  // A glass beaker standing on y, filled to the height level
  function beaker(ctx, x, y, w, h, level, water) {
    const L = x - w / 2, R = x + w / 2, m = made();
    if (level < y) { ctx.fillStyle = water || m.water; ctx.fillRect(L, level, w, y - level); if (!water) { ctx.strokeStyle = m.top; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(L, level); ctx.lineTo(R, level); ctx.stroke(); } }
    paint(ctx, [stroke(`M${L - 6} ${y - h}L${L} ${y - h + 6}L${L} ${y}L${R} ${y}L${R} ${y - h}`, m.glass, 3)]);
  }
  // A thermometer from top to its bulb, with the liquid up to the height y
  function thermometer(ctx, x, top, bulb, y, w = 12) {
    const r = w * 0.8, tube = box(x - w / 2, top, w, bulb - top, w / 2), m = made();
    paint(ctx, [stroke(tube, m.glass, 3), stroke(circle(x, bulb, r), m.glass, 3), fill(tube, '#f8fbfd'), fill(circle(x, bulb, r), '#f8fbfd'),
      fill(circle(x, bulb, r * 0.74), m.red), fill(box(x - w * 0.2, Math.min(y, bulb), w * 0.4, Math.max(0, bulb - y), w * 0.2), m.red), stroke(line([x - w * 0.32, top + w * 0.5], [x - w * 0.32, bulb - r]), '#ffffff', 1.2, { op: 0.8 })]);
  }
  // The wire of an electronic thermometer, from its case to the probe at the end
  const probe = (ctx, path, x, y) => paint(ctx, [stroke(path, tone('#5d6b76', '#a9b4bd'), 3), fill(circle(x, y, 4.5), '#c62828')]);
  // An electric heater that dips into something, from top to bottom
  function heater(ctx, x, top, bottom, w, on) {
    if (on) { const r = w * 3.6, y = bottom - w * 1.8, g = ctx.createRadialGradient(x, y, 4, x, y, r); g.addColorStop(0, 'rgba(255, 120, 40, .5)'); g.addColorStop(1, 'rgba(255, 120, 40, 0)'); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); }
    paint(ctx, [fill(box(x - w / 2, top, w, bottom - top, 5), on ? made().hot : tone('#6b7680', '#8a97a1')), fill(box(x - w * 0.85, top - 6, w * 1.7, 13, 4), '#2b2f36')]);
  }
  // Insulation round something w wide, from top down to y. What's in the middle is covered with the colour inside
  function jacket(ctx, x, top, y, w, pad, inside) {
    paint(ctx, [fill(box(x - w / 2 - pad, top, w + pad * 2, y - top, 7), tone('#f2e6c9', '#8f805c'))]);
    ctx.strokeStyle = tone('#d8c79c', '#a99a72'); ctx.lineWidth = 2;
    for (let a = top + pad * 0.3 + 6; a < y - pad * 0.3; a += pad * 0.9) for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(x + s * (w / 2 + pad * 0.52), a, pad * 0.3, 0, Math.PI * 2); ctx.stroke(); }
    if (inside) { ctx.fillStyle = inside; ctx.fillRect(x - w / 2, top, w, y - top); }
  }
  // An electric heater that glows, standing on y
  function radiant(ctx, x, y, w, h, on) {
    const m = made(), many = Math.floor((h - 14) / 24), bars = [];
    if (on) { const g = ctx.createRadialGradient(x, y - h / 2, w * 0.3, x, y - h / 2, h * 0.75); g.addColorStop(0, 'rgba(255, 110, 40, .4)'); g.addColorStop(1, 'rgba(255, 110, 40, 0)'); ctx.fillStyle = g; ctx.fillRect(x - h, y - h * 1.3, h * 2, h * 1.3); }
    for (let i = 0; i < many; i++) bars.push(fill(box(x - w / 2 + 8, y - h + 12 + i * 24, w - 16, 10, 5), on ? m.hot : tone('#9aa5ae', '#75828d')));
    paint(ctx, [fill(box(x - w / 2 - 8, y - 6, w + 16, 6, 3), '#22272e'), fill(box(x - w / 2, y - h, w, h - 4, 6), m.case), ...bars]);
  }
  // A pulley wheel
  const pulley = (ctx, x, y, r) => paint(ctx, [fill(circle(x, y, r), made().metal), stroke(circle(x, y, r - 1), made().iron, 2.5), fill(circle(x, y, r * 0.26), made().iron)]);
  // A Bunsen burner standing on y, h tall. flame is how far the flame reaches above it
  function bunsen(ctx, x, y, h, on, flame = h * 0.7) {
    const w = h * 0.17, top = y - h, m = made();
    if (on) {
      const now = performance.now() / 1000, f = flame * (1 + 0.05 * Math.sin(now * 19 + x) + 0.03 * Math.sin(now * 31)), k = Math.max(w * 0.75, Math.min(w * 1.1, f * 0.4));
      const drop = (a, b) => `M${n(x - a * 0.62)} ${n(top)}C${n(x - a * 1.35)} ${n(top - b * 0.4)} ${n(x - a * 0.45)} ${n(top - b * 0.72)} ${n(x)} ${n(top - b)}C${n(x + a * 0.45)} ${n(top - b * 0.72)} ${n(x + a * 1.35)} ${n(top - b * 0.4)} ${n(x + a * 0.62)} ${n(top)}Z`;
      paint(ctx, [fill(drop(k, f), tone('#5b9bf0', '#5f9cf2'), { op: 0.75 }), fill(drop(k * 0.55, f * 0.55), '#cfe6ff', { op: 0.95 })]);
    }
    paint(ctx, [stroke(`M${n(x)} ${n(y - h * 0.16)}h${n(-h * 0.3)}`, m.iron, h * 0.08), fill(box(x - h * 0.3, y - h * 0.09, h * 0.6, h * 0.09, 3), m.iron), fill(box(x - w / 2, top, w, h * 0.93, 2), m.metal), fill(box(x - w * 0.72, y - h * 0.4, w * 1.44, h * 0.16, 2), '#c39a4f'), fill(circle(x, y - h * 0.32, w * 0.24), '#5c4520')]);
  }
  // A clamp stand: its rod is at x, and its foot reaches from x + a to x + b
  function stand(ctx, x, y, top, a, b, k = 1) {
    const m = made();
    paint(ctx, [fill(box(x - 3.5 * k, top, 7 * k, y - top, 2), m.metal), fill(box(x + a, y - 8 * k, b - a, 8 * k, 3), m.iron)]);
  }
  // Its clamp: an arm at the height y from the rod out to tip. grip is how tall the jaws are
  function clamp(ctx, x, y, tip, k = 1, grip = 22) {
    const m = made(), d = Math.sign(tip - x);
    paint(ctx, [fill(box(Math.min(x, tip), y - 3 * k, Math.abs(tip - x), 6 * k, 2), m.metal), fill(box(x - 9 * k, y - 12 * k, 18 * k, 24 * k, 4), m.iron), fill(circle(x - d * 14 * k, y, 5 * k), m.iron), stroke(line([x - d * 8 * k, y], [x - d * 14 * k, y]), m.iron, 4 * k)]);
    if (grip) paint(ctx, [fill(box(tip - (d > 0 ? 12 : 0) * k, y - (grip / 2) * k, 12 * k, grip * k, 3), m.iron)]);
  }
  // An iron weight with its size written on it. x is its middle and y its top
  function load(ctx, x, y, w, h, t, s = 15) {
    const d = box(x - w / 2, y, w, h, 5);
    paint(ctx, [fill(d, tone('#66727d', '#74818c')), fill(box(x - w / 2 + 3, y + 3, w - 6, Math.min(5, h * 0.12), 2), 'rgba(255, 255, 255, .28)'), stroke(d, tone('#3d4750', '#a5b0b9'), 1.5)]);
    if (t) words(ctx, t, x, y + h / 2 + 2, { s, col: '#ffffff', halo: false });
  }
  // A cardboard box standing on y. hot (0 to 1) makes it glow red
  const mix = (a, b, k) => `rgb(${[0, 1, 2].map((i) => Math.round(a[i] + (b[i] - a[i]) * k)).join(', ')})`;
  const crateShapes = (x, y, w, h, hot = 0) => [fill(box(x - w / 2, y - h, w, h, 3), mix([208, 160, 106], [240, 106, 60], hot)), fill(box(x - w * 0.09, y - h, w * 0.18, h * 0.34), mix([232, 203, 160], [255, 160, 110], hot)), stroke(line([x - w / 2, y - h * 0.86], [x + w / 2, y - h * 0.86]), 'rgba(110, 70, 30, .35)', 1.5), stroke(box(x - w / 2, y - h, w, h, 3), '#8a5f38', 2)];
  function crate(ctx, x, y, w, h, t, { s = 14, hot = 0 } = {}) { paint(ctx, crateShapes(x, y, w, h, hot)); if (t) words(ctx, t, x, y - h * 0.32, { s, col: '#33200e', halo: false }); }
  // The radiation warning sign, and the colours of alpha, beta and gamma
  const rays = () => (PK.isDark() ? { alpha: '#ff7a6e', beta: '#6aa9f5', gamma: '#c77ddb' } : { alpha: '#e2483d', beta: '#2f7fe0', gamma: '#8e24aa' });
  const trefoil = (ctx, x, y, r) => paint(ctx, [fill(circle(x, y, r), '#ffd600'), ...[0, 1, 2].map((i) => { const a = -Math.PI / 2 + i * 2.0944, q = r * 0.85; return fill(`M${n(x)} ${n(y)}L${n(x + Math.cos(a - 0.5) * q)} ${n(y + Math.sin(a - 0.5) * q)}A${n(q)} ${n(q)} 0 0 1 ${n(x + Math.cos(a + 0.5) * q)} ${n(y + Math.sin(a + 0.5) * q)}Z`, '#000'); }), fill(circle(x, y, r * 0.22), '#ffd600'), fill(circle(x, y, r * 0.14), '#000')]);
  // A slotted brass mass, with its top at y
  const BRASS = ['#d9b567', '#c69d50'];
  function mass(ctx, x, y, w, h, i = 0) { const d = box(x - w / 2, y, w, h, Math.min(2.5, h / 3)); paint(ctx, [fill(d, BRASS[i % 2]), stroke(d, '#86672c', 1)]); }
  // A trolley on wheels of radius r, standing on y. L is half its length, and load is how many brass masses it carries
  function trolley(ctx, x, y, L, r, { tilt = 0, load = 0, card = 0, body = '#d6453d', slab = r * 0.72 } = {}) {
    const top = -r * 4.4;
    ctx.save(); ctx.translate(x, y); ctx.rotate(tilt);
    paint(ctx, [fill(box(-L, top, L * 2, r * 2.4, 4), body), fill(box(-L, -r * 2.6, L * 2, r * 0.6, 2), shade(body, -0.22))]);
    for (let i = 0; i < load; i++) mass(ctx, 0, top - slab * (i + 1), L * 1.1, slab, i);
    if (card) card();
    paint(ctx, [-0.6, 0.6].map((k) => [fill(circle(k * L, -r, r), tone('#2b2f36', '#56616b')), fill(circle(k * L, -r, r * 0.42), '#cfd6dc')]).flat());
    ctx.restore();
  }
  // A light gate standing on y: the beam comes down at x from the box at the height top
  function gate(ctx, x, top, y, { blocked = false, to = y, w = 22, h = 14 } = {}) {
    const m = made();
    ctx.save(); ctx.strokeStyle = m.red; ctx.globalAlpha = blocked ? 0.25 : 1; ctx.lineWidth = 2; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(x, top + h); ctx.lineTo(x, to); ctx.stroke(); ctx.restore();
    paint(ctx, [stroke(line([x, top + h / 2], [x + w * 0.75, top + h / 2], [x + w * 0.75, y]), m.metal, 4), fill(box(x - w / 2, top, w, h, 4), m.iron)]);
  }
  // Cells side by side in a holder
  function cells(ctx, x, y, count) {
    const each = 44, w = count * each + 24, d = [fill(box(x - w / 2, y - 28, w, 56, 7), '#4a5260')];
    for (let i = 0; i < count; i++) { const a = x - (count * each) / 2 + i * each + 2, b = each - 12; d.push(fill(box(a, y - 16, b, 32, 3), '#d6a92e'), fill(box(a + b * 0.55, y - 16, b * 0.45, 32, 3), '#1b1e24'), fill(box(a + b, y - 6, 5, 12, 1), '#bfc5cf')); }
    paint(ctx, d);
    return { left: x - w / 2, right: x + w / 2 };
  }
  // The body of a ruler. Its marks are drawn by the tool, in made().ruleInk
  function rule(ctx, x, y, w, h) { const m = made(); paint(ctx, [fill(box(x, y, w, h, 2), m.rule), stroke(box(x, y, w, h, 2), m.ruleEdge, 1.2)]); }

  // ---------- Forces ----------
  // Each kind of force has the same colour in every tool. light: for a picture that stays light in the dark theme
  const forces = (light) => (light ? { weight: '#047857', normal: '#1d4ed8', push: '#c2410c', drag: '#be185d', sum: '#7c3aed' }
    : { weight: css('--f3'), normal: css('--f1'), push: css('--f2'), drag: css('--f4'), sum: css('--resultant') });

  // ---------- Lamps, skies and space ----------
  // A lamp bulb with its cap below it. b is how bright it is, from 0 (off) to 1
  function bulb(ctx, x, y, r, b) {
    if (b > 0) {
      const R = r * (1.5 + 2.5 * b), g = ctx.createRadialGradient(x, y, r * 0.2, x, y, R);
      g.addColorStop(0, `rgba(255, 214, 90, ${0.7 * b})`); g.addColorStop(1, 'rgba(255, 214, 90, 0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.fill();
    }
    paint(ctx, [fill(box(x - r * 0.45, y + r * 0.75, r * 0.9, r * 0.55, r * 0.1), '#b9a46a'), fill(circle(x, y, r), b > 0 ? `rgba(255, 236, 150, ${0.35 + 0.6 * b})` : 'rgba(226, 234, 242, .9)'), stroke(circle(x, y, r), '#7c8796', Math.max(1, r * 0.075)),
      stroke(`M${n(x - r * 0.3)} ${n(y + r * 0.8)}L${n(x - r * 0.3)} ${n(y + r * 0.1)}${[1, 2, 3, 4, 5, 6].map((i) => `L${n(x - r * 0.3 + i * r * 0.1)} ${n(y + r * (i % 2 ? -0.1 : 0.1))}`).join('')}L${n(x + r * 0.3)} ${n(y + r * 0.8)}`, b > 0 ? '#ff8a00' : '#5b6370', Math.max(1, r * 0.08))]);
  }
  // A lamp in a shade, shining down. y is the top of the shade
  function shadeLamp(ctx, x, y, on) {
    paint(ctx, [fill(circle(x, y + 34, 12), on ? '#ffec96' : '#cfd8dc'), fill(poly([x - 20, y], [x + 20, y], [x + 40, y + 28], [x - 40, y + 28]), tone('#4b5661', '#7b8894'))]);
  }
  // Protons, neutrons and electrons, the same colours in every tool
  const PARTICLE = { p: '#e2483d', n: '#8d939c', e: '#2f7fe0' };
  function particle(ctx, x, y, r, kind) {
    ctx.fillStyle = PARTICLE[kind]; ctx.strokeStyle = 'rgba(0, 0, 0, .35)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  // Clouds for a sky W wide and H high, moved up by off (px)
  function clouds(ctx, W, H, off = 0, every = 190) {
    const first = Math.floor(off / every) - 1;
    for (let i = first; (i - 1) * every - off < H; i++) {
      const y = i * every - off + 60, x = W * [0.14, 0.82, 0.3, 0.92, 0.55][((i % 5) + 5) % 5];
      paint(ctx, [[0, 0, 44, 15], [-26, 7, 30, 11], [30, 8, 34, 11], [8, -11, 25, 13]].map(([a, b, p, q]) => fill(oval(x + a, y + b, p, q), tone('#ffffff', '#7f97ab'), { op: 0.8 })));
    }
  }
  const highSky = () => [tone('#5fa9e4', '#16283a'), tone('#c4e2f8', '#2c4a63')];   // the colours of the sky high up, from top to bottom
  // An open parachute: its edge is at T, it reaches w each side of cx, and its cords meet at y
  function parachute(ctx, cx, T, w, y) {
    const edge = (a, b) => `Q${n(cx + ((a + b) / 2) * w)} ${n(T - 0.115 * w)} ${n(cx + b * w)} ${n(T)}`;
    paint(ctx, [fill(`M${n(cx - w)} ${n(T)}A${n(w)} ${n(w * 0.8)} 0 0 1 ${n(cx + w)} ${n(T)}${edge(1, 0.34)}${edge(0.34, -0.34)}${edge(-0.34, -1)}Z`, '#e53935'),
      fill(`M${n(cx - w * 0.34)} ${n(T)}Q${n(cx - w * 0.3)} ${n(T - 0.635 * w)} ${n(cx)} ${n(T - w * 0.8)}Q${n(cx + w * 0.3)} ${n(T - 0.635 * w)} ${n(cx + w * 0.34)} ${n(T)}${edge(0.34, -0.34)}Z`, '#ffffff'),
      ...[-1, -0.34, 0.34, 1].map((s) => stroke(line([cx + s * w, T], [cx + s * 4, y]), tone('#37474f', '#b0bec5'), 1.5))]);
  }
  // The Sun, r in radius, with its glow
  function sun(ctx, x, y, r) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r * 2);
    g.addColorStop(0, '#fffde7'); g.addColorStop(0.45, '#ffd54f'); g.addColorStop(0.5, 'rgba(255, 179, 0, .45)'); g.addColorStop(1, 'rgba(255, 152, 0, 0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 2, 0, Math.PI * 2); ctx.fill();
  }
  // The Earth: sea, land and ice
  const EARTH = { sea: ['#62b0ee', '#1d5ba4'], land: '#5aa35a', ice: '#eef4f8' };
  function earth(ctx, x, y, r) {
    const k = r / 110, g = ctx.createRadialGradient(x - 34 * k, y - 44 * k, 12 * k, x, y, r);
    g.addColorStop(0, EARTH.sea[0]); g.addColorStop(1, EARTH.sea[1]);
    ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.fillStyle = EARTH.land;
    for (const [a, b, p, q, t] of [[-38, -46, 44, 28, 0.4], [34, -62, 36, 18, -0.2], [52, -6, 22, 42, 0.3], [-52, 34, 26, 44, -0.25], [18, 72, 30, 14, 0.1], [-8, -14, 14, 20, 0.5]]) { ctx.beginPath(); ctx.ellipse(x + a * k, y + b * k, p * k, q * k, t, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = EARTH.ice; ctx.fillRect(x - r, y - r, r * 2, 16 * k); ctx.fillRect(x - r, y + r - 13 * k, r * 2, 13 * k);
    ctx.restore();
  }

  // ---------- Things you plug in ----------
  // Each fits a 100 × 100 square centred on (0, 0)
  const DEVICE = {
    kettle: () => [stroke('M29 -22Q52 -20 48 4Q45 20 33 22', tone('#4b5661', '#cfd6dc'), 8), fill('M-27 -24L-46 -32L-38 -14L-28 -8Z', tone('#8797a3', '#7d8c98')), fill('M-26 -30L26 -30L33 38L-33 38Z', tone('#b4c0ca', '#9fadb8')), fill('M-26 -30L-17 -30L-21 38L-33 38Z', 'rgba(255, 255, 255, .4)'), fill(box(-29, -37, 58, 9, 3), '#4b5661'), fill(box(-8, -45, 16, 9, 3), '#4b5661'), fill(box(8, -12, 9, 36, 4), '#5aa6e0'), fill(box(-38, 37, 76, 9, 3), '#4b5661')],
    filament: () => [fill(circle(0, -12, 40), '#ffd65a', { op: 0.3 }), fill(circle(0, -12, 28), '#ffec96'), stroke(circle(0, -12, 28), '#c49a2a', 2.5), stroke('M-8 14L-8 -10L-5 -16L-2 -8L2 -16L5 -8L8 -14L8 14', '#ff8a00', 2.5), fill(box(-13, 13, 26, 22, 3), '#b9a46a'), stroke(line([-13, 20], [13, 20]), '#8c7a45', 2), stroke(line([-13, 27], [13, 27]), '#8c7a45', 2), fill(box(-6, 35, 12, 6, 2), '#4b5661')],
    led: () => [fill(circle(0, -14, 40), '#ffd65a', { op: 0.3 }), fill('M-28 -8A28 28 0 1 1 28 -8Z', '#fff6cf'), stroke('M-28 -8A28 28 0 1 1 28 -8Z', '#c49a2a', 2.5), fill(poly([-28, -8], [28, -8], [15, 16], [-15, 16]), tone('#c3ced7', '#dbe3e9')), stroke(line([-10, -4], [-6, 14]), '#8fa0ad', 2), stroke(line([10, -4], [6, 14]), '#8fa0ad', 2), stroke(line([0, -4], [0, 14]), '#8fa0ad', 2), fill(box(-13, 16, 26, 20, 3), '#b9a46a'), stroke(line([-13, 23], [13, 23]), '#8c7a45', 2), stroke(line([-13, 30], [13, 30]), '#8c7a45', 2)],
    drill: () => [fill(poly([-30, -4], [-6, -4], [-12, 32], [-34, 32]), '#3a414b'), fill(box(-40, 28, 34, 14, 4), '#23292f'), fill(box(-40, -26, 54, 26, 9), '#d6453d'), fill(box(-34, -21, 20, 5, 2), 'rgba(255, 255, 255, .35)'), fill(box(14, -21, 9, 16, 2), '#3a414b'), fill(poly([23, -20], [32, -16], [32, -10], [23, -6]), tone('#7d8a94', '#9aa7b0')), fill(poly([32, -15], [47, -13], [32, -11]), tone('#7d8a94', '#c3ccd3')), fill(box(-10, 0, 7, 12, 3), '#d6453d')],
    car: () => [fill(box(30, -14, 15, 46, 3), tone('#5b6771', '#9aa7b0')), fill(box(33, -10, 9, 9, 2), '#7fe08a'), stroke('M31 6Q18 0 15 14', '#2f9e5a', 3), { g: [...carBody({ dark: PK.isDark(), body: '#2f7fd0' }), ...carWheels(0)], t: [-14, 32, 0.29] }],
    phone: () => [stroke('M0 30Q0 46 -18 46Q-40 46 -40 30', tone('#4b5661', '#aeb9c2'), 4), fill(box(-20, -44, 40, 74, 7), '#23292f'), fill(box(-16, -38, 32, 60, 3), '#4aa3df'), fill(box(-9, -22, 18, 28, 3), '#ffffff'), fill(box(-4, -26, 8, 5, 1), '#ffffff'), fill(box(-6, -8, 12, 11, 1), '#3fae5a'), fill(box(-48, 8, 16, 22, 4), tone('#dfe6ec', '#f1f5f8')), stroke(box(-48, 8, 16, 22, 4), '#8fa0ad', 1.5)],
    solar: () => [stroke(line([4, 14], [14, 42]), tone('#5b6771', '#9aa7b0'), 5), stroke(line([-6, 42], [30, 42]), tone('#5b6771', '#9aa7b0'), 5), fill(circle(-34, -34, 9), '#ffd54f'), stroke(circle(-34, -34, 13.5), '#ffb300', 2), fill(poly([-38, 22], [-12, -26], [44, -26], [22, 22]), '#1f4f8f'), ...[1, 2, 3].map((i) => stroke(line([-38 + 15 * i, 22], [-12 + 14 * i, -26]), '#a9c8ea', 1.5)), ...[1, 2].map((i) => stroke(line([-38 + 8.7 * i, 22 - 16 * i], [22 + 7.3 * i, 22 - 16 * i]), '#a9c8ea', 1.5)), stroke(poly([-38, 22], [-12, -26], [44, -26], [22, 22]), tone('#7d8a94', '#c3ccd3'), 3)],
    station: () => [...[[-25, -34, 13], [-14, -41, 10], [15, -33, 13], [26, -40, 10]].map(([x, y, r]) => fill(circle(x, y, r), tone('#cfd9e1', '#8fa0ad'))), ...[-22, 18].map((x) => fill(`M${x - 17} 40Q${x - 7} 4 ${x - 11} -26L${x + 11} -26Q${x + 7} 4 ${x + 17} 40Z`, tone('#a3b0ba', '#7d8c98'))), ...[-22, 18].map((x) => fill(box(x - 12, -29, 24, 5, 2), tone('#7d8a94', '#aeb9c2'))), fill(box(30, 12, 17, 28), '#c0473f'), fill(box(34, 18, 9, 7), '#ffe08a'), fill(box(-46, 38, 94, 5, 2), tone('#5b6771', '#9aa7b0'))],
    shower: () => [stroke('M-30 44L-30 -30Q-30 -42 -16 -42L-4 -42Q6 -42 6 -30', tone('#7d8a94', '#aeb9c2'), 6), fill('M-16 -14Q-14 -32 6 -32Q26 -32 28 -14Z', tone('#7d8a94', '#aeb9c2')), fill(box(-18, -15, 48, 5, 2), '#4b5661'), ...[-12, 0, 12, 24].flatMap((x, i) => [0, 1, 2].map((j) => stroke(line([x - i + 2, -4 + j * 16 + (i % 2) * 6], [x - i + 1, 4 + j * 16 + (i % 2) * 6]), '#4aa3df', 3.5)))],
    hair: () => [fill(poly([-24, 2], [-4, 2], [-12, 44], [-30, 44]), '#7b3f98'), fill(circle(-14, -14, 23), '#9b59b6'), fill(poly([-14, -34], [22, -26], [22, -2], [-14, 8]), '#9b59b6'), fill(box(20, -28, 8, 28, 2), '#4b5661'), fill(circle(-16, -14, 10), '#7b3f98'), ...[-22, -14, -6].map((y) => stroke(`M33 ${y}Q38 ${y - 4} 41 ${y}T48 ${y}`, '#ff7043', 3))],
    toaster: () => [fill(box(-25, -36, 22, 34, 5), '#c98b4b'), fill(box(-22, -33, 16, 30, 4), '#f0cf9b'), fill(box(3, -36, 22, 34, 5), '#c98b4b'), fill(box(6, -33, 16, 30, 4), '#f0cf9b'), fill(box(-40, -14, 80, 50, 12), tone('#b4c0ca', '#9fadb8')), fill(box(-34, -9, 68, 7, 3), 'rgba(255, 255, 255, .45)'), fill(box(38, 0, 9, 8, 2), '#4b5661'), fill(circle(26, 20, 5), '#4b5661'), fill(box(-34, 36, 14, 5, 2), '#4b5661'), fill(box(20, 36, 14, 5, 2), '#4b5661')],
    console: () => [fill('M-28 -20L28 -20Q44 -20 48 14Q50 34 38 34Q30 34 20 16L-20 16Q-30 34 -38 34Q-50 34 -48 14Q-44 -20 -28 -20Z', tone('#39414d', '#5d6b79')), fill(box(-31, -9, 18, 6, 1), '#dfe6ec'), fill(box(-25, -15, 6, 18, 1), '#dfe6ec'), fill(circle(23, -13, 4), '#ffd23f'), fill(circle(31, -5, 4), '#e53935'), fill(circle(15, -5, 4), '#4aa3df'), fill(circle(23, 3, 4), '#3fae5a'), fill(box(-7, -12, 14, 4, 2), '#9aa7b0')],
    fridge: () => [fill(box(-25, -46, 50, 88, 5), tone('#dbe3e9', '#c3ced7')), stroke(box(-25, -46, 50, 88, 5), '#7d8a94', 2), stroke(line([-25, -14], [25, -14]), '#7d8a94', 2.5), fill(box(-19, -36, 5, 16, 2), '#5b6771'), fill(box(-19, -6, 5, 22, 2), '#5b6771'), fill(box(-20, 42, 9, 4), '#4b5661'), fill(box(11, 42, 9, 4), '#4b5661')],
    tv: () => [fill(box(-46, -34, 92, 60, 4), '#23292f'), fill(box(-42, -30, 84, 52, 2), '#8ecbf2'), fill(circle(22, -16, 8), '#ffe27a'), fill('M-42 22L-42 6Q-22 -16 -4 6Q14 -8 42 8L42 22Z', '#6fae5a'), fill(box(-5, 26, 10, 10), '#5b6771'), fill(box(-24, 35, 48, 6, 2), '#5b6771'), stroke(box(-46, -34, 92, 60, 4), tone('#23292f', '#7d8a94'), 1.5)],
    laptop: () => [fill(box(-34, -32, 68, 48, 4), '#39414d'), fill(box(-30, -28, 60, 40, 2), '#8ecbf2'), fill(box(-24, -21, 30, 5, 2), '#ffffff'), fill(box(-24, -12, 42, 4, 2), '#ffffff', { op: 0.7 }), fill(box(-24, -4, 36, 4, 2), '#ffffff', { op: 0.7 }), fill(poly([-34, 16], [34, 16], [46, 32], [-46, 32]), tone('#a3b0ba', '#9fadb8')), fill(poly([-10, 25], [10, 25], [13, 30], [-13, 30]), tone('#7d8a94', '#7d8a94'))],
    plug: () => [fill(box(-14, -44, 7, 24, 1), '#c9a93f'), fill(box(8, -44, 7, 24, 1), '#c9a93f'), fill('M-26 -22L26 -22L26 4Q26 22 8 24L-8 24Q-26 22 -26 4Z', tone('#39414d', '#8896a3')), stroke('M0 22L0 32Q0 44 14 44L34 44', tone('#39414d', '#8896a3'), 7)],
    plane: () => [fill(poly([32, -6], [44, -30], [49, -30], [46, -4]), '#d6453d'), fill('M-48 4Q-44 -9 -24 -9L38 -9Q48 -8 48 -2Q46 7 30 8L-28 8Q-46 9 -48 4Z', '#ffffff'), fill('M-48 4Q-46 8 -28 8L30 8Q44 6 48 -1L-47 1Z', '#cfd9e1'), ...[-28, -19, -10, -1, 8, 17, 26].map((x) => fill(circle(x, -3, 2), '#4a8fc7')), fill(poly([-10, 3], [10, 3], [30, 22], [20, 22]), '#8fa0ad')],
  };
  const parts = (id) => (DEVICE[id] || DEVICE.plug)();
  // On to a canvas, size px across
  function device(ctx, id, x, y, size) {
    ctx.save(); ctx.translate(x, y); ctx.scale(size / 100, size / 100);
    for (const p of parts(id)) if (p.g) { ctx.save(); ctx.translate(p.t[0], p.t[1]); ctx.scale(p.t[2], p.t[2]); paint(ctx, p.g); ctx.restore(); } else paint(ctx, [p]);
    ctx.restore();
  }
  // As a small picture in a button or a list
  const deviceSvg = (id, size = 24) => `<svg viewBox="-50 -50 100 100" width="${size}" height="${size}" aria-hidden="true" style="vertical-align:middle;flex:none">${parts(id).map((p) => (p.g ? `<g transform="translate(${p.t[0]} ${p.t[1]}) scale(${p.t[2]})">${svg(p.g)}</g>` : svg([p]))).join('')}</svg>`;
  // A microphone on a stand, on a bench at y
  function mic(ctx, x, y) {
    paint(ctx, [stroke(line([x, y], [x, y - 74]), tone('#2b3138', '#7b8894'), 3), fill(box(x - 16, y - 4, 32, 7, 2), '#4b5661'), fill(box(x - 11, y - 106, 22, 36, 8), '#4b5661'), ...[0, 1, 2, 3].map((i) => stroke(line([x - 9, y - 100 + i * 6], [x + 9, y - 100 + i * 6]), '#c3cad6', 2))]);
  }

  return { magnet, table, book, balloon, small, load, crate, rays, trefoil, tone, ink, made, floors, room, display, readout, meter, supply, balance, beaker, bubbles, thermometer, probe, heater, jacket, radiant, pulley, bunsen, stand, clamp, mass, trolley, gate, cells, rule, words, pointer, ring, forces, bulb, shadeLamp, PARTICLE, particle, clouds, highSky, parachute, sun, EARTH, earth, device, deviceSvg, mic, car, carBack, football, wall, land, country, road, house, tree, icon, face, line, poly, circle, oval, box, fill, stroke, shade, paint, svg, person, cyclist, POSE, LOOK, STEP, RUN };
})();
