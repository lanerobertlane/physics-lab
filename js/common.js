// Shared helpers: header, themes, full screen, spec panel, toast, offline cache.

// ---- Site name: change it here and it updates everywhere. ----
const SITE = {
  name: "Mr Lane's Physics Lab",
  byline: 'KS3 & AQA GCSE Physics · Beta', // shown under the name in the header
  version: 97,   // shown in the footer; keep it the same as VERSION in sw.js
  bugEmail: 'bug@lanerobertlane.space',
};

const PK = (() => {
  const root = document.documentElement.dataset.root || './';
  // Theme id -> label in the menu. Lesson is the default for anyone who hasn't chosen.
  const THEMES = {
    lesson: 'Lesson',
    pink: 'Pink Noise',
    light: 'Light',
    classroom: 'Class tracker',
    homework: 'Homework',
    dark: 'Dark',
  };
  const DEFAULT_THEME = 'lesson';
  // The removed 'auto' falls back to the default. Any other old name is the Homework theme's, from before it was renamed.
  const savedTheme = () => { const t = store.get('theme', DEFAULT_THEME); return t in THEMES ? t : t === 'auto' ? DEFAULT_THEME : 'homework'; };

  const store = {
    get(key, fallback) {
      try {
        const v = localStorage.getItem('physkit.' + key);
        return v === null ? fallback : JSON.parse(v);
      } catch { return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem('physkit.' + key, JSON.stringify(value)); } catch { /* storage blocked */ }
    },
  };

  const icons = {
    palette: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.6-.8 1.6-1.6 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-.9.7-1.6 1.6-1.6H16a5 5 0 0 0 5-5c0-4-4-7.4-9-7.4z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="15" cy="7.5" r="1"/></svg>',
    // App icon: a Newton's cradle. Uses currentColor so it follows the header colours.
    cradle: '<svg viewBox="-1 -1 34 34" fill="none" stroke="currentColor" stroke-linecap="round"><path d="M4 5h24" stroke-width="2.6"/><path d="M9.2 5L3.4 17.6M12.6 5v13.9M16 5v13.9M19.4 5v13.9M22.8 5v13.9" stroke-width="1.1"/><g fill="currentColor" stroke="none"><circle cx="2.65" cy="19.15" r="1.75"/><circle cx="12.6" cy="20.6" r="1.75"/><circle cx="16" cy="20.6" r="1.75"/><circle cx="19.4" cy="20.6" r="1.75"/><circle cx="22.8" cy="20.6" r="1.75"/></g></svg>',
    sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
    classroom: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6l9-4 9 4-9 4z"/><path d="M7 8v5c0 1.5 2.2 3 5 3s5-1.5 5-3V8"/><path d="M21 6v6"/></svg>',
    homework: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l2.2 6.3L20 10l-5.8 1.7L12 18l-2.2-6.3L4 10l5.8-1.7z"/><path d="M19 17l.8 2.2L22 20l-2.2.8L19 23l-.8-2.2L16 20l2.2-.8z"/></svg>',
    moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>',
    fullscreen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg>',
    eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
    eyeOff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3l18 18"/><path d="M10.6 5.1A10 10 0 0 1 12 5c6 0 10 7 10 7a17 17 0 0 1-3.2 3.9M6.6 6.6C3.8 8.4 2 12 2 12s4 7 10 7a9.6 9.6 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>',
    exitFullscreen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>',
  };

  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme in THEMES ? theme : DEFAULT_THEME;
  }

  const currentTheme = () => document.documentElement.dataset.theme || DEFAULT_THEME;

  const isDark = () => currentTheme() === 'dark';

  // Full screen (the same as pressing F11). Safari before 16.4 only has the webkit names.
  const fsElement = () => document.fullscreenElement || document.webkitFullscreenElement;
  // The address's #part when the page opened, before a tool changes it (e.g. #practice)
  const initialHash = location.hash;
  // Opened from the Home Screen as an app, there are no browser bars to hide, so no Full screen button
  const asApp = () => navigator.standalone === true || ['standalone', 'fullscreen'].some((m) => window.matchMedia && window.matchMedia(`(display-mode: ${m})`).matches);
  const fsEnabled = () => !asApp() && Boolean(document.fullscreenEnabled || document.webkitFullscreenEnabled);
  function toggleFullscreen() {
    const de = document.documentElement;
    const p = fsElement()
      ? (document.exitFullscreen || document.webkitExitFullscreen).call(document)
      : (de.requestFullscreen || de.webkitRequestFullscreen).call(de);
    if (p && p.catch) p.catch(() => toast('Full screen isn’t available here. Try pressing F11.'));
  }

  // Show / hide answers, so students can work values out for themselves. One setting for
  // the whole site. Wrap a value in PK.ans() for HTML; use PK.ansText() for canvas text.
  // A shared link can hide the answers for whoever opens it, without changing their own setting
  const linkHidesAnswers = new URLSearchParams(location.search).get('answers') === 'hide';
  const answersShown = () => !linkHidesAnswers && store.get('answers', true) !== false;
  function applyAnswers(on) {
    if (on) delete document.documentElement.dataset.hideAnswers;
    else document.documentElement.dataset.hideAnswers = '';
  }
  const ans = (html) => `<span class="pk-ans"><span class="pk-ans-v">${html}</span><span class="pk-ans-q" aria-label="hidden answer">?</span></span>`;
  const ansText = (text) => (answersShown() ? text : '?');

  // Apply saved settings straight away to avoid a flash.
  applyTheme(savedTheme());
  applyAnswers(answersShown());
  // Content beyond the specification stays hidden unless the box in the footer is ticked
  const beyondShown = () => store.get('beyond', false) === true;
  const applyBeyond = () => document.documentElement.classList.toggle('show-beyond', beyondShown());
  applyBeyond();

  function header({ title = '', isHome = false, spec = null, answers = false, specNote = null, back = null } = {}) {
    // Each page's <title> is written for search results ("Name · Level · Site"), so keep it if it's there
    if (!document.title.includes(SITE.name)) document.title = title ? `${title} · ${SITE.name}` : SITE.name;
    // Link home as / (not /index.html), the address search engines are told is the home page
    const home = root;
    // Opened from a Revise link on a quiz's score screen, the list of mistakes or the Revision
    // checklist: the back button returns there
    const from = new URLSearchParams(location.search).get('fromquiz'), fromQuiz = from !== null;
    if (fromQuiz) back = { mistakes: { href: `${root}tools/quiz.html#mistakes`, label: 'My mistakes' }, checklist: { href: `${root}tools/checklist.html`, label: 'My checklist' } }[from] || { href: `${root}tools/quiz.html`, label: 'Back to my score' };

    const el = document.createElement('header');
    el.className = isHome ? 'site-header' : 'site-header tool';
    el.innerHTML = `
      ${isHome ? '' : `<a class="icon-btn" id="pk-back" href="${back ? back.href : home}" aria-label="${back ? back.label : 'All tools'}">${icons.back}<span class="label">${back ? back.label : 'All tools'}</span></a>`}
      <a class="brand" href="${home}">
        <span class="brand-mark" aria-hidden="true">${icons.cradle}</span>
        <span class="brand-text"><span class="brand-name">${SITE.name}</span>${SITE.byline ? `<span class="brand-by">${SITE.byline}</span>` : ''}</span>
      </a>
      ${title ? `<span class="header-title">${title}</span>` : ''}
      <span class="header-spacer"></span>
      <div class="header-actions">
        ${answers && !linkHidesAnswers ? `<button class="icon-btn" id="pk-answers" aria-pressed="false">${icons.eye}<span class="label">Answers</span></button>` : ''}
        ${fsEnabled() ? `<button class="icon-btn fs-btn" id="pk-fullscreen" title="Full screen (F11)">${icons.fullscreen}<span class="label">Full screen</span></button>` : ''}
        <label class="icon-btn theme-select" title="Colour theme">${icons.palette}
          <select id="pk-theme" aria-label="Colour theme">
            ${Object.entries(THEMES).map(([id, label]) => `<option value="${id}">${label}</option>`).join('')}
          </select>
        </label>
      </div>`;
    document.body.prepend(el);
    if (fromQuiz) el.querySelector('#pk-back').addEventListener('click', (e) => { if (history.length > 1) { e.preventDefault(); history.back(); } });

    const themeSel = el.querySelector('#pk-theme');
    themeSel.value = savedTheme();
    themeSel.addEventListener('change', () => {
      applyTheme(themeSel.value);
      store.set('theme', themeSel.value);
      window.dispatchEvent(new Event('pk-theme'));
    });

    const ansBtn = el.querySelector('#pk-answers');
    if (ansBtn) {
      const syncAns = () => {
        const on = answersShown();
        ansBtn.innerHTML = `${on ? icons.eye : icons.eyeOff}<span class="label">${on ? 'Answers shown' : 'Answers hidden'}</span>`;
        ansBtn.setAttribute('aria-pressed', String(!on));
        ansBtn.title = on ? 'Hide the answers, so you can work them out yourself' : 'Show the answers';
      };
      ansBtn.addEventListener('click', () => {
        store.set('answers', !answersShown());
        applyAnswers(answersShown());
        syncAns();
        toast(answersShown() ? 'Answers shown' : 'Answers hidden: work them out yourself');
        window.dispatchEvent(new Event('pk-answers'));
        window.dispatchEvent(new Event('pk-theme'));   // tools redraw their canvases on this
      });
      syncAns();
    }

    const fsBtn = el.querySelector('#pk-fullscreen');
    if (fsBtn) {
      fsBtn.addEventListener('click', toggleFullscreen);
      const syncFs = () => {
        const on = Boolean(fsElement());
        fsBtn.innerHTML = `${on ? icons.exitFullscreen : icons.fullscreen}<span class="label">${on ? 'Exit full screen' : 'Full screen'}</span>`;
        fsBtn.title = on ? 'Exit full screen (Esc)' : 'Full screen (F11)';
      };
      document.addEventListener('fullscreenchange', syncFs);
      document.addEventListener('webkitfullscreenchange', syncFs);
    }

    if (spec) { specPanel(spec, specNote); relatedTools(); }
    footer();
  }

  // "More on <topic>": links to the tools either side of this one in the catalogue (spec order),
  // under the spec panel, so students (and search engines) can move on to related tools.
  function relatedTools() {
    if (!/\/tools\/[^/]+$/.test(location.pathname)) return;
    const page = `tools/${location.pathname.split('/').pop().replace(/\.html$/, '')}.html`;
    const draw = () => {
      if (typeof TOOLS === 'undefined' || typeof TOPICS === 'undefined' || document.getElementById('related')) return;
      const base = (t) => t.href.split('#')[0];
      const mine = TOOLS.find((t) => t.href && base(t) === page);
      const topic = mine && TOPICS.find((x) => x.id === mine.topic);
      if (!topic) return;
      const list = TOOLS.filter((t) => t.href && t.topic === topic.id)
        .concat(TOOLS.filter((t) => t.href && t.topic !== topic.id && (t.also || []).includes(topic.id)));
      const at = list.findIndex((t) => base(t) === page);
      const others = list.filter((t) => base(t) !== page);
      const before = list.slice(0, at).filter((t) => base(t) !== page).length;
      const SHOW = 6;
      const start = Math.max(0, Math.min(before - SHOW / 2, others.length - SHOW));
      const picks = others.slice(start, start + SHOW);
      if (!picks.length) return;
      const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
      const panel = document.createElement('section');
      panel.className = 'panel related-panel';
      panel.id = 'related';
      panel.innerHTML = `<h2>More on ${esc(topic.name)}</h2>
        <div class="btn-row">${picks.map((t) => `<a class="btn" href="${root}${t.href}">${esc(t.name)}</a>`).join('')}</div>`;
      const specEl = document.getElementById('spec');
      if (specEl) specEl.after(panel); else document.querySelector('main').appendChild(panel);
    };
    if (typeof TOOLS !== 'undefined') draw();
    else if (document.querySelector('script[src$="catalogue.js"]')) document.addEventListener('DOMContentLoaded', draw);
    else {
      const s = document.createElement('script');
      s.src = `${root}js/catalogue.js`;
      s.onload = draw;
      document.body.appendChild(s);
    }
  }

  function footer() {
    const el = document.createElement('footer');
    el.className = 'site-footer';
    el.innerHTML = `
      <span>© 2026 Robert Lane</span>
      <a href="${root}terms.html">Terms of use</a>
      <a href="${root}privacy.html">Privacy</a>
      <a id="pk-report" href="mailto:${SITE.bugEmail}">Report a problem</a>
      <span>Beta v${SITE.version}</span>
      <label class="footer-beyond"><input type="checkbox" id="pk-beyond"${beyondShown() ? ' checked' : ''}> Show content beyond the spec</label>`;
    document.body.appendChild(el);
    // The email is filled in when the link is pressed, so it describes the page as it is then
    el.querySelector('#pk-report').addEventListener('click', (e) => {
      const lines = ['What went wrong?', '', '', '---- Please leave this part in ----', `Page: ${document.title.split(' · ')[0]}`, `Address: ${location.href.slice(0, 400)}`, `Version: v${SITE.version}`, `Device: ${navigator.userAgent}`, `Window: ${window.innerWidth} × ${window.innerHeight}`];
      e.currentTarget.href = `mailto:${SITE.bugEmail}?subject=${encodeURIComponent(`Physics Lab problem: ${document.title.split(' · ')[0]}`)}&body=${encodeURIComponent(lines.join('\n'))}`;
    });
    el.querySelector('#pk-beyond').addEventListener('change', (e) => {
      store.set('beyond', e.target.checked);
      applyBeyond();
      window.dispatchEvent(new Event('pk-beyond'));
    });
  }

  // spec: [{ code: '4.5.1.4', text: 'Resultant forces', ht?: true }, { code: 'KS3', text: '…' }]
  function specPanel(spec, note) {
    const main = document.querySelector('main');
    const intro = document.querySelector('.tool-intro');
    if (intro) {
      const line = document.createElement('div');
      line.className = 'spec-line';
      const codes = [...new Set(spec.map((s) => (s.code === 'KS3' ? 'KS3' : 'AQA ' + s.code)))];
      line.innerHTML = codes.map((c) => `<span class="tag">${c}</span>`).join('')
        + '<a class="tag" href="#spec" style="text-decoration:none">What it covers ↓</a>';
      intro.appendChild(line);
    }
    const panel = document.createElement('section');
    panel.className = 'panel spec-panel';
    panel.id = 'spec';
    panel.innerHTML = `<h2>Specification coverage</h2>
      <ul>${spec.map((s) => `<li><span class="code">${s.code === 'KS3' ? 'KS3' : 'AQA ' + s.code}</span><span>${s.text}${s.ht ? ' <span class="tag ht">Higher</span>' : ''}${s.po ? ' <span class="tag po">Physics only</span>' : ''}</span></li>`).join('')}</ul>
      <p class="note">${note || 'AQA references are to GCSE Physics (8463); Combined Science (8464) covers the same content apart from Physics-only points. KS3 references are to the National Curriculum programme of study.'}</p>`;
    main.appendChild(panel);
  }

  let toastTimer;
  function toast(message) {
    let el = document.querySelector('.toast');
    if (!el) {
      el = document.createElement('div');
      el.className = 'toast';
      el.setAttribute('role', 'status');
      document.body.appendChild(el);
    }
    el.textContent = message;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
  }

  async function copyLink(url = location.href) {
    try {
      await navigator.clipboard.writeText(url);
      toast('Link copied — paste it anywhere to open this set-up');
    } catch {
      window.prompt('Copy this link:', url);
    }
  }

  // Read a CSS custom property (used to colour SVG/canvas drawings).
  function cssVar(name) {
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  }

  // Format a number to n significant figures, using standard form for very big/small values.
  function sig(x, n = 3) {
    if (!isFinite(x)) return '—';
    if (x === 0) return '0';
    const abs = Math.abs(x);
    if (abs >= 1e6 || abs < 1e-3) {
      const [m, e] = x.toExponential(n - 1).split('e');
      return `${parseFloat(m)} × 10<sup>${parseInt(e, 10)}</sup>`;
    }
    const v = parseFloat(x.toPrecision(n));
    return Math.abs(v) >= 10000 ? big(v) : String(v);
  }

  // The same for text drawn on a canvas, which can't use HTML: 2.99 × 10⁻⁴
  const sigText = (x, n = 3) => sig(x, n).replace(/<sup>(.*?)<\/sup>/, (_, e) => [...e].map((k) => (k === '-' ? '⁻' : '⁰¹²³⁴⁵⁶⁷⁸⁹'[k])).join(''));

  // A big whole number as AQA writes it: 4200, then 42 000. The space doesn't break; never a comma.
  const big = (x) => { const n = Math.round(x); return Math.abs(n) >= 10000 ? n.toLocaleString('en-GB').replace(/,/g, '\u00a0') : String(n); };

  // Dragging on a canvas drawn in W × H units. hit(p) returns what is under the finger (or null);
  // move(what, p, start) follows the drag; end(what) runs after a drag and tap(what) after a tap.
  // W and H can be functions, for a picture whose drawing size changes with the screen.
  const now = (v) => (typeof v === 'function' ? v() : v);
  function dragOn(cv, W, H, { hit, move, end, tap }) {
    const at = (e) => { const r = cv.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * now(W), y: ((e.clientY - r.top) / r.height) * now(H) }; };
    let held = null, start = null, moved = false, over = false;
    cv.addEventListener('pointerdown', (e) => {
      const p = at(e), h = hit(p);
      if (!h) return;
      held = h; start = p; moved = false;
      cv.setPointerCapture(e.pointerId);
      cv.style.cursor = 'grabbing';
      e.preventDefault();
    });
    cv.addEventListener('pointermove', (e) => {
      const p = at(e);
      if (!held) { const h = Boolean(hit(p)); if (h !== over) { over = h; cv.style.cursor = h ? 'grab' : ''; } return; }
      if (!moved && Math.hypot(p.x - start.x, p.y - start.y) < 6) return;
      moved = true;
      if (move) move(held, p, start);
    });
    const stop = () => {
      if (!held) return;
      const h = held;
      held = null; over = false; cv.style.cursor = '';
      if (moved) { if (end) end(h); } else if (tap) tap(h);
    };
    cv.addEventListener('pointerup', stop);
    cv.addEventListener('pointercancel', stop);
  }

  // Labels on a picture stay big enough to read. When a picture is shrunk to fit the screen (an iPad
  // on its side), its labels would shrink too, so text is never set smaller than 12 pixels on the
  // screen. A drawing can choose its own limit with ctx.labelMin, such as for a sign inside an ion.
  const LABEL_MIN = 12, canvasText = CanvasRenderingContext2D.prototype, plainFont = Object.getOwnPropertyDescriptor(canvasText, 'font');
  const onScreen = new WeakMap();
  // Screen pixels for each of the canvas's own pixels, checked a few times a second as it can be resized
  function screenScale(cv) {
    const old = onScreen.get(cv), t = performance.now();
    if (old && old.h === cv.height && t - old.t < 250) return old.k;
    const k = cv.isConnected && cv.height ? cv.clientHeight / cv.height : 0;
    onScreen.set(cv, { k, t, h: cv.height });
    return k;
  }
  if (plainFont && plainFont.set) {
    canvasText.labelMin = LABEL_MIN;
    Object.defineProperty(canvasText, 'font', {
      ...plainFont,
      set(f) {
        const px = parseFloat((/([\d.]+)px/.exec(f) || [])[1]);
        if (px && this.labelMin && !f.includes('Emoji')) {
          const m = this.getTransform(), k = Math.hypot(m.b, m.d) * screenScale(this.canvas);
          if (k && px * k < this.labelMin) f = f.replace(/[\d.]+px/, `${Math.round((this.labelMin / k) * 100) / 100}px`);
        }
        plainFont.set.call(this, f);
      },
    });
  }

  // Tools with .tool-layout.wide: the style sheet gives each canvas its box, and the drawing fits
  // itself to that box. Each function sets the canvas's pixels and gives back the size to draw at.
  // The interactive: always `narrow` ([width, height]) on an upright iPad; on a wider screen `high`
  // units tall, and as many wide as there is room for.
  const isWide = () => window.matchMedia('(min-width: 921px)').matches;
  function setPixels(cv) {
    const dpr = window.devicePixelRatio || 1;
    cv.width = Math.round(cv.clientWidth * dpr); cv.height = Math.round(cv.clientHeight * dpr);
  }
  function fitScene(cv, narrow = [cv.clientWidth, cv.clientHeight], high = cv.clientHeight) {
    setPixels(cv);
    return isWide() ? [(high * cv.clientWidth) / cv.clientHeight, high] : narrow;
  }
  // The graph: drawn at its real size, and a little bigger on a big screen, so its labels stay readable
  function fitGraph(cv) {
    setPixels(cv);
    const z = cv.clientWidth > 700 ? 1.12 : 1;
    return [cv.clientWidth / z, cv.clientHeight / z];
  }

  // How much height is left on the screen for the interactive and the graph together, once the title,
  // the buttons and the headings have had theirs. The style sheet shares it out between the two.
  // On an upright iPad the interactive keeps its shape, so it's what is left for the graph alone.
  let room = 0;
  function fitRoom() {
    const seen = (sel, el) => [...el.querySelectorAll(sel)].find((e) => e.offsetHeight);
    const layout = document.querySelector('.tool-layout.wide');
    if (!layout || !layout.offsetHeight) return false;
    const stage = seen('.stage', layout), scene = stage && seen('canvas', stage), panel = seen('.gpanel', layout), graph = panel && seen('canvas', panel);
    if (!scene || !graph) return false;
    const box = (e) => e.getBoundingClientRect();
    const used = isWide()
      ? box(layout).top + (stage.offsetHeight - scene.offsetHeight) + 16 + (box(graph).top - box(panel).top)
      : box(graph).top;
    const left = Math.round(window.innerHeight - used - window.scrollY - 12);
    if (left === room) return false;
    room = left;
    layout.style.setProperty('--room', `${room}px`);
    return true;
  }
  window.addEventListener('resize', fitRoom);   // before the tool's own resize, which reads the new heights
  document.addEventListener('DOMContentLoaded', () => {
    const main = document.querySelector('main');
    if (main && main.querySelector('.tool-layout.wide')) new ResizeObserver(() => { if (fitRoom()) window.dispatchEvent(new Event('resize')); }).observe(main);
  });

  // Number boxes: <div class="stepper" data-num> holding an <input type="number" data-inc="…">
  // between − and + buttons (data-step="-1" and "1"). Type a value, tap, or hold to keep going.
  function numberOf(el, raw) {
    const hi = el.max === '' ? Infinity : Number(el.max), lo = el.min === '' ? -Infinity : Number(el.min);
    let v = Number(raw === '' ? el.defaultValue : raw);
    if (!Number.isFinite(v)) v = Number(el.defaultValue);
    v = Math.max(lo, Math.min(hi, v));
    return 'whole' in el.dataset ? Math.round(v) : parseFloat(v.toFixed(6));
  }
  const num = (id) => { const el = document.getElementById(id); return numberOf(el, el.value); };
  const setNum = (id, v) => { const el = document.getElementById(id); el.value = numberOf(el, v); };
  // A group of chips with data-v values: tapping one presses it and passes on its number
  function chips(id, fn) {
    const all = document.querySelectorAll(`#${id} .chip`);
    all.forEach((b) => b.addEventListener('click', () => { all.forEach((c) => c.setAttribute('aria-pressed', String(c === b))); fn(Number(b.dataset.v)); }));
  }
  const stepButton = (t) => t.closest && t.closest('.stepper[data-num] button[data-step]');
  function bump(b) {
    const el = b.parentElement.querySelector('input');
    el.value = numberOf(el, numberOf(el, el.value) + Number(b.dataset.step) * (Number(el.dataset.inc) || 1));
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }
  let held = null;
  const letGo = () => { if (held) { clearTimeout(held.wait); clearInterval(held.again); held = null; } };
  document.addEventListener('pointerdown', (e) => {
    const b = stepButton(e.target);
    if (!b) return;
    letGo();
    const h = { b, repeated: false };
    h.wait = setTimeout(() => { h.repeated = true; bump(b); h.again = setInterval(() => bump(b), 90); }, 450);
    held = h;
  });
  document.addEventListener('pointerup', (e) => { if (held && !held.repeated && stepButton(e.target) === held.b) bump(held.b); letGo(); });
  document.addEventListener('pointercancel', letGo);
  // Older iPads can still zoom on a quick double tap, so a number box's buttons cancel it themselves
  document.addEventListener('touchend', (e) => { if (stepButton(e.target)) e.preventDefault(); }, { passive: false });
  document.addEventListener('click', (e) => { const b = stepButton(e.target); if (b && e.detail === 0) bump(b); });   // keyboard
  document.addEventListener('change', (e) => {
    const el = e.target;
    if (!el.closest || !el.closest('.stepper[data-num]') || el.tagName !== 'INPUT') return;
    const v = String(numberOf(el, el.value));
    if (v !== el.value) { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); }
  });

  // Cache the site for offline use (only works over http/https).
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register(root + 'sw.js')
        .then(() => navigator.serviceWorker.ready)
        .then((reg) => {
          // Save the rest of the site for offline use, once per version. Wait a random 20 to 90 s
          // and fetch one file at a time, so a class of iPads opening the site together don't all
          // download it at once on the school's Wi-Fi.
          if (store.get('filled') === SITE.version || !reg.active) return;
          setTimeout(() => fillCache(reg.active), 20000 + Math.random() * 70000);
        })
        .catch(() => {});
    });
  }
  function fillCache(sw) {
    const ch = new MessageChannel();
    ch.port1.onmessage = async (e) => {
      for (const f of Array.isArray(e.data) ? e.data : []) {
        try { await fetch(root + f); } catch { return; }   // offline: carry on another time
        await new Promise((r) => setTimeout(r, 300));
      }
      store.set('filled', SITE.version);
    };
    sw.postMessage({ type: 'missing' }, [ch.port2]);
  }

  // Anonymous page-view counts (Cloudflare Web Analytics): no cookies and nothing stored on the
  // device. Only on the live site, so testing locally isn't counted. "spa": false stops it counting
  // every change to the address as a new page view: the tools update the address as you drag and
  // type (so Share links stay current), which made one visit look like dozens of page views.
  if (location.hostname === 'lanerobertlane.space') {
    const beacon = document.createElement('script');
    beacon.defer = true;   // a classic script, so the beacon can find its own tag (document.currentScript)
    beacon.src = 'https://static.cloudflareinsights.com/beacon.min.js';
    beacon.setAttribute('data-cf-beacon', '{"token": "abeb8a6480974a32b24aafb4d792e58d", "spa": false}');
    document.head.appendChild(beacon);
  }

  // Ask the browser to hold on to what's saved here when it needs to free up space. Safari and Chrome
  // decide for themselves without showing anything. Firefox would put a question on the screen, so it
  // isn't asked. Safari may still clear a site that isn't opened for a week, unless it's opened from
  // the Home Screen.
  let askedToKeep = false;
  async function keep() {
    if (askedToKeep || !navigator.storage || !navigator.storage.persist || /firefox/i.test(navigator.userAgent)) return;
    askedToKeep = true;
    try { if (!(await navigator.storage.persisted())) await navigator.storage.persist(); } catch { /* not allowed here */ }
  }

  // The student's GCSE course and tier. Chosen on the Revision checklist, in Quick quizzes or on a tool's
  // Practice tab, and used by all three. Choosing GCSE Combined on the home page starts them on Combined.
  const study = {
    course: () => store.get('check.course', store.get('home.level', '') === 'combined' ? 'combined' : 'physics'),
    tier: () => (store.get('check.tier', 'higher') === 'foundation' ? 'foundation' : 'higher'),
    set(what, v) { store.set(`check.${what}`, v); },
    // Is something flagged Physics only (po) or Higher (ht) in their course?
    fits: (po, ht) => !(po && study.course() === 'combined') && !(ht && study.tier() === 'foundation'),
  };

  // Questions answered wrong, kept on this device for Practise my mistakes (tools/quiz.html#mistakes),
  // the newest last. Each is { id } for a question in the bank. A question a tool made up is kept whole
  // as { id, q }, and a calculation as { id, c, pg } (see PQ.keepMistake), as it comes back with new numbers.
  const mistakes = {
    list() { const l = store.get('mistakes', []); return Array.isArray(l) ? l.filter((m) => m && m.id) : []; },
    add(id, extra) {
      const l = mistakes.list(), old = l.find((m) => m.id === id);
      store.set('mistakes', [...l.filter((m) => m.id !== id), { ...old, id, ...extra }].slice(-300));
      keep();
    },
    remove(id) { store.set('mistakes', mistakes.list().filter((m) => m.id !== id)); },
    clear() { store.set('mistakes', []); },
  };

  // Tooltips, Copy picture, Share, glossary and recently used (see extras.js)
  const extras = document.createElement('script');
  extras.src = `${root}js/extras.js`;
  document.head.appendChild(extras);

  return { root, store, keep, study, mistakes, header, toast, copyLink, cssVar, sig, sigText, big, isDark, ans, ansText, answersShown, toggleFullscreen, fullscreenEnabled: fsEnabled, initialHash, num, setNum, beyondShown, chips, dragOn, isWide, fitScene, fitGraph };
})();
