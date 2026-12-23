// Contact & non-contact forces: pick a force to see a picture of it. Each picture shows the two objects, and the
// pair of forces between them: the same type, equal in size and opposite in direction. Nothing is moved by hand.
// Only the force that was picked is drawn. The other forces on the object are named in the panel.

PK.header({
  title: 'Contact & non-contact forces',
  spec: [
    { code: '4.5.1.2', text: 'A force is a push or a pull that acts on an object because of its interaction with another object' },
    { code: '4.5.1.2', text: 'Contact forces, where the objects are touching: friction, air resistance, tension and normal contact force' },
    { code: '4.5.1.2', text: 'Non-contact forces, where the objects are separated: gravitational, electrostatic and magnetic force' },
    { code: '4.5.1.2', text: 'Describing the interaction between two objects, which produces a force on each of them, shown as vectors' },
    { code: 'KS3', text: 'Forces as pushes or pulls, arising from the interaction between two objects' },
    { code: 'KS3', text: 'Non-contact forces: gravity, magnets and static electricity acting at a distance' },
  ],
});

const $ = (id) => document.getElementById(id);
const cv = $('scene'), ctx = cv.getContext('2d');
let W = 760, H = 400;
const st = { f: 'normal', walk: 0, fall: 0 };
const { tone } = FIG;

function sizeAll() { if (cv.clientWidth) [W, H] = PK.fitScene(cv, [760, 400], 400); }

// One force on one object: an arrow, and words beside or beyond its tip
function show(x, y, dx, dy, col, text, tx, ty, a = 'center', dark = false) {
  FIG.pointer(ctx, x, y, x + dx, y + dy, col, 7);
  if (text) FIG.words(ctx, text, tx, ty, { s: 16, a, col: dark ? '#ffffff' : undefined, halo: !dark });
}
const indoors = (floor) => {
  ctx.fillStyle = FIG.made().room; ctx.fillRect(0, 0, W, floor);
  ctx.fillStyle = FIG.floors().wood[0]; ctx.fillRect(0, floor, W, H - floor);
};
const rope = () => tone('#8a6a45', '#cbb083');
const STARS = Array.from({ length: 110 }, (_, i) => [((i * 97.3) % 1000) / 1000, ((i * 53.7 + (i % 7) * 31) % 340) / 340, (i % 3) * 0.5 + 0.6]);

// ---------- The seven forces ----------

const FORCES = {
  normal: {
    name: 'Normal contact force', contact: true, col: 'normal',
    draw(col) {
      const x = W / 2, y = H - 184, k = 1.3;
      indoors(H - 34);
      ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
      FIG.paint(ctx, [...FIG.table(0, 0), ...FIG.book(0, 0)]);
      ctx.restore();
      show(x, y, 0, -96, col, 'the table pushes the book up', x, y - 114);
      show(x, y, 0, 96, col, 'the book pushes the table down', x, y + 114);
    },
    text: 'The book is resting on the table. They are touching, so they push on each other.',
    also: 'The book’s weight acts on it too.',
  },
  friction: {
    name: 'Friction', contact: true, col: 'drag',
    draw(col) {
      const x = W / 2 - 70, y = H - 90, px = x + 265, tall = 200, foot = y + 4;
      indoors(y);
      ctx.strokeStyle = FIG.floors().wood[1]; ctx.lineWidth = 2;
      for (let i = -(st.walk % 90); i < W + 40; i += 90) { ctx.beginPath(); ctx.moveTo(i, y); ctx.lineTo(i - 28, H); ctx.stroke(); }
      const pose = FIG.POSE.walk((st.walk / (FIG.STEP * tall)) * Math.PI), hand = [px - 48, foot - 100];
      FIG.paint(ctx, [FIG.stroke(FIG.line([x + 65, y - 66], hand), rope(), 4)]);
      FIG.crate(ctx, x, y, 130, 100);
      FIG.paint(ctx, FIG.person(px, foot, tall, { pose: { ...pose, lean: 0.14, arms: [{ to: hand, bend: -1 }, pose.arms[1]] } }).shapes);
      show(x - 14, y - 16, -120, 0, col, 'friction on the crate', x - 142, y - 16, 'right');
      show(x - 14, y + 22, 120, 0, col, 'friction on the floor', x + 114, y + 22, 'left');
    },
    text: 'The crate is sliding along the floor. The two surfaces rub against each other, so there is friction on both of them.',
    also: 'The pull of the rope, the crate’s weight and the normal contact force from the floor act on the crate too.',
  },
  tension: {
    name: 'Tension', contact: true, col: 'push',
    draw(col) {
      const x = W / 2, hook = 176, y = hook + 22;
      indoors(H - 34);
      FIG.paint(ctx, [FIG.fill(FIG.box(x - 150, 0, 300, 22), FIG.made().wood), FIG.stroke(FIG.line([x, 22], [x, hook - 12]), rope(), 5)]);
      FIG.paint(ctx, [FIG.stroke(FIG.circle(x, y - 6, 9), FIG.made().iron, 4), FIG.stroke(`M${x} ${hook - 14}v8a10 10 0 1 1 -10 10`, FIG.made().iron, 4)]);
      FIG.load(ctx, x, y, 124, 88, '');
      show(x + 28, y + 4, 0, -96, col, 'the rope pulls the load up', x + 48, y - 80, 'left');
      show(x - 28, y - 22, 0, 96, col, 'the load pulls the rope down', x - 74, y + 58, 'right');
    },
    text: 'The load is hanging on the rope, so they pull on each other. The rope is stretched tight.',
    also: 'The load’s weight acts on it too.',
  },
  air: {
    name: 'Air resistance', contact: true, col: 'drag',
    draw(col) {
      const x = W / 2, y = H / 2 + 8, sky = ctx.createLinearGradient(0, 0, 0, H);
      FIG.highSky().forEach((c, i) => sky.addColorStop(i, c));
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
      FIG.clouds(ctx, W, H, st.fall);
      ctx.fillStyle = tone('#4f86b3', '#8fb0ca');
      for (let i = 0; i < 90; i++) {
        let ax = (i * 137.5) % W, ay = ((((i * 71) % 440) - st.fall * 2) % 440 + 440) % 440;
        const near = Math.exp(-(((ax - x) / 90) ** 2) - (((ay - y - 20) / 70) ** 2));   // the air is pushed out of the way
        ax += Math.sign(ax - x || 1) * near * 80; ay += near * 30;
        ctx.beginPath(); ctx.arc(ax, ay, 3, 0, 2 * Math.PI); ctx.fill();
      }
      FIG.paint(ctx, FIG.person(x - 14, y, 200, { pose: FIG.POSE.skydive }).shapes);
      show(x, y - 8, 0, -96, col, 'the air pushes the skydiver up', x, y - 122);
      show(x, y + 36, 0, 96, col, 'the skydiver pushes the air down', x, y + 150);
    },
    text: 'The skydiver hits air particles all the way down. They are touching, so the skydiver and the air push on each other.',
    also: 'The skydiver’s weight acts on them too.',
  },
  gravity: {
    name: 'Gravitational force', col: 'weight', dark: true,
    draw(col) {
      const ex = W / 2 - 185, mx = W / 2 + 185, y = H / 2 + 10, r = 22;
      ctx.fillStyle = '#0b1020'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(255, 255, 255, .7)';
      for (const [a, b, s] of STARS) { ctx.beginPath(); ctx.arc(a * W, b * H, s, 0, 2 * Math.PI); ctx.fill(); }
      FIG.earth(ctx, ex, y, 80);
      const shine = ctx.createRadialGradient(mx - 7, y - 8, 2, mx, y, r);
      shine.addColorStop(0, '#f1f4f5'); shine.addColorStop(1, '#8d989e');
      ctx.fillStyle = shine; ctx.beginPath(); ctx.arc(mx, y, r, 0, 2 * Math.PI); ctx.fill();
      show(ex, y, 120, 0, col, 'the Moon pulls the Earth', ex, y + 104, 'center', true);
      show(mx, y, -120, 0, col, 'the Earth pulls the Moon', mx, y + 104, 'center', true);
    },
    text: 'The Earth and the Moon aren’t touching, but gravity pulls them towards each other. Gravity always attracts.',
    also: 'The sizes are to scale, but the Moon is really much further away.',
  },
  magnetic: {
    name: 'Magnetic force', col: 'weight',
    draw(col) {
      const y = H - 120, w = 120, h = 44, gap = 50;
      FIG.room(ctx, W, H, y);
      [[W * 0.26, 1, 'opposite poles attract'], [W * 0.74, -1, 'the same poles repel']].forEach(([cx, s, words]) => {
        const x = cx - gap / 2 - w, X = cx + gap / 2, turn = s < 0;
        FIG.paint(ctx, [...FIG.magnet(x, y - h, w, h), ...FIG.magnet(X, y - h, w, h, turn)]);
        [[x + 30, 'N'], [x + 90, 'S'], [X + 30, turn ? 'S' : 'N'], [X + 90, turn ? 'N' : 'S']].forEach(([px, t]) => FIG.words(ctx, t, px, y - 18, { s: 22, col: '#ffffff', halo: false }));
        show(x + w / 2, y - h - 26, 56 * s, 0, col); show(X + w / 2, y - h - 26, -56 * s, 0, col);
        FIG.words(ctx, words, cx, y + 34, { s: 17 });
      });
    },
    text: 'The magnets aren’t touching, but each one still feels a force from the other. They can attract or repel.',
    also: 'Each magnet’s weight, the normal contact force from the bench, and friction, which stops it sliding, act on it too.',
  },
  electric: {
    name: 'Electrostatic force', col: 'weight',
    draw(col) {
      const y = H / 2 + 6;
      indoors(H - 34);
      [[W * 0.26, 1, 'opposite charges attract'], [W * 0.74, -1, 'the same charges repel']].forEach(([cx, s, words]) => {
        [[cx - 78, '−', 1], [cx + 78, s > 0 ? '+' : '−', -1]].forEach(([x, sign, way]) => {
          ctx.strokeStyle = PK.cssVar('--muted'); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x, y + 50); ctx.quadraticCurveTo(x - 10, y + 72, x + 4, y + 96); ctx.stroke();
          FIG.balloon(ctx, x, y, 46);
          for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * Math.PI - Math.PI / 2; FIG.words(ctx, sign, x + Math.cos(a) * 27, y + Math.sin(a) * 35, { s: 18, col: '#ffffff', halo: false }); }
          show(x, y, 66 * s * way, 0, col);
        });
        FIG.words(ctx, words, cx, y + 122, { s: 17 });
      });
    },
    text: 'The balloons are charged. They aren’t touching, but each one still feels a force from the other.',
    also: 'The balloons are being held still.',
  },
};

// ---------- The picture and the words ----------

function drawScene() {
  const k = cv.width / W, f = FORCES[st.f], plain = { a: 'left', halo: !f.dark, ...(f.dark ? { col: '#ffffff' } : {}) };
  ctx.setTransform(k, 0, 0, k, 0, 0);
  f.draw(FIG.forces()[f.col]);
  FIG.words(ctx, f.name, 16, 26, { ...plain, s: 21 });
  FIG.words(ctx, f.contact ? 'Contact force' : 'Non-contact force', 16, 52, { ...plain, s: 16 });
}

function choose(id) {
  const f = FORCES[id];
  st.f = id;
  document.querySelectorAll('.kinds .chip').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.f === id)));
  $('facts').innerHTML = `<dt>Kind of force</dt><dd>${f.contact ? 'Contact' : 'Non-contact'}</dd><dt>Are they touching?</dt><dd>${f.contact ? 'Yes' : 'No'}</dd>`;
  $('info').innerHTML = `<p>${f.text}</p><p>The two forces are the same size and in opposite directions. Each one acts on a different object.</p><p class="note">${f.also}</p>`;
}
document.querySelectorAll('.kinds .chip').forEach((b) => b.addEventListener('click', () => choose(b.dataset.f)));

let last = performance.now();
function frame(t) {
  const dt = Math.min(0.05, Math.max(0, (t - last) / 1000));
  last = t;
  if (st.f === 'friction') st.walk += 70 * dt;
  if (st.f === 'air') st.fall += 150 * dt;
  if (cv.width) drawScene();
  requestAnimationFrame(frame);
}

window.addEventListener('resize', sizeAll);
PK.shareState = { get: () => ({ f: st.f }), set: (o) => { if (FORCES[o.f]) choose(o.f); } };
sizeAll();
choose(FORCES[PK.initialHash.slice(1)] ? PK.initialHash.slice(1) : 'normal');
requestAnimationFrame(frame);
