// Ruler: letters smaller than the kit ever sets on a healthy page. A FAILURE: it means a part has more in it than it can hold
// and was drawn smaller until it fit. The floors were measured on four reports that are right: the smallest letters on the site
// are 9.5 px (a tag of the costs); on the 1600 x 900 stage they are 9.25 px (the technical drawing of a project with seven
// lanes, drawn smaller to fit the slide). One entry for each part, with the smallest text and how many more are under with it.
module.exports = {
  level: 'failure',
  order: 7,
  fix: 'essa parte tem coisa demais e o kit encolheu as letras: tire itens, blocos ou raias dela, ou encurte os textos em `project.json`.',
  inPage: (rc) => {
    const floor = rc.deck ? 9 : 9.45;
    const parts = new Map();
    for (const run of rc.runs) {
      if (run.size >= floor) continue;
      const part = rc.part(run.el);
      const at = parts.get(part) || { part, count: 0, size: Infinity };
      at.count += 1;
      if (run.size < at.size) { at.size = run.size; at.thing = rc.quote(run); }
      parts.set(part, at);
    }
    return [...parts.values()].map((p) => ({
      part: p.part, thing: p.thing, key: p.part, n: floor - p.size,
      measure: `${p.size.toFixed(1)} px, o mínimo é ${floor > 9 ? '9,5' : '9'}${p.count > 1 ? ` (e mais ${p.count - 1} textos abaixo dele)` : ''}`,
    }));
  },
};
