// Usage: node live.cjs <out-dir with the two html files> <shots-dir> [say|hero|vitrine|arch|cost|foot ...]
// Drives the page as a person would: the opening in the terminal, the hero and how the report was made in it, the sentence alone in
// the middle, the three groups and the clock that walks them, the drawings of the architecture with their switches, clicks, keyboard, pointer, the slides with the arrows. Four browsers run side by side (more than that and they slow each other down), the longest visits first,
// and each step waits for the page's own animations to end instead of a fixed time.
// Every check prints ok or FAIL with what it saw; the process ends with 1 if anything failed.
const fs = require('fs');
const path = require('path');
const { launch } = require('../cdp.cjs');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const [dir, shots, ...only] = process.argv.slice(2);
fs.mkdirSync(shots, { recursive: true });
const LANES = 4;
const report = [];
let failed = 0;

const session = async (name, file, size, query, run) => {
  const from = Date.now();
  const b = await launch(size);
  const log = [], errors = [], net = [];
  const ok = (what, pass, saw = '') => { if (!pass) failed++; log.push(`${pass ? 'ok  ' : 'FAIL'} ${what}${saw !== '' ? ` | ${typeof saw === 'string' ? saw : JSON.stringify(saw)}` : ''}`); };
  try {
    b.onAny((m) => {
      if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.text + ' ' + ((m.params.exceptionDetails.exception || {}).description || '').split('\n')[0]);
      if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map((a) => a.value || a.description).join(' '));
      if (m.method === 'Network.requestWillBeSent' && !/^(file|data|blob):/.test(m.params.request.url)) net.push(m.params.request.url);
    });
    await b.send('Network.enable');
    await b.goto('file://' + path.resolve(dir, file) + query);
    const js = async (fn, ...args) => JSON.parse(await b.evaluate(`() => JSON.stringify((${fn})(${args.map((a) => JSON.stringify(a)).join(',')}) ?? null)`));
    for (let n = 0; n < 80; n++) { if (await js(() => document.documentElement.classList.contains('is-in') && document.fonts.status === 'loaded')) break; await wait(50); }
    const t = {
      b, js, ok, wait,
      // the page's animations run five times faster: for the visits that look at where things end, not at how they move
      fast: async () => { await b.send('Animation.enable'); await b.send('Animation.setPlaybackRate', { playbackRate: 5 }); },
      settle: async () => { await wait(50); for (let n = 0; n < 80; n++) { if (!await js(() => document.getAnimations().filter((a) => a.timeline === document.timeline && a.playState !== 'finished' && a.playState !== 'idle' && a.effect.target.closest('.sections, .slides')).length)) return; await wait(25); } },
      shot: async (n) => fs.writeFileSync(path.join(shots, `l-${name}-${n}.png`), Buffer.from((await b.send('Page.captureScreenshot', { format: 'png' })).data, 'base64')),
      key: async (k) => { const code = { ArrowRight: 39, ArrowLeft: 37, ArrowDown: 40, ArrowUp: 38, Home: 36, End: 35, Enter: 13, Escape: 27, Tab: 9 }[k] || k.toUpperCase().charCodeAt(0); await b.send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code: k, windowsVirtualKeyCode: code, ...(k === 'Enter' ? { text: '\r' } : {}) }); await b.send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code: k, windowsVirtualKeyCode: code }); },
      at: (sel, n = 0) => js((s, i) => { const el = document.querySelectorAll(s)[i]; if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; }, sel, n),
      // a real mouse: move there, press, release
      move: async (x, y) => b.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y }),
      click: async (sel, n = 0, dx = .5, dy = .5) => { const r = await t.at(sel, n); if (!r) { ok(`click ${sel} ${n}`, false, 'missing'); return; } const x = r.x + r.w * dx, y = r.y + r.h * dy; await t.move(x, y); for (const type of ['mousePressed', 'mouseReleased']) await b.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 }); },
      toLayer: (l = '.layer-trio') => t.js((s) => { scrollBy({ top: document.querySelector(s).getBoundingClientRect().top - 84, behavior: 'instant' }); return 1; }, l),
      // text that is visible and leaves the surface that holds it, or is cut by it
      spill: () => js(() => {
        const bad = [];
        document.querySelectorAll('.layer .vit *, .slide.on .vit *, .layer .term *, .slide.on .term *').forEach((el) => {
          if (![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) return;
          for (let p = el; p; p = p.parentElement) { const s = getComputedStyle(p); if (s.visibility !== 'visible' || Number(s.opacity) < .05 || s.display === 'none') return; if (p.matches('.vit, .term')) break; }
          const box = el.closest('.vt, .vp, .term'); if (!box) return;
          const r = document.createRange(); r.selectNodeContents(el);
          const a = r.getBoundingClientRect(), c = box.getBoundingClientRect();
          if (!a.width) return;
          if (a.left < c.left - .5 || a.right > c.right + .5 || a.top < c.top - 1 || a.bottom > c.bottom + 1) bad.push(`${el.className || el.tagName}: ${el.textContent.trim().slice(0, 24)}`);
        });
        return { bad: bad.slice(0, 6), side: document.documentElement.scrollWidth - innerWidth };
      }),
    };
    t.clean = async (what) => { const s = await t.spill(); ok(`${what}: nothing cut, no sideways scroll`, !s.bad.length && s.side <= 0, s.bad.length || s.side > 0 ? s : ''); };
    await run(t);
    ok('no console errors, no network', !errors.length && !net.length, errors.length || net.length ? { errors, net } : '');
  } catch (e) { failed++; log.push(`FAIL ${name} stopped: ${String(e).slice(0, 300)}`); } finally { await b.close(); }
  report.push([name, log, ((Date.now() - from) / 1000).toFixed(1)]);
};

// «auto=0» holds the choice of the three groups where it is: these visits look at what a click does, not at the clock
const site = (run, size = { width: 1440, height: 900 }, tag = '') => () => session(`vitrine${tag}`, 'project-landing-page.html', size, '?intro=0&auto=0', async (t) => { await t.toLayer(); await wait(60); await t.settle(); await run(t); });
const deck = (run) => () => session('vitrine-deck', 'project-presentation.html', { width: 1600, height: 900 }, '?intro=0', run);
// in the deck: → until the end, checking the frame at each step
const walk = async (t, steps, seen, more) => {
  await t.fast();
  for (let k = 0; k < 2; k++) await t.key('ArrowRight');             // the title and the sentence
  await wait(150);
  const got = [];
  for (let k = 0; k < steps; k++) {
    await t.key('ArrowRight'); await t.settle();
    const s = await t.js(() => { const s = document.querySelector('.slide.on'), bar = document.querySelector('.deckbar').getBoundingClientRect(), f = s && s.querySelector('.vit'); return { now: document.getElementById('deck-now').textContent, bottom: f ? Math.round(bar.top - f.getBoundingClientRect().bottom) : null }; });
    got.push(await t.js(seen));
    { t.ok(`slide step ${k + 1}/${steps}: fits above the bar`, s.now === '04' && s.bottom >= 0, `room ${s.bottom}px, open ${JSON.stringify(got[k])}`); await t.clean(`slide step ${k + 1}`); await t.shot(`s${k + 1}`); if (more) await more(k); }
  }
  await t.key('ArrowRight'); await t.settle();
  t.ok('one more → goes on to the next section', await t.js(() => document.getElementById('deck-now').textContent === '05'));
  await t.key('ArrowLeft'); await t.settle();
  t.ok('← comes back to the last step', JSON.stringify(await t.js(seen)) === JSON.stringify(got[steps - 1]) && await t.js(() => document.getElementById('deck-now').textContent === '04'));
  for (let k = 0; k < steps; k++) { await t.key('ArrowLeft'); }
  await t.settle();
  t.ok('← goes back to the sentence', await t.js(() => document.getElementById('deck-now').textContent === '03'));
  return got;
};

const PHONE = { width: 390, height: 844 };
const far = (t, sel, n) => t.js((s, i) => { const r = document.querySelectorAll(s)[i].getBoundingClientRect(); scrollBy({ top: r.top - 500, behavior: 'instant' }); return 1; }, sel, n);      // bring it to where a thumb would find it
const kit = { session, site, deck, walk, wait, far, dir, shots, PHONE };
const VISITS = { say: require('./live-say.cjs')(kit), hero: require('./live-hero.cjs')(kit), vitrine: require('./live-vitrine.cjs')(kit), arch: require('./live-arch.cjs')(kit), cost: require('./live-cost.cjs')(kit), foot: require('./live-foot.cjs')(kit) };
(async () => {
  const names = only.length ? only.filter((n) => VISITS[n]) : ['say', 'hero', 'vitrine', 'arch', 'cost', 'foot'];
  const most = Math.max(0, ...names.map((n) => VISITS[n].length));
  const queue = Array.from({ length: most }, (_, k) => names.map((n) => VISITS[n][k])).flat().filter(Boolean);      // each one's first visit is its longest
  // a visit marked «late» loads many pages: it runs after the others, so as not to slow the clocks that some of them time
  for (const round of [queue.filter((v) => !v.late), queue.filter((v) => v.late)]) await Promise.all(Array.from({ length: LANES }, async () => { while (round.length) await round.shift()(); }));
  for (const [name, log, s] of report.sort((a, b) => a[0].localeCompare(b[0]))) console.log(`\n== ${name} ${s}s\n${log.join('\n')}`);
  console.log(failed ? `\n${failed} FAILED` : '\nall ok');
  process.exit(failed ? 1 : 0);
})();
