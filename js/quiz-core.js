// One quiz question, marked on the spot. Shared by Quick quizzes (tools/quiz.html) and the
// Practice questions tab on each tool, so a question looks and marks the same everywhere.
// Needs common.js; pictures come from quiz-images.js (and circuit-symbols.js for circuits).
window.QZ = (() => {
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const IMGS = () => window.QUIZ_IMAGES || {};

  // ---------- Marking ----------
  // Everything is put into one plain form before comparing. Signs that change the meaning are kept: + and −
  // (the charge of an electron is −1, not +1) and ÷ or / ("per" and "divided by" read the same). × can be left out,
  // as in N m. Ω is read as "ohm", γ as "gamma", and subscripts and superscripts as ordinary digits (CO₂, m²).
  const SUBS = { '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '¹': '1', '²': '2', '³': '3', '⁻': '-', '⁺': '+', '½': '1/2', '¼': '1/4', '¾': '3/4' };
  const norm = (s) => {
    let t = String(s).toLowerCase()
      .replace(/[₀-₄¹²³⁻⁺½¼¾]/g, (c) => SUBS[c]).replace(/[ωαβγ]/g, (c) => ({ 'ω': ' ohm ', 'α': ' alpha ', 'β': ' beta ', 'γ': ' gamma ' }[c])).replace(/[−–]/g, '-')
      .replace(/[‘’'^]/g, '').replace(/&/g, ' and ').replace(/%|\bper ?cent\b/g, ' ')
      .replace(/÷|\/|\bdivided by\b|\bper\b/g, ' / ').replace(/[×*·]|\bmultiplied by\b/g, ' ')
      .replace(/\.(?!\d)/g, ' ').replace(/[^a-z0-9.+\-/]+/g, ' ')
      .replace(/([a-z])-(?=[a-z])/g, '$1 ').replace(/\b([a-z]) - ?(?=[a-z])/g, '$1 ')   // step-up, P-waves
      .replace(/\s+/g, ' ').trim();
    t = t.replace(/(\S) (?:x|times) (?=\S)(?!rays?\b)/g, '$1 ');   // "force x distance", but not "gamma and x rays"
    // Leave out "a", "an" and "the", unless that's the whole answer ("A" is the unit of current)
    return t.replace(/\b(a|an|the)\b/g, ' ').replace(/\s+/g, ' ').trim() || t;
  };
  const squash = (s) => norm(s).replace(/ /g, '');   // spaces don't matter: N m and Nm, wavelength and wave length
  function close1(a, b) { // one letter wrong, missing or extra
    if (Math.abs(a.length - b.length) > 1) return false;
    let i = 0, j = 0, d = 0;
    while (i < a.length && j < b.length) {
      if (a[i] === b[j]) { i++; j++; continue; }
      if (++d > 1) return false;
      if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; }
    }
    return d + (a.length - i) + (b.length - j) <= 1;
  }
  // Real words that are one letter away from a right answer, so they're a different answer and not a spelling mistake
  const REAL = new Set(('photon height change changed changes changing lamp head hear hearing heating heat boil boiling oil oiling foil coil cool coal cooler colder '
    + 'plastic elastic string spring fraction friction polar solar sonar lower slower power tower powder radio ratio weak peak leak loss less lens lets ion iron icon '
    + 'fall fill full fell pull null pass mass mars mast mats back black block bang bank band right light night might tight found round sound wound later water hole pole role '
    + 'stop step steep steel stone stove score store shore stable cable table flow flowing glow glowing show showing slow slowing slope sloping crust chest crest rest interval internal '
    + 'breaker beaker meteor motor rotor vector sector matter draw drag drug mark dark local focal grip grid rid plug plus pilot pivot patch pitch have wave save cave weight '
    + 'wind find kind wire fire wide wipe life live line like link lined moon soon loud cloud load north forth worth south mouth watt want wait soft sort loft east west least last fast past easy '
    + 'melt meet belt felt gate gases card hard force forge fission fusion mode more move made make long longer along stronger lighter brighter higher '
    + 'cell tell bell sell hall ball wall tall call chair chain rough though through trough tide time each reach year near gear days rays ways says print point paint '
    + 'three there eight five nine mixed fixed fired use fuse ray tray use zero hero proton neutron').split(' '));
  const word = (t) => /^[a-z]+$/.test(t);
  const plural = (a, b) => a.length > 2 && word(a) && b === `${a}s`;
  // How far a typed word is from the right one: 0 the same (or only an s different), 1 a letter out, 2 a different word.
  // Numbers, units and signs have to be exact.
  function apart(g, a) {
    if (g === a || plural(g, a) || plural(a, g)) return 0;
    if (g.length > 3 && a.length > 3 && (g === `${a}d` || a === `${g}d`)) return 1;   // charge and charged
    if (!word(g) || !word(a) || a.length < 4 || REAL.has(g) || REAL.has(g.replace(/s$/, ''))) return 2;
    return close1(g, a) ? 1 : 2;
  }
  // Right apart from one letter in one word
  function nearly(g, a) {
    const x = g.split(' '), y = a.split(' ');
    return a.length >= 5 && x.length === y.length && x.reduce((n, t, i) => n + apart(t, y[i]), 0) <= 1;
  }
  function markShort(q, given) {
    // Returns the accepted answer it matched (exactly, or with one letter out)
    const match = (s) => { const g = norm(s); return g ? q.accept.find((a) => squash(a) === squash(s)) || q.accept.find((a) => nearly(g, norm(a))) || null : null; };
    // For an energy store, "kinetic", "kinetic energy" and "kinetic energy store" are the same answer
    const core = /\bstores?\b/i.test(q.q) ? String(given).replace(/(\s+energy)?\s+stores?\s*\.?\s*$/i, '') : given;
    return match(given) || (core !== given ? match(core) : null);
  }
  // A typed number, with or without its unit: "2.5", "2.5 m/s²", "10 000 J", "0.000 478", "3 × 10^8 m/s". Returns { v, unit }, or null
  const UNIT = /^\/?\s*(?:[a-zµμωΩ°%]+(?![a-zµμωΩ°%])(?:\^?[-⁻]?[1-3¹²³])?[\s/.·×()]*)*$/i;
  function readNum(given) {
    const m = String(given).replace(/[−–]/g, '-').replace(/^[\s£=]+|[\s.]+$/g, '')
      .match(/^([-+]?\s*(?:\d[\d\s,]*(?:\.(?:\d{3}\s)*\d+)?|\.(?:\d{3}\s)*\d+))\s*(?:(?:[x×*]\s*10\s*\^?|e(?=\s*[-+]?\d))\s*([-+]?\s*\d+|[⁻⁺]?[⁰¹²³⁴-⁹]+))?\s*(.*)$/i);
    if (!m || !UNIT.test(m[3])) return null;
    const pow = (m[2] || '0').replace(/[⁰¹²³⁴-⁹⁻⁺]/g, (c) => ('⁰¹²³⁴⁵⁶⁷⁸⁹'.includes(c) ? '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c) : c === '⁻' ? '-' : '')).replace(/\s/g, '');
    return { v: Number(`${m[1].replace(/[\s,]/g, '')}e${Number(pow)}`), unit: m[3].trim() };
  }
  // If the typed unit is a bigger or smaller version of the question's unit, what to multiply by: 1 kJ is 1000 J.
  // Any other unit is left alone, because the question gives the unit.
  const PRE = { G: 1e9, M: 1e6, k: 1e3, K: 1e3, c: 1e-2, m: 1e-3, µ: 1e-6, μ: 1e-6, n: 1e-9 };
  const SECS = { s: 1, sec: 1, secs: 1, second: 1, seconds: 1, min: 60, mins: 60, minute: 60, minutes: 60, h: 3600, hr: 3600, hrs: 3600, hour: 3600, hours: 3600 };
  function scale(typed, unit) {
    const tidy = (u) => u.replace(/[\s^().]/g, '').replace(/²/g, '2').replace(/³/g, '3').replace(/Ω|ohms?/gi, 'Ω');
    const t = tidy(typed), u = tidy(unit || '');
    if (!t || !u || t === u) return 1;
    if (SECS[t] && SECS[u]) return SECS[t] / SECS[u];
    const area = (u.match(/^[kcm]?m([23])(?:\/|$)/) || [0, 1])[1];   // 1 cm² is 0.01² of 1 m²
    const parts = (x) => (PRE[x[0]] && /^(J|W|N|V|A|Ω|Hz|Pa|C|T|m|g|s|Bq)/.test(x.slice(1)) && !/^min/.test(x) ? [PRE[x[0]], x.slice(1)] : [1, x]);
    for (const [pt, bt] of [parts(t), [1, t]]) for (const [pu, bu] of [parts(u), [1, u]]) if (bt === bu) return (pt / pu) ** area;
    return 1;
  }
  function markNum(q, given) {
    // An efficiency can be a decimal or a percentage: 0.25 or 25% (and 25, with a reminder about the % sign)
    if (q.pct) {
      const v = Number(String(given).replace(/[%\s]/g, '')), near = (x) => Math.abs(x - q.num) <= 0.005;
      return Number.isFinite(v) && String(given).trim() !== '' && (near(v / 100) || (!/%/.test(given) && near(v)));
    }
    const n = readNum(given);
    if (!n || !Number.isFinite(n.v)) return false;
    return Math.abs(n.v * scale(n.unit, q.unit) - q.num) <= Math.abs(q.num) * (q.calc ? 0.011 : 0.01) + 1e-9;
  }
  // Fill in the gaps: q.lines is a list of lines, each made of text and gaps, { o: [choices], a: the right one }
  const gapsOf = (q) => q.lines.flat().filter((x) => typeof x !== 'string');
  const answerText = (q) => {
    if (q.type === 'gaps') return q.lines.map((l) => l.map((x) => (typeof x === 'string' ? x : x.a)).join('')).join(' ');
    if (q.type === 'mc' || q.type === 'multi') return q.ans.map((k) => q.opts[k]).join(', ');
    if (q.type === 'tf') return q.ans ? 'True' : 'False';
    if (q.type === 'short') return q.accept[0];
    if (q.type === 'num') return `${q.numText || (Math.abs(q.num) >= 10000 && Number.isInteger(q.num) ? PK.big(q.num) : String(Number(q.num.toPrecision(10))))}${q.unit ? ` ${q.unit}` : ''}`;
    return q.model;
  };
  const levelName = (lv) => ({ ks3: 'KS3', ks4: 'GCSE', both: 'KS3 and GCSE' }[lv] || '');
  // Does a question suit the chosen level? 'all', 'ks3' or 'ks4'
  const fitsLevel = (q, level) => level === 'all' || !level || q.lv === 'both' || q.lv === level;
  // And the student's course and tier? KS3 has neither, so nothing is left out there
  const fitsCourse = (q, level) => level === 'ks3' || q.lv === 'ks3' || PK.study.fits(q.po, q.ht);

  // ---------- Random order (seeded, so a refresh keeps the same order) ----------
  function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 1e9) / 1e9; }; }
  function shuffled(arr, r) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  // ---------- Pictures ----------
  const imgHtml = (q, cls = 'qz-img') => (q.img && IMGS()[q.img] ? `<div class="${cls}" data-img="${esc(q.img)}"></div>` : '');
  function fillImgs(root) {
    root.querySelectorAll('[data-img]').forEach((box) => {
      const p = IMGS()[box.dataset.img];
      if (typeof p === 'function') box.replaceChildren(p()); else if (p) box.innerHTML = p;
    });
  }
  // Circuits are drawn on a canvas in the theme's text colour, so draw them again when the theme changes
  window.addEventListener('pk-theme', () => {
    document.querySelectorAll('[data-img]').forEach((box) => {
      const p = IMGS()[box.dataset.img], old = box.querySelector('canvas');
      if (!old || typeof p !== 'function') return;
      const now = p();
      old.width = now.width; old.height = now.height;
      old.getContext('2d').drawImage(now, 0, 0);
    });
  });

  // ---------- The question card ----------
  // opts: { res: an earlier result to show, seed, keepOrder, onResult(res), nextLabel, onNext }
  function card(box, q, opts = {}) {
    const r = rng((opts.seed || 1) + 7919);
    let body = `<p class="qz-q">${esc(q.q)}</p>${imgHtml(q)}`;
    if (q.type === 'mc' || q.type === 'multi') {
      const keep = opts.keepOrder || /all of these|none of these/i.test(q.opts.join(' '));
      const order = keep ? q.opts.map((_, k) => k) : shuffled(q.opts.map((_, k) => k), r);
      if (q.type === 'multi') body += '<p class="note qz-hint">Tick all the correct answers.</p>';
      body += `<div class="qz-opts" role="group">${order.map((k) => `<button class="qz-opt" data-k="${k}" aria-pressed="false">${esc(q.opts[k])}</button>`).join('')}</div>`;
    } else if (q.type === 'tf') {
      body += '<div class="qz-opts qz-tf" role="group"><button class="qz-opt" data-k="1" aria-pressed="false">True</button><button class="qz-opt" data-k="0" aria-pressed="false">False</button></div>';
    } else if (q.type === 'gaps') {
      body += `<div class="qz-gaps">${q.lines.map((l) => `<p>${l.map((x) => (typeof x === 'string' ? esc(x) : `<select data-gap aria-label="Choose"><option value="">…</option>${x.o.map((o) => `<option>${esc(o)}</option>`).join('')}</select>`)).join('')}</p>`).join('')}</div>`;
    } else if (q.type === 'short') {
      body += '<input class="qz-input" data-ans type="text" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Your answer" placeholder="Type your answer">';
    } else if (q.type === 'num') {
      body += `<div class="qz-numrow"><input class="qz-input" data-ans type="text" inputmode="decimal" autocomplete="off" aria-label="Your answer" placeholder="${q.pct ? 'e.g. 0.25 or 25%' : 'Your answer'}">${q.unit ? `<b>${esc(q.unit)}</b>` : ''}</div>`;
    } else {
      body += '<textarea class="qz-input qz-long" data-ans rows="3" aria-label="Your answer" placeholder="Write your answer, then check it against the model answer"></textarea>';
    }
    body += '<div class="qz-feedback" aria-live="polite"></div><div class="btn-row qz-actions"></div>';
    box.innerHTML = body;
    fillImgs(box);
    const fb = box.querySelector('.qz-feedback');
    const actions = box.querySelector('.qz-actions');
    const input = box.querySelector('[data-ans]');
    const picks = [...box.querySelectorAll('[data-gap]')];
    let res = opts.res || null;
    const save = () => { if (opts.onResult) opts.onResult(res); };
    const btn = (cls, text) => Object.assign(document.createElement('button'), { className: `btn qz-big ${cls}`, type: 'button', textContent: text });

    const check = btn('primary', q.type === 'open' ? 'Show the model answer' : 'Check');
    actions.appendChild(check);
    if (opts.onSkip) { const skip = btn('', 'Skip →'); skip.addEventListener('click', opts.onSkip); actions.appendChild(skip); }
    const pick = (b) => {
      if (res) return;
      if (q.type === 'multi') b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') === 'true' ? 'false' : 'true');
      else box.querySelectorAll('.qz-opt').forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
      check.disabled = !box.querySelector('.qz-opt[aria-pressed="true"]');
    };
    box.querySelectorAll('.qz-opt').forEach((b) => b.addEventListener('click', () => pick(b)));
    if (q.type === 'mc' || q.type === 'multi' || q.type === 'tf') check.disabled = true;
    if (picks.length) {
      check.disabled = true;
      picks.forEach((s) => s.addEventListener('change', () => { check.disabled = picks.some((x) => !x.value); }));
    }
    if (input && q.type !== 'open') {
      check.disabled = true;
      input.addEventListener('input', () => { check.disabled = !input.value.trim(); });
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !check.disabled) check.click(); });
    }
    check.addEventListener('click', () => {
      if (q.type === 'open') { res = { ok: null, given: input.value }; save(); return showResult(); }
      let ok, given, spelt;
      if (q.type === 'mc' || q.type === 'multi') {
        given = [...box.querySelectorAll('.qz-opt[aria-pressed="true"]')].map((b) => Number(b.dataset.k)).sort();
        ok = given.join() === q.ans.slice().sort().join();
      } else if (q.type === 'tf') {
        given = box.querySelector('.qz-opt[aria-pressed="true"]').dataset.k === '1';
        ok = given === q.ans;
      } else if (q.type === 'gaps') {
        given = picks.map((s) => s.value);
        ok = gapsOf(q).every((g, i) => g.a === given[i]);
      } else {
        given = input.value;
        if (q.type === 'num') ok = markNum(q, given);
        else { const m = markShort(q, given); ok = Boolean(m); if (m && squash(m) !== squash(given) && squash(m) !== squash(String(given).replace(/(\s+energy)?\s+stores?\s*\.?\s*$/i, ''))) spelt = m; }
      }
      res = { ok, given, ...(spelt ? { spelt } : {}) }; save();
      showResult();
    });

    function showResult() {
      if (input) { input.readOnly = true; if (res.given != null) input.value = res.given; }
      box.querySelectorAll('.qz-opt').forEach((b) => {
        const k = Number(b.dataset.k);
        b.disabled = true;
        const right = q.type === 'tf' ? (k === 1) === q.ans : q.ans.includes(k);
        const chosen = q.type === 'tf' ? res.given === (k === 1) : (res.given || []).includes(k);
        b.setAttribute('aria-pressed', String(chosen));
        if (right) b.classList.add('right');
        else if (chosen) b.classList.add('wrong');
      });
      // Each gap is marked, with the right answer beside a wrong one
      let gapsRight = 0;
      picks.forEach((s, i) => {
        const g = gapsOf(q)[i], got = (res.given || [])[i];
        s.value = got || ''; s.disabled = true;
        if (got === g.a) { s.classList.add('right'); gapsRight++; } else { s.classList.add('wrong'); s.insertAdjacentHTML('afterend', ` <b class="qz-gap-ans">${esc(g.a)}</b>`); }
      });
      const noSign = q.pct && res.ok && Number(res.given) > 1 ? '<p>Remember the % sign when you give a percentage.</p>' : '';
      const exp = q.work ? `<div class="qz-work">${q.work}</div>` : q.exp ? `<p class="qz-exp">${esc(q.exp)}</p>` : '';
      actions.innerHTML = '';
      if (q.type === 'open') {
        fb.className = 'qz-feedback model';
        fb.innerHTML = `<p class="qz-mlabel">Model answer</p><p class="qz-model">${esc(q.model)}</p>${exp}`;
        if (res.ok === null) {
          fb.insertAdjacentHTML('beforeend', '<p class="qz-ask">Did you get it?</p>');
          const yes = btn('good', '✓ I got it'), no = btn('bad', '✗ Not quite');
          yes.addEventListener('click', () => { res.ok = true; save(); showResult(); });
          no.addEventListener('click', () => { res.ok = false; save(); showResult(); });
          actions.append(yes, no);
          return;
        }
        fb.insertAdjacentHTML('beforeend', `<p class="qz-self">${res.ok ? '✓ You marked this as right' : '✗ You marked this as not quite'}</p>`);
      } else {
        fb.className = `qz-feedback ${res.ok ? 'good' : 'bad'}`;
        fb.innerHTML = res.ok
          ? `<p class="qz-verdict">✓ Correct</p>${res.spelt ? `<p>Check the spelling: <b>${esc(res.spelt)}</b></p>` : ''}${noSign}${exp}`
          : picks.length ? `<p class="qz-verdict">✗ ${gapsRight} of the ${picks.length} gaps right</p><p>The right answers are next to the red ones.</p>${exp}`
          : `<p class="qz-verdict">✗ Not quite</p><p>The answer is <b>${esc(answerText(q))}</b>.</p>${exp}`;
      }
      if (opts.onNext) {
        const next = btn('primary', opts.nextLabel || 'Next question →');
        next.addEventListener('click', opts.onNext);
        actions.appendChild(next);
        next.focus({ preventScroll: true });
      }
    }
    if (res) showResult();
    else if (input && opts.focus !== false) setTimeout(() => input.focus({ preventScroll: true }), 50);
  }

  return { esc, norm, markShort, markNum, answerText, gapsOf, levelName, fitsLevel, fitsCourse, rng, shuffled, imgHtml, fillImgs, card };
})();
