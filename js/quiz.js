// Quick quizzes: students try a quiz on their own, or the teacher shows its QR code on the board and the class
// answers on their own devices. Each answer is marked straight away.
// Nothing is sent anywhere: scores stay on the student's device.
// Questions are drawn and marked by js/quiz-core.js (QZ), shared with each tool's Practice tab.
/* global QUIZ_BANK, TOPICS, TOOLS, QZ, PQ, PKCheck */
// While a quiz is being played, the back button returns to the list of quizzes rather than the home page
// (or to the list of mistakes, or the Revision checklist, for the quizzes that start there)
PK.header({ title: 'Quick quizzes', back: { mistakes: { href: 'quiz.html#mistakes', label: 'My mistakes' }, gaps: { href: 'checklist.html', label: 'My checklist' }, point: { href: 'checklist.html', label: 'My checklist' } }[new URLSearchParams(location.search).get('play')]
  || (new URLSearchParams(location.search).get('play') ? { href: 'quiz.html', label: 'All quizzes' } : null) });

const $ = (id) => document.getElementById(id);
const { esc, norm, answerText, rng, shuffled } = QZ;
const BANK = window.QUIZ_BANK || { quizzes: [], questions: [] };
const BY_ID = new Map(BANK.questions.map((q) => [q.id, q]));
const topicName = (id) => (TOPICS.find((t) => t.id === id) || { name: id }).name;
const topicColour = (id) => (TOPICS.find((t) => t.id === id) || {}).colour || '--accent';

// A quiz's level from its questions: 'ks3', 'ks4', 'both' (suits either) or 'mixed'
function quizLevel(ids) {
  const lv = new Set(ids.map((id) => BY_ID.get(id).lv).filter((l) => l !== 'both'));
  return lv.size === 0 ? 'both' : lv.size === 1 ? [...lv][0] : 'mixed';
}
const levelTag = (lv) => (lv === 'mixed' ? '<span class="tag qz-lv">KS3 and GCSE</span>' : `<span class="tag qz-lv">${QZ.levelName(lv)}</span>`);

// The tool that teaches a question
const toolFor = (q) => q.pg && TOOLS.find((t) => t.href && t.href.split('#')[0] === `tools/${q.pg}.html`);
const count = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

const params = new URLSearchParams(location.search);

// ---------- Quizzes made for one student ----------
const PER_QUIZ = 10;
// A saved mistake as a question: one from the bank, one a tool made up, or a calculation with new numbers
const mistakeQ = (m) => (m.c ? PQ.mistakeCard(m) : BY_ID.get(m.id) || m.q || null);
const myMistakes = () => PK.mistakes.list().map((m) => [m, mistakeQ(m)]).filter(([, q]) => q);
// Questions they haven't just had come first
const SEEN = 80;
const seen = () => PK.store.get('quiz.seen', []) || [];
function freshFirst(ids) {
  const old = seen(), r = rng(Math.floor(Math.random() * 1e9));
  return shuffled(ids, r).sort((a, b) => old.indexOf(a) - old.indexOf(b));
}
// Up to 10 questions shared between the spec points in the list. The points that haven't been
// quizzed for longest come first, five at most, so there's more than one question on each.
function pickFor(codes) {
  const when = PK.store.get('check.quizzed', {}) || {}, r = rng(Math.floor(Math.random() * 1e9));
  const chosen = shuffled(codes, r).sort((a, b) => (when[a] || 0) - (when[b] || 0)).slice(0, 5);
  const piles = chosen.map((c) => [c, freshFirst(PKCheck.questionsOn(c, BANK.questions).map((q) => q.id))]);
  const got = {};
  for (let more = true; more && Object.keys(got).length < PER_QUIZ;) {
    more = false;
    for (const [c, pile] of piles) {
      while (pile.length && got[pile[0]]) pile.shift();
      if (!pile.length || Object.keys(got).length >= PER_QUIZ) continue;
      got[pile.shift()] = c; more = true;
    }
  }
  const ids = shuffled(Object.keys(got), r), now = Date.now();
  PK.store.set('quiz.seen', [...seen().filter((id) => !got[id]), ...ids].slice(-SEEN));
  PK.store.set('check.quizzed', { ...when, ...Object.fromEntries(Object.values(got).map((c) => [c, now])) });
  return { ids, codes: got };
}
// On the score screen: how each point went, with the buttons to mark it again
function pointScores(run) {
  const codes = [...new Set(run.order.map((id) => run.codes[id]))].map((c) => PKCheck.byCode(c)).filter(Boolean)
    .sort((a, b) => window.CHECKLIST.indexOf(a) - window.CHECKLIST.indexOf(b));
  return `<div class="ck-after"><h2>How sure are you now?</h2>${codes.map((p) => {
    const mine = run.order.filter((id) => run.codes[id] === p.c), ok = mine.filter((id) => run.res[id] && run.res[id].ok).length;
    return `<div class="ck-again"><div><b>${esc(p.t)}</b> <span class="note">${p.c} · ${ok} out of ${mine.length} right</span></div>${PKCheck.buttons(p.c)}</div>`;
  }).join('')}</div>`;
}
const checklistButtons = (wrong) => `${wrong ? '<button class="btn primary qz-big" id="qz-redo">Try the ones I got wrong</button>' : ''}<button class="btn ${wrong ? '' : 'primary '}qz-big" id="qz-again">More questions</button><a class="btn qz-big" id="qz-back" href="checklist.html">Back to my checklist</a>`;
const OWN_QUIZZES = {
  mistakes: {
    title: () => 'Practise my mistakes',
    // The ones that have been waiting longest come first
    pick: () => {
      const list = myMistakes().slice(0, PER_QUIZ);
      return { ids: shuffled(list.map(([, q]) => q.id), rng(Math.floor(Math.random() * 1e9))), made: Object.fromEntries(list.filter(([m]) => m.c || m.q).map(([, q]) => [q.id, q])) };
    },
    none: 'There’s nothing on your list. When you get a question wrong, it’s kept here for you to try again.',
    back: ['quiz.html', 'All quizzes'],
    message: (run) => {
      const right = run.order.filter((id) => run.res[id] && run.res[id].ok).length, left = myMistakes().length;
      return `${right ? `${count(right, 'question')} put right and taken off your list. ` : ''}${left ? `${left} still to go.` : 'Your list is empty. Well done!'}`;
    },
    buttons: () => {
      const left = myMistakes().length;
      return `${left ? `<button class="btn primary qz-big" id="qz-again">Practise ${left > PER_QUIZ ? `${PER_QUIZ} more` : left === 1 ? 'the last one' : `the ${left} left`}</button>` : ''}<a class="btn qz-big" id="qz-back" href="quiz.html#mistakes">Back to my mistakes</a>`;
    },
  },
  gaps: {
    title: () => 'Fill my gaps',
    pick: () => {
      const m = PKCheck.marks(), amber = params.get('a') === '1';
      return pickFor(PKCheck.points().map((p) => p.c).filter((c) => m[c] === 'r' || (amber && m[c] === 'a')));
    },
    none: 'Mark some points red on your checklist first, then come back for questions on them.',
    back: ['checklist.html', 'My checklist'],
    message: (run, msg) => msg,
    after: pointScores,
    buttons: checklistButtons,
  },
  point: {
    title: () => (PKCheck.byCode(params.get('c')) || { t: 'Quick quiz' }).t,
    pick: () => pickFor(PKCheck.byCode(params.get('c')) ? [params.get('c')] : []),
    none: 'There are no questions on this point for your course and tier yet.',
    back: ['checklist.html', 'My checklist'],
    message: (run, msg) => msg,
    after: pointScores,
    buttons: checklistButtons,
  },
};

// =====================================================================
// Student view: tools/quiz.html?play=<quiz id>  or  ?play=mix&q=id.id.id
// Quizzes made for one student, from what's saved on their device:
//   ?play=mistakes          questions they got wrong before (PK.mistakes)
//   ?play=gaps              the points they marked red on the Revision checklist (&a=1: and amber)
//   ?play=point&c=4.1.1.4   one point from the checklist
// =====================================================================
if (params.get('play')) startPlay(); else startTeacher();

function startPlay() {
  document.documentElement.classList.add('qz-playing');
  $('teacher').hidden = true;
  $('play').hidden = false;
  const playId = params.get('play');
  const own = OWN_QUIZZES[playId];   // a quiz made for this student
  let title, ids;
  if (own) {
    title = own.title();
  } else if (playId === 'mix') {
    ids = (params.get('q') || '').split('.').filter((id) => BY_ID.has(id));
    title = params.get('t') || 'Quick quiz';
  } else {
    const quiz = BANK.quizzes.find((z) => z.id === playId);
    if (!quiz) { $('play').innerHTML = '<div class="panel"><h2>Quiz not found</h2><p>This quiz link doesn’t match a quiz on the site. Ask your teacher for the QR code again.</p></div>'; return; }
    title = quiz.title; ids = quiz.qs.slice();
  }
  if (!own && !ids.length) { $('play').innerHTML = '<div class="panel"><h2>No questions</h2><p>This link has no questions in it.</p></div>'; return; }
  // Coming from the list, going back keeps their place on the page; from a QR code it opens the list
  const listPage = playId === 'gaps' || playId === 'point' ? location.pathname.replace(/quiz(\.html)?$/, 'checklist$1') : location.pathname;
  const fromList = (() => { try { const r = new URL(document.referrer); return r.pathname === listPage && !r.searchParams.get('play'); } catch { return false; } })();
  const backToList = (e) => { if (fromList) { e.preventDefault(); history.back(); } };
  $('pk-back').addEventListener('click', backToList);
  const key = `quiz.run.${playId}.${params.get('q') || params.get('c') || ''}`;
  let run = PK.store.get(key, null);
  // A finished quiz starts again when it is opened afresh. Coming back to it from a Revise link,
  // or reloading the page, keeps the score on screen.
  const arrival = (performance.getEntriesByType('navigation')[0] || {}).type;
  const cameBack = arrival === 'back_forward' || arrival === 'reload';
  if (own) {
    if (!run || !run.order || !run.order.length || !cameBack) run = ownRun();
    if (!run) {
      $('play-title').textContent = title;
      $('play-count').textContent = '';
      $('play-card').innerHTML = `<p class="qz-msg">${own.none}</p><div class="btn-row qz-actions"><a class="btn primary qz-big" href="${own.back[0]}">${own.back[1]}</a></div>`;
      return;
    }
    useOwn(run);
  } else if (!run || run.ids.join() !== ids.join() || (run.i >= run.order.length && !cameBack)) run = newRun(ids);
  // A student's own quiz: picked afresh each time, with any made-up questions kept with it
  function ownRun() {
    const pick = own.pick();
    if (!pick.ids.length) return null;
    const { ids: list, ...rest } = pick;
    return { ...newRun(list), order: list, ...rest };
  }
  function useOwn(r) {
    Object.values(r.made || {}).forEach((q) => BY_ID.set(q.id, q));
    r.order = r.order.filter((id) => BY_ID.has(id));
  }
  function newRun(list) {
    const seed = Math.floor(Math.random() * 1e9);
    const order = params.get('o') === '1' ? shuffled(list, rng(seed)) : list.slice();
    return { ids: list, order, seed, i: 0, res: {} };
  }
  const save = () => PK.store.set(key, run);
  const progress = () => $('play-progress').style.setProperty('--p', `${(Object.keys(run.res).length / run.order.length) * 100}%`);
  $('play-title').textContent = title;
  document.title = `${title} · Mr Lane's Physics Lab`;

  function render() {
    const total = run.order.length;
    progress();
    if (run.i >= total) return renderEnd();
    const q = BY_ID.get(run.order[run.i]);
    $('play-count').textContent = `Question ${run.i + 1} of ${total}`;
    QZ.card($('play-card'), q, {
      res: run.res[q.id],
      seed: run.seed + run.i * 7919,
      keepOrder: params.get('a') === '0',
      onResult: (res) => {
        run.res[q.id] = res; save(); progress();
        // Wrong answers go on the list for Practise my mistakes. Getting one right there takes it off.
        if (res.ok === false) PK.mistakes.add(q.id); else if (res.ok && playId === 'mistakes') PK.mistakes.remove(q.id);
      },
      nextLabel: run.i + 1 < total ? 'Next question →' : 'See my score',
      onNext: () => { run.i++; save(); render(); window.scrollTo(0, 0); },
    });
  }

  // A wrong answer links to the tool that teaches it, if there is one
  function reviseLink(q) {
    const tool = toolFor(q);
    return tool ? `<br><a class="qz-revise" href="${q.pg}.html?fromquiz=1">Revise this: ${esc(tool.name)} →</a>` : '';
  }

  function renderEnd() {
    const total = run.order.length;
    const right = run.order.filter((id) => run.res[id] && run.res[id].ok).length;
    const pct = Math.round((right / total) * 100);
    $('play-count').textContent = 'Finished';
    const wrong = run.order.filter((id) => !(run.res[id] && run.res[id].ok));
    const msg = pct === 100 ? 'Perfect score!' : pct >= 80 ? 'Great work.' : pct >= 50 ? 'Good effort. Have another go at the ones you missed.' : 'Keep going: try the ones you missed again.';
    $('play-card').innerHTML = `<div class="qz-end">
      <p class="qz-score"><b>${right}</b> out of ${total}</p>
      <p class="qz-msg">${own ? own.message(run, msg) : msg}</p>
      ${own && own.after ? own.after(run) : ''}
      <ol class="qz-review">${run.order.map((id) => { const q = BY_ID.get(id), r = run.res[id] || {}; return `<li class="${r.ok ? 'good' : 'bad'}"><span class="mk" aria-label="${r.ok ? 'right' : 'wrong'}">${r.ok ? '✓' : '✗'}</span> ${esc(q.q)}${r.ok ? '' : `<br><small>Answer: ${esc(answerText(q))}</small>${reviseLink(q)}`}</li>`; }).join('')}</ol>
      <div class="btn-row qz-actions">${own ? own.buttons(wrong.length) : `${wrong.length ? '<button class="btn primary qz-big" id="qz-redo">Try the ones I got wrong</button>' : ''}<button class="btn qz-big" id="qz-again">Start again</button><a class="btn ${wrong.length ? '' : 'primary '}qz-big" id="qz-back" href="quiz.html">Back to all quizzes</a>`}</div>
    </div>`;
    if (own && own.after) PKCheck.listen($('play-card'));
    const top = () => { save(); render(); window.scrollTo(0, 0); };
    if ($('qz-redo')) $('qz-redo').addEventListener('click', () => { run = { ...run, ...newRun(run.ids), order: wrong }; top(); });
    if ($('qz-again')) $('qz-again').addEventListener('click', () => { run = own ? ownRun() || run : newRun(run.ids); if (own) useOwn(run); top(); });
    $('qz-back').addEventListener('click', backToList);
  }
  render();
}

// =====================================================================
// Teacher and revision view: choose a quiz, try it, or show its QR code on the board
// =====================================================================
function startTeacher() {
  const qTopics = (ids) => [...new Set(ids.map((id) => BY_ID.get(id).topic))];
  const tagHtml = (t) => `<span class="tag qz-tag" style="--c:var(${topicColour(t)})">${esc(topicName(t))}</span>`;
  let level = PK.store.get('quiz.level', 'all');
  const levelOk = (lv) => level === 'all' || lv === level || lv === 'both' || lv === 'mixed';

  // The questions in a quiz that suit the chosen course and tier, and a note on any left out.
  // Year 7 and 8 quizzes are for KS3, so nothing is left out of those
  function forMe(z) {
    const qs = z.qs.filter((id) => /^Year [78]\b/.test(z.folder) || QZ.fitsCourse(BY_ID.get(id), level)), out = z.qs.map((id) => BY_ID.get(id)).filter((q) => !qs.includes(q.id));
    const why = [out.some((q) => q.ht && PK.study.tier() === 'foundation') && 'Higher', out.some((q) => q.po && PK.study.course() === 'combined') && 'Physics only'].filter(Boolean).join(' or ');
    return { ...z, qs, left: out.length ? `${count(out.length, `${why} question`)} left out` : '', whole: !out.length };
  }

  // --- Department quizzes, laid out like the Showbie library: Year › folder › quiz ---
  const opened = new Set(PK.store.get('quiz.open', []) || []);
  const plural = (n) => `${n} quiz${n === 1 ? '' : 'zes'}`;
  const row = (z) => `<div class="qz-row">
        <div class="qz-row-main"><button class="qz-title" data-preview="${z.id}" aria-haspopup="dialog">${esc(z.title)}</button><span class="note">${count(z.qs.length, 'question')}${z.left ? ` (${z.left})` : ''} · <button class="linkish" data-preview="${z.id}" aria-haspopup="dialog">See the questions</button></span><div class="qz-tags">${levelTag(z.lv)}${qTopics(z.qs).map(tagHtml).join('')}</div></div>
        <div class="btn-row"><button class="btn" data-try="${z.id}">Try it</button><button class="btn primary" data-board="${z.id}">Show on board</button></div>
      </div>`;
  function renderList() {
    const term = norm($('qz-search').value);
    const years = new Map();   // "Year 7" → { loose: [quizzes], folders: Map(name → [quizzes]) }
    for (const all of BANK.quizzes) {
      const z = forMe(all), lv = quizLevel(all.qs);
      if (!levelOk(lv) || !z.qs.length) continue;
      const hay = norm(`${z.title} ${z.folder} ${z.qs.map((id) => BY_ID.get(id).q).join(' ')}`);
      if (term && !hay.includes(term)) continue;
      const [year, ...rest] = z.folder.split(' · ');
      if (!years.has(year)) years.set(year, { loose: [], folders: new Map() });
      const y = years.get(year), sub = rest.join(' · ');
      if (!sub) y.loose.push({ ...z, lv });
      else { if (!y.folders.has(sub)) y.folders.set(sub, []); y.folders.get(sub).push({ ...z, lv }); }
    }
    const yearNum = (y) => Number((y.match(/\d+/) || [99])[0]);
    const isOpen = (key) => (term || opened.has(key) ? ' open' : '');
    $('qz-list').innerHTML = years.size ? [...years].sort((a, b) => yearNum(a[0]) - yearNum(b[0])).map(([year, y]) => {
      const n = y.loose.length + [...y.folders.values()].reduce((s, l) => s + l.length, 0);
      // Folders first, then the quizzes that sit loose in the year, as Showbie lists them
      return `<details class="qz-year" data-key="${esc(year)}"${isOpen(year)}>
        <summary><h3>${esc(year)}</h3><span class="note">${plural(n)}</span></summary>
        ${[...y.folders].map(([sub, list]) => { const key = `${year} · ${sub}`; return `<details class="qz-group" data-key="${esc(key)}"${isOpen(key)}>
          <summary><h4>${esc(sub)}</h4><span class="note">${plural(list.length)}</span></summary>${list.map(row).join('')}</details>`; }).join('')}
        ${y.loose.map(row).join('')}
      </details>`;
    }).join('') : '<p class="note">No quizzes match.</p>';
    setOpenAll();
  }
  function setOpenAll() { $('qz-openall').textContent = $('qz-list').querySelector('details:not([open])') ? 'Open all' : 'Close all'; }
  $('qz-search').addEventListener('input', renderList);
  // Remember which years and folders are open (not while searching, which opens everything it finds)
  $('qz-list').addEventListener('toggle', (e) => {
    const d = e.target;
    if (!d.matches || !d.matches('details[data-key]') || norm($('qz-search').value)) return;
    if (d.open) opened.add(d.dataset.key); else opened.delete(d.dataset.key);
    PK.store.set('quiz.open', [...opened]);
    setOpenAll();
  }, true);
  $('qz-openall').addEventListener('click', () => {
    const open = $('qz-openall').textContent === 'Open all';
    $('qz-list').querySelectorAll('details[data-key]').forEach((d) => { d.open = open; });
  });
  $('qz-list').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const all = BANK.quizzes.find((x) => x.id === (b.dataset.try || b.dataset.board || b.dataset.preview));
    if (!all) return;
    const z = forMe(all), url = () => playUrl(z.whole ? { play: z.id } : { play: 'mix', q: z.qs.join('.'), t: z.title });
    if (b.dataset.preview) showPreview(z.title, z.qs, () => { location.href = url(); }, () => showBoard(z.title, z.qs.length, url()), b);
    else if (b.dataset.try) location.href = url(); else showBoard(z.title, z.qs.length, url());
  });

  // --- Build by topic ---
  const picked = new Set(PK.store.get('quiz.tools', []) || []);
  let byTool = new Map();
  function sortByTool() {
    byTool = new Map();
    for (const q of BANK.questions) {
      if (!QZ.fitsLevel(q, level) || !QZ.fitsCourse(q, level)) continue;
      const k = `${q.topic}|${q.tool}`;
      if (!byTool.has(k)) byTool.set(k, []);
      byTool.get(k).push(q.id);
    }
  }
  // A tool can be listed under more than one topic (catalogue `also`); its questions are filed under its main topic
  const toolKey = (x) => `${x.topic}|${x.name}`;
  const toolsIn = (id) => TOOLS.filter((x) => (x.topic === id || (x.also || []).includes(id)) && byTool.has(toolKey(x)));
  function renderBuild() {
    sortByTool();
    const topics = TOPICS.filter((t) => toolsIn(t.id).length);
    $('qz-build').innerHTML = topics.map((t) => {
      const tools = toolsIn(t.id);
      const allOn = tools.every((x) => picked.has(toolKey(x)));
      return `<fieldset class="qz-topic" style="--c:var(${t.colour})"><legend><label class="toggle"><input type="checkbox" data-topic="${t.id}" ${allOn ? 'checked' : ''}> ${esc(t.name)}</label></legend>
        <div class="qz-tools">${tools.map((x) => { const k = toolKey(x); return `<label class="toggle"><input type="checkbox" data-tool="${esc(k)}" ${picked.has(k) ? 'checked' : ''}> ${esc(x.name)} <span class="note">(${byTool.get(k).length})</span></label>`; }).join('')}</div></fieldset>`;
    }).join('') || '<p class="note">No questions at this level yet.</p>';
    updateCount();
  }
  function pool() { return [...picked].flatMap((k) => byTool.get(k) || []); }
  function updateCount() {
    const n = pool().length;
    $('qz-pool').textContent = n ? `${n} question${n === 1 ? '' : 's'} to choose from.` : 'Tick at least one topic.';
    $('qz-build-board').disabled = !n; $('qz-build-try').disabled = !n; $('qz-build-preview').disabled = !n;
  }
  $('qz-build').addEventListener('change', (e) => {
    const el = e.target;
    if (el.dataset.topic) {
      toolsIn(el.dataset.topic).forEach((x) => { if (el.checked) picked.add(toolKey(x)); else picked.delete(toolKey(x)); });
    } else if (el.dataset.tool) {
      if (el.checked) picked.add(el.dataset.tool); else picked.delete(el.dataset.tool);
    }
    if (el.dataset.topic || el.dataset.tool) renderBuild();   // a tool can appear under two topics, so redraw both
    PK.store.set('quiz.tools', [...picked]);
    updateCount();
  });
  function buildMix() {
    const all = pool(), n = $('qz-n').value === 'all' ? all.length : Math.min(Number($('qz-n').value), all.length);
    const ids = shuffled(all, rng(Math.floor(Math.random() * 1e9))).slice(0, n);
    const names = [...new Set(ids.map((id) => topicName(BY_ID.get(id).topic)))];
    const title = names.length <= 2 ? `${names.join(' and ')} quiz` : 'Mixed physics quiz';
    return { ids, title, url: playUrl({ play: 'mix', q: ids.join('.'), t: title }) };
  }
  $('qz-build-board').addEventListener('click', () => { const m = buildMix(); showBoard(m.title, m.ids.length, m.url); });
  $('qz-build-try').addEventListener('click', () => { location.href = buildMix().url; });
  $('qz-build-preview').addEventListener('click', (e) => {
    const m = buildMix();
    showPreview(m.title, m.ids, () => { location.href = m.url; }, () => showBoard(m.title, m.ids.length, m.url), e.currentTarget, 'These are picked at random, so you get a different set each time you press Preview.');
  });

  // --- Level: all, KS3 or GCSE. Then the GCSE course and tier, shared with the Revision checklist ---
  const lvBox = $('qz-level');
  const mineBox = $('qz-sets').querySelectorAll('[data-study]');
  const showLevel = () => {
    lvBox.querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.lv === level)));
    mineBox.forEach((g) => {
      g.closest('.qz-set').hidden = level === 'ks3';
      g.querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.v === PK.study[g.dataset.study]())));
    });
  };
  mineBox.forEach((g) => g.addEventListener('click', (e) => {
    const b = e.target.closest('.chip'); if (!b) return;
    PK.study.set(g.dataset.study, b.dataset.v);
    showLevel(); renderList(); renderBuild();
  }));
  lvBox.addEventListener('click', (e) => {
    const b = e.target.closest('.chip'); if (!b) return;
    level = b.dataset.lv; PK.store.set('quiz.level', level);
    showLevel(); renderList(); renderBuild();
  });
  showLevel();

  // --- Tabs ---
  const tabs = $('qz-tabs');
  tabs.addEventListener('click', (e) => {
    const b = e.target.closest('.chip'); if (!b) return;
    tabs.querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-pressed', String(c === b)));
    $('qz-pane-list').hidden = b.dataset.t !== 'list';
    $('qz-pane-build').hidden = b.dataset.t !== 'build';
    const mine = b.dataset.t === 'mistakes';
    $('qz-pane-mine').hidden = !mine;
    $('qz-class').hidden = $('qz-sets').hidden = mine;
    // The address opens this list again, and going back to it from a quiz does too
    const u = new URL(location.href);
    u.hash = mine ? 'mistakes' : '';
    history.replaceState(null, '', u.toString().replace(/#$/, ''));
    if (mine) renderMine(); else PK.store.set('quiz.tab', b.dataset.t);
  });

  // --- My mistakes: every question they've got wrong, until they get it right here ---
  function renderMine() {
    const list = myMistakes(), n = list.length;
    $('qz-mine-n').textContent = n ? ` (${n})` : '';
    $('qz-mine-go').hidden = $('qz-mine-clear').hidden = !n;
    $('qz-mine-go').textContent = n > PER_QUIZ ? `Practise ${PER_QUIZ} of them` : n === 1 ? 'Practise it now' : `Practise all ${n}`;
    if (!n) {
      $('qz-mine').innerHTML = '<p class="qz-none">There’s nothing on your list yet. Try a quiz, or the Practice questions on any tool, and anything you get wrong will be waiting here.</p>';
      return;
    }
    const topics = TOPICS.filter((t) => list.some(([, q]) => q.topic === t.id));
    $('qz-mine').innerHTML = topics.map((t) => `<section class="qz-topic" style="--c:var(${t.colour})"><h3>${esc(t.name)}</h3><ul class="qz-mine-list">${list.filter(([, q]) => q.topic === t.id).map(([m, q]) => {
      const tool = toolFor(q);
      return `<li><div>${m.c ? `<span class="note">Calculation, with new numbers each time</span><br>` : ''}${esc(q.q)}${tool ? `<br><a class="qz-revise" href="${q.pg}.html?fromquiz=mistakes">Revise this: ${esc(tool.name)} →</a>` : ''}</div><button class="btn" data-drop="${esc(m.id)}" aria-label="Take this question off the list">Remove</button></li>`;
    }).join('')}</ul></section>`).join('');
  }
  $('qz-mine').addEventListener('click', (e) => {
    const b = e.target.closest('[data-drop]'); if (!b) return;
    PK.mistakes.remove(b.dataset.drop); renderMine();
  });
  $('qz-mine-go').addEventListener('click', () => { location.href = 'quiz.html?play=mistakes'; });
  $('qz-mine-clear').addEventListener('click', () => {
    if (window.confirm('Take every question off your list? This can’t be undone.')) { PK.mistakes.clear(); renderMine(); }
  });
  renderMine();
  const openMine = () => tabs.querySelector('[data-t="mistakes"]').click();
  window.addEventListener('pageshow', (e) => { if (e.persisted) renderMine(); });   // back from the quiz
  window.addEventListener('hashchange', () => { if (location.hash === '#mistakes') openMine(); });
  if (PK.initialHash === '#mistakes') openMine();
  else if (PK.store.get('quiz.tab', 'list') === 'build') tabs.querySelector('[data-t="build"]').click();
  $('qz-total').textContent = `${BANK.quizzes.length} quizzes, ${BANK.questions.length} questions`;
  renderList();
  renderBuild();
}

function playUrl(p) {
  const u = new URL(location.href);
  u.search = ''; u.hash = '';
  for (const [k, v] of Object.entries(p)) u.searchParams.set(k, v);
  if ($('qz-order') && $('qz-order').checked) u.searchParams.set('o', '1');
  return u.toString();
}

// ---------- Preview: every question in a quiz, answers hidden until asked for ----------
function showPreview(title, ids, onTry, onBoard, opener, note) {
  const kind = { mc: 'Choose one', multi: 'Tick all that apply', tf: 'True or false', short: 'Type the answer', num: 'Calculate', open: 'Written answer' };
  const items = ids.map((id) => BY_ID.get(id)).filter(Boolean).map((q) => {
    let opts = '';
    if (q.type === 'mc' || q.type === 'multi') opts = `<ul class="qz-p-opts">${q.opts.map((o, k) => `<li${q.ans.includes(k) ? ' class="qz-p-right"' : ''}>${esc(o)}</li>`).join('')}</ul>`;
    return `<li><p class="qz-p-q">${esc(q.q)} <span class="note">(${kind[q.type] || ''} · ${QZ.levelName(q.lv)})</span></p>${QZ.imgHtml(q, 'qz-img qz-p-img')}${opts || `<p class="qz-p-ans"><b>Answer:</b> ${esc(answerText(q))}</p>`}</li>`;
  }).join('');
  const m = document.createElement('div');
  m.className = 'pk-modal'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-labelledby', 'qz-p-title');
  m.innerHTML = `<div class="pk-modal-box qz-preview">
      <h2 id="qz-p-title">${esc(title)}</h2>
      <p class="note" style="margin-top:0">${ids.length} question${ids.length === 1 ? '' : 's'}${note ? `. ${esc(note)}` : ''}</p>
      <label class="toggle"><input type="checkbox" id="qz-p-show"> Show the answers</label>
      <ol class="qz-p-list">${items}</ol>
      <div class="btn-row qz-p-bar">
        <button class="btn" id="qz-p-close">Close</button>
        <button class="btn" id="qz-p-try">Try it</button>
        <button class="btn primary" id="qz-p-board">Show on board</button>
      </div></div>`;
  document.body.appendChild(m);
  QZ.fillImgs(m);
  const close = () => { m.remove(); document.removeEventListener('keydown', onKey); if (opener) opener.focus(); };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', onKey);
  m.addEventListener('click', (e) => { if (e.target === m) close(); });
  m.querySelector('#qz-p-show').addEventListener('change', (e) => m.querySelector('.qz-preview').classList.toggle('qz-p-answers', e.target.checked));
  m.querySelector('#qz-p-close').addEventListener('click', close);
  m.querySelector('#qz-p-try').addEventListener('click', () => { close(); onTry(); });
  m.querySelector('#qz-p-board').addEventListener('click', () => { close(); onBoard(); });
  m.querySelector('#qz-p-close').focus();
}

// ---------- The board: a big QR code for the class to scan ----------
function showBoard(title, n, url) {
  const m = document.createElement('div');
  m.className = 'qz-board'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-label', `QR code for ${title}`);
  m.innerHTML = `<div class="qz-board-inner">
      <h1>${esc(title)}</h1>
      <p class="qz-board-sub">${n} question${n === 1 ? '' : 's'} · Scan with your iPad camera</p>
      <div class="qz-board-qr"><canvas aria-label="QR code"></canvas><p class="note" id="qz-qr-msg">Making the QR code…</p></div>
      <p class="qz-board-link">${esc(url.replace(/^https?:\/\//, ''))}</p>
    </div>
    <div class="p-bar qz-board-bar"><button class="btn" id="qz-copy">Copy link</button><button class="btn primary" id="qz-close">Close</button></div>`;
  document.body.appendChild(m);
  const close = () => { m.remove(); document.removeEventListener('keydown', onKey); };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', onKey);
  m.querySelector('#qz-close').addEventListener('click', close);
  m.querySelector('#qz-copy').addEventListener('click', () => PK.copyLink(url));
  const bar = m.querySelector('.qz-board-bar');
  if (typeof PQ !== 'undefined' && PQ.presentTools) PQ.presentTools(m, bar);
  m.querySelector('#qz-close').focus();
  const draw = () => {
    if (!PK.qr) return setTimeout(draw, 100);
    PK.qr.load().then(() => {
      const ok = PK.qr.draw(m.querySelector('canvas'), url);
      m.querySelector('#qz-qr-msg').textContent = ok ? '' : 'This link is too long for a QR code. Use Copy link instead.';
    }).catch(() => { m.querySelector('#qz-qr-msg').textContent = 'The QR code couldn’t be made (are you offline?). Use Copy link instead.'; m.querySelector('canvas').hidden = true; });
  };
  draw();
}
