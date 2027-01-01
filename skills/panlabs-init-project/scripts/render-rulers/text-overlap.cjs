// Ruler: two things on each other. A FAILURE.
//   two texts whose ink overlaps by more than 3 px across and 2 px down: a pixel or two is the touch of type set tight
//   a text over a block, a card, an icon or a number badge that is not its own, by more than 3 px both ways
// The name of a line of a diagram and the number that hangs on its corner are one thing: they are not compared to each other.
module.exports = {
  level: 'failure',
  order: 6,
  fix: 'encurte um dos dois textos em `project.json`; num diagrama, encurte o rótulo da linha ou troque a ordem das raias ou dos blocos.',
  inPage: (rc) => {
    const WIDE = 3, DEEP = 2;
    const out = [];
    const both = (p, q) => [Math.min(p.r, q.r) - Math.max(p.l, q.l), Math.min(p.b, q.b) - Math.max(p.t, q.t)];
    const worst = (lines, others) => {
      let top = null;
      for (const p of lines) {
        for (const q of others) {
          const [w, d] = both(p, q);
          if (w > WIDE && d > DEEP && (!top || w * d > top.w * top.d)) top = { w, d };
        }
      }
      return top;
    };
    const runs = rc.runs;
    // Two pieces of one word, the inner one set in the line of the outer one: the kit draws the separators of a large number
    // closer to its figures, with a negative margin. A third of the letter size across is typography, not a collision.
    const glued = (p, q) => {
      const inner = p.el !== q.el && (p.el.contains(q.el) ? q.el : (q.el.contains(p.el) ? p.el : null));
      return Boolean(inner) && rc.style(inner).position === 'static' && rc.style(inner).display.startsWith('inline');
    };
    for (let i = 0; i < runs.length; i += 1) {
      for (let j = i + 1; j < runs.length; j += 1) {
        const hit = worst(runs[i].ink, runs[j].ink);
        if (!hit || (hit.w < 0.3 * Math.min(runs[i].size, runs[j].size) && glued(runs[i], runs[j]))) continue;
        out.push({ part: rc.part(runs[i].el), thing: `${rc.quote(runs[i])} e ${rc.quote(runs[j])}`, measure: `${Math.round(hit.w)}×${Math.round(hit.d)} px um sobre o outro`, n: hit.w * hit.d });
      }
    }
    const SOLID = '.blk, .dv-card, .svc, .chip, .cm-tile, .dg-o, .dv-o, .blk-i, .tile, .cm-ic, .cd-ic, .cd-fic, svg.lg, svg.ln, svg.pv, img';
    const solids = rc.els.filter((el) => el.matches(SOLID) && rc.visible(el)).map((el) => ({ el, r: rc.box(el.getBoundingClientRect()) })).filter((s) => s.r.w > 3 && s.r.h > 3);
    for (const run of runs) {
      for (const { el, r } of solids) {
        if (el.contains(run.el) || run.el.contains(el)) continue;
        const label = el.closest('.dg-t');
        if (label && label === run.el.closest('.dg-t')) continue;
        const hit = worst(run.ink, [r]);
        if (!hit || hit.d <= WIDE) continue;
        const what = el.closest('.dg-o') ? `o número ${el.textContent.replace(/\D/g, '')}` : (el.matches('.blk, .dv-card, .svc, .chip, .cm-tile') ? rc.thing(el) : `o ícone de ${rc.thing(el)}`);
        out.push({ part: rc.part(run.el), thing: `${rc.quote(run)} sobre ${what}`, measure: `${Math.round(hit.w)}×${Math.round(hit.d)} px cobertos`, n: hit.w * hit.d });
      }
    }
    return out;
  },
};
