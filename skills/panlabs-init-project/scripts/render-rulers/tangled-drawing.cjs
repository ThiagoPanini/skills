// Ruler: a drawing of the components (02.01) that is hard to follow. A HINT, one for each drawing, on what was painted: how many
// pairs of lines cross each other, and how many times a line passes over a block that is not one of its ends, or over the name
// or the number of another line. The lines are named by their numbers, which every one carries.
// The threshold is in LIMIT: above it the drawing is pointed at. It was set on reports that read well (up to 9 lines, at most
// two of these each) and on one that does not (16 lines, more than five).
module.exports = {
  level: 'hint',
  order: 10,
  fix: 'troque a ordem das raias (`lanes`) ou dos blocos em `project.json`, para aproximar os que conversam, ou tire linhas de `links`.',
  inPage: (rc) => {
    const LIMIT = 4;
    const NEAR = 14;                                                          // px from an end of a line: there, lines meet at a block
    const out = [];
    const drawings = document.querySelectorAll(rc.deck ? '.slides .slide.on .dg-col' : '.dg-col');
    for (const dg of drawings) {
      if (!dg.offsetWidth || !rc.visible(dg)) continue;
      const key = dg.closest('.dgp').dataset.key;
      const links = rc.ctx.data.architecture.components[key].links || [];
      const svg = dg.querySelector('.dg-w');
      const on = rc.box(svg.getBoundingClientRect());
      const view = svg.viewBox.baseVal;
      const taken = new Set();
      const lines = [...svg.querySelectorAll('path:not(.hit)')].map((p) => {
        const { a, z } = p.dataset;
        const i = links.findIndex((l, n) => l.from === a && l.to === z && !taken.has(n));
        taken.add(i);
        const all = p.getTotalLength(), points = [];
        for (let at = 0; ; at += 3) {
          const q = p.getPointAtLength(Math.min(at, all));
          points.push([on.l + (q.x / view.width) * on.w, on.t + (q.y / view.height) * on.h]);
          if (at >= all) break;
        }
        const xs = points.map((q) => q[0]), ys = points.map((q) => q[1]);
        return { a, z, n: i + 1, points, ends: [points[0], points[points.length - 1]], l: Math.min(...xs), r: Math.max(...xs), t: Math.min(...ys), b: Math.max(...ys) };
      });
      const near = (p, line) => line.ends.some((e) => Math.hypot(p[0] - e[0], p[1] - e[1]) < NEAR);
      const meet = (p1, p2, p3, p4) => {
        const d = (p2[0] - p1[0]) * (p4[1] - p3[1]) - (p2[1] - p1[1]) * (p4[0] - p3[0]);
        if (Math.abs(d) < 1e-6) return null;
        const t = ((p3[0] - p1[0]) * (p4[1] - p3[1]) - (p3[1] - p1[1]) * (p4[0] - p3[0])) / d;
        const u = ((p3[0] - p1[0]) * (p2[1] - p1[1]) - (p3[1] - p1[1]) * (p2[0] - p1[0])) / d;
        return t >= 0 && t < 1 && u >= 0 && u < 1 ? [p1[0] + t * (p2[0] - p1[0]), p1[1] + t * (p2[1] - p1[1])] : null;
      };
      const crossings = [];
      for (let i = 0; i < lines.length; i += 1) {
        for (let j = i + 1; j < lines.length; j += 1) {
          const p = lines[i], q = lines[j];
          if (p.l > q.r || q.l > p.r || p.t > q.b || q.t > p.b) continue;
          let crossed = false;
          for (let s = 1; s < p.points.length && !crossed; s += 1) {
            for (let u = 1; u < q.points.length && !crossed; u += 1) {
              const at = meet(p.points[s - 1], p.points[s], q.points[u - 1], q.points[u]);
              crossed = Boolean(at) && !near(at, p) && !near(at, q);
            }
          }
          if (crossed) crossings.push(`${p.n}×${q.n}`);
        }
      }
      const within = (line, r, air) => line.points.some(([x, y]) => x > r.l + air && x < r.r - air && y > r.t + air && y < r.b - air);
      const overs = [];
      const blocks = [...dg.querySelectorAll('.blk')].map((el) => ({ el, r: rc.box(el.getBoundingClientRect()) }));
      const tags = [...dg.querySelectorAll('.dg-t')].map((el) => ({ el, parts: [...el.querySelectorAll(':scope > span:not(.sr), .dg-o')].filter((x) => rc.visible(x)).map((x) => rc.box(x.getBoundingClientRect())) }));
      for (const line of lines) {
        for (const { el, r } of blocks) {
          if (el.dataset.id !== line.a && el.dataset.id !== line.z && within(line, r, 4)) overs.push(`linha ${line.n} sobre ${rc.thing(el)}`);
        }
        for (const { el, parts } of tags) {
          if ((el.dataset.a === line.a && el.dataset.z === line.z) || !parts.some((r) => within(line, r, 2))) continue;
          const other = lines.find((o) => o.a === el.dataset.a && o.z === el.dataset.z);
          overs.push(`linha ${line.n} sobre o rótulo da linha ${other ? other.n : '?'}`);
        }
      }
      const total = crossings.length + overs.length;
      if (total <= LIMIT) continue;
      const some = (list, n, join) => `${list.slice(0, n).join(join)}${list.length > n ? ` e mais ${list.length - n}` : ''}`;
      out.push({
        part: rc.part(dg), key: rc.part(dg), n: total,
        thing: [crossings.length ? `cruzam ${some(crossings, 5, ', ')}` : '', overs.length ? some(overs, 3, '; ') : ''].filter(Boolean).join('; '),
        measure: `${crossings.length} cruzamento${crossings.length === 1 ? '' : 's'}, ${overs.length} passage${overs.length === 1 ? 'm' : 'ns'} por cima`,
      });
    }
    return out;
  },
};
