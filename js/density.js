// Density practical: measure mass on a balance and volume by a ruler (regular block),
// a eureka can (irregular object) or a measuring cylinder (liquid). ρ = m ÷ V.

PK.header({
  title: 'Density',
  answers: true,
  spec: [
    { code: '4.3.1.1', text: 'Density of materials: ρ = m ÷ V; the particle model explains differences in density' },
    { code: '4.3.1.1', text: 'Required practical: use appropriate apparatus to make and record measurements to determine the densities of regular and irregular solid objects and liquids' },
    { code: 'KS3', text: 'Density, using the particle model' },
  ],
});

const $ = (id) => document.getElementById(id);
const SOLIDS = { aluminium: ['Aluminium', 2.7, '#c3c9d2'], steel: ['Steel', 7.8, '#8a929f'], brass: ['Brass', 8.5, '#d4b04c'], wood: ['Pine wood', 0.5, '#d2a670'], perspex: ['Perspex', 1.18, 'rgba(180, 220, 255, .8)'] };
const OBJECTS = { stone: ['Stone', 2.6, '#8d8172', 32], key: ['Brass key', 8.5, '#d4b04c', 2.4], plasticine: ['Plasticine lump', 1.6, '#e57373', 18], bolt: ['Steel bolt', 7.8, '#8a929f', 6.5] };
const LIQUIDS = { water: ['Water', 1.0, 'rgba(120, 180, 255, .7)'], salt: ['Salt water', 1.03, 'rgba(140, 190, 240, .7)'], oil: ['Cooking oil', 0.92, 'rgba(240, 200, 80, .8)'], ethanol: ['Ethanol', 0.79, 'rgba(220, 230, 255, .7)'], glycerol: ['Glycerol', 1.26, 'rgba(230, 240, 200, .8)'] };

const state = {
  mode: 'regular', solid: 'aluminium', dims: [4, 3, 2.5],
  object: 'stone', dropped: false, flow: 0,
  liquid: 'water', poured: 50, tared: true,
  rows: [], t: 0,
};

const CYL_MASS = 82.4;   // empty measuring cylinder, g

// Tap or drag the object to lower it into the eureka can, and again to take it out
function toggleObject() { const b = $(state.dropped ? 'out' : 'drop'); if (b) b.click(); }

function measurement() {
  if (state.mode === 'regular') {
    const [l, w, h] = state.dims, V = l * w * h, m = V * SOLIDS[state.solid][1];
    return { what: `${SOLIDS[state.solid][0]} block`, m, V, how: `${l} × ${w} × ${h} cm` };
  }
  if (state.mode === 'irregular') {
    const o = OBJECTS[state.object], V = o[3];
    return { what: o[0], m: V * o[1], V, how: 'eureka can' };
  }
  const L = LIQUIDS[state.liquid], m = state.poured * L[1];
  return { what: L[0], m, V: state.poured, how: 'measuring cylinder' };
}

// ---------- Drawing ----------

const cv = $('lab'), ctx = cv.getContext('2d');
const W = 800, H = 380;
function sizeCanvas() { const dpr = window.devicePixelRatio || 1; cv.width = Math.round(cv.clientWidth * dpr); cv.height = Math.round(cv.clientWidth * (H / W) * dpr); }

const BENCH = 338;   // the height of the top of the bench. The pan of a balance on it is at 288
const balance = (x, reading) => FIG.balance(ctx, x, BENCH, 200, `${reading.toFixed(1)} g`, 1.4);
const blob = (o, x, y) => { const rx = 18 + o[3] * 0.4, ry = 12 + o[3] * 0.3; ctx.save(); ctx.translate(x, y); ctx.rotate(0.3); FIG.paint(ctx, [FIG.fill(FIG.oval(0, 0, rx, ry), o[2]), FIG.fill(FIG.oval(-rx * 0.25, -ry * 0.3, rx * 0.5, ry * 0.35), 'rgba(255, 255, 255, .25)')]); ctx.restore(); };

// A measuring cylinder standing on y, with a scale up to most cm³
function cylinder(x, y, h, vol, most, colour, c) {
  const w = 54, foot = y - 6, top = foot - h, level = (v) => foot - (v / most) * (h - 10), glass = FIG.made().glass;
  if (vol > 0) { ctx.fillStyle = colour; ctx.fillRect(x - w / 2, level(vol), w, foot - level(vol)); }
  FIG.paint(ctx, [FIG.stroke(`M${x - w / 2 - 5} ${top}L${x - w / 2} ${top + 5}V${foot}H${x + w / 2}V${top}`, glass, 3), FIG.fill(FIG.box(x - w / 2 - 12, foot, w + 24, 6, 3), glass)]);
  ctx.strokeStyle = c.text; ctx.lineWidth = 1; ctx.fillStyle = c.text; ctx.font = `600 13px ${c.font}`; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
  for (let v = 0; v <= most; v += most / 20) {
    const major = Math.round(v) % (most / 4) === 0, yy = level(v);
    ctx.beginPath(); ctx.moveTo(x + w / 2, yy); ctx.lineTo(x + w / 2 - (major ? 14 : 7), yy); ctx.stroke();
    if (major) ctx.fillText(Math.round(v), x + w / 2 - 16, yy);
  }
}

function draw() {
  const k = cv.width / W;
  ctx.setTransform(k, 0, 0, k, 0, 0);
  const c = { surface: PK.cssVar('--surface'), text: PK.cssVar('--text'), muted: PK.cssVar('--muted'), font: PK.cssVar('--font-body') || 'sans-serif' };
  FIG.room(ctx, W, H, BENCH);
  const m = measurement(), water = FIG.made().water;

  if (state.mode === 'regular') {
    const [l, w, h] = state.dims, s = 34, bx = 260, by = balance(260, m.m);
    const col = SOLIDS[state.solid][2];
    // Block in simple 3D
    ctx.fillStyle = col; ctx.strokeStyle = c.text; ctx.lineWidth = 2;
    ctx.fillRect(bx - (l * s) / 2, by - h * s, l * s, h * s); ctx.strokeRect(bx - (l * s) / 2, by - h * s, l * s, h * s);
    ctx.globalAlpha = 0.7;
    ctx.beginPath(); ctx.moveTo(bx - (l * s) / 2, by - h * s); ctx.lineTo(bx - (l * s) / 2 + w * 14, by - h * s - w * 10); ctx.lineTo(bx + (l * s) / 2 + w * 14, by - h * s - w * 10); ctx.lineTo(bx + (l * s) / 2, by - h * s); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(bx + (l * s) / 2, by - h * s); ctx.lineTo(bx + (l * s) / 2 + w * 14, by - h * s - w * 10); ctx.lineTo(bx + (l * s) / 2 + w * 14, by - w * 10); ctx.lineTo(bx + (l * s) / 2, by); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.globalAlpha = 1;
    // Measurement labels
    ctx.fillStyle = c.text; ctx.font = `700 14px ${c.font}`; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText(`length ${l} cm`, bx, by - h * s - w * 10 - 30);
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(`width ${w} cm`, bx + (l * s) / 2 + w * 14 + 8, by - h * s - w * 5);
    ctx.textAlign = 'right'; ctx.fillText(`height ${h} cm`, bx - (l * s) / 2 - 10, by - (h * s) / 2);
    ctx.fillStyle = c.muted; ctx.font = `600 13px ${c.font}`; ctx.textAlign = 'left';
    ctx.fillText('Measured with a ruler (to the nearest mm).', 470, 120);
    ctx.fillText('Volume = length × width × height', 470, 145);
  } else if (state.mode === 'irregular') {
    const o = OBJECTS[state.object];
    // Eureka can on a block, with its spout over the measuring cylinder
    const ex = 230, ey = 104, sx = ex + 150, metal = FIG.made().metal, tall = 150;
    state.flow = state.dropped ? Math.min(1, state.flow + 0.02) : 0;
    const caught = o[3] * state.flow, foot = BENCH - 6;
    FIG.paint(ctx, [FIG.fill(FIG.box(ex - 88, ey + 180, 176, BENCH - ey - 180, 3), FIG.made().wood)]);
    ctx.fillStyle = water; ctx.fillRect(ex - 70, ey + 40, 140, 140); FIG.paint(ctx, [FIG.fill(FIG.poly([ex + 70, ey + 40], [ex + 136, ey + 62], [ex + 136, ey + 70], [ex + 70, ey + 48]), water)]);
    if (state.dropped && state.flow < 1) { ctx.fillStyle = water; ctx.fillRect(ex + 136, ey + 64, 5, foot - (caught / 50) * (tall - 10) - ey - 64); }
    blob(o, ex - 10, state.dropped ? ey + 158 : ey - 40);
    FIG.paint(ctx, [FIG.stroke(FIG.line([ex + 70, ey + 48], [ex + 70, ey + 180], [ex - 70, ey + 180], [ex - 70, ey]), metal, 4), FIG.stroke(FIG.line([ex + 70, ey], [ex + 70, ey + 38], [ex + 136, ey + 60]), metal, 4), FIG.stroke(FIG.line([ex + 70, ey + 50], [ex + 136, ey + 72]), metal, 4)]);
    cylinder(sx, BENCH, tall, caught, 50, water, c);
    ctx.fillStyle = c.text; ctx.font = `700 13px ${c.font}`; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText('eureka can', ex, BENCH + 14);
    ctx.fillText('measuring cylinder (cm³)', sx, BENCH + 14);
    blob(o, 620, balance(620, m.m) - 10 - o[3] * 0.3);
    ctx.fillStyle = c.text; ctx.font = `700 13px ${c.font}`; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText(`mass of the ${o[0].toLowerCase()}`, 620, BENCH + 14);
  } else {
    const L = LIQUIDS[state.liquid];
    const pan = balance(400, (state.tared ? 0 : CYL_MASS) + m.m);
    cylinder(400, pan, 220, state.poured, 100, state.liquid === 'water' ? water : L[2], c);
    ctx.fillStyle = c.muted; ctx.font = `600 13px ${c.font}`; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    const note = state.tared ? ['Balance zeroed with the empty', 'cylinder on it, so it shows', 'the mass of liquid only.'] : ['Balance not zeroed: the reading', `includes the cylinder (${CYL_MASS} g).`, 'Subtract it, or press Zero.'];
    [...note, '', 'Read the volume at the', 'bottom of the meniscus.'].forEach((l, i) => ctx.fillText(l, 520, 104 + i * 19));
  }
}

// ---------- Panel ----------

function renderControls() {
  const el = $('controls'), bar = $('bar');
  if (state.mode === 'regular') {
    $('intro').textContent = 'Measure the block with a ruler to work out its volume (length × width × height), and find its mass on a balance.';
    el.innerHTML = `<h2>Block</h2><div class="field"><label for="solid">Material</label><select class="select" id="solid">${Object.entries(SOLIDS).map(([id, s]) => `<option value="${id}">${s[0]}</option>`).join('')}</select></div>`;
    $('solid').value = state.solid;
    $('solid').addEventListener('change', (e) => { state.solid = e.target.value; });
    bar.innerHTML = '<button class="btn" id="newblock">🎲 A different-sized block</button>';
    $('newblock').addEventListener('click', () => { const r = () => (2 + Math.round(Math.random() * 8) / 2); state.dims = [r() + 1, r(), r() - 0.5]; });
  } else if (state.mode === 'irregular') {
    $('intro').textContent = 'Tap or drag the object to lower it into the full eureka can. The volume of water it pushes out equals the object’s volume.';
    el.innerHTML = `<h2>Object</h2><div class="field"><label for="obj">Object</label><select class="select" id="obj">${Object.entries(OBJECTS).map(([id, o]) => `<option value="${id}">${o[0]}</option>`).join('')}</select></div>`;
    $('obj').value = state.object;
    $('obj').addEventListener('change', (e) => { state.object = e.target.value; state.dropped = false; });
    bar.innerHTML = '<button class="btn primary" id="drop">⬇ Lower it into the eureka can</button><button class="btn" id="out">↺ Take it out and refill</button>';
    $('drop').addEventListener('click', () => { state.dropped = true; });
    $('out').addEventListener('click', () => { state.dropped = false; });
  } else {
    $('intro').textContent = 'Put an empty measuring cylinder on the balance and zero it. Pour in some liquid, then read the volume and the mass.';
    el.innerHTML = `<h2>Liquid</h2><div class="field"><label for="liq">Liquid</label><select class="select" id="liq">${Object.entries(LIQUIDS).map(([id, l]) => `<option value="${id}">${l[0]}</option>`).join('')}</select></div>
      <div class="num-row"><label for="vol">Volume poured</label><div class="stepper" data-num><button data-step="-1" aria-label="Less: volume poured">−</button><input type="number" id="vol" min="10" max="100" step="any" data-inc="5" value="${state.poured}" inputmode="decimal"><span class="unit">cm³</span><button data-step="1" aria-label="More: volume poured">+</button></div></div>`;
    $('liq').value = state.liquid;
    $('liq').addEventListener('change', (e) => { state.liquid = e.target.value; });
    $('vol').addEventListener('input', () => { state.poured = PK.num('vol'); });
    bar.innerHTML = `<button class="btn" id="tare">${state.tared ? 'Un-zero the balance' : '⓪ Zero (tare) the balance'}</button>`;
    $('tare').addEventListener('click', () => { state.tared = !state.tared; renderControls(); });
  }
}

function renderTable() {
  $('table').innerHTML = state.rows.length ? `<table class="results"><thead><tr><th>Object</th><th>Mass (g)</th><th>Volume (cm³)</th><th>Density (g/cm³)</th><th>Density (kg/m³)</th></tr></thead>
    <tbody>${state.rows.map((r) => `<tr><td>${r.what}</td><td class="n">${r.m.toFixed(1)}</td><td class="n">${r.how.includes('×') ? PK.ans(parseFloat(r.V.toFixed(1))) : parseFloat(r.V.toFixed(1))}</td>
      <td class="n">${PK.ans((r.m / r.V).toFixed(2))}</td><td class="n">${PK.ans(Math.round((r.m / r.V) * 1000))}</td></tr>`).join('')}</tbody></table>` : '<p class="note">No readings yet. Take the measurements, then press Record.</p>';
}

document.querySelectorAll('#modes .chip').forEach((b) => b.addEventListener('click', () => {
  state.mode = b.dataset.m;
  document.querySelectorAll('#modes .chip').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  renderControls();
}));
$('record').addEventListener('click', () => {
  if (state.mode === 'irregular' && !state.dropped) { PK.toast('Lower the object into the eureka can first'); return; }
  state.rows.push(measurement());
  renderTable();
});
$('clear').addEventListener('click', () => { state.rows = []; renderTable(); });

function frame() { draw(); requestAnimationFrame(frame); }
window.addEventListener('resize', sizeCanvas);
sizeCanvas();
renderControls();
renderTable();
requestAnimationFrame(frame);

PK.dragOn(cv, W, H, {
  hit: (p) => (state.mode === 'irregular' && Math.hypot(p.x - 220, p.y - (state.dropped ? 262 : 64)) < 50 ? 'object' : null),
  end: toggleObject,
  tap: toggleObject,
});

// Share: the block's size, whether the balance is zeroed, and the results so far
PK.shareState = {
  get: () => ({ d: state.dims, t: state.tared ? 1 : 0, r: state.rows }),
  set: (o) => { if (Array.isArray(o.d)) state.dims = o.d; state.tared = Boolean(o.t); if (Array.isArray(o.r)) state.rows = o.r; renderControls(); renderTable(); },
};
