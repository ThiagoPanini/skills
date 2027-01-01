// Usage: node shots.cjs <out-dir with the two html files> <shots-dir> <spec> [<spec> ...]
//   spec = name:WIDTHxHEIGHT:query          the site, cut to the layer of the three groups   e.g. stack:1440x900:open=1
//          a query with «at=say» cuts to the sentence and its terminal, and «at=all» takes the whole section
//   spec = name:deck:query                  one slide of the presentation, 1600x900          e.g. d-stack:deck:s=4&k=1
// Everything still (?still). Prints the layer's size, sideways scroll and console errors.
// The specs are shared among at most three browsers that run side by side, and each capture waits for the page
// to say it is ready (class is-in and fonts loaded) instead of a fixed time.
const fs = require('fs');
const path = require('path');
const { launch } = require('../cdp.cjs');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const LANES = 3;
(async () => {
  const [dir, shots, ...specs] = process.argv.slice(2);
  const errors = [], out = [];
  const todo = specs.map((s, i) => { const [name, box, ...q] = s.split(':'); return { i, name, box, q: q.join(':') }; }).sort((a, b) => a.box.localeCompare(b.box));
  const lanes = Array.from({ length: Math.min(LANES, todo.length) }, (_, k) => todo.filter((__, i) => Math.floor(i * Math.min(LANES, todo.length) / todo.length) === k));
  await Promise.all(lanes.map(async (list) => {
    const b = await launch({ width: 1440, height: 900 });
    try {
      b.onAny((m) => {
        if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.text + ' ' + ((m.params.exceptionDetails.exception || {}).description || '').split('\n')[0]);
        if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map((a) => a.value || a.description).join(' '));
      });
      for (const { i, name, box, q } of list) {
        const deck = box === 'deck';
        const [w, h] = deck ? [1600, 900] : box.split('x').map(Number);
        await b.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 700 });
        await b.goto('file://' + path.resolve(dir, deck ? 'project-presentation.html' : 'project-landing-page.html') + '?still&bench=0&' + q);
        for (let n = 0; n < 60; n++) { if (await b.evaluate(`() => document.documentElement.classList.contains('is-in') && document.fonts.status === 'loaded'`)) break; await wait(50); }
        await wait(120);
        let clip = { x: 0, y: 0, width: w, height: h, scale: 1 };
        let info = {};
        if (!deck) {
          const [layer, piece] = /(^|&)at=say/.test(q) ? ['.layer-say', '.say'] : /(^|&)at=all/.test(q) ? ['.sec', '.vit'] : ['.layer-trio', '.vit'];
          info = JSON.parse(await b.evaluate(`() => { const r = document.querySelector('${layer}').getBoundingClientRect(); const f = document.querySelector('${piece}').getBoundingClientRect(); return JSON.stringify({ top: r.top + scrollY, h: r.height, form: [Math.round(f.width), Math.round(f.height)], scrollW: document.documentElement.scrollWidth, innerW: innerWidth }); }`));
          clip = { x: 0, y: Math.max(0, info.top - 50), width: w, height: info.h + 100, scale: 1 };
        }
        const shot = await b.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: !deck, clip });
        fs.writeFileSync(path.join(shots, `${name}.png`), Buffer.from(shot.data, 'base64'));
        out[i] = `${name} ${info.form ? `${info.form.join('x')}${info.scrollW > info.innerW ? ` SIDEWAYS ${info.scrollW}` : ''}` : ''}`;
      }
    } finally { await b.close(); }
  }));
  console.log(out.join('\n')); console.log('errors', JSON.stringify(errors));
})().catch((e) => { console.error(String(e)); process.exit(1); });
