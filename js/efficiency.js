// Efficiency: work out the efficiency of a device from a Sankey diagram, step by step, and
// practise questions finding the efficiency, useful output, total input or wasted energy.
// efficiency = useful output ÷ total input (energy or power).

PK.header({
  title: 'Efficiency',
  answers: true,
  spec: [
    { code: '4.1.2.1', text: 'Energy transfers in a system: wasted energy is dissipated; ways of reducing unwanted transfers (lubrication, thermal insulation)' },
    { code: '4.1.2.2', text: 'Efficiency = useful output energy transfer ÷ total input energy transfer, and = useful power output ÷ total power input; expressed as a decimal or a percentage' },
    { code: '4.1.2.2', text: 'Describe ways to increase the efficiency of an intended energy transfer', ht: true },
    { code: 'KS3', text: 'Energy changes and transfers; comparing efficiency; wasted energy; Sankey diagrams' },
  ],
});

const $ = (id) => document.getElementById(id);
const font = () => PK.cssVar('--font-body') || 'sans-serif';
const num = (x) => { const v = Number(x.toPrecision(10)); return Math.abs(v) >= 10000 ? PK.big(v) : String(Number(v.toFixed(3))); };
const pct = (e) => `${num(e * 100)}%`;

// ---------- Devices ----------

const DEVICES = [
  { id: 'filament', name: 'filament lamp', short: 'light', power: 60, eff: 0.1, useful: 'light', wasted: 'heating the surroundings',
    improve: 'Swapping to an LED lamp gives the same light for much less power.' },
  { id: 'led', name: 'LED lamp', short: 'light', power: 8, eff: 0.4, useful: 'light', wasted: 'heating the surroundings',
    improve: 'LEDs waste far less energy heating their surroundings than filament lamps.' },
  { id: 'kettle', name: 'kettle', short: 'heating the water', power: 2000, eff: 0.9, useful: 'the thermal energy store of the water', wasted: 'heating the kettle and the air, and sound',
    improve: 'Thermal insulation around the kettle reduces the energy lost to the surroundings. Only boil the water you need.' },
  { id: 'drill', name: 'electric drill', short: 'kinetic energy', power: 600, eff: 0.7, useful: 'the kinetic energy store of the drill bit', wasted: 'heating (friction and resistance) and sound',
    improve: 'Lubricating the moving parts reduces friction, so less energy is wasted heating them.' },
  { id: 'car', name: 'car engine', short: 'kinetic energy', power: 60000, eff: 0.3, useful: 'the kinetic energy store of the car', wasted: 'heating the engine, exhaust gases and surroundings, and sound',
    improve: 'Lubrication, streamlining the car to cut air resistance, and keeping the tyres pumped up all reduce wasted energy.' },
  { id: 'phone', name: 'phone charger', short: 'charging the battery', power: 10, eff: 0.8, useful: 'the chemical energy store of the battery', wasted: 'heating the charger and phone',
    improve: 'A well-designed charger gets less hot, so it wastes less energy.' },
  { id: 'solar', name: 'solar panel', short: 'electricity', power: 1000, eff: 0.2, useful: 'electrical work', wasted: 'heating the panel, and reflected light',
    improve: 'Keeping panels clean and angled towards the Sun helps them capture more of the light.' },
  { id: 'station', name: 'gas power station', short: 'electricity', power: 500e6, eff: 0.5, useful: 'electrical work for the National Grid', wasted: 'heating the surroundings (cooling towers)',
    improve: 'Some power stations use their waste heat to heat nearby homes, making better use of the fuel.' },
];
const TIME = 10;   // seconds, for the energy version
const state = { dev: 2, units: 'energy', count: false };

function deviceValues() {
  const d = DEVICES[state.dev], power = state.units === 'power';
  const total = power ? d.power : d.power * TIME;
  return { d, total, useful: total * d.eff, unit: power ? 'W' : 'J', power };
}

// ---------- Sankey diagram ----------

// Draw a Sankey diagram to scale on squared paper: 10 squares wide = the total input
function drawSankey(cv, { total, useful, unit, usefulName, wastedName, numbers, hideWasted }) {
  const ctx = cv.getContext('2d'), W = 800, H = 340, S = 18;
  const k = cv.width / W;
  ctx.setTransform(k, 0, 0, k, 0, 0);
  ctx.fillStyle = PK.cssVar('--surface'); ctx.fillRect(0, 0, W, H);
  // Squared paper
  ctx.strokeStyle = PK.isDark() ? 'rgba(255,255,255,.08)' : 'rgba(30, 99, 198, .12)'; ctx.lineWidth = 1;
  for (let x = 40; x <= 760; x += S) { ctx.beginPath(); ctx.moveTo(x, 4); ctx.lineTo(x, H - 4); ctx.stroke(); }
  for (let y = 4; y <= H; y += S) { ctx.beginPath(); ctx.moveTo(40, y); ctx.lineTo(760, y); ctx.stroke(); }
  const e = useful / total, Hin = 10 * S, hu = Math.round(e * 10) * S, hw = Hin - hu;
  const x0 = 202, y0 = 40, xs = 382, xEnd = 634;
  // Input band
  ctx.fillStyle = '#90a4ae'; ctx.fillRect(x0, y0, xs - x0, Hin);
  // Useful band, straight on
  ctx.fillStyle = '#43a047';
  if (hu > 0) { ctx.fillRect(xs, y0, xEnd - xs, hu); ctx.beginPath(); ctx.moveTo(xEnd, y0 - 8); ctx.lineTo(xEnd + 30, y0 + hu / 2); ctx.lineTo(xEnd, y0 + hu + 8); ctx.closePath(); ctx.fill(); }
  // Wasted band, turning downwards
  if (hw > 0) {
    const r = 18, cx = xs, cy = y0 + Hin + r;
    ctx.fillStyle = '#e53935'; ctx.beginPath();
    ctx.moveTo(xs, y0 + hu); ctx.arc(cx, cy, hw + r, -Math.PI / 2, 0); ctx.lineTo(cx + hw + r, H - 34);
    ctx.lineTo(cx + r, H - 34); ctx.arc(cx, cy, r, 0, -Math.PI / 2, true); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(cx + r - 8, H - 34); ctx.lineTo(cx + r + hw / 2, H - 6); ctx.lineTo(cx + hw + r + 8, H - 34); ctx.closePath(); ctx.fill();
  }
  const ink = PK.cssVar('--text'), per = total / 10;
  const say = (t, x, y, o = {}) => { ctx.fillStyle = o.col || ink; ctx.font = `${o.w || 700} ${o.s || 13}px ${font()}`; ctx.textAlign = o.a || 'center'; ctx.textBaseline = 'middle'; ctx.fillText(t, x, y); };
  say('Total input', x0 - 12, y0 + Hin / 2 - 10, { a: 'right', w: 800 });
  say(numbers ? `${num(total)} ${unit}` : '? (count the squares)', x0 - 12, y0 + Hin / 2 + 10, { a: 'right' });
  // On two lines if the name would run off the edge
  ctx.font = `800 13px ${font()}`;
  const uName = usefulName ? `Useful: ${usefulName}` : 'Useful', long = xEnd + 40 + ctx.measureText(uName).width > 796, uy = Math.max(long ? 70 : 52, y0 + hu / 2 - 10);
  say(long ? 'Useful:' : uName, xEnd + 40, long ? uy - 18 : uy, { a: 'left', w: 800, col: '#2e7d32' });
  if (long) say(usefulName, xEnd + 40, uy, { a: 'left', w: 800, col: '#2e7d32' });
  say(numbers ? `${num(useful)} ${unit}` : '?', xEnd + 40, uy + 20, { a: 'left' });
  const wx = xs + hw + 48, lines = [''];
  ctx.font = `800 13px ${font()}`;
  for (const word of `Wasted: ${wastedName}`.split(' ')) {
    const more = `${lines[lines.length - 1]} ${word}`.trim();
    if (lines[lines.length - 1] && wx + ctx.measureText(more).width > 792) lines.push(word); else lines[lines.length - 1] = more;
  }
  lines.forEach((l, i) => say(l, wx, H - 52 - (lines.length - 1 - i) * 18, { a: 'left', w: 800, col: '#c62828' }));
  say(numbers && !hideWasted ? `${num(total - useful)} ${unit}` : hideWasted && numbers ? PK.ansText(`${num(total - useful)} ${unit}`) : '?', wx, H - 32, { a: 'left' });
  // Scale
  ctx.fillStyle = PK.cssVar('--surface'); ctx.fillRect(44, H - 34, 148, 26);
  ctx.strokeStyle = ink; ctx.lineWidth = 1.5; ctx.strokeRect(50, H - 28, S, S);
  say(`= ${num(per)} ${unit}`, 50 + S + 8, H - 28 + S / 2, { a: 'left', s: 13 });
}

// ---------- Work it out for a device ----------

const an = (w) => (/^(LED|[aeiou])/i.test(w) ? 'an' : 'a');
const v = (label, val) => `<span class="v">${label} = ${val}</span>`;
function renderDevice() {
  const { d, total, useful, unit, power } = deviceValues();
  document.querySelectorAll('#devices .btn').forEach((b, i) => b.setAttribute('aria-pressed', String(i === state.dev)));
  if (state.count) $('d-question').innerHTML = `The Sankey diagram shows the ${power ? 'power' : `energy transferred in ${TIME} seconds`} for ${an(d.name)} ${d.name}. Use the scale to find the total input and the useful output, then calculate the efficiency.`;
  else if (power) $('d-question').innerHTML = `${an(d.name) === 'an' ? 'An' : 'A'} ${d.name} has a total power input of <b>${num(total)} W</b>. Its useful power output is <b>${num(useful)} W</b>, transferred to ${d.useful}. Calculate its efficiency.`;
  else $('d-question').innerHTML = `In ${TIME} seconds, ${an(d.name)} ${d.name} is supplied with <b>${num(total)} J</b> of energy. <b>${num(useful)} J</b> is usefully transferred to ${d.useful}. Calculate its efficiency.`;
  const eq = power ? 'efficiency = useful power output ÷ total power input' : 'efficiency = useful output energy transfer ÷ total input energy transfer';
  const tv = state.count ? PK.ans(`${num(total)} ${unit}`) : `${num(total)} ${unit}`;
  const uv = state.count ? PK.ans(`${num(useful)} ${unit}`) : `${num(useful)} ${unit}`;
  $('d-steps').innerHTML = `
    <div>${v(power ? 'total power input' : 'total input', tv)}${v(power ? 'useful power output' : 'useful output', uv)}${v('efficiency', '?')}</div>
    <div>${eq}</div>
    <div>efficiency = ${PK.ans(`${num(useful)} ÷ ${num(total)}`)}</div>
    <div class="ans">efficiency = ${PK.ans(`${num(d.eff)} (or ${pct(d.eff)})`)}</div>`;
  $('d-answer').value = ''; $('d-feedback').textContent = ''; $('d-feedback').className = 'feedback';
  $('improve').innerHTML = `<b>Wasted:</b> ${d.wasted}. <b>Improving it:</b> ${d.improve}`;
  drawDevice();
}
function drawDevice() {
  const { d, total, useful, unit } = deviceValues();
  drawSankey($('sankey'), { total, useful, unit, usefulName: d.short, wastedName: d.wasted.split(/,| and (?![^(]*\))/)[0], numbers: !state.count, hideWasted: true });
}

// Mark an efficiency answer, spotting the usual mistakes
function parseEff(s) {
  const t = String(s).trim().replace(/,/g, '');
  if (!t) return null;
  const isPct = t.endsWith('%'), v = parseFloat(t);
  return Number.isFinite(v) ? { v, isPct } : null;
}
const close = (a, b) => Math.abs(a - b) <= Math.max(0.005, Math.abs(b) * 0.01);
function markEff(input, e) {
  const p = parseEff(input);
  if (!p) return ['bad', 'Type your answer as a decimal (like 0.25) or a percentage (like 25%).'];
  const asDec = p.isPct ? p.v / 100 : p.v;
  if (close(asDec, e)) return ['ok', `Correct! Efficiency = ${num(e)}, which is ${pct(e)}.`];
  if (!p.isPct && close(p.v, e * 100)) return ['ok', `Correct, ${pct(e)}. Remember to write the % sign: as a decimal it is ${num(e)}.`];
  if (close(asDec, 1 / e) || close(p.v, 100 / e)) return ['bad', 'That’s more than 1, so it can’t be right: you’ve divided the wrong way round. Do useful ÷ total.'];
  if (close(asDec, 1 - e) || close(p.v, (1 - e) * 100)) return ['bad', 'That’s the fraction that is wasted. Use the useful output, not the wasted energy.'];
  if (asDec > 1) return ['bad', 'Efficiency can’t be more than 1 (100%). Check which number goes on top: useful ÷ total.'];
  return ['bad', 'Not quite. Divide the useful output by the total input.'];
}
function checkDevice() {
  const [k, msg] = markEff($('d-answer').value, DEVICES[state.dev].eff);
  $('d-feedback').textContent = msg; $('d-feedback').className = `feedback ${k}`;
}

// ---------- Practice questions ----------
// Efficiency, useful output and total input come from Calculation practice (eff-e and eff-p). These
// two are made here: reading a Sankey diagram, and finding the energy or power wasted.

const CONTEXTS = ['An electric motor', 'A light bulb', 'A loudspeaker', 'A hair dryer', 'An electric heater', 'A television', 'A wind turbine', 'A food mixer', 'A washing machine motor'];
const TOTALS = [200, 400, 500, 800, 1000, 1200, 1500, 2000, 2500, 4000, 5000, 12000, 60000];
const EFFS = [0.1, 0.2, 0.25, 0.3, 0.4, 0.45, 0.5, 0.6, 0.65, 0.7, 0.75, 0.8, 0.85, 0.9, 0.95];
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const which = (a) => Math.floor(Math.random() * a.length);

function makeParams() {
  const k = pick(['sankey', 'wasted']);
  return { k, c: which(CONTEXTS), t: pick(TOTALS), ...(k === 'sankey' ? { n: 1 + which(Array(9)) } : { e: pick(EFFS), w: Math.random() < 0.4 ? 1 : 0 }) };
}
const validParams = (o) => Boolean(o) && Boolean(CONTEXTS[o.c]) && TOTALS.includes(o.t)
  && ((o.k === 'sankey' && Number.isInteger(o.n) && o.n >= 1 && o.n <= 9) || (o.k === 'wasted' && EFFS.includes(o.e)));
function buildQ(p) {
  const base = { id: `gen-eff-${Object.values(p).join('-')}`, lv: 'both', topic: 'energy', tool: 'Efficiency', pg: 'efficiency', gen: true, p, type: 'num' };
  const who = CONTEXTS[p.c], eff = p.k === 'sankey' ? p.n / 10 : p.e, useful = p.t * eff;
  if (p.k === 'sankey') {
    const sq = p.t / 10;
    return { ...base, img: `sankey-${p.n}`, pct: true, num: eff, numText: `${num(eff)} (or ${pct(eff)})`,
      q: `The Sankey diagram shows the energy transferred by ${who.toLowerCase()}. The height of each square stands for ${num(sq)} J. Calculate its efficiency.`,
      exp: `Total input = 10 squares × ${num(sq)} J = ${num(p.t)} J. Useful output = ${p.n} square${p.n === 1 ? '' : 's'} × ${num(sq)} J = ${num(useful)} J. Efficiency = useful output ÷ total input = ${num(useful)} ÷ ${num(p.t)} = ${num(eff)} (or ${pct(eff)}).` };
  }
  const U = p.w ? 'W' : 'J', what = p.w ? 'power' : 'energy', wasted = p.t - useful;
  return { ...base, unit: U, num: Number(wasted.toPrecision(10)), numText: num(wasted),
    q: `${who} has ${p.w ? 'a total power input' : 'a total input energy'} of ${num(p.t)} ${U} and an efficiency of ${pct(eff)}. How much ${what} is wasted?`,
    exp: `Useful output = efficiency × total input = ${num(eff)} × ${num(p.t)} = ${num(useful)} ${U}. Wasted = total input − useful output = ${num(p.t)} − ${num(useful)} = ${num(wasted)} ${U}.` };
}
PK.practiceGen = { make: () => buildQ(makeParams()), encode: (q) => q.p, decode: (o) => (validParams(o) ? buildQ(o) : null), share: 0.35 };

// ---------- Controls ----------

function sizeCanvas(cv) { const dpr = window.devicePixelRatio || 1; cv.width = Math.round(cv.clientWidth * dpr); cv.height = Math.round(cv.clientWidth * (340 / 800) * dpr); }
const renderButtons = () => { $('devices').innerHTML = DEVICES.map((d, i) => `<button class="btn" data-i="${i}" aria-pressed="${i === state.dev}">${FIG.deviceSvg(d.id, 26)} ${d.name.charAt(0).toUpperCase()}${d.name.slice(1)}</button>`).join(''); };
renderButtons();
$('devices').addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) { state.dev = Number(b.dataset.i); renderDevice(); } });
document.querySelectorAll('#units .chip').forEach((b) => b.addEventListener('click', () => {
  state.units = b.dataset.u;
  document.querySelectorAll('#units .chip').forEach((c) => c.setAttribute('aria-pressed', String(c === b)));
  renderDevice();
}));
$('count').addEventListener('change', (e) => { state.count = e.target.checked; renderDevice(); });
$('d-check').addEventListener('click', checkDevice);
$('d-answer').addEventListener('keydown', (e) => { if (e.key === 'Enter') checkDevice(); });

const redraw = () => { if (!$('sankey').clientWidth) return; sizeCanvas($('sankey')); drawDevice(); };
window.addEventListener('resize', redraw);
window.addEventListener('pk-theme', () => { renderButtons(); redraw(); });
window.addEventListener('pk-answers', renderDevice);

sizeCanvas($('sankey'));
renderDevice();
