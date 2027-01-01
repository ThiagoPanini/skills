// Usage: node variants.cjs <out-dir with the two html files> <dir for the variants>
// Writes copies of the two pages with other data in them, to see how the fillings behave in a project that is not this one:
// «few» has 2 pains and 3 challenges; «full» has every field at the size limits.cjs says it takes; «many» goes past it, to see how it breaks.
const fs = require('fs');
const path = require('path');
const [dir, to] = process.argv.slice(2);
const FILL = 'O pedido chega por e-mail e some no meio da fila de cada área porque ninguém sabe quem responde por ele nem quando a resposta sai, e por isso todo mês alguém refaz à mão uma planilha que já estava pronta em outro lugar'.split(' ');
const text = (n, from = 0) => { let t = ''; for (let i = from; ; i++) { const w = (t ? t + ' ' : '') + FILL[i % FILL.length]; if (w.length > n) return t[0].toUpperCase() + t.slice(1); t = w; } };
const times = (n, make) => Array.from({ length: n }, (_, i) => make(i));
const SETS = {
  full: (o) => {
    o.ai = { agent: 'devin', model: 'Devin 2.2', says: text(218) };
    o.leads = { pains: text(145, 2), stack: text(145, 7), challenges: text(145, 11) };
    o.pains = times(4, (i) => ({ name: text(28, i * 5), text: text(81, i * 3), relief: text(81, i * 7) }));
    o.stack = times(3, (g) => ({ group: ['Site', 'Backend', 'Infra e entrega'][g], items: times(5, (i) => ({ name: ['Parameter Store', 'API Gateway', 'GitHub Actions', 'Kafka', 'DynamoDB'][i], icon: ['', 'amazonapigateway', 'githubactions', '', 'amazondynamodb'][i], role: text(53, g * 5 + i * 3) })) }));
    o.challenges = times(5, (i) => ({ name: text(32, i * 4), level: 1 + i % 3, text: text(75, i * 6), plan: text(75, i * 9) }));
  },
  few: (o) => { o.pains = o.pains.slice(0, 2); o.challenges = [{ ...o.challenges[1], level: 3 }, { ...o.challenges[2], level: 1 }, { ...o.challenges[0], level: 3 }]; },
  many: (o) => {
    o.pains = [...o.pains, { name: 'Ninguém sabe quem aprova uma mudança de preço', text: 'Cada área pede por um caminho, e o pedido some no meio.', relief: 'Todo pedido entra por um lugar só, com dono e prazo.' }, { name: 'O relatório fecha tarde', text: 'A planilha do mês só fica pronta no dia dez.', relief: 'Os números do dia anterior estão prontos às oito da manhã.' }];
    o.challenges = [{ ...o.challenges[0], name: 'Integração com o sistema de pagamentos antigo', level: 3 }, ...o.challenges.slice(1), { name: 'Convencer cinco áreas', level: 2, text: 'Cada uma tem a sua planilha e o seu jeito de pedir.', plan: 'Uma área piloto primeiro, e as outras copiam.' }];
  },
};
fs.mkdirSync(to, { recursive: true });
for (const [name, change] of Object.entries(SETS)) {
  const out = path.join(to, name); fs.mkdirSync(out, { recursive: true });
  for (const f of ['project-landing-page.html', 'project-presentation.html']) {
    const page = fs.readFileSync(path.join(dir, f), 'utf8');
    fs.writeFileSync(path.join(out, f), page.replace(/(<script[^>]*id="project"[^>]*>)([\s\S]*?)(<\/script>)/, (_, a, json, z) => { const d = JSON.parse(json); change(d.overview); return a + JSON.stringify(d).replace(/</g, '\\u003c') + z; }));
  }
}
console.log('ok', Object.keys(SETS).join(' '));
