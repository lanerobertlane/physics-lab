// Offline support: keeps a copy of the site so it still works if school Wi-Fi drops or crawls.
// Each file comes from the network if it arrives within 3 seconds (so updates show straight away);
// if it's slower than that, or there's no network, the saved copy is shown instead, and the new
// copy is saved when it does arrive.
// Bump VERSION when anything changes, and keep it the same as SITE.version in js/common.js.

const VERSION = 'physkit-v97';
// Written by scripts/build-quiz-bank.js: the pages that have quiz questions for their Practice tab
const QUIZ_PAGES = ['acceleration', 'atom', 'atom-history', 'background', 'black-body', 'bonding', 'brownian', 'circuits', 'colour', 'conductors', 'contact-forces', 'density', 'displacement', 'earth-field', 'echo', 'efficiency', 'electricity-cost', 'electrolysis', 'electromagnet', 'electromagnetism', 'em-spectrum', 'energy', 'first-law', 'fission', 'fluid-pressure', 'free-body', 'gas', 'generators', 'graph-plotter', 'grid', 'half-life', 'heat', 'infrared', 'insulation', 'latent-heat', 'launcher', 'ldr', 'levers', 'light-box', 'magnets', 'mains', 'moments', 'momentum', 'moon-lander', 'motion-graphs', 'nuclear', 'orbits', 'periodic-table', 'pinhole', 'planets', 'power', 'radiation', 'rates', 'reaction', 'reaction-profiles', 'redshift', 'resources', 'resultant-forces', 'ripple-tank', 'seismic', 'shc', 'sky', 'solid-pressure', 'solid-waves', 'sound', 'speed', 'speed-of-sound', 'springs', 'star-life', 'stars', 'states', 'static', 'stopping', 'terminal', 'third-law', 'transformers', 'uncertainty', 'units', 'uses', 'waves', 'weight', 'wire-resistance', 'work'];
const FONTS = [
  'bitter-latin', 'bitter-latin-ext', 'dm-sans-latin', 'dm-sans-latin-ext', 'open-sans-greek',
  'open-sans-latin', 'open-sans-latin-ext', 'open-sans-math', 'open-sans-symbols', 'source-sans-3-greek',
  'source-sans-3-italic-greek', 'source-sans-3-italic-latin', 'source-sans-3-italic-latin-ext',
  'source-sans-3-latin', 'source-sans-3-latin-ext',
];
const PRECACHE = [
  './',
  'index.html',
  'manifest.webmanifest',
  'terms.html',
  'privacy.html',
  'css/style.css',
  'icons/favicon.svg',
  'js/common.js',
  'js/catalogue.js',
  'js/resultant-forces.js',
  'js/figures.js',
  'js/free-body.js',
  'js/third-law.js',
  'js/contact-forces.js',
  'js/first-law.js',
  'js/moon-lander.js',
  'js/em-spectrum.js',
  'js/equations-data.js',
  'js/equations.js',
  'js/circuit-symbols.js',
  'js/circuits.js',
  'tools/circuits.html',
  'js/magnets.js',
  'tools/magnets.html',
  'js/energy.js',
  'js/launcher.js',
  'tools/launcher.html',
  'js/latent-heat.js',
  'tools/latent-heat.html',
  'tools/energy.html',
  'js/ripple-tank.js',
  'tools/ripple-tank.html',
  'js/light-box.js',
  'tools/light-box.html',
  'js/states.js',
  'tools/states.html',
  'js/gas.js',
  'tools/gas.html',
  'js/waves.js',
  'tools/waves.html',
  'js/electromagnetism.js',
  'js/scene3d.js',
  'js/hand3d.js',
  'tools/electromagnetism.html',
  'js/atom.js',
  'tools/atom.html',
  'js/atom-history.js',
  'tools/atom-history.html',
  'js/radiation.js',
  'tools/radiation.html',
  'js/half-life.js',
  'tools/half-life.html',
  'js/orbits.js',
  'tools/orbits.html',
  'js/star-life.js',
  'tools/star-life.html',
  'js/redshift.js',
  'tools/redshift.html',
  'js/motion-graphs.js',
  'tools/motion-graphs.html',
  'js/stopping.js',
  'tools/stopping.html',
  'js/springs.js',
  'tools/springs.html',
  'js/moments.js',
  'tools/moments.html',
  'js/efficiency.js',
  'tools/efficiency.html',
  'js/shc.js',
  'tools/shc.html',
  'js/acceleration.js',
  'tools/acceleration.html',
  'js/momentum.js',
  'tools/momentum.html',
  'js/weight.js',
  'tools/weight.html',
  'js/levers.js',
  'tools/levers.html',
  'js/speed.js',
  'tools/speed.html',
  'js/scope.js',
  'js/sound.js',
  'tools/sound.html',
  'js/echo.js',
  'tools/echo.html',
  'js/speed-of-sound.js',
  'tools/speed-of-sound.html',
  'js/reaction.js',
  'tools/reaction.html',
  'js/wire-resistance.js',
  'tools/wire-resistance.html',
  'js/ldr.js',
  'tools/ldr.html',
  'js/conductors.js',
  'tools/conductors.html',
  'js/electromagnet.js',
  'tools/electromagnet.html',
  'js/earth-field.js',
  'tools/earth-field.html',
  'js/fluid-pressure.js',
  'tools/fluid-pressure.html',
  'js/solid-pressure.js',
  'tools/solid-pressure.html',
  'js/resolving.js',
  'js/displacement.js',
  'tools/displacement.html',
  'js/rates.js',
  'tools/rates.html',
  'js/reaction-profiles.js',
  'tools/reaction-profiles.html',
  'js/electrolysis.js',
  'tools/electrolysis.html',
  'js/black-body.js',
  'tools/black-body.html',
  'js/uncertainty.js',
  'tools/uncertainty.html',
  'js/graph-plotter.js',
  'tools/graph-plotter.html',
  'js/units.js',
  'tools/units.html',
  'js/brownian.js',
  'tools/brownian.html',
  'js/electricity-cost.js',
  'tools/electricity-cost.html',
  'js/power.js',
  'tools/power.html',
  'js/solid-waves.js',
  'tools/solid-waves.html',
  'js/generators.js',
  'tools/generators.html',
  'js/seismic.js',
  'tools/seismic.html',
  'js/colour.js',
  'tools/colour.html',
  'js/pinhole.js',
  'tools/pinhole.html',
  'js/planets.js',
  'tools/planets.html',
  'js/stars.js',
  'tools/stars.html',
  'js/keywords.js',
  'tools/keywords.html',
  'js/checklist-data.js',
  'js/checklist.js',
  'tools/checklist.html',
  'js/infrared.js',
  'tools/infrared.html',
  'js/insulation.js',
  'tools/insulation.html',
  'js/density.js', 'js/practice.js',
  'js/terminal.js', 'js/grid.js', 'js/mains.js', 'js/heat.js', 'js/sky.js',
  'js/nuclear.js', 'js/uses.js', 'js/background.js', 'js/fission.js',
  'js/elements.js', 'js/periodic-table.js', 'js/bonding.js',
  'js/transformers.js', 'js/static.js', 'js/resources.js', 'js/work.js',
  'js/practice-core.js', 'js/practice-tab.js',
  'js/extras.js', 'js/glossary.js', 'js/spec-index-data.js', 'js/spec.js', 'tools/spec.html',
  'tools/density.html', 'tools/practice.html', 'tools/quiz.html', 'js/quiz.js', 'js/quiz-bank.js', 'js/quiz-images.js', 'js/quiz-core.js',
  'tools/terminal.html', 'tools/grid.html', 'tools/mains.html', 'tools/heat.html', 'tools/sky.html',
  'tools/nuclear.html', 'tools/uses.html', 'tools/background.html', 'tools/fission.html',
  'tools/periodic-table.html', 'tools/bonding.html',
  'tools/transformers.html', 'tools/static.html', 'tools/resources.html', 'tools/work.html',
  'tools/resultant-forces.html',
  'tools/free-body.html',
  'tools/third-law.html',
  'tools/contact-forces.html',
  'tools/first-law.html',
  'tools/moon-lander.html',
  'tools/em-spectrum.html',
  'tools/equations.html',
  'js/qrcode.min.js',
  'icons/apple-touch-icon.png',
  'js/search.js',
  'js/search-words.js',
].concat(QUIZ_PAGES.map((p) => `js/quiz-pages/${p}.js`), FONTS.map((f) => `fonts/${f}.woff2`));
// PRECACHE is the whole site. Only these few files, which every page needs, are fetched as soon as a
// new version arrives. The rest is saved as it's used, and downloaded slowly in the background by
// the page (see js/common.js), so a class of iPads opening the site after an update don't all
// download the whole site at once.
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'css/style.css', 'icons/favicon.svg', 'icons/apple-touch-icon.png', 'js/common.js', 'js/catalogue.js', 'js/extras.js', 'js/glossary.js', 'js/spec-index-data.js', 'js/search-words.js', 'js/search.js'];
// One cache that lasts from version to version, so an update never throws away the saved copies
const CACHE = 'physkit-files';
// How long to wait for the network before showing the saved copy instead
const WAIT_MS = 3000;
// The same page with a different ?s=… set-up is the same file
const keyOf = (url) => { const u = new URL(url, self.location.href); return u.origin + u.pathname; };

// Shown when there's no internet and the page isn't saved yet. It needs no other files
const NOT_SAVED = () => new Response(`<!DOCTYPE html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Not saved yet · Mr Lane's Physics Lab</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#dde8f4;color:#1c2430;font:18px/1.5 system-ui,sans-serif}main{max-width:480px;margin:20px;padding:28px;background:#fff;border:1px solid #b8cce2;border-radius:8px}h1{margin:0 0 10px;font-size:1.5rem;color:#d50000}p{margin:0 0 14px}a,button{display:inline-block;margin:4px 8px 0 0;padding:10px 16px;border:1px solid #1b5faa;border-radius:4px;font:inherit;font-weight:700;color:#1b5faa;background:#fff;text-decoration:none;cursor:pointer}button{background:#1b5faa;color:#fff}@media(prefers-color-scheme:dark){body{background:#12161c;color:#e8edf3}main{background:#1c222b;border-color:#3a4655}h1{color:#ff8a80}a{color:#9cc8ff;background:none;border-color:#9cc8ff}}</style></head>
<body><main><h1>This page isn’t saved yet</h1><p>There’s no internet at the moment, and this device hasn’t saved this page. Pages you’ve already opened should still work.</p><p>The whole site saves itself if you leave it open online for a few minutes.</p><button onclick="location.reload()">Try again</button><a href="${self.registration.scope}">All tools</a></main><script>addEventListener('online',()=>location.reload())</script></body></html>`, { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } });

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => Promise.all(CORE.map((f) => fetch(f, { cache: 'no-cache' })
        .then((res) => (res.ok ? cache.put(keyOf(f), res) : null))
        .catch(() => null))))   // one file failing mustn't stop the update
      .then(() => self.skipWaiting()),
  );
});

// Up to v67 there was a separate cache for each version, and an update threw the old one away.
// Move anything saved in an old cache into the lasting one (no downloading), then remove it.
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    for (const name of await caches.keys()) {
      if (name === CACHE) continue;
      const old = await caches.open(name);
      for (const req of await old.keys()) {
        const key = keyOf(req.url);
        if (await cache.match(key)) continue;
        const res = await old.match(req);
        if (res) await cache.put(key, res);
      }
      await caches.delete(name);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  const key = keyOf(req.url);
  // Fonts never change, so a saved one is used straight away and the text doesn't flicker
  if (new URL(req.url).pathname.includes('/fonts/')) {
    event.respondWith(caches.match(key).then((saved) => saved || fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); event.waitUntil(caches.open(CACHE).then((cache) => cache.put(key, copy))); }
      return res;
    })));
    return;
  }
  // 'no-cache' asks the server whether the file has changed, so updates show straight away.
  // The copy for saving is taken straight away, before the page starts reading the file.
  let saving = null;
  const network = fetch(req, { cache: 'no-cache' }).then((res) => {
    if (res.ok) { const copy = res.clone(); saving = caches.open(CACHE).then((cache) => cache.put(key, copy)); }
    return res;
  });
  // Save the new copy when it arrives, even if the saved one has already been shown
  event.waitUntil(network.then(() => saving, () => null).catch(() => null));
  event.respondWith((async () => {
    const saved = await caches.match(key);
    if (!saved) {
      try { return await network; } catch {
        return req.mode === 'navigate' ? NOT_SAVED() : Response.error();
      }
    }
    // There's a saved copy: give the network a few seconds, then show the saved copy
    const fresh = await Promise.race([network.catch(() => null), new Promise((r) => setTimeout(r, WAIT_MS, null))]);
    return fresh && fresh.ok ? fresh : saved;
  })());
});

// The page asks which files aren't saved yet, to download them slowly in the background
self.addEventListener('message', (event) => {
  if (!event.data || event.data.type !== 'missing' || !event.ports || !event.ports[0]) return;
  event.waitUntil(caches.open(CACHE).then(async (cache) => {
    const out = [];
    for (const f of PRECACHE) if (!(await cache.match(keyOf(f)))) out.push(f);
    event.ports[0].postMessage(out);
  }));
});
