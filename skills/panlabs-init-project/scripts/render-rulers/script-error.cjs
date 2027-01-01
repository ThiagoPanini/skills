// Ruler: a console error or an exception on any visit. A FAILURE: what threw may have left a part of the page undrawn.
// It reads nothing in the page: the check records what Chrome says while it visits.
module.exports = {
  level: 'failure',
  order: 1,
  fix: 'o relatório deu erro de script: confira em `project.json` o dado da parte que sumiu ou quebrou e monte de novo; se persistir, é defeito do kit, avise o dono.',
  fromRun: ({ errors }) => errors.map((e) => ({ visit: e.visit, part: 'a página', thing: `«${e.text.slice(0, 80)}»`, measure: e.place, key: e.text })),
};
