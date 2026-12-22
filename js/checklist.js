// Revision checklist: every GCSE Physics spec point (js/checklist-data.js), marked red, amber or green
// by the student. Marks are saved on this device only. The quizzes on red and amber points, or on one
// point, are played by js/quiz.js (quiz.html?play=gaps or ?play=point).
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
PKCheck.listen($('ck-list'), renderProgress);   // a point stays in view after it's marked, whatever is being shown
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
  if (window.confirm('Clear every red, amber and green mark on this device? This can’t be undone.')) { PK.store.set('check.rag', {}); render(); }
});
window.addEventListener('pageshow', (e) => { if (e.persisted) render(); });   // back from a quiz, where points can be marked again
render();
