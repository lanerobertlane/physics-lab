// People and everyday objects, drawn as shapes. A picture is a list of shapes (a path, a fill, a
// line), so the same drawing can go on a canvas with FIG.paint(ctx, shapes) or into an SVG with
// FIG.svg(shapes). Every person on the site is drawn here, so that they all look the same.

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
    for (const s of shapes) {
      const p = new Path2D(s.d);
      if (s.op !== undefined) ctx.globalAlpha = s.op;
      if (s.fill) { ctx.fillStyle = s.fill; ctx.fill(p); }
      if (s.stroke) { ctx.strokeStyle = s.stroke; ctx.lineWidth = s.w; ctx.lineCap = s.butt ? 'butt' : 'round'; ctx.stroke(p); }
      if (s.op !== undefined) ctx.globalAlpha = 1;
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
    for (const w of [back, front]) { S.push(stroke(circle(...w, R), '#37474f', 0.022 * h)); for (let i = 0; i < 4; i++) { const a = (p * f) / 2 + (i * Math.PI) / 4; S.push(stroke(line([w[0] - Math.cos(a) * R, w[1] - Math.sin(a) * R], [w[0] + Math.cos(a) * R, w[1] + Math.sin(a) * R]), '#90a4ae', 0.006 * h)); } }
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
    const red = dark ? shade(body, -0.09) : body, deep = shade(body, dark ? -0.33 : -0.21), glass = dark ? '#8fb0c4' : '#cfe8f7', c = crush * 30, up = crush * 9;
    ctx.save(); ctx.translate(x, y); ctx.scale(k * dir, k);
    paint(ctx, [fill(oval(-c / 2, 1, 112 - c / 2, 6), '#000', { op: shadow ? 0.25 : 0 }),
      fill(`M-104 -22Q-108 -46 -84 -51L-58 -56Q-38 -90 -8 -92L22 -92Q48 -90 68 -57L${n(82 - c / 2)} ${n(-54 - up)}L${n(94 - c)} -51Q${n(110 - c)} -46 ${n(109 - c)} -24Q${n(109 - c)} -15 ${n(100 - c)} -15L-96 -15Q-104 -15 -104 -22Z`, red), fill(`M-105 -28L${n(109 - c)} -28Q${n(110 - c)} -15 ${n(100 - c)} -15L-96 -15Q-105 -15 -105 -28Z`, deep),
      fill('M-46 -57Q-30 -82 -8 -84L4 -84L4 -57Z', glass), fill('M12 -57L12 -84L22 -84Q40 -82 56 -57Z', glass), stroke(line([8, -54], [8, -28]), deep, 2), stroke(line([14, -45], [26, -45]), deep, 3),
      fill(box(97 - c, -44, 11, 9, 4), crush > 0.3 ? '#9a9275' : '#fff3b0'), fill(box(-105, -45, 9, 12, 3), brake ? '#ff5a4d' : '#7d211c')]);
    if (brake) paint(ctx, [fill(circle(-103, -39, 20), '#ff4a3d', { op: 0.3 })]);
    face(ctx, 28, -67, 7.5);
    for (const w of [-62, 64 - c * 0.45]) {
      paint(ctx, [fill(circle(w, -19, 21), '#23292f'), fill(circle(w, -19, 12), '#cfd6dc'), ...[0, 1, 2, 3, 4].map((i) => stroke(line([w, -19], [w + Math.cos(spin + i * 1.2566) * 11, -19 + Math.sin(spin + i * 1.2566) * 11]), '#7b868f', 3))]);
    }
    ctx.restore();
  }
  // A tree standing on the ground at y; s is its size
  const tree = (x, y, s, dark) => [fill(box(x - 4 * s, y - 40 * s, 8 * s, 40 * s), dark ? '#5f4934' : '#8a6848'), fill(circle(x, y - 62 * s, 28 * s), dark ? '#50793e' : '#83b863'),
    fill(circle(x - 17 * s, y - 48 * s, 19 * s), dark ? '#486e38' : '#76ab57'), fill(circle(x + 18 * s, y - 46 * s, 18 * s), dark ? '#486e38' : '#76ab57')];

  // Labels and arrows with an outline, so they stand out on top of a picture
  const css = (name) => PK.cssVar(name);
  function words(ctx, t, x, y, { col, s = 14, a = 'center', halo = true } = {}) {
    ctx.font = `700 ${s}px ${css('--font-body') || 'sans-serif'}`; ctx.textAlign = a; ctx.textBaseline = 'middle';
    if (halo) { ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.strokeStyle = css('--surface'); ctx.strokeText(t, x, y); }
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

  return { words, pointer, ring, car, tree, icon, face, line, poly, circle, oval, box, fill, stroke, shade, paint, svg, person, cyclist, POSE, LOOK, STEP, RUN };
})();
