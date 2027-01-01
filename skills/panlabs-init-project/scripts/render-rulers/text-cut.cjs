// Ruler: text that is not all seen. A FAILURE, of two kinds:
//   cortado   a box up the tree cuts it (hidden, clipped or scrolled overflow, an ellipsis, a clamp of lines)
//   sai       it runs out of the card, panel or tile that paints a box around it, which does not grow with it
// What a box folds to nothing on purpose (a closed group, a row that left a list) is not visible at all, so it is not cut: the
// visibility of scripts/render-rulers/_page.cjs says so. The measure is on the ink of each line, since a line box is taller
// than its letters and a tight line height would accuse every title.
module.exports = {
  level: 'failure',
  order: 4,
  fix: 'encurte este texto em `project.json` (procure pelo trecho entre «»).',
  inPage: (rc) => {
    const CUT = 1.5;          // px past the box that cuts before it counts: rounding
    const OUT = 2;            // px past the card that holds it
    const past = (lines, e, x = true, y = true) => Math.max(0, ...lines.map((q) => Math.max(
      x ? e.l - q.l : 0, x ? q.r - e.r : 0, y ? e.t - q.t : 0, y ? q.b - e.b : 0)));
    // the inside of a box: its rectangle less its borders
    const inside = (el) => {
      const r = rc.box(el.getBoundingClientRect()), s = rc.style(el), z = el.currentCSSZoom || 1;
      const w = (side) => parseFloat(s[`border${side}Width`]) * z;
      return { l: r.l + w('Left'), t: r.t + w('Top'), r: r.r - w('Right'), b: r.b - w('Bottom') };
    };
    const end = (a) => !a || a === document.body || a.id === 'stage';
    const out = [];
    for (const run of rc.runs) {
      let found = null;
      for (let a = run.el; !end(a) && !found; a = a.parentElement) {
        const s = rc.style(a);
        const x = s.overflowX !== 'visible', y = s.overflowY !== 'visible';
        if ((!x && !y) || s.display === 'inline') continue;
        const over = past(run.ink, inside(a), x, y);
        const more = Math.max(s.textOverflow === 'ellipsis' ? a.scrollWidth - a.clientWidth : 0,
          (s.webkitLineClamp || 'none') !== 'none' ? a.scrollHeight - a.clientHeight : 0);
        if (over > CUT || more > 1) found = { n: Math.max(over, more), measure: `${Math.round(Math.max(over, more))} px cortados` };
      }
      if (!found) {
        let wall = null;
        for (let a = run.el; !end(a) && !a.matches('.sec, .slide'); a = a.parentElement) {
          const s = rc.style(a);
          if (s.display !== 'inline' && rc.paints(a)) { wall = a; break; }
          if (s.position === 'absolute' || s.position === 'fixed' || s.overflowX !== 'visible' || s.overflowY !== 'visible') break;
        }
        if (wall) {
          const over = past(run.ink, rc.box(wall.getBoundingClientRect()));
          if (over > OUT) found = { n: over, measure: `sai ${Math.round(over)} px do cartão` };
        }
      }
      if (found) out.push({ part: rc.part(run.el), thing: rc.quote(run), ...found });
    }
    return out;
  },
};
