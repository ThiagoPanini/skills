// Ruler: the site is wider than the window. A FAILURE. The page hides what passes its right side (overflow-x on the body), so
// there is no scrollbar to see: what is measured is anything painted past the window that nothing between it and the page cuts
// on purpose, and, failing that, the width of the page itself. Slides have no window to pass: out-of-frame looks at them.
module.exports = {
  level: 'failure',
  order: 3,
  fix: 'encurte em `project.json` o texto ou o nome comprido e sem espaço que alarga a página.',
  inPage: (rc) => {
    if (rc.deck) return [];
    const wide = rc.ctx.width;
    // a box that cuts sideways and ends inside the window keeps what is past it from being seen
    const cut = (el) => {
      for (let a = el.parentElement; a && a !== document.body && a !== document.documentElement; a = a.parentElement) {
        if (rc.style(a).overflowX !== 'visible' && a.getBoundingClientRect().right <= wide + 1) return true;
      }
      return false;
    };
    let worst = null;
    const note = (el, over, name) => { if (over > 1 && (!worst || over > worst.over) && !cut(el)) worst = { el, over, name }; };
    for (const el of rc.els) {
      if (el === document.body || !(el instanceof SVGSVGElement || rc.paints(el)) || !rc.visible(el)) continue;
      const r = el.getBoundingClientRect();
      if (r.width) note(el, r.right - wide, () => rc.thing(el));
    }
    for (const run of rc.runs) note(run.el, Math.max(...run.rects.map((r) => r.r)) - wide, () => rc.quote(run));
    if (worst) return [{ part: rc.part(worst.el), thing: worst.name(), measure: `passa ${Math.round(worst.over)} px da janela`, n: worst.over }];
    const more = document.documentElement.scrollWidth - wide;
    return more > 1 ? [{ part: 'a página', thing: 'a página', measure: `${more} px mais larga que a janela`, n: more }] : [];
  },
};
