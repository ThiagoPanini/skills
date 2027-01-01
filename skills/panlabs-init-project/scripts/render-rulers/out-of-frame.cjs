// Ruler: something is where it cannot be seen. A FAILURE.
//   on a slide   anything painted (text, box, icon, line of a diagram) that passes the top of the deck bar or leaves the stage
//   on the site  a block, card, tile or drawing that leaves the panel that holds it
// A badge hung on a corner of a card, the knob of a slider or the head of an arrow sticks out on purpose: on the site only boxes
// of 40 x 24 px and up are held to their panel.
module.exports = {
  level: 'failure',
  order: 5,
  fix: 'encurte os textos dessa parte em `project.json` (na entrega, os de `settings` e o `text` de cada repositório). Se ainda não couber, não tire o que existe no projeto: leve esta mensagem ao dono.',
  inPage: (rc) => {
    const found = new Map();
    // a box that holds another one already said adds nothing: the inner one is the thing to change
    const inner = () => [...found].filter(([el]) => ![...found.keys()].some((other) => other !== el && el.contains(other))).map(([, f]) => f);
    const note = (el, over, measure) => {
      const at = rc.card(el);
      const key = at ? at.el : el;
      const before = found.get(key);
      if (!before || over > before.n) found.set(key, { part: rc.part(key), thing: rc.thing(key), measure, n: over });
    };

    if (rc.deck) {
      if (!rc.slide) return [];
      const bar = document.querySelector('.deckbar');
      const floor = bar ? rc.box(bar.getBoundingClientRect()).t : 900;
      const see = (el, r) => {
        const ways = [[r.b - floor, 'passa %s px da barra'], [r.r - 1600, 'sai %s px pela direita'], [-r.l, 'sai %s px pela esquerda'], [-r.t, 'sai %s px por cima']];
        const [over, words] = ways.sort((a, b) => b[0] - a[0])[0];
        if (over > 1) note(el, over, words.replace('%s', Math.round(over)));
      };
      for (const el of rc.els) {
        if (el === rc.slide || el.closest('.top')) continue;
        const line = el.matches('.dg-w path:not(.hit)');
        if (el instanceof SVGElement ? !(line || (el instanceof SVGSVGElement && !el.matches('.dg-w, .hm-w'))) : !rc.paints(el)) continue;
        if (!rc.visible(el)) continue;
        const r = rc.box(el.getBoundingClientRect());
        if (r.w > 0.5 || r.h > 0.5) see(line ? el.closest('.dg') : el, r);
      }
      for (const run of rc.runs) if (!run.el.closest('.top')) run.ink.forEach((q) => see(run.el, q));
      return inner();
    }

    const DRAWINGS = '.dg, .dv, .vit, .dgp, .cm-panel, .cm-frame, .cd-panel';
    const HELD = `${DRAWINGS}, .blk, .dv-card, .dv-box, .dv-row, .cm-tile, .cm-g, .cm-side, .cm-rail, .cd-row, .cd-stop, .chip, .svc, .pain, .peak, .tech, .hm-col, .hm-core`;
    for (const el of rc.els) {
      if (el instanceof SVGElement || el.closest('.top, .tip, .cm-tip, .cd-tip') || !(el.matches(HELD) || rc.paints(el))) continue;
      const r = rc.box(el.getBoundingClientRect());
      if (r.w < 40 || r.h < 24 || !rc.visible(el)) continue;
      let holder = el.parentElement;
      while (holder && holder !== document.body && !holder.matches('.sec, .ft-foot, .scene')) {
        const big = holder.offsetWidth >= 60 && holder.offsetHeight >= 40;
        if (holder.matches(DRAWINGS) || (big && rc.paints(holder))) break;
        holder = holder.parentElement;
      }
      if (!holder || holder === document.body || holder.matches('.sec, .ft-foot, .scene')) continue;
      const h = rc.box(holder.getBoundingClientRect());
      const over = Math.max(h.l - r.l, r.r - h.r, h.t - r.t, r.b - h.b);
      if (over > 2) note(el, over, `sai ${Math.round(over)} px do quadro`);
    }
    return inner();
  },
};
