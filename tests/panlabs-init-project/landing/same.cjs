// Usage: node same.cjs <dir A> <dir B> <dir for what is different>
// Two builds of the same project, side by side: the first screen, the section at three widths, open on each group, and every slide. The pictures must be equal, byte by byte. It is how a change in the kit proves that it left the approved page as it was: build the committed kit into one directory and the changed one into another.
const fs = require('fs');
const path = require('path');
const { launch } = require('../cdp.cjs');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const [a, b, to] = process.argv.slice(2);
fs.mkdirSync(to, { recursive: true });
const SPECS = [{ name: 'hero-1440', w: 1440, h: 900, hero: true, q: '' }, { name: 'hero-390', w: 390, h: 844, hero: true, q: '' }, { name: 'slide-1', deck: true, q: 's=1' }, ...[1440, 1080, 390].flatMap((w) => [0, 1, 2].map((o) => ({ name: `site-${w}-${o}`, w, h: 900, q: `open=${o}` }))),
  { name: 'slide-2', deck: true, q: 's=2' }, { name: 'slide-3', deck: true, q: 's=3' }, ...[0, 1, 2].map((k) => ({ name: `slide-4-${k}`, deck: true, q: `s=4&k=${k}` }))];
(async () => {
  let bad = 0;
  const queue = [...SPECS], rows = {};
  await Promise.all(Array.from({ length: 4 }, async () => {
    const t = await launch({ width: 1440, height: 900 });
    try {
      while (queue.length) {
        const s = queue.shift(), shots = [];
        for (const dir of [a, b]) {
          await t.send('Emulation.setDeviceMetricsOverride', { width: s.deck ? 1600 : s.w, height: 900, deviceScaleFactor: 1, mobile: s.w < 700 });
          await t.goto('file://' + path.resolve(dir, s.deck ? 'project-presentation.html' : 'project-landing-page.html') + `?still&bench=0&${s.q}`);
          for (let i = 0; i < 80; i++) { if (await t.evaluate(`() => document.documentElement.classList.contains('is-in') && document.fonts.status === 'loaded'`)) break; await wait(50); }
          for (let i = 0; i < 80; i++) { await wait(60); if (await t.evaluate(`() => !document.getAnimations().some((x) => x.playState === 'running')`)) break; }      // the cover fades out behind the slides
          if (s.hero || s.name === 'slide-1') {              // the video behind the first screen, always at the same frame
            await t.evaluate(`async () => { const v = document.querySelector('video'); if (!v) return; v.pause(); const at = new Promise((r) => v.addEventListener('seeked', r, { once: true })); v.currentTime = 1; await Promise.race([at, new Promise((r) => setTimeout(r, 3000))]); await new Promise((r) => v.requestVideoFrameCallback ? (v.requestVideoFrameCallback(r), setTimeout(r, 400)) : setTimeout(r, 200)); }`);
          }
          await wait(120);
          const clip = s.deck || s.hero ? { x: 0, y: 0, width: s.deck ? 1600 : s.w, height: 900, scale: 1 } : { ...JSON.parse(await t.evaluate(`() => { const r = document.querySelector('.sec').getBoundingClientRect(); return JSON.stringify({ x: 0, y: r.top + scrollY, width: innerWidth, height: r.height }); }`)), scale: 1 };
          shots.push(Buffer.from((await t.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: !s.deck && !s.hero, clip })).data, 'base64'));
        }
        const same = shots[0].equals(shots[1]);
        rows[s.name] = same ? 'same' : 'DIFFERENT';
        if (!same) { bad++; shots.forEach((p, i) => fs.writeFileSync(path.join(to, `${s.name}-${'AB'[i]}.png`), p)); }
      }
    } finally { await t.close(); }
  }));
  console.log(SPECS.map((s) => `${s.name.padEnd(12)} ${rows[s.name]}`).join('\n')); console.log(bad ? `${bad} different, in ${to}` : 'all the same');
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(String(e)); process.exit(2); });
