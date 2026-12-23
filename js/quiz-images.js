// Pictures used in quiz questions: SVG strings, or functions that return a canvas (circuits). Keys are used as [img: key] in scripts/quiz-raw.
// Drawn in currentColor so they work in every theme. Circuits are drawn supply-side up.
(() => {
  const S = (vb, w, label, body) => `<svg viewBox="${vb}" width="${w}" role="img" aria-label="${label}" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
  const axes = '<path d="M20 90H180M100 10V170" stroke-width="2"/><text x="186" y="94" font-size="14" fill="currentColor" stroke="none">V</text><text x="106" y="20" font-size="14" fill="currentColor" stroke="none">I</text>';
  const ball = (cx, cy, r = 12) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#e57373" stroke="#8e2b2b" stroke-width="1.5"/>`;

  // Sankey diagrams on squared paper, 10 squares of input: sankey-1 has 1 square of useful output, up to sankey-9
  const sankey = (n) => {
    const s = 14, x0 = 104, y0 = 14, xs = 216, x1 = 372, hu = n * s, hw = (10 - n) * s, yb = 200, cy = y0 + 10 * s + 12, r = 12;
    const lines = [...Array(32)].map((_, i) => `M${6 + i * s} 0V224`).concat([...Array(16)].map((_, i) => `M6 ${i * s}H440`)).join('');
    const t = (x, y, a, col, words) => `<text x="${x}" y="${y}" text-anchor="${a}" font-size="13" font-weight="700" fill="${col}" stroke="none">${words}</text>`;
    return S('0 0 446 226', 446, 'A Sankey diagram on squared paper, with arrows for the total input, the useful output and the wasted energy',
      `<path d="${lines}" stroke-width=".7" opacity=".3"/>
      <g stroke="none"><rect x="${x0}" y="${y0}" width="${xs - x0}" height="${10 * s}" fill="#90a4ae"/>
      <path d="M${xs} ${y0}H${x1}V${y0 - 7}L${x1 + 22} ${y0 + hu / 2}L${x1} ${y0 + hu + 7}V${y0 + hu}H${xs}Z" fill="#43a047"/>
      <path d="M${xs} ${y0 + hu}A${hw + r} ${hw + r} 0 0 1 ${xs + hw + r} ${cy}V${yb}h7L${xs + r + hw / 2} ${yb + 22}L${xs + r - 7} ${yb}h7V${cy}A${r} ${r} 0 0 0 ${xs} ${cy - r}Z" fill="#e53935"/></g>
      ${t(x0 - 8, y0 + 5 * s - 4, 'end', 'currentColor', 'Total')}${t(x0 - 8, y0 + 5 * s + 12, 'end', 'currentColor', 'input')}
      ${t(x1 + 28, y0 + hu / 2 + 4, 'start', 'currentColor', 'Useful')}${t(xs + r + hw + 16, yb + 4, 'start', 'currentColor', 'Wasted')}`);
  };

  // Graphs on squared paper. a = { x: [from, to, number every, line every], y: the same, xl and yl: axis labels,
  // w and h: size, no: true for no numbers }. draw(X, Y) turns values into places on the picture.
  const RED = '#e53935', BLUE = '#1e88e5';
  const words = (x, y, t, o = {}) => `<text x="${x}" y="${y}" text-anchor="${o.a || 'middle'}" font-size="${o.s || 13}" font-weight="${o.b || 400}" fill="${o.c || 'currentColor'}" stroke="none"${o.t ? ` transform="${o.t}"` : ''}>${t}</text>`;
  const plot = (pts, X, Y, col = RED) => `<path d="M${pts.map(([x, y]) => `${X(x).toFixed(1)} ${Y(y).toFixed(1)}`).join('L')}" stroke="${col}" stroke-width="3"/>`;
  const curve = (f, a, b, X, Y, col) => plot([...Array(61)].map((_, i) => { const x = a + (b - a) * i / 60; return [x, f(x)]; }), X, Y, col);
  function graphBody(a, draw, ox = 0) {
    const w = a.w || 430, h = a.h || 280, l = ox + (a.no ? 34 : 62), r = ox + w - 16, t = 14, b = h - (a.no ? 34 : 48);
    const [x0, x1, xn, xg] = a.x, [y0, y1, yn, yg] = a.y;
    const X = (v) => l + (v - x0) / (x1 - x0) * (r - l), Y = (v) => b - (v - y0) / (y1 - y0) * (b - t);
    const steps = (from, to, by) => [...Array(Math.round((to - from) / by) + 1)].map((_, i) => Number((from + i * by).toFixed(6)));
    const axisY = y0 < 0 ? Y(0) : b, num = (v) => String(v).replace('-', '−');
    const grid = xg ? `<path d="${steps(x0, x1, xg).map((v) => `M${X(v).toFixed(1)} ${t}V${b}`).join('')}${steps(y0, y1, yg).map((v) => `M${l} ${Y(v).toFixed(1)}H${r}`).join('')}" stroke-width=".8" opacity=".32"/>` : '';
    const nums = a.no ? '' : (xn ? steps(x0, x1, xn).map((v) => words(X(v).toFixed(1), b + 18, num(v))).join('') : '') + (yn ? steps(y0, y1, yn).map((v) => words(l - 8, (Y(v) + 4.5).toFixed(1), num(v), { a: 'end' })).join('') : '');
    return `${grid}<path d="M${l} ${t}V${b}M${l} ${axisY}H${r}" stroke-width="2"/>${nums}${draw(X, Y)}`
      + words((l + r) / 2, h - 8, a.xl, { b: 700 }) + words(ox + 14, (t + b) / 2, a.yl, { b: 700, t: `rotate(-90 ${ox + 14} ${(t + b) / 2})` });
  }
  const graph = (label, a, draw) => S(`0 0 ${a.w || 430} ${a.h || 280}`, a.w || 430, label, graphBody(a, draw));
  const arrow = (x1, y1, x2, y2, col = 'currentColor', w = 3) => {
    const t = Math.atan2(y2 - y1, x2 - x1), q = (d) => `${(x2 - 11 * Math.cos(t + d)).toFixed(1)} ${(y2 - 11 * Math.sin(t + d)).toFixed(1)}`;
    return `<path d="M${x1} ${y1}L${x2} ${y2}M${q(0.45)}L${x2} ${y2}L${q(-0.45)}" stroke="${col}" stroke-width="${w}"/>`;
  };

  window.QUIZ_IMAGES = {
  ...Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => [`sankey-${n}`, sankey(n)])),
  // Circuit symbols come from js/circuit-symbols.js, the same drawing code as the circuit builder
  ...(window.CircuitSymbols ? (() => {
    const C = window.CircuitSymbols;
    const pics = {
      resistor: C.component('resistor', 'Circuit symbol for a fixed resistor'),
      'variable-resistor': C.component('varres', 'Circuit symbol for a variable resistor'),
      cell: C.component('cell', 'Circuit symbol for a cell'),
      battery: C.component('battery', 'Circuit symbol for a battery'),
      lamp: C.component('lamp', 'Circuit symbol for a lamp: a circle with a cross in it'),
      switch: C.component('switch', 'Circuit symbol for an open switch'),
      ammeter: C.component('ammeter', 'Circuit symbol for an ammeter: a circle with A in it', 'A'),
      voltmeter: C.component('voltmeter', 'Circuit symbol for a voltmeter: a circle with V in it', 'V'),
    };
    // Three circuits side by side, each with a voltmeter across a lamp
    pics.voltmeters3 = () => C.canvas(450, 150, 'Three circuits. Circuit 1: one cell and one lamp, with voltmeter V1 across the lamp. Circuit 2: two cells and one lamp, with V2 across the lamp. Circuit 3: three cells and two lamps in series, with V3 across one lamp.', (g, col) => {
      const one = (ox, n, lamps, k) => {
        const top = 22, bot = 80, l = ox + 10, r = ox + 140, cw = 30, x0 = ox + 75 - (n * cw) / 2;
        C.place(g, 'wire', l, top, x0, top, col);
        for (let i = 0; i < n; i++) C.place(g, 'cell', x0 + i * cw, top, x0 + (i + 1) * cw, top, col);
        C.place(g, 'wire', x0 + n * cw, top, r, top, col);
        C.place(g, 'wire', l, top, l, bot, col); C.place(g, 'wire', r, top, r, bot, col);
        const spans = lamps === 1 ? [[ox + 50, ox + 100]] : [[ox + 22, ox + 66], [ox + 84, ox + 128]];
        let x = l;
        spans.forEach(([a1, b1]) => { C.place(g, 'wire', x, bot, a1, bot, col); C.place(g, 'lamp', a1, bot, b1, bot, col); x = b1; });
        C.place(g, 'wire', x, bot, r, bot, col);
        const [va, vb] = spans[0], vy = 118;
        C.place(g, 'wire', va, bot, va, vy, col, 2); C.place(g, 'wire', vb, bot, vb, vy, col, 2);
        C.place(g, 'voltmeter', va, vy, vb, vy, col, 2);
        C.text(g, 'V' + k, (va + vb) / 2, vy + 1, col, 11);
        C.text(g, 'Circuit ' + k, ox + 75, 144, col, 12, 400);
      };
      one(0, 1, 1, 1); one(150, 2, 1, 2); one(300, 3, 2, 3);
    });
    // Two resistors in series, then two in parallel. The supply is at the top.
    pics['circuit-series2'] = () => C.canvas(340, 190, 'A 6.0 volt battery connected in series with a 4 ohm resistor and an 8 ohm resistor', (g, col) => {
      const l = 30, r = 310, top = 44, bot = 128;
      C.place(g, 'wire', l, top, 120, top, col); C.place(g, 'battery', 120, top, 220, top, col); C.place(g, 'wire', 220, top, r, top, col);
      C.place(g, 'wire', l, top, l, bot, col); C.place(g, 'wire', r, top, r, bot, col);
      C.place(g, 'resistor', l, bot, 170, bot, col); C.place(g, 'resistor', 170, bot, r, bot, col);
      C.text(g, '6.0 V', 170, 14, col, 15); C.text(g, '4 Ω', 100, 162, col, 15); C.text(g, '8 Ω', 240, 162, col, 15);
    });
    pics['circuit-parallel2'] = () => C.canvas(340, 230, 'A 12 volt battery with a 6 ohm resistor and a 12 ohm resistor connected in parallel with each other', (g, col) => {
      const l = 40, r = 300, top = 44, m = 112, bot = 180;
      C.place(g, 'wire', l, top, 120, top, col); C.place(g, 'battery', 120, top, 220, top, col); C.place(g, 'wire', 220, top, r, top, col);
      for (const x of [l, r]) { C.place(g, 'wire', x, top, x, m, col); C.place(g, 'wire', x, m, x, bot, col); g.fillStyle = col; g.beginPath(); g.arc(x, m, 4.5, 0, Math.PI * 2); g.fill(); }
      C.place(g, 'resistor', l, m, r, m, col); C.place(g, 'resistor', l, bot, r, bot, col);
      C.text(g, '12 V', 170, 14, col, 15); C.text(g, '6 Ω', 170, 142, col, 15); C.text(g, '12 Ω', 170, 210, col, 15);
    });
    return pics;
  })() : {}),
  'iv-ohmic': S('0 0 200 180', 200, 'I–V graph: a straight line through the origin', `${axes}<path d="M35 155L165 25" stroke="#d32f2f"/>`),
  'iv-diode': S('0 0 200 180', 200, 'I–V graph: zero current for negative p.d., then current rises steeply after a small positive p.d.', `${axes}<path d="M20 91C80 91 105 91 118 80S135 40 140 12" stroke="#d32f2f"/>`),
  'iv-filament': S('0 0 200 180', 200, 'I–V graph: an S-shaped curve through the origin that flattens at high positive and negative p.d.', `${axes}<path d="M22 160C60 150 85 130 100 90S140 30 178 20" stroke="#d32f2f"/>`),
  'wave-labels': S('0 -14 320 154', 320, 'A transverse wave with labels. A points to a peak, B points to a trough, C is the height from the middle line to a peak, D is the distance from one peak to the next.', '<path d="M10 70H310" stroke-width="1" stroke-dasharray="4 4"/><path d="M10 70C35 10 60 10 85 70S135 130 160 70S210 10 235 70S285 130 310 70"/>'
    + '<path d="M27 14L42 23" stroke-width="1.5"/><text x="14" y="17" font-size="14" fill="currentColor" stroke="none">A</text>'
    + '<path d="M135 118L150 128" stroke-width="1.5"/><text x="154" y="134" font-size="14" fill="currentColor" stroke="none">B</text>'
    + '<path d="M197 70V24M193 30l4-6 4 6M193 64l4 6 4-6" stroke-width="1.5"/><text x="203" y="52" font-size="14" fill="currentColor" stroke="none">C</text>'
    + '<path d="M47 5H197M53 1l-6 4 6 4M191 1l6 4-6 4" stroke-width="1.5"/><path d="M47 5V25M197 5V25" stroke-width="1" stroke-dasharray="3 3"/><text x="117" y="0" font-size="14" fill="currentColor" stroke="none">D</text>'),
  longitudinal: S('0 0 320 90', 320, 'A slinky-like wave: coils bunched close together in some places (compressions) and spread apart in others (rarefactions), with the wavelength marked from one compression to the next', [6, 10, 14, 18, 22, 30, 42, 56, 70, 82, 90, 94, 98, 102, 106, 114, 126, 140, 154, 166, 174, 178, 182, 186, 190, 198, 210, 224, 238, 250, 258, 262, 266, 270, 274, 282, 294, 308].map((x) => `<path d="M${x + 4} 30v30" stroke-width="2"/>`).join('')
    + '<path d="M18 70v8M18 74H102M102 70v8" stroke-width="1.5"/><text x="60" y="87" text-anchor="middle" font-size="11" fill="currentColor" stroke="none">wavelength</text>'
    + '<text x="102" y="20" text-anchor="middle" font-size="11" fill="currentColor" stroke="none">compression</text><text x="226" y="20" text-anchor="middle" font-size="11" fill="currentColor" stroke="none">rarefaction</text>'),
  'element-molecules': S('0 0 200 140', 200, 'Four molecules, each made of two identical red atoms joined together', ball(40, 40) + ball(62, 40) + ball(130, 35) + ball(148, 48) + ball(70, 100) + ball(90, 92) + ball(150, 105) + ball(168, 112)),
  'particles-solid': S('0 0 160 160', 160, 'Particles in neat rows touching each other: a regular arrangement', [0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => `<circle cx="${32 + c * 48}" cy="${32 + r * 48}" r="23" fill="#ef6c3a" stroke="#333" stroke-width="2"/>`)).join('')),
  'particles-liquid': S('0 0 160 160', 160, 'Particles touching each other but arranged randomly', [[30, 120], [72, 128], [116, 124], [50, 80], [96, 86], [136, 82], [26, 40], [120, 40]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="21" fill="#42a5f5" stroke="#333" stroke-width="2"/>`).join('')),
  'particles-gas': S('0 0 160 160', 160, 'A few particles spread far apart', [[30, 30], [120, 45], [70, 95], [135, 130], [25, 135]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="13" fill="#9ccc65" stroke="#333" stroke-width="2"/>`).join('')),
  'slope-friction': S('0 0 220 150', 220, 'A box on a slope. Arrows show the weight straight down, the normal force at right angles to the slope, and an unlabelled arrow pointing up the slope', '<path d="M10 40L210 140" stroke="#a1887f" stroke-width="8"/><g transform="rotate(26.6 120 80)"><rect x="95" y="38" width="50" height="40" fill="#e6cc9a" stroke="#8d6e63"/></g><path d="M130 60v72M124 124l6 8 6-8" stroke="#2e7d32"/><path d="M128 52l16-32M136 24l8-4 0 9" stroke="#2e7d32"/><path d="M92 58L60 42M66 40l-6 2 3 6" stroke="#2e7d32"/><rect x="40" y="12" width="26" height="16" fill="#555" stroke="none"/><text x="53" y="25" text-anchor="middle" font-size="13" fill="#fff" stroke="none">?</text><path d="M53 28L62 41" stroke-width="1"/>'),
  // Graphs and diagrams for the exam-style questions
  'shc-graph': graph('Graph of temperature against energy supplied: a straight line from 20 degrees Celsius at 0 kilojoules to 60 degrees Celsius at 36 kilojoules', { x: [0, 42, 6, 3], y: [0, 80, 20, 5], xl: 'Energy supplied (kJ)', yl: 'Temperature (°C)' }, (X, Y) => plot([[0, 20], [36, 60]], X, Y)),
  'cooling-two': graph('Graph of temperature against time for two beakers. Both start at 80 degrees Celsius. After 10 minutes P is at 56 degrees Celsius and Q is at 68 degrees Celsius.', { x: [0, 11, 1, 1], y: [40, 90, 10, 2], xl: 'Time (minutes)', yl: 'Temperature (°C)' }, (X, Y) => {
    const cool = (end) => (t) => 80 - (80 - end) * (1 - Math.exp(-0.11 * t)) / (1 - Math.exp(-1.1));
    return curve(cool(56), 0, 10, X, Y, RED) + curve(cool(68), 0, 10, X, Y, BLUE) + words(X(10) + 14, Y(56) + 5, 'P', { b: 700, s: 16, c: RED }) + words(X(10) + 14, Y(68) + 5, 'Q', { b: 700, s: 16, c: BLUE });
  }),
  'thermistor-graph': graph('Graph of resistance against temperature for a thermistor: a curve that falls from 10 kilohms at 0 degrees Celsius, through 5 kilohms at 20 and 2.5 kilohms at 40, to about 0.6 kilohms at 80', { x: [0, 80, 10, 10], y: [0, 10, 1, 0.5], xl: 'Temperature (°C)', yl: 'Resistance (kΩ)', h: 300 }, (X, Y) => curve((t) => 10 * 2 ** (-t / 20), 0, 80, X, Y)),
  'heating-curve': graph('Graph of temperature against time in five sections. A rises from 20 to 60 degrees Celsius, B is flat at 60, C rises to 160, D is flat at 160 and longer than B, and E rises again.', { x: [0, 20, 0, 1], y: [0, 220, 20, 10], xl: 'Time', yl: 'Temperature (°C)' }, (X, Y) => {
    const at = (x, y, t) => words(X(x), Y(y), t, { b: 700, s: 16 });
    return plot([[0, 20], [2, 60], [5, 60], [9, 160], [17.5, 160], [19.5, 195]], X, Y) + at(0.5, 52, 'A') + at(3.5, 70, 'B') + at(6.2, 113, 'C') + at(13, 170, 'D') + at(17.9, 183, 'E');
  }),
  'half-life-graph': graph('Graph of count-rate against time: a curve that falls from 800 counts per minute at 0 hours to 400 at 3 hours, 200 at 6 hours, 100 at 9 hours and 50 at 12 hours', { x: [0, 12, 1, 0.5], y: [0, 800, 100, 50], xl: 'Time (hours)', yl: 'Count-rate (counts/min)', h: 300 }, (X, Y) => curve((t) => 800 * 2 ** (-t / 3), 0, 12, X, Y)),
  'force-ext': graph('Graph of force against extension: a straight line from the origin to 6 newtons at 12 centimetres, then a curve that gets less steep', { x: [0, 20, 2, 1], y: [0, 9, 1, 0.5], xl: 'Extension (cm)', yl: 'Force (N)' }, (X, Y) => plot([[0, 0], [12, 6], ...[...Array(17)].map((_, i) => { const x = 12 + i / 2, u = x - 12; return [x, 6 + 0.32 * u - 0.017 * u * u]; })], X, Y)),
  'dt-journey': graph('Distance–time graph: a straight line from 0 to 20 metres in the first 4 seconds, flat until 7 seconds, then a straight line up to 60 metres at 12 seconds', { x: [0, 12, 1, 1], y: [0, 70, 10, 5], xl: 'Time (s)', yl: 'Distance (m)' }, (X, Y) => plot([[0, 0], [4, 20], [7, 20], [12, 60]], X, Y)),
  'vt-journey': graph('Velocity–time graph: a straight line from 0 to 12 metres per second in the first 4 seconds, flat until 10 seconds, then a straight line down to 0 at 14 seconds', { x: [0, 14, 1, 1], y: [0, 14, 2, 1], xl: 'Time (s)', yl: 'Velocity (m/s)' }, (X, Y) => plot([[0, 0], [4, 12], [10, 12], [14, 0]], X, Y)),
  'vt-terminal': graph('Velocity–time graph for a skydiver. At A the velocity is rising quickly. At B the graph is flat. At C it starts to drop suddenly. At D it is flat again, at a much lower velocity.', { x: [0, 60, 0, 0], y: [0, 60, 0, 0], xl: 'Time', yl: 'Velocity', no: true, h: 240 }, (X, Y) => {
    const at = (x, y, t) => words(X(x), Y(y), t, { b: 700, s: 16 });
    return curve((t) => 50 * (1 - Math.exp(-t / 6)), 0, 36, X, Y) + curve((t) => 8 + (50 * (1 - Math.exp(-6)) - 8) * Math.exp(-(t - 36) / 1.4), 36, 58, X, Y) + at(2.4, 32, 'A') + at(26, 53, 'B') + at(38.4, 50, 'C') + at(50, 12, 'D');
  }),
  'wave-graph': graph('Graph of displacement against distance for a wave: peaks at 3 centimetres and troughs at minus 3 centimetres, with peaks at 0.2, 1.0 and 1.8 metres', { x: [0, 2, 0.2, 0.1], y: [-4, 4, 1, 1], xl: 'Distance along the rope (m)', yl: 'Displacement (cm)' }, (X, Y) => curve((x) => 3 * Math.sin(2 * Math.PI * x / 0.8), 0, 2, X, Y)),
  'scope-trace': graph('Oscilloscope trace against time in milliseconds: a wave with peaks at 1, 5 and 9 milliseconds', { x: [0, 10, 1, 1], y: [-3, 3, 0, 1], xl: 'Time (ms)', yl: 'Signal', h: 240 }, (X, Y) => curve((t) => 2 * Math.sin(2 * Math.PI * t / 4), 0, 10, X, Y)),
  'pd-pq': S('0 0 520 210', 520, 'Two graphs of potential difference against time. P goes above and below zero in a smooth wave. Q is a row of humps that are all above zero and touch it between humps.', ((a) =>
    graphBody(a, (X, Y) => curve((t) => 3 * Math.sin(2 * Math.PI * t / 4), 0, 8, X, Y) + words(X(4), Y(3.6), 'P', { b: 700, s: 16 }))
    + graphBody(a, (X, Y) => curve((t) => 3 * Math.abs(Math.sin(2 * Math.PI * t / 4)), 0, 8, X, Y, BLUE) + words(X(4), Y(3.6), 'Q', { b: 700, s: 16 }), 262))({ x: [0, 8, 1, 0], y: [-4, 5.4, 1, 0], xl: 'Time', yl: 'p.d.', no: true, w: 258, h: 210 })),
  'stopping-bars': S('0 0 520 246', 520, 'Bar chart of thinking distance and braking distance in metres. 20 miles per hour: 6 and 6. 30: 9 and 14. 40: 12 and 24. 50: 15 and 38. 60: 18 and 55. 70: 21 and 75.', (() => {
    const row = ([v, t, b], i) => {
      const y = 34 + i * 34, k = 4.05, x = 74;
      return words(x - 10, y + 18, `${v} mph`, { a: 'end' }) + `<g stroke="none"><rect x="${x}" y="${y}" width="${t * k}" height="26" fill="#1565c0"/><rect x="${x + t * k}" y="${y}" width="${b * k}" height="26" fill="#c62828"/></g>`
        + words(x + t * k / 2, y + 18, t, { b: 700, c: '#fff' }) + words(x + t * k + b * k / 2, y + 18, b, { b: 700, c: '#fff' });
    };
    return `<g stroke="none"><rect x="74" y="8" width="14" height="14" fill="#1565c0"/><rect x="246" y="8" width="14" height="14" fill="#c62828"/></g>${words(94, 20, 'Thinking distance (m)', { a: 'start' })}${words(266, 20, 'Braking distance (m)', { a: 'start' })}`
      + [[20, 6, 6], [30, 9, 14], [40, 12, 24], [50, 15, 38], [60, 18, 55], [70, 21, 75]].map(row).join('') + '<path d="M74 30V242" stroke-width="2"/>';
  })()),
  'vectors-34': S('0 0 300 230', 300, 'Two force arrows on squared paper, drawn from the same point at right angles. One is 4 squares long to the right and the other is 3 squares long upwards.', `<path d="${[...Array(8)].map((_, i) => `M${10 + i * 40} 10V210`).join('')}${[...Array(6)].map((_, i) => `M10 ${10 + i * 40}H290`).join('')}" stroke-width=".8" opacity=".35"/>${arrow(50, 170, 210, 170, RED, 4)}${arrow(50, 170, 50, 50, BLUE, 4)}<circle cx="50" cy="170" r="6" fill="currentColor" stroke="none"/>${words(152, 226, '1 square = 10 N')}`),
  seesaw: S('0 0 440 190', 440, 'A beam balanced on a pivot. A force of 300 newtons acts down 1.2 metres to the left of the pivot. An unknown force F acts down 0.9 metres to the right of the pivot.', `<path d="M20 110H420" stroke="#8d6e63" stroke-width="10" stroke-linecap="butt"/><path d="M230 117L208 160H252Z" fill="#78909c" stroke-width="2"/>${arrow(50, 40, 50, 100, RED)}${arrow(365, 40, 365, 100, BLUE)}${words(50, 30, '300 N', { b: 700, s: 15 })}${words(365, 30, 'F', { b: 700, s: 15 })}<path d="M50 74H230M230 74H365M56 70l-6 4 6 4M224 70l6 4-6 4M236 70l-6 4 6 4M359 70l6 4-6 4M230 66V104" stroke-width="1.5"/>${words(140, 66, '1.2 m', { s: 14 })}${words(298, 66, '0.9 m', { s: 14 })}`),
  'lens-real': S('0 0 520 212', 520, 'A ray diagram for a convex lens. The object stands upright on the left, more than two focal lengths from the lens. Two rays from its tip meet on the right, below the axis, at the tip of a smaller image that is upside down.', (() => {
    // f = 70, the object is 210 to the left, so the image is 105 to the right and half as tall
    const cx = 290, cy = 105, f = 70, u = 210, h = 80, v = 105, hi = 40, ray = (d) => `<path d="${d}" stroke="${RED}" stroke-width="2"/>`;
    const dot = (x) => `<circle cx="${x}" cy="${cy}" r="4" fill="currentColor" stroke="none"/>${words(x, cy + 20, 'F', { b: 700 })}`;
    return `<path d="M14 ${cy}H506" stroke-width="1.5"/><path d="M${cx} 8Q${cx + 24} ${cy} ${cx} 202Q${cx - 24} ${cy} ${cx} 8Z" fill="#90caf9" fill-opacity=".4" stroke-width="2"/>${dot(cx - f)}${dot(cx + f)}`
      + ray(`M${cx - u} ${cy - h}H${cx}L${cx + v + 50} ${cy - h + (h / f) * (v + 50)}`) + ray(`M${cx - u} ${cy - h}L${cx + v + 50} ${cy + (h / u) * (v + 50)}`)
      + arrow(cx - u, cy, cx - u, cy - h, 'currentColor', 4) + arrow(cx + v, cy, cx + v, cy + hi, 'currentColor', 4)
      + words(cx - u, cy + 20, 'Object', { b: 700 }) + words(cx + v, cy - 10, 'Image', { b: 700 });
  })()),
  'redshift-lines': S('0 0 540 198', 540, 'Three spectra, with blue at the left end and red at the right end. Each has the same pattern of dark lines. Compared with the Sun, the lines from galaxy X are shifted a little towards the red end and the lines from galaxy Y are shifted much further.', (() => {
    const cols = ['#3949ab', '#1e88e5', '#00acc1', '#43a047', '#fdd835', '#fb8c00', '#e53935'];
    const band = (y, name, d) => `${words(84, y + 27, name, { a: 'end', b: 700 })}<rect x="94" y="${y}" width="366" height="44" fill="url(#qzRs)" stroke-width="1"/><path d="${[70, 118, 142, 210].map((x) => `M${94 + x + d} ${y + 1}v42`).join('')}" stroke="#111" stroke-width="4" stroke-linecap="butt"/>`;
    return `<defs><linearGradient id="qzRs">${cols.map((c, i) => `<stop offset="${i / 6}" stop-color="${c}"/>`).join('')}</linearGradient></defs>${band(6, 'The Sun', 0)}${band(66, 'Galaxy X', 26)}${band(126, 'Galaxy Y', 84)}${words(94, 192, 'Blue end', { a: 'start' })}${words(460, 192, 'Red end', { a: 'end' })}`;
  })()),
  // Free body diagrams, components, tangents and more
  'fbd-box': S('0 0 400 220', 400, 'Free body diagram of a box. 50 newtons up, 50 newtons down, 40 newtons to the right and 15 newtons to the left.', `<rect x="160" y="85" width="60" height="50" fill="#e6cc9a" stroke="#8d6e63"/>${arrow(190, 85, 190, 24, BLUE)}${arrow(190, 135, 190, 196, BLUE)}${arrow(220, 110, 316, 110, RED)}${arrow(160, 110, 120, 110, RED)}${words(202, 34, '50 N', { a: 'start', b: 700, s: 15 })}${words(202, 194, '50 N', { a: 'start', b: 700, s: 15 })}${words(324, 115, '40 N', { a: 'start', b: 700, s: 15 })}${words(112, 115, '15 N', { a: 'end', b: 700, s: 15 })}`),
  'resolve-86': S('0 0 410 292', 410, 'A force arrow on squared paper. It goes 8 squares to the right and 6 squares up.', `<path d="${[...Array(14)].map((_, i) => `M${10 + i * 30} 10V250`).join('')}${[...Array(9)].map((_, i) => `M10 ${10 + i * 30}H400`).join('')}" stroke-width=".8" opacity=".35"/>${arrow(40, 220, 280, 40, RED, 4)}<circle cx="40" cy="220" r="6" fill="currentColor" stroke="none"/>${words(205, 276, '1 square = 2 N')}`),
  'dt-tangent': graph('Distance–time graph for a car: a curve that gets steeper, reaching 18 metres at 6 seconds. A straight tangent touches the curve at 6 seconds. It passes through 0 metres at 3 seconds and 30 metres at 8 seconds.', { x: [0, 10, 1, 1], y: [0, 50, 10, 2], xl: 'Time (s)', yl: 'Distance (m)', h: 310 }, (X, Y) => curve((t) => t * t / 2, 0, 9, X, Y) + plot([[3, 0], [9, 36]], X, Y, BLUE) + `<circle cx="${X(6)}" cy="${Y(18)}" r="5" fill="currentColor" stroke="none"/>` + words(X(7.6), Y(20), 'Tangent', { b: 700, c: BLUE, a: 'start' })),
  'dt-slowing': graph('Distance–time graph for a cyclist: a curve that gets less steep, reaching 30 metres at 5 seconds and 40 metres at 10 seconds. A straight tangent touches the curve at 5 seconds. It goes from 10 metres at 0 seconds to 50 metres at 10 seconds.', { x: [0, 10, 1, 1], y: [0, 70, 10, 2], xl: 'Time (s)', yl: 'Distance (m)', h: 310 }, (X, Y) => curve((t) => 8 * t - 0.4 * t * t, 0, 10, X, Y) + plot([[0, 10], [10, 50]], X, Y, BLUE) + `<circle cx="${X(5)}" cy="${Y(30)}" r="5" fill="currentColor" stroke="none"/>` + words(X(5.4), Y(41), 'Tangent', { b: 700, c: BLUE, a: 'end' })),
  'ldr-graph': graph('Graph of resistance against light intensity for an LDR: a curve that falls from 8 kilohms at 100 lux, through 4 kilohms at 200 lux and 2 kilohms at 400 lux, to 1 kilohm at 800 lux', { x: [0, 800, 100, 50], y: [0, 10, 1, 0.5], xl: 'Light intensity (lux)', yl: 'Resistance (kΩ)', h: 300 }, (X, Y) => curve((l) => 800 / l, 84, 800, X, Y)),
  'scope-abc': S('0 0 520 176', 520, 'Three oscilloscope screens with the same settings. A shows 2 low waves, B shows 2 tall waves and C shows 4 low waves.', [['A', 1, 2], ['B', 2.2, 2], ['C', 1, 4]].map(([name, amp, n], i) => {
    const x = 6 + i * 172, y = 30, w = 160, h = 120, mid = y + h / 2;
    return `<path d="${[...Array(9)].map((_, k) => `M${x + k * 20} ${y}V${y + h}`).join('')}${[...Array(7)].map((_, k) => `M${x} ${y + k * 20}H${x + w}`).join('')}" stroke-width=".8" opacity=".35"/><rect x="${x}" y="${y}" width="${w}" height="${h}" stroke-width="2"/>${words(x + 10, 21, name, { b: 700, s: 16 })}`
      + curve((v) => amp * Math.sin(2 * Math.PI * n * v), 0, 1, (v) => x + v * w, (v) => mid - v * 20);
  }).join('')),
  seismogram: S('0 0 520 200', 520, 'Seismometer trace against time in minutes. Small waves labelled P start at 3 minutes. Bigger waves labelled S start at 7 minutes.', (() => {
    const X = (t) => 20 + t * 40, wave = (t, at, size, fade) => (t < at ? 0 : size * Math.min(1, (t - at) * 6) * Math.exp(-(t - at) / fade) * Math.sin(2 * Math.PI * 4.3 * (t - at)));
    const pts = [...Array(601)].map((_, i) => { const t = i / 50; return `${X(t).toFixed(1)} ${(84 - 1.2 * Math.sin(t * 23) - wave(t, 3, 20, 1.3) - wave(t, 7, 52, 1.6)).toFixed(1)}`; });
    return `<path d="M${pts.join('L')}" stroke="${RED}" stroke-width="2"/><path d="M20 152H500${[...Array(13)].map((_, i) => `M${X(i)} 152v6`).join('')}" stroke-width="2"/>${[...Array(13)].map((_, i) => words(X(i), 174, i)).join('')}${words(260, 194, 'Time (minutes)', { b: 700 })}${words(X(3) + 6, 52, 'P', { b: 700, s: 16 })}${words(X(7) - 8, 40, 'S', { b: 700, s: 16 })}`;
  })()),
  };
})();
