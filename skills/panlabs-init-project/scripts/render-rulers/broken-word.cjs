// Ruler: a word split in the middle across two lines («agendam» on one, «ento» on the next). A HINT: it reads badly, and it does
// not hold the delivery. A break right after a hyphen or a slash is how such a word is meant to break («e-» / «mail»,
// «us-» / «east-1»), and is left alone: every healthy report has some, and a hint that always fires is not read.
module.exports = {
  level: 'hint',
  order: 9,
  fix: 'troque a palavra por outra mais curta ou reescreva a frase em `project.json`; nome que não pode mudar (repositório, região) fica como está.',
  inPage: (rc) => {
    const out = [];
    const range = document.createRange();
    const lineOf = (node, from, to) => {
      range.setStart(node, from);
      range.setEnd(node, to);
      return [...range.getClientRects()].filter((r) => r.width > 0.5).map((r) => r.top);
    };
    for (const run of rc.runs) {
      if (run.rects.length < 2) continue;                                  // one line: nothing to split
      for (const m of run.node.textContent.matchAll(/\S{3,}/g)) {
        const tops = lineOf(run.node, m.index, m.index + m[0].length);
        if (tops.length < 2 || (Math.max(...tops) - Math.min(...tops)) / rc.k <= run.size * 0.6) continue;
        const first = tops[0];
        let cut = 1;
        while (cut < m[0].length - 1 && Math.abs(lineOf(run.node, m.index + cut, m.index + cut + 1)[0] - first) / rc.k <= run.size * 0.6) cut += 1;
        if (/[-\u2010-\u2014\/]/.test(m[0][cut - 1])) continue;               // broken where it may break
        out.push({ part: rc.part(run.el), thing: `${rc.quote(run)}`, measure: `«${rc.short(m[0].slice(0, cut), 24)}» / «${rc.short(m[0].slice(cut), 24)}»`, key: `${rc.part(run.el)}|${m[0]}` });
      }
    }
    return out;
  },
};
