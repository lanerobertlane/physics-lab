// Newton's third law pairs: scenes with force arrows. Tap one to see its partner.

PK.header({
  title: 'Third law pairs',
  spec: [
    { code: '4.5.6.2.3', text: "Newton's third law: whenever two objects interact, the forces they exert on each other are equal and opposite" },
    { code: '4.5.1.2', text: 'Contact and non-contact forces' },
    { code: '4.5.1.3', text: 'Gravity: weight is the force acting on an object due to gravity' },
    { code: 'KS3', text: 'Forces as pushes or pulls, arising from the interaction between two objects' },
  ],
});

const $ = (id) => document.getElementById(id);
const svg = $('scene');

// ---------- Scene art ----------
// Softer colours in dark mode, so the force arrows still stand out

const pick = (light, dark) => (PK.isDark() ? dark : light);
const F = FIG, flat = (shapes) => FIG.svg(shapes);
const label = (x, y, text, anchor = 'middle') =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="15" font-weight="700" style="fill: var(--text); stroke: var(--surface); paint-order: stroke" stroke-width="4" stroke-linejoin="round">${text}</text>`;

const sky = (top = pick('#d9ecfa', '#1d2a36'), low = pick('#f5fafd', '#2b3b49')) => `
  <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${low}"/></linearGradient></defs>
  <rect width="640" height="440" fill="url(#sky)"/>`;
// The top of the Earth: grass, then soil with a few stones in it
const EARTH_TOP = 340;
const earth = (name = 'Earth') => `
  ${flat([
    F.fill(F.circle(320, EARTH_TOP + 900, 900), pick('#7fb65f', '#4b7a3b')), F.fill(F.circle(320, EARTH_TOP + 913, 900), pick('#d2b08a', '#6b5440')),
    ...[[70, 412, 9], [150, 428, 6], [262, 404, 5], [395, 424, 8], [500, 392, 5], [590, 408, 8]].map(([x, y, r]) => F.fill(F.oval(x, y, r * 1.4, r), pick('#b8936b', '#57432f'))),
  ])}
  ${label(590, 432, name, name === 'Earth' ? 'middle' : 'end')}`;
const tree = () => flat([
  F.fill(F.poly([0, 60], [0, 84], [150, 62], [262, 78], [268, 72], [156, 46]), pick('#8a6848', '#5f4934')),
  ...[[40, 40, 46], [96, 34, 40], [150, 30, 36], [205, 48, 28], [250, 58, 20], [20, 88, 34], [120, 74, 24]].map(([x, y, r], i) => F.fill(F.circle(x, y, r), i % 2 ? pick('#6fa650', '#446b34') : pick('#83b863', '#50793e'))),
]);

// A bar magnet sitting on the bench: a lighter top, and its ends in the usual red and blue
function magnet(x, y, w, h) {
  const d = h * 0.2;
  return [F.fill(F.oval(x + w / 2, y + h + 1, w * 0.52, 5), '#000', { op: 0.16 }),
    F.fill(F.box(x, y, w / 2, h, 3), pick('#d64541', '#b23a37')), F.fill(F.box(x + w / 2, y, w / 2, h, 3), pick('#3d78c9', '#3466ab')),
    F.fill(F.box(x, y, w / 2, d, 3), pick('#e8726e', '#c95450')), F.fill(F.box(x + w / 2, y, w / 2, d, 3), pick('#6f9fe0', '#5583c2'))];
}
const pole = (x, y, t, size) => `<text x="${x}" y="${y + size * 0.2}" text-anchor="middle" font-size="${size}" font-weight="800" fill="#fff">${t}</text>`;
const WALK = 1.45;   // how far through a step: one foot in front, the other pushing off behind

// ---------- Scenes ----------
// Each force: by, on (object ids), type, mag (N), arrow (x1,y1)->(x2,y2), pair (shared id with its partner).
// l (x, y, anchor) puts the label somewhere clearer than beside the arrow's tip.

const SCENES = [
  {
    id: 'book', name: 'Book on a table',
    caption: 'The weight of the book and the normal contact force are equal and opposite — but they are not a third-law pair. Can you see why?',
    objects: { book: 'the book', table: 'the table', earth: 'the Earth' },
    art: () => `${sky()}${earth()}${flat([
      F.fill(F.oval(320, 349, 150, 7), '#000', { op: 0.14 }),
      F.fill(F.poly([192, 244], [208, 244], [204, 347], [195, 347]), pick('#8a6242', '#6d4e36')), F.fill(F.poly([432, 244], [448, 244], [445, 347], [436, 347]), pick('#8a6242', '#6d4e36')),
      F.fill(F.box(184, 243, 272, 13), pick('#97704e', '#755640')), F.fill(F.box(168, 230, 304, 15, 4), pick('#bb8c63', '#94704f')),
      F.stroke(F.line([182, 236], [300, 236]), pick('#a67a54', '#7d5e42'), 1.5), F.stroke(F.line([330, 239], [458, 239]), pick('#a67a54', '#7d5e42'), 1.5),
      // A hardback book lying flat, with its spine on the left
      F.fill(F.box(256, 197, 122, 30), pick('#fbf5e4', '#cfc8b4')), ...[203, 208, 213, 218, 223].map((y) => F.stroke(F.line([264, y], [378, y]), pick('#e0d6bd', '#aaa38f'), 1)),
      F.fill(F.box(250, 193, 134, 6, 2), pick('#a8465a', '#8c3c4d')), F.fill(F.box(250, 225, 134, 6, 2), pick('#a8465a', '#8c3c4d')), F.fill(F.box(248, 193, 13, 38, 5), pick('#8f3649', '#742d3c')),
    ])}
      ${label(238, 216, 'Book', 'end')}
      ${label(182, 276, 'Table', 'end')}`,
    forces: [
      { id: 'w', pair: 'g', by: 'earth', on: 'book', type: 'gravitational', mag: 10, text: 'The Earth pulls the book down', a: [285, 212, 285, 287] },
      { id: 'wr', pair: 'g', by: 'book', on: 'earth', type: 'gravitational', mag: 10, text: 'The book pulls the Earth up', a: [285, 435, 285, 360] },
      { id: 'n', pair: 'n', by: 'table', on: 'book', type: 'normal contact', mag: 10, text: 'The table pushes the book up', a: [345, 230, 345, 155] },
      { id: 'nr', pair: 'n', by: 'book', on: 'table', type: 'normal contact', mag: 10, text: 'The book pushes the table down', a: [345, 237, 345, 312] },
    ],
  },
  {
    id: 'apple', name: 'Falling apple',
    caption: 'Weight and air resistance both act on the apple and are different types of force, so they can never be a pair.',
    objects: { apple: 'the apple', earth: 'the Earth', air: 'the air' },
    art: () => `${sky()}${earth()}${tree()}
      <g fill="${pick('#7ea9cb', '#6f8ba3')}" opacity=".6">
        ${[[140, 150], [190, 210], [460, 120], [500, 240], [230, 290], [420, 300], [120, 270], [540, 60], [390, 90], [580, 170], [70, 200], [440, 200], [260, 150], [350, 280], [560, 300], [170, 310]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.5"/>`).join('')}
      </g>
      ${flat([
        F.stroke(F.line([288, 126], [288, 106]), pick('#8fb3cf', '#6f8ba3'), 2.5), F.stroke(F.line([308, 116], [308, 90]), pick('#8fb3cf', '#6f8ba3'), 2.5),
        F.fill('M320 150C305 134 283 143 285 168C286 192 304 208 320 200C336 208 354 192 355 168C357 143 335 134 320 150Z', pick('#d6453d', '#b83c35')),
        F.fill('M297 152C291 158 290 168 292 176C296 178 299 176 298 171C297 163 299 158 303 154C303 150 300 149 297 152Z', '#fff', { op: 0.45 }),
        F.stroke('M320 151Q321 140 317 131', pick('#6d4c33', '#8a6748'), 3.5), F.fill('M318 139Q312 127 297 129Q302 142 318 139Z', pick('#6fa650', '#5f9145')),
      ])}
      ${label(160, 188, 'Air')}
      ${label(368, 176, 'Apple', 'start')}`,
    forces: [
      { id: 'w', pair: 'g', by: 'earth', on: 'apple', type: 'gravitational', mag: 3, text: 'The Earth pulls the apple down', a: [305, 175, 305, 265] },
      { id: 'wr', pair: 'g', by: 'apple', on: 'earth', type: 'gravitational', mag: 3, text: 'The apple pulls the Earth up', a: [305, 438, 305, 348] },
      { id: 'd', pair: 'd', by: 'air', on: 'apple', type: 'air resistance (drag)', mag: 1, text: 'The air pushes up on the apple', a: [340, 150, 340, 120] },
      { id: 'dr', pair: 'd', by: 'apple', on: 'air', type: 'air resistance (drag)', mag: 1, text: 'The apple pushes the air down', a: [345, 200, 345, 230] },
    ],
  },
  {
    id: 'walk', name: 'Walking',
    caption: 'To walk forwards, your foot pushes the ground backwards. The ground pushes you forwards with an equal and opposite friction force.',
    objects: { person: 'the person', earth: 'the Earth (ground)' },
    art: () => `${sky()}${earth('Earth (ground)')}${flat([F.fill(F.oval(300, 343, 66, 5), '#000', { op: 0.14 })])}${flat(F.person(300, 342, 205, { pose: F.POSE.walk(WALK) }).shapes)}${label(270, 160, 'Person', 'end')}`,
    forces: [
      { id: 'f', pair: 'f', by: 'earth', on: 'person', type: 'friction', mag: 200, text: 'The ground pushes the person forwards', a: [277, 337, 322, 337], l: [300, 328, 'middle'] },
      { id: 'fr', pair: 'f', by: 'person', on: 'earth', type: 'friction', mag: 200, text: "The person's foot pushes the ground backwards", a: [262, 354, 217, 354], l: [240, 376, 'middle'] },
      { id: 'w', pair: 'g', by: 'earth', on: 'person', type: 'gravitational', mag: 600, text: 'The Earth pulls the person down', a: [300, 205, 300, 295], l: [286, 262, 'end'] },
      { id: 'wr', pair: 'g', by: 'person', on: 'earth', type: 'gravitational', mag: 600, text: 'The person pulls the Earth up', a: [450, 438, 450, 348], l: [462, 396, 'start'] },
      { id: 'n', pair: 'n', by: 'earth', on: 'person', type: 'normal contact', mag: 600, text: 'The ground pushes the person up', a: [346, 336, 346, 246], l: [358, 258, 'start'] },
      { id: 'nr', pair: 'n', by: 'person', on: 'earth', type: 'normal contact', mag: 600, text: 'The person pushes the ground down', a: [346, 347, 346, 437], l: [334, 430, 'end'] },
    ],
  },
  {
    id: 'rocket', name: 'Rocket launch',
    caption: 'The rocket pushes exhaust gas down; the gas pushes the rocket up. The thrust is bigger than the weight, so the rocket accelerates upwards.',
    objects: { rocket: 'the rocket', gas: 'the exhaust gas', earth: 'the Earth' },
    art: () => `${sky(pick('#bcdcf4', '#18232e'))}${earth()}${flat([
      // Smoke spreading out over the ground, then the flame, then the rocket
      ...[[214, 334, 24], [246, 326, 28], [282, 334, 26], [362, 334, 27], [396, 326, 28], [428, 335, 22], [180, 342, 14], [462, 342, 13]].map(([x, y, r], i) => F.fill(F.circle(x, y, r), i % 2 ? pick('#ffffff', '#55636f') : pick('#e8eef3', '#4a5762'))),
      F.fill('M294 232Q286 292 320 342Q354 292 346 232Z', pick('#ffb347', '#e8973a')), F.fill('M303 232Q300 280 320 318Q340 280 337 232Z', pick('#ffe08a', '#ffd06a')),
      F.fill(F.poly([290, 182], [262, 240], [292, 224]), pick('#c0473f', '#a13c35')), F.fill(F.poly([350, 182], [378, 240], [348, 224]), pick('#c0473f', '#a13c35')),
      F.fill(F.poly([300, 224], [340, 224], [346, 236], [294, 236]), '#5b6770'),
      F.fill('M320 34C348 66 352 110 352 142L350 226L290 226L288 142C288 110 292 66 320 34Z', pick('#f7fafc', '#c9d2da')), F.stroke('M320 34C348 66 352 110 352 142L350 226L290 226L288 142C288 110 292 66 320 34Z', pick('#9fb0bd', '#7d8c98'), 2),
      F.fill('M320 34C334 50 342 68 346.500 86L293.500 86C298 68 306 50 320 34Z', pick('#c0473f', '#a13c35')),
      F.fill(F.circle(320, 107, 13), '#5b6770'), F.fill(F.circle(320, 107, 9), pick('#8ec9ee', '#6ba6cb')),
    ])}
      ${label(372, 100, 'Rocket', 'start')}
      ${label(362, 290, 'Exhaust gas', 'start')}`,
    forces: [
      { id: 't', pair: 't', by: 'gas', on: 'rocket', type: 'contact (thrust)', mag: 30000, text: 'The gas pushes the rocket up', a: [308, 205, 308, 130], l: [282, 150, 'end'] },
      { id: 'tr', pair: 't', by: 'rocket', on: 'gas', type: 'contact (thrust)', mag: 30000, text: 'The rocket pushes the gas down', a: [308, 245, 308, 320], l: [288, 300, 'end'] },
      { id: 'w', pair: 'g', by: 'earth', on: 'rocket', type: 'gravitational', mag: 20000, text: 'The Earth pulls the rocket down', a: [334, 160, 334, 210], l: [360, 184, 'start'] },
      { id: 'wr', pair: 'g', by: 'rocket', on: 'earth', type: 'gravitational', mag: 20000, text: 'The rocket pulls the Earth up', a: [420, 432, 420, 382] },
    ],
  },
  {
    id: 'skaters', name: 'Ice skaters',
    caption: 'Both skaters move apart — even if only one of them does the pushing. Each one feels the same size of force.',
    objects: { a: 'skater A', b: 'skater B' },
    art: () => `${sky(pick('#e3eef6', '#1d2a36'))}${flat([
      F.fill(F.box(0, 268, 640, 66), pick('#f4f7fa', '#33434f')), F.fill(F.box(0, 268, 640, 7), pick('#c9d5de', '#455763')), F.fill(F.box(0, 324, 640, 10), pick('#e9cf73', '#8a7a41')),
      F.fill(F.box(0, 334, 640, 106), pick('#d4ebf7', '#2c4657')),
      ...[[60, 372, 90], [210, 408, 120], [390, 376, 70], [470, 418, 110], [40, 424, 60]].map(([x, y, w]) => F.stroke(F.line([x, y], [x + w, y - 5]), pick('#ffffff', '#456579'), 2)),
      F.fill(F.oval(263, 351, 38, 5), '#000', { op: 0.12 }), F.fill(F.oval(377, 351, 38, 5), '#000', { op: 0.12 }),
      ...F.person(379, 349, 196, { ...F.LOOK.b, face: -1, skates: true, pose: { ...F.POSE.stand, arms: [{ to: [323, 194] }, { to: [323, 209] }] } }).shapes,
      ...F.person(261, 349, 196, { skates: true, pose: { ...F.POSE.stand, arms: [{ to: [317, 201] }, { to: [317, 187] }] } }).shapes,
    ])}
      ${label(590, 428, 'Ice')}
      ${label(252, 140, 'Skater A')}
      ${label(388, 140, 'Skater B')}`,
    forces: [
      { id: 'ab', pair: 'p', by: 'a', on: 'b', type: 'contact (push)', mag: 50, text: 'Skater A pushes skater B to the right', a: [391, 226, 471, 226] },
      { id: 'ba', pair: 'p', by: 'b', on: 'a', type: 'contact (push)', mag: 50, text: 'Skater B pushes skater A to the left', a: [249, 226, 169, 226] },
    ],
  },
  {
    id: 'magnets', name: 'Two magnets',
    caption: 'Non-contact forces come in pairs too. The small magnet pulls on the big magnet just as hard as the big one pulls on it.',
    objects: { big: 'the big magnet', small: 'the small magnet' },
    art: () => `${sky(pick('#eef3f8', '#1f2b36'), pick('#f9fbfd', '#2a3946'))}${flat([
      F.fill(F.box(0, 264, 640, 176), pick('#d9b48c', '#6f563f')), F.fill(F.box(0, 264, 640, 10), pick('#e6c7a4', '#80654b')),
      ...[[30, 306, 230], [330, 330, 260], [120, 372, 300], [470, 402, 140]].map(([x, y, w]) => F.stroke(F.line([x, y], [x + w, y]), pick('#cba57c', '#604a36'), 2)),
      ...magnet(40, 200, 200, 70), ...magnet(440, 228, 140, 42),
    ])}
      ${pole(84, 243, 'N', 28)}${pole(180, 243, 'S', 28)}${pole(470, 257, 'N', 22)}${pole(548, 257, 'S', 22)}
      ${label(140, 186, 'Big magnet')}
      ${label(510, 214, 'Small magnet')}`,
    forces: [
      { id: 'sb', pair: 'm', by: 'small', on: 'big', type: 'magnetic', mag: 2, text: 'The small magnet pulls the big magnet to the right', a: [240, 240, 320, 240], l: [282, 224, 'middle'] },
      { id: 'bs', pair: 'm', by: 'big', on: 'small', type: 'magnetic', mag: 2, text: 'The big magnet pulls the small magnet to the left', a: [440, 250, 360, 250], l: [398, 234, 'middle'] },
    ],
  },
];

const state = {
  scene: SCENES[0],
  selected: null,       // chosen force id
};

// ---------- Logic ----------

const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const fmtN = (n) => (n >= 1000 ? `${n / 1000} kN` : `${n} N`);
const forceById = (id) => state.scene.forces.find((f) => f.id === id);
const partnerOf = (f) => state.scene.forces.find((g) => g.pair === f.pair && g.id !== f.id);

function direction(f) {
  const [x1, y1, x2, y2] = f.a;
  const len = Math.hypot(x2 - x1, y2 - y1);
  return { x: (x2 - x1) / len, y: (y2 - y1) / len };
}

function compare(f, g) {
  const objs = state.scene.objects;
  const d1 = direction(f), d2 = direction(g);
  const opposite = d1.x * d2.x + d1.y * d2.y < -0.99;
  const swapped = f.by === g.on && f.on === g.by;
  return [
    {
      ok: swapped,
      text: swapped
        ? `Two objects: ${objs[f.by]} on ${objs[f.on]}, and ${objs[g.by]} on ${objs[g.on]}`
        : f.on === g.on
          ? `Both forces act on ${objs[f.on]} — a pair must act on two different objects`
          : `The objects don't swap round (${objs[f.by]} → ${objs[f.on]}, ${objs[g.by]} → ${objs[g.on]})`,
    },
    { ok: f.type === g.type, text: f.type === g.type ? `Same type: both ${f.type}` : `Different types: ${f.type} and ${g.type}` },
    { ok: f.mag === g.mag, text: f.mag === g.mag ? `Equal size: both ${fmtN(f.mag)}` : `Different sizes: ${fmtN(f.mag)} and ${fmtN(g.mag)}` },
    { ok: opposite, text: opposite ? 'Opposite directions' : 'Not in opposite directions' },
  ];
}

function checksHtml(list) {
  return `<ul class="checks">${list.map((c) => `<li><span class="${c.ok ? 'ok' : 'no'}">${c.ok ? '✓' : '✗'}</span><span>${c.text}</span></li>`).join('')}</ul>`;
}

function forceCard(f, cls) {
  const objs = state.scene.objects;
  return `<div class="pair-box" style="border-left: 4px solid var(${cls})">
    <b>${f.text}</b>
    <span class="note" style="margin:0">${cap(f.type)} · ${fmtN(f.mag)} · acts on ${objs[f.on]}</span>
  </div>`;
}

// ---------- Rendering ----------

function arrow(f, colour, width, opacity) {
  const [x1, y1, x2, y2] = f.a;
  const len = Math.hypot(x2 - x1, y2 - y1);
  const ux = (x2 - x1) / len, uy = (y2 - y1) / len;
  const head = 16, hw = 13;
  const bx = x2 - ux * head, by = y2 - uy * head;
  const px = -uy * hw / 2, py = ux * hw / 2;
  // Label beside the arrow tip.
  const [lx, ly, anchor] = f.l || [x2 + (Math.abs(uy) > 0.5 ? 12 : 0), y2 + (Math.abs(uy) > 0.5 ? (uy > 0 ? -4 : 12) : -12), Math.abs(uy) > 0.5 ? 'start' : 'middle'];
  return `<g class="force" data-id="${f.id}" opacity="${opacity}" role="button" aria-label="${f.text}">
    <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="transparent" stroke-width="30"/>
    <line x1="${x1}" y1="${y1}" x2="${bx}" y2="${by}" style="stroke: var(--surface)" stroke-width="${width + 5}"/>
    <polygon points="${x2},${y2} ${bx + px},${by + py} ${bx - px},${by - py}" style="fill: var(--surface); stroke: var(--surface)" stroke-width="5" stroke-linejoin="round"/>
    <line x1="${x1}" y1="${y1}" x2="${bx}" y2="${by}" style="stroke: ${colour}" stroke-width="${width}"/>
    <polygon points="${x2},${y2} ${bx + px},${by + py} ${bx - px},${by - py}" style="fill: ${colour}"/>
    <text x="${lx}" y="${ly}" text-anchor="${anchor}" font-size="15" font-weight="800" style="fill: ${colour}; stroke: var(--surface); paint-order: stroke" stroke-width="4" stroke-linejoin="round">${fmtN(f.mag)}</text>
  </g>`;
}

function roleOf(f) {
  if (!state.selected) return 'idle';
  const sel = forceById(state.selected);
  if (f.id === sel.id) return 'sel';
  if (f.id === partnerOf(sel).id) return 'partner';
  return 'faded';
}

const ROLE_STYLE = {
  idle: ['var(--accent)', 5, 1],
  sel: ['var(--f2)', 6, 1],
  partner: ['var(--f3)', 6, 1],
  faded: ['var(--muted)', 4, 0.25],
};

function render() {
  const s = state.scene;
  const stroke = parseFloat(PK.cssVar('--stroke')) || 1;
  svg.innerHTML = `${s.art()}${
    s.forces.map((f) => {
      const [col, w, op] = ROLE_STYLE[roleOf(f)];
      return arrow(f, col, w * stroke, op);
    }).join('')}`;
  $('caption').textContent = s.caption;

  document.querySelectorAll('#scenes .btn').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.scene === s.id)));

  $('force-list').innerHTML = s.forces.map((f) => {
    const role = roleOf(f);
    const cls = role === 'sel' || role === 'partner' ? role : '';
    return `<button class="force-btn ${cls}" data-id="${f.id}"><span class="dot"></span><span>${f.text}<small>${cap(f.type)} · ${fmtN(f.mag)}</small></span></button>`;
  }).join('');

  renderInfo();
}

function renderInfo() {
  const el = $('info');
  if (!state.selected) {
    el.innerHTML = '<p class="note" style="margin:0">Tap any force arrow (or one from the list) to see its third-law partner.</p>';
    return;
  }
  const f = forceById(state.selected), g = partnerOf(f);
  el.innerHTML = `${forceCard(f, '--f2')}
    <p style="margin:8px 0 0; font-weight:700; text-align:center">↕ is paired with</p>
    ${forceCard(g, '--f3')}
    ${checksHtml(compare(f, g))}`;
}

// ---------- Interaction ----------

function choose(id) {
  state.selected = state.selected === id ? null : id;
  render();
}

svg.addEventListener('click', (e) => {
  const g = e.target.closest('.force');
  if (g) choose(g.dataset.id);
});

$('force-list').addEventListener('click', (e) => {
  const b = e.target.closest('.force-btn');
  if (b) choose(b.dataset.id);
});

$('scenes').innerHTML = SCENES.map((s) => `<button class="btn" data-scene="${s.id}" aria-pressed="false">${s.name}</button>`).join('');
$('scenes').addEventListener('click', (e) => {
  const b = e.target.closest('[data-scene]');
  if (!b) return;
  state.scene = SCENES.find((s) => s.id === b.dataset.scene);
  state.selected = null;
  history.replaceState(null, '', '#scene=' + state.scene.id);
  render();
});

window.addEventListener('pk-theme', render);

const fromHash = new URLSearchParams(location.hash.slice(1)).get('scene');
state.scene = SCENES.find((s) => s.id === fromHash) || SCENES[0];
render();
