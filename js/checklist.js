// Revision checklist: every GCSE Physics spec point (js/checklist-data.js), marked red, amber or green
// by the student. Marks are saved on this device only, and can be saved to a CSV file and loaded again.
// A code from a teacher's test results sheet can mark points too.
// The quizzes on red and amber points, or on one point, are played by js/quiz.js (quiz.html?play=gaps
// or ?play=point).
/* global TOOLS, PKCheck */
PK.header({ title: 'Revision checklist' });

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const opened = new Set(PK.store.get('check.open', ['4.1']) || []);
let show = 'all';   // 'all', 'none' (not marked) or a colour

// The tools that teach a point, from each tool's own spec list
const toolName = (page) => (TOOLS.find((t) => t.href && t.href.split('#')[0] === `tools/${page}.html`) || {}).name;
function toolsFor(code) {
  const pages = window.SPEC_INDEX.filter((t) => t.course === 'physics' && t.spec.some((s) => s.code === code && PKCheck.fits(s.po, s.ht))).map((t) => t.page);
  return pages.map((p) => [p, toolName(p)]).filter(([, name]) => name);
}

// ---------- Progress ----------
const tally = (points) => {
  const m = PKCheck.marks(), n = { g: 0, a: 0, r: 0 };
  points.forEach((p) => { if (m[p.c]) n[m[p.c]]++; });
  return { ...n, all: points.length, none: points.length - n.g - n.a - n.r };
};
const stack = (n) => `<span class="ck-stack" aria-hidden="true">${['g', 'a', 'r'].map((k) => `<i class="${k}" style="width:${(n[k] / n.all) * 100}%"></i>`).join('')}</span>`;
const inTopic = (id) => PKCheck.points().filter((p) => p.c.startsWith(`${id}.`));
const topicsNow = () => window.CHECKLIST_TOPICS.filter((t) => inTopic(t.id).length);
const markedText = (n) => (n.none ? `${n.all - n.none} of ${n.all} marked` : `All ${n.all} marked`);

function renderProgress() {
  const n = tally(PKCheck.points());
  $('ck-total').innerHTML = `${stack(n)}<p class="ck-counts">${[['g', 'green'], ['a', 'amber'], ['r', 'red']].map(([k, w]) => `<span><span class="rag-dot ${k}" aria-hidden="true"></span><b>${n[k]}</b> ${w}</span>`).join('')}<span><span class="rag-dot" aria-hidden="true"></span><b>${n.none}</b> not marked yet</span></p>`;
  $('ck-topics').innerHTML = topicsNow().map((t) => `<button type="button" data-go="${t.id}">${esc(t.name)}${stack(tally(inTopic(t.id)))}</button>`).join('');
  document.querySelectorAll('.ck-topic').forEach((d) => {
    const k = tally(inTopic(d.dataset.id));
    d.querySelector('.ck-mini').innerHTML = stack(k);
    d.querySelector('summary .note').textContent = markedText(k);
  });
  // What to do next
  $('ck-save').disabled = !Object.keys(PKCheck.marks()).length;
  const wrong = PK.mistakes.list().length;
  $('ck-red').hidden = !n.r;
  $('ck-amber').hidden = !n.a;
  $('ck-amber').textContent = n.r ? 'Reds and ambers' : 'Quiz me on my ambers';
  $('ck-amber').classList.toggle('primary', !n.r);
  $('ck-wrong').hidden = !wrong;
  $('ck-gaptext').textContent = n.r || n.a
    ? 'Get 10 questions on the points you’re least sure of, a few points at a time. At the end, mark those points again.'
    : n.none === n.all ? 'Start with the list below. Mark each point red, amber or green, and be honest! Then come back here for a quiz on your gaps.'
      : n.none ? 'No gaps so far. Keep going down the list.' : 'Every point is green. Keep them that way with a quick quiz now and then.';
}

// ---------- The list ----------
const TAGS = { rp: '<span class="tag rp">Required practical</span>', po: '<span class="tag po">Physics only</span>', ht: '<span class="tag ht">Higher</span>' };
const tags = (o) => ['po', 'ht', 'rp'].filter((k) => o[k]).map((k) => ` ${TAGS[k]}`).join('');
function row(p) {
  const tools = toolsFor(p.c);
  return `<article class="ck-row">
      <div>
        <h4>${esc(p.t)} <span class="ck-code">${p.c}</span>${tags(p)}</h4>
        <p class="ck-can">I can…</p>
        <ul>${PKCheck.lines(p).map((l) => `<li>${esc(l.text)}${tags({ ...l, po: l.po && !p.po, ht: l.ht && !p.ht })}</li>`).join('')}</ul>
        <div class="ck-links"><a class="tag quiz" href="quiz.html?play=point&amp;c=${p.c}">Quiz me on this</a>${tools.map(([pg, name]) => `<a class="tag" href="${pg}.html?fromquiz=checklist">${esc(name)}</a>`).join('')}</div>
      </div>
      ${PKCheck.buttons(p.c)}
    </article>`;
}
function render() {
  const m = PKCheck.marks(), fits = (p) => show === 'all' || (show === 'none' ? !m[p.c] : m[p.c] === show);
  const html = topicsNow().map((t) => {
    const list = inTopic(t.id).filter(fits);
    if (!list.length) return '';
    return `<details class="ck-topic" data-id="${t.id}" style="--c:var(${t.colour})"${show !== 'all' || opened.has(t.id) ? ' open' : ''}>
      <summary><h3>${esc(t.name)}</h3><span class="ck-mini"></span><span class="note"></span></summary>${list.map(row).join('')}</details>`;
  }).join('');
  const none = { none: 'You’ve marked every point.', r: 'Nothing is red.', a: 'Nothing is amber.', g: 'Nothing is green yet.' };
  $('ck-list').innerHTML = html || `<p class="ck-none">${none[show]}</p>`;
  for (const [id, v] of [['ck-course', PKCheck.course()], ['ck-tier', PKCheck.tier()], ['ck-show', show]]) $(id).querySelectorAll('.chip').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === v)));
  renderProgress();
  setOpenAll();
}
const setOpenAll = () => {
  $('ck-openall').hidden = !document.querySelector('.ck-topic');
  $('ck-openall').textContent = document.querySelector('.ck-topic:not([open])') ? 'Open all' : 'Close all';
};

$('ck-key').innerHTML = ['r', 'a', 'g'].map((k) => `<span><span class="rag-dot ${k}" aria-hidden="true"></span><b>${PKCheck.NAMES[k]}</b> ${PKCheck.MEANS[k]}</span>`).join('');

// ---------- Controls ----------
const chips = (id, set) => $(id).addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (b) { set(b.dataset.v); render(); } });
chips('ck-course', (v) => PK.store.set('check.course', v));
chips('ck-tier', (v) => PK.store.set('check.tier', v));
chips('ck-show', (v) => { show = v; });
PKCheck.listen($('ck-list'), () => { said(''); renderProgress(); });   // a point stays in view after it's marked, whatever is being shown
$('ck-list').addEventListener('toggle', (e) => {
  const d = e.target;
  if (!d.matches || !d.matches('.ck-topic')) return;
  if (show === 'all') { if (d.open) opened.add(d.dataset.id); else opened.delete(d.dataset.id); PK.store.set('check.open', [...opened]); }
  setOpenAll();
}, true);
$('ck-openall').addEventListener('click', () => {
  const open = $('ck-openall').textContent === 'Open all';
  document.querySelectorAll('.ck-topic').forEach((d) => { d.open = open; });
});
$('ck-topics').addEventListener('click', (e) => {
  const b = e.target.closest('[data-go]'); if (!b) return;
  if (show !== 'all') { show = 'all'; opened.add(b.dataset.go); render(); }
  const d = document.querySelector(`.ck-topic[data-id="${b.dataset.go}"]`);
  d.open = true;
  const top = d.getBoundingClientRect().top + window.scrollY - document.querySelector('.site-header').offsetHeight - 8;
  window.scrollTo({ top, behavior: 'smooth' });
});
$('ck-clear').addEventListener('click', () => {
  if (window.confirm('Clear every red, amber and green mark on this device? This can’t be undone.')) { PK.store.set('check.rag', {}); said(''); render(); }
});

// ---------- Saving the marks to a file, and loading them again ----------
// A CSV file, which also opens as a table in Excel or Numbers. One row for each point in the student's
// course, with the course and tier on every row so that loading the file can put those back too.
const COURSES = { combined: 'Combined Science', physics: 'GCSE Physics' }, TIERS = { foundation: 'Foundation', higher: 'Higher' };
const cell = (s) => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
function marksFile() {
  const m = PKCheck.marks(), mine = new Set(PKCheck.points());
  const topic = (c) => window.CHECKLIST_TOPICS.find((t) => c.startsWith(`${t.id}.`)).name;
  const rows = window.CHECKLIST.filter((p) => mine.has(p) || m[p.c])
    .map((p) => [`AQA ${p.c}`, topic(p.c), p.t, PKCheck.NAMES[m[p.c]] || 'Not marked', COURSES[PKCheck.course()], TIERS[PKCheck.tier()]]);
  const text = [['Spec point', 'Topic', 'Name', 'My mark', 'Course', 'Tier'], ...rows].map((r) => r.map(cell).join(',')).join('\r\n');
  const d = new Date(), two = (n) => String(n).padStart(2, '0');
  // Excel needs the mark at the start to show letters such as ’ properly
  return new File([`\ufeff${text}\r\n`], `Physics revision checklist ${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}.csv`, { type: 'text/csv' });
}
// An iPad saves through its share menu (Save to Files). Everything else downloads the file.
const isIPad = () => navigator.maxTouchPoints > 1 && /iPad|iPhone|Macintosh/.test(navigator.userAgent);
async function saveMarks() {
  const file = marksFile();
  if (isIPad() && navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; }   // closed without saving
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file); a.download = file.name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  said(`Saved as “${file.name}”. Look in your downloads.`);
}
// Reads the file by what's in each row, not by the order of the columns, in case it has been changed
// and saved again in Excel or Numbers (which can also swap the commas for semicolons or tabs).
function readMarks(text) {
  const out = { marks: {}, points: 0 }, find = (names, s) => Object.keys(names).find((k) => names[k].toLowerCase() === s);
  for (const line of text.replace(/^\ufeff/, '').split(/\r\n|\r|\n/)) {
    const cells = (line.match(/"(?:[^"]|"")*"|[^,;\t]+/g) || []).map((s) => s.replace(/^\s*"|"\s*$/g, '').replace(/""/g, '"').trim());
    const point = window.CHECKLIST.find((p) => cells.some((s) => s.replace(/^AQA\s*/i, '') === p.c)) || window.CHECKLIST.find((p) => cells.includes(p.t));
    if (!point) continue;
    out.points++;
    for (const s of cells.map((x) => x.toLowerCase())) {
      const v = find(PKCheck.NAMES, s);
      if (v) out.marks[point.c] = v;
      out.course = find(COURSES, s) || out.course; out.tier = find(TIERS, s) || out.tier;
    }
  }
  return out;
}
const marksWord = (n) => `${n} mark${n === 1 ? '' : 's'}`;
async function loadMarks(file) {
  let got = { marks: {}, points: 0 };
  if (file.size < 1e6) try { got = readMarks(await file.text()); } catch { /* can't be read */ }
  const codes = Object.keys(got.marks), now = PKCheck.marks();
  if (!got.points) { said('There are no checklist marks in that file. Choose a CSV file that was saved from this page.'); return; }
  if (!codes.length) { said('Nothing in that file is marked yet, so nothing has changed.'); return; }
  const course = got.course || PKCheck.course(), tier = got.tier || PKCheck.tier();
  const moved = course !== PKCheck.course() || tier !== PKCheck.tier();
  const differ = codes.filter((c) => now[c] && now[c] !== got.marks[c]).length, fresh = codes.filter((c) => !now[c]).length;
  if (!differ && !fresh && !moved) { said('Those marks are already here, so nothing has changed.'); return; }
  putMarks(got.marks, course, tier, `Loaded ${marksWord(codes.length)} from your file.${differ ? ` ${differ} replaced a different mark.` : ''}${moved ? ` You’re now on ${COURSES[course]}, ${TIERS[tier]}.` : ''}`);
}
// Marks the points in a file or a test code. Points that aren't in it keep the mark they have.
function putMarks(marks, course, tier, message, at) {
  const before = [['check.rag', PKCheck.marks()], ['check.course', PKCheck.course()], ['check.tier', PKCheck.tier()]];
  PK.store.set('check.rag', { ...PKCheck.marks(), ...marks });
  PK.store.set('check.course', course); PK.store.set('check.tier', tier);
  PK.keep();
  render();
  said(message, () => {
    before.forEach(([k, v]) => PK.store.set(k, v));
    render();
    said('Undone. Your marks are back as they were.', null, at);
  }, at);
}

// ---------- Results from a test ----------
// The code on a test results sheet, made by a formula in the teacher's spreadsheet. It holds the number of
// each topic in the test, red ones first, then amber, then green. A code is QLA, then pairs of
// characters, each pair a number in base 36: the reds, ZZ, the ambers, ZZ, the greens, then a check.
// The check is every topic number times 1, 2 or 3 (red, amber or green), added up, and the remainder
// after dividing by 1291. The formula is in every teacher's workbook, so this can't change.
// Which topics (R and three digits) go with each spec point:
const TEST_TOPICS = {};
`4.1.1.1 180 393; 4.1.1.2 704 751 802; 4.1.1.3 251 544; 4.1.1.4 602; 4.1.2.1 312 384 606 996; 4.1.2.2 593 666; 4.1.3
  476 496 911; 4.2.1.1 780 955; 4.2.1.2 274; 4.2.1.3 779 831; 4.2.1.4 238 439 658 959; 4.2.2 302 409 752; 4.2.3.1 121
  499; 4.2.3.2 121 361; 4.2.4.1 773; 4.2.4.2 144 145 490 815; 4.2.4.3 507; 4.2.5.1 147; 4.2.5.2 151; 4.3.1.1 128 136
  161 252; 4.3.1.2 791; 4.3.2.1 621; 4.3.2.2 527; 4.3.2.3 641 927; 4.3.3.1 614; 4.3.3.2 951; 4.3.3.3 989; 4.4.1.1 139
  767; 4.4.1.2 548 767 889; 4.4.1.3 617; 4.4.2.1 326 549 694 937; 4.4.2.2 193; 4.4.2.3 905; 4.4.2.4 661; 4.4.3.1 690;
  4.4.3.2 316; 4.4.3.3 316 388; 4.4.4.1 345 370; 4.4.4.2 851; 4.5.1.1 197; 4.5.1.2 853; 4.5.1.3 590; 4.5.1.4 589 744;
  4.5.2 307; 4.5.3 337 353 494 598; 4.5.4 324 473 563; 4.5.5.1.1 564; 4.5.5.1.2 129 817; 4.5.5.2 480; 4.5.6.1.1 314;
  4.5.6.1.2 374; 4.5.6.1.3 639; 4.5.6.1.4 908; 4.5.6.1.5 112 176 663 760 799; 4.5.6.2.1 893; 4.5.6.2.2 138 149 597;
  4.5.6.2.3 519; 4.5.6.3.1 823; 4.5.6.3.2 134; 4.5.6.3.3 107; 4.5.6.3.4 107; 4.5.7.1 980; 4.5.7.2 695; 4.5.7.3 554
  870; 4.6.1.1 186; 4.6.1.2 103 452 569 625 803; 4.6.1.3 233 241; 4.6.1.4 803; 4.6.1.5 382 762; 4.6.2.1 288; 4.6.2.2
  699 992; 4.6.2.3 556 919; 4.6.2.4 993; 4.6.2.5 198 648 724; 4.6.2.6 488; 4.6.3.1 968; 4.6.3.2 553 709; 4.7.1.1 847
  882; 4.7.1.2 847; 4.7.2.1 342 344; 4.7.2.2 206 766; 4.7.2.3 931; 4.7.2.4 247; 4.7.3.1 717; 4.7.3.2 571; 4.7.3.3 247;
  4.7.3.4 116 224 510; 4.8.1.1 540 935; 4.8.1.2 540; 4.8.1.3 872; 4.8.2 718 789`.split(/;\s+/).forEach((line) => { const [point, ...topics] = line.split(/\s+/); topics.forEach((t) => (TEST_TOPICS[+t] = TEST_TOPICS[+t] || []).push(point)); });
function readCode(text) {
  const parts = text.toUpperCase().split(/[^0-9A-Z]+/);
  // The code on its own or among other words. A long one can be split over a few lines, so join those up too
  for (const s of parts.flatMap((p, i) => (p.includes('QLA') ? [1, 2, 3, 4].map((n) => parts.slice(i, i + n).join('')) : []))) {
    for (let at = s.indexOf('QLA'); at >= 0; at = s.indexOf('QLA', at + 1)) {
      const code = s.slice(at + 3);
      if (code.length < 8 || code.length % 2) continue;
      const pairs = code.match(/../g), check = parseInt(pairs.pop(), 36), groups = [[]];
      pairs.forEach((p) => { if (p === 'ZZ') groups.push([]); else groups[groups.length - 1].push(parseInt(p, 36)); });
      if (groups.length !== 3 || groups.flat().some((n) => n > 999)) continue;
      if (groups.reduce((sum, g, i) => sum + g.reduce((a, n) => a + n * (i + 1), 0), 0) % 1291 !== check) continue;
      // A spec point with more than one topic is green or red only if they all are
      const marks = {}; let unknown = 0;
      groups.forEach((g, i) => g.forEach((n) => {
        if (!TEST_TOPICS[n]) unknown++;
        else TEST_TOPICS[n].forEach((c) => { marks[c] = !marks[c] || marks[c] === 'rag'[i] ? 'rag'[i] : 'a'; });
      }));
      return { marks, unknown };
    }
  }
  return null;
}
// The box opens from the small link by My progress, or straight away at checklist.html#code
function codeBox(open) {
  $('ck-codebox').hidden = !open; $('ck-test').setAttribute('aria-expanded', String(open));
  said('');
  if (open) $('ck-code').focus();
}
$('ck-test').addEventListener('click', () => codeBox($('ck-codebox').hidden));
window.addEventListener('hashchange', () => { if (location.hash === '#code') codeBox(true); });
$('ck-codebox').addEventListener('submit', (e) => {
  e.preventDefault();
  const got = readCode($('ck-code').value), marks = got ? got.marks : {}, codes = Object.keys(marks), now = PKCheck.marks();
  const tell = (text) => said(text, null, 'ck-codesaid');
  if (!got) { tell($('ck-code').value.trim() ? 'That code isn’t right. Copy all of it, from QLA to the last letter or number, and try again.' : 'Paste your code in the box first.'); return; }
  if (!codes.length) { tell('None of the topics in that code are on this Physics checklist.'); return; }
  if (codes.every((c) => now[c] === marks[c])) { tell('Those results are already here, so nothing has changed.'); return; }
  const differ = codes.filter((c) => now[c] && now[c] !== marks[c]).length;
  const hidden = codes.filter((c) => !PKCheck.fits(PKCheck.byCode(c).po, PKCheck.byCode(c).ht)).length;
  $('ck-code').value = ''; codeBox(false);
  putMarks(marks, PKCheck.course(), PKCheck.tier(), `Added your test results: ${codes.length} point${codes.length === 1 ? '' : 's'} marked.${differ ? ` ${differ} replaced a different mark.` : ''}${hidden ? ` ${hidden} of them ${hidden === 1 ? 'isn’t' : 'aren’t'} in the course and tier chosen above.` : ''}${got.unknown ? ` ${got.unknown} topic${got.unknown === 1 ? ' on your sheet isn’t' : 's on your sheet aren’t'} on this checklist.` : ''}`, 'ck-codesaid');
});
// A message under the buttons (or under the code box), with an Undo button if there's something to undo
function said(text, undo, at = 'ck-said') {
  for (const id of ['ck-said', 'ck-codesaid']) { $(id).textContent = id === at ? text : ''; $(id).hidden = id !== at || !text; }
  if (!undo) return;
  const b = document.createElement('button');
  b.className = 'btn'; b.textContent = 'Undo'; b.addEventListener('click', undo);
  $(at).append(b);
}
$('ck-save').addEventListener('click', saveMarks);
$('ck-load').addEventListener('click', () => $('ck-file').click());
$('ck-file').addEventListener('change', (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) loadMarks(f); });
$('ck-week').hidden = navigator.standalone !== false;   // only an iPad or iPhone that isn't using the Home Screen icon
if (Object.keys(PKCheck.marks()).length) PK.keep();
window.addEventListener('pageshow', (e) => { if (e.persisted) render(); });   // back from a quiz, where points can be marked again
render();
if (PK.initialHash === '#code') codeBox(true);
