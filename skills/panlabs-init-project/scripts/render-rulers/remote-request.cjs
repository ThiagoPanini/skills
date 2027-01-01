// Ruler: a request that would leave the machine. A FAILURE: the report is two files that open without a network. The check
// blocks the request before it goes (see the list of schemes in scripts/render-check.cjs) and records it.
module.exports = {
  level: 'failure',
  order: 2,
  fix: 'tire de `project.json` o endereço de imagem ou de outro recurso de fora: o relatório abre sem rede.',
  fromRun: ({ requests }) => requests.map((r) => ({ visit: r.visit, part: 'a página', thing: `«${r.url.slice(0, 80)}»`, measure: 'pedido à rede', key: r.url })),
};
