// Usage: node where.cjs <A.png> <B.png>...   Pairs of pictures of the same size: where they differ and by how much.
const fs = require('fs');
const { launch } = require('../cdp.cjs');
(async () => {
  const files = process.argv.slice(2), t = await launch({ width: 400, height: 300 });
  try {
    await t.goto('data:text/html,<p>x');
    for (let i = 0; i + 1 < files.length; i += 2) {
      const [a, b] = [files[i], files[i + 1]].map((f) => 'data:image/png;base64,' + fs.readFileSync(f).toString('base64'));
      await t.evaluate(`() => { window.SRC = ${JSON.stringify([a, b])}; }`);
      console.log(files[i], await t.evaluate(`async () => { const px = []; for (const src of window.SRC) { const m = new Image(); m.src = src; await m.decode(); const c = document.createElement('canvas'); c.width = m.width; c.height = m.height; const x = c.getContext('2d'); x.drawImage(m, 0, 0); px.push(x.getImageData(0, 0, c.width, c.height)); }
        const [p, q] = px; if (p.width !== q.width || p.height !== q.height) return 'other size'; let n = 0, max = 0, l = 1e9, u = 1e9, r = -1, d = -1;
        for (let i = 0; i < p.data.length; i += 4) { const v = Math.max(Math.abs(p.data[i] - q.data[i]), Math.abs(p.data[i + 1] - q.data[i + 1]), Math.abs(p.data[i + 2] - q.data[i + 2])); if (!v) continue; n++; max = Math.max(max, v); const x = i / 4 % p.width, y = Math.floor(i / 4 / p.width); l = Math.min(l, x); r = Math.max(r, x); u = Math.min(u, y); d = Math.max(d, y); }
        return n ? n + ' points of ' + p.width * p.height + ', up to ' + max + ' of 255, in x ' + l + '-' + r + ', y ' + u + '-' + d : 'same'; }`));
    }
  } finally { await t.close(); }
})().catch((e) => { console.error(String(e)); process.exit(1); });
