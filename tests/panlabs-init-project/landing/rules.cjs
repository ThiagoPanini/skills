// Usage: node rules.cjs <skill dir> <valid data.json>
// Every rule of `landing.cjs check` has to refuse a wrong datum, naming the field and what it expects, and has to
// accept a datum that sits exactly on the limit. Each case changes the valid data in one point. No browser.
const fs = require('fs'), os = require('os'), path = require('path');
const { spawnSync } = require('child_process');
const [skill, base] = process.argv.slice(2);
const SCRIPT = path.join(skill, 'scripts', 'landing.cjs');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ov-rules-'));
const T = (n) => { let s = ''; const w = 'o pedido chega por email e some no meio da fila de cada area'.split(' '); for (let i = 0; s.length < n; i++) s += (s ? ' ' : '') + w[i % w.length]; s = s.slice(0, n); return s.replace(/ $/, 'x').replace(/^./, (c) => c.toUpperCase()); };
const run = (change) => {
  const d = JSON.parse(fs.readFileSync(base, 'utf8')); change(d, d.overview);
  const f = path.join(dir, 'd.json'); fs.writeFileSync(f, JSON.stringify(d));
  const r = spawnSync('node', [SCRIPT, 'check', f], { encoding: 'utf8' });
  return { code: r.status, out: r.stdout + r.stderr };
};
const tech = (n, name = 8, role = 30) => Array.from({ length: n }, (_, i) => ({ name: T(name - 1) + i, role: T(role) }));
const layersOf = (n, items, o = {}) => Array.from({ length: n }, (_, g) => ({ group: o.group ? T(o.group) : `Camada ${g}`, items: tech(items, o.name || 8, o.role || 30) }));
const hard = (n, len) => Array.from({ length: n }, (_, i) => ({ name: `Desafio ${i}`, level: 1 + i % 3, text: T(len), plan: T(len) }));
const pains = (n, len) => Array.from({ length: n }, (_, i) => ({ name: `Dor ${i}`, text: T(len), relief: T(len) }));
// The «Arquitetura» section of the valid data: lg and tc are the two drawings, dv the delivery. In the technical one the second
// item is a frame (the cloud) with the lane «Borda» (dns, cdn, cert) and, inside it, another frame (the region).
const A = (change) => (d) => { const a = d.architecture; change(a, a.components.logical, a.components.technical, a.delivery, d); };
const borda = (tc) => tc.lanes[1].lanes[0], region = (tc) => tc.lanes[1].lanes[1];
const blk = (i) => ({ id: `extra${i}`, name: `Bloco ${i}`, icon: 'service', role: 'um bloco a mais', text: T(40) });
const everyBlock = (view, fn) => { const walk = (list) => list.forEach((it) => (it.lanes ? walk(it.lanes) : it.blocks.forEach(fn))); walk(view.lanes); };

// The «Custos e FinOps» section of the valid data: c is «cost», it its items, sc its scenarios and g its protections. The items are
// the blocks of the technical drawing that are paid: it[0] dns, it[1] cdn, it[2] cert, it[3] files. The protections: rate, cache,
// alarm, plan. The third scenario supposes «rate» is not there.
const C = (change) => (d) => { const c = d.cost; change(c, c.items, c.scenarios, c.guards, d); };
const own = (o = {}) => ({ id: 'domain', name: 'Domínio', sub: 'registro anual', icon: 'domain', what: '1 domínio .dev', how: 'US$ 12 por ano', ...o });
const stop = (i, o = {}) => ({ id: `s${i}`, name: `Cenário ${i}`, text: '10 mil visitas por mês', note: 'Uma frase sobre o cenário.', values: { dns: 0.5 }, ...o });
const shield = (i, o = {}) => ({ id: `g${i}`, name: `Proteção ${i}`, text: 'O que ela faz.', holds: [], ...o });
const bare = (c) => { c.guards = []; c.scenarios.forEach((s) => delete s.without); };

const VIDEOS = JSON.parse(fs.readFileSync(path.join(skill, 'assets', 'landing', 'media', 'media.json'), 'utf8')).videos;

// [what, change, a piece of the error it must give]
const REFUSED = [
  ['no overview', (d) => { delete d.overview; }, '«overview» é obrigatório'],
  ['overview is a list', (d) => { d.overview = []; }, '«overview» é obrigatório'],
  ['unknown key in overview', (d, o) => { o.audience = []; }, '«overview.audience» não existe'],
  ['no ai', (d, o) => { delete o.ai; }, '«overview.ai» é obrigatório'],
  ['unknown key in ai', (d, o) => { o.ai.asks = 'x'; }, '«overview.ai.asks» não existe'],
  ['no agent', (d, o) => { delete o.ai.agent; }, '«overview.ai.agent» é obrigatório'],
  ['unknown agent with no name', (d, o) => { o.ai.agent = 'aider'; }, '«overview.ai.agentName» é obrigatório quando'],
  ['agent name too long', (d, o) => { o.ai.agent = 'aider'; o.ai.agentName = T(39); }, '«overview.ai.agentName» tem 39 caracteres, e o limite é 38'],
  ['no model', (d, o) => { delete o.ai.model; }, '«overview.ai.model» é obrigatório'],
  ['empty model', (d, o) => { o.ai.model = '  '; }, '«overview.ai.model» é obrigatório'],
  ['model too long', (d, o) => { o.ai.model = T(39); }, '«overview.ai.model» tem 39 caracteres, e o limite é 38'],
  ['no says', (d, o) => { delete o.ai.says; }, '«overview.ai.says» é obrigatório'],
  ['says too short', (d, o) => { o.ai.says = T(99); }, '«overview.ai.says» tem 99 caracteres, e precisa ter de 100 a 218'],
  ['says too long', (d, o) => { o.ai.says = T(219); }, '«overview.ai.says» tem 219 caracteres, e o limite é 218'],
  ['says with quotes', (d, o) => { o.ai.says = `“${T(120)}”`; }, '«overview.ai.says» não leva aspas'],
  ['says repeats the summary', (d, o) => { d.summary = T(150); o.ai.says = d.summary; }, '«overview.ai.says» repete o «summary»'],
  ['says in two lines', (d, o) => { o.ai.says = `${T(60)}\n${T(60)}`; }, '«overview.ai.says» é obrigatório'],
  ['no leads', (d, o) => { delete o.leads; }, '«overview.leads» é obrigatório'],
  ['unknown key in leads', (d, o) => { o.leads.audience = 'x'; }, '«overview.leads.audience» não existe'],
  ['a lead is missing', (d, o) => { delete o.leads.pains; }, '«overview.leads.pains» é obrigatório'],
  ['a lead too long', (d, o) => { o.leads.stack = T(146); }, '«overview.leads.stack» tem 146 caracteres, e o limite é 145'],
  ['no pains', (d, o) => { delete o.pains; }, '«overview.pains» é obrigatório'],
  ['pains is text', (d, o) => { o.pains = 'nenhuma'; }, '«overview.pains» é obrigatório'],
  ['one pain', (d, o) => { o.pains = pains(1, 40); }, '«overview.pains» precisa ter de 2 a 4 itens, e tem 1'],
  ['five pains', (d, o) => { o.pains = pains(5, 40); }, '«overview.pains» precisa ter de 2 a 4 itens, e tem 5'],
  ['a pain is text', (d, o) => { o.pains[0] = 'x'; }, '«overview.pains[0]» precisa ser um objeto'],
  ['pain with no name', (d, o) => { delete o.pains[1].name; }, '«overview.pains[1].name» é obrigatório'],
  ['pain name too long', (d, o) => { o.pains[0].name = T(29); }, '«overview.pains[0].name» tem 29 caracteres, e o limite é 28'],
  ['pain with no relief', (d, o) => { delete o.pains[2].relief; }, '«overview.pains[2].relief» é obrigatório'],
  ['pain text too long, 4', (d, o) => { o.pains = pains(4, 81); o.pains[3].text = T(82); }, '«overview.pains[3].text» tem 82 caracteres, e o limite é 81 com 4 dores'],
  ['pain relief too long, 4', (d, o) => { o.pains = pains(4, 81); o.pains[0].relief = T(82); }, '«overview.pains[0].relief» tem 82 caracteres, e o limite é 81 com 4 dores'],
  ['pain text too long, 3', (d, o) => { o.pains = pains(3, 156); }, 'e o limite é 155 com 3 dores'],
  ['pain text too long, 2', (d, o) => { o.pains = pains(2, 201); }, 'e o limite é 200 com 2 dores'],
  ['unknown key in a pain', (d, o) => { o.pains[0].when = 'x'; }, '«overview.pains[0].when» não existe'],
  ['no stack', (d, o) => { delete o.stack; }, '«overview.stack» é obrigatório'],
  ['stack is an object', (d, o) => { o.stack = {}; }, '«overview.stack» é obrigatório'],
  ['no layers', (d, o) => { o.stack = []; }, '«overview.stack» precisa ter de 1 a 4 itens, e tem 0'],
  ['five layers', (d, o) => { o.stack = layersOf(5, 2); }, '«overview.stack» precisa ter de 1 a 4 itens, e tem 5'],
  ['layer with no name', (d, o) => { delete o.stack[0].group; }, '«overview.stack[0].group» é obrigatório'],
  ['layer name too long, 3', (d, o) => { o.stack[2].group = T(34); }, '«overview.stack[2].group» tem 34 caracteres, e o limite é 33 com 3 camadas'],
  ['layer name too long, 4', (d, o) => { o.stack = layersOf(4, 3, { group: 24 }); }, 'e o limite é 23 com 4 camadas'],
  ['layer with no items', (d, o) => { delete o.stack[1].items; }, '«overview.stack[1].items» é obrigatório'],
  ['layer with one item', (d, o) => { o.stack[0].items = o.stack[0].items.slice(0, 1); }, '«overview.stack[0].items» precisa ter de 2 a 5 tecnologias quando há 3 camadas, e tem 1'],
  ['six items, 3 layers', (d, o) => { o.stack = layersOf(3, 6); }, 'precisa ter de 2 a 5 tecnologias quando há 3 camadas, e tem 6'],
  ['four items, 4 layers', (d, o) => { o.stack = layersOf(4, 4); }, 'precisa ter de 2 a 3 tecnologias quando há 4 camadas, e tem 4'],
  ['seven items, 1 layer', (d, o) => { o.stack = layersOf(1, 7); }, 'precisa ter de 2 a 6 tecnologias quando há 1 camadas, e tem 7'],
  ['technology is text', (d, o) => { o.stack[0].items[0] = 'Next.js'; }, '«overview.stack[0].items[0]» precisa ser um objeto'],
  ['technology with no name', (d, o) => { o.stack[0].items[1].name = ''; }, '«overview.stack[0].items[1].name» é obrigatório'],
  ['technology name too long, 3', (d, o) => { o.stack[0].items[0].name = T(21); }, '«overview.stack[0].items[0].name» tem 21 caracteres, e o limite é 20 com 3 camadas'],
  ['technology name too long, 4', (d, o) => { o.stack = layersOf(4, 3, { name: 14 }); }, 'e o limite é 13 com 4 camadas'],
  ['technology with no role', (d, o) => { delete o.stack[2].items[0].role; }, '«overview.stack[2].items[0].role» é obrigatório'],
  ['role too long, 3x4', (d, o) => { o.stack[1].items[3].role = T(92); }, '«overview.stack[1].items[3].role» tem 92 caracteres, e o limite é 91 com 3 camadas e 4 tecnologias na maior'],
  ['role too long, 3x5', (d, o) => { o.stack = layersOf(3, 5, { role: 54 }); }, 'e o limite é 53 com 3 camadas e 5 tecnologias na maior'],
  ['role too long, 4x3', (d, o) => { o.stack = layersOf(4, 3, { role: 67 }); }, 'e o limite é 66 com 4 camadas e 3 tecnologias na maior'],
  ['role too long, 2x6', (d, o) => { o.stack = layersOf(2, 6, { role: 86 }); }, 'e o limite é 85 com 2 camadas e 6 tecnologias na maior'],
  ['role too long, 2x5', (d, o) => { o.stack = layersOf(2, 5, { role: 96 }); }, 'e o limite é 95 com 2 camadas e 5 tecnologias na maior'],
  ['role too long, 1x6', (d, o) => { o.stack = layersOf(1, 6, { role: 131 }); }, 'e o limite é 130 com 1 camadas e 6 tecnologias na maior'],
  ['unknown logo', (d, o) => { o.stack[0].items[0].icon = 'naoexiste'; }, '«overview.stack[0].items[0].icon» é «naoexiste»'],
  ['unknown logo, close to one of the kit', (d, o) => { o.stack[0].items[0].icon = 'postgres'; }, 'o kit não tem logotipo com essa chave. Parecidos: postgresql. Todas saem em «list»'],
  ['two technologies in all', (d, o) => { o.stack = layersOf(1, 2); }, '«overview.stack» precisa de ao menos 3 tecnologias, e tem 2'],
  ['unknown key in a technology', (d, o) => { o.stack[0].items[0].url = 'x'; }, '«overview.stack[0].items[0].url» não existe'],
  ['unknown key in a layer', (d, o) => { o.stack[0].note = 'x'; }, '«overview.stack[0].note» não existe'],
  ['no challenges', (d, o) => { o.challenges = null; }, '«overview.challenges» é obrigatório'],
  ['one challenge', (d, o) => { o.challenges = hard(1, 40); }, '«overview.challenges» precisa ter de 2 a 5 itens, e tem 1'],
  ['six challenges', (d, o) => { o.challenges = hard(6, 40); }, '«overview.challenges» precisa ter de 2 a 5 itens, e tem 6'],
  ['challenge with no name', (d, o) => { delete o.challenges[0].name; }, '«overview.challenges[0].name» é obrigatório'],
  ['challenge name too long', (d, o) => { o.challenges[1].name = T(33); }, '«overview.challenges[1].name» tem 33 caracteres, e o limite é 32'],
  ['level 0', (d, o) => { o.challenges[0].level = 0; }, '«overview.challenges[0].level» é 0, e precisa ser o número 1, 2 ou 3'],
  ['level 4', (d, o) => { o.challenges[0].level = 4; }, '«overview.challenges[0].level» é 4'],
  ['level as text', (d, o) => { o.challenges[1].level = '3'; }, '«overview.challenges[1].level» é "3"'],
  ['level with a fraction', (d, o) => { o.challenges[1].level = 2.5; }, '«overview.challenges[1].level» é 2.5'],
  ['no level', (d, o) => { delete o.challenges[2].level; }, '«overview.challenges[2].level» é undefined'],
  ['challenge with no plan', (d, o) => { delete o.challenges[3].plan; }, '«overview.challenges[3].plan» é obrigatório'],
  ['challenge text too long, 4', (d, o) => { o.challenges = hard(4, 104); o.challenges[2].text = T(105); }, '«overview.challenges[2].text» tem 105 caracteres, e o limite é 104 com 4 desafios'],
  ['challenge plan too long, 4', (d, o) => { o.challenges = hard(4, 104); o.challenges[0].plan = T(105); }, '«overview.challenges[0].plan» tem 105 caracteres, e o limite é 104 com 4 desafios'],
  ['challenge text too long, 5', (d, o) => { o.challenges = hard(5, 76); }, 'e o limite é 75 com 5 desafios'],
  ['challenge text too long, 3', (d, o) => { o.challenges = hard(3, 154); }, 'e o limite é 153 com 3 desafios'],
  ['challenge text too long, 2', (d, o) => { o.challenges = hard(2, 201); }, 'e o limite é 200 com 2 desafios'],
  ['unknown key in a challenge', (d, o) => { o.challenges[0].when = 'Entrega 1'; }, '«overview.challenges[0].when» não existe'],
  ['text in two lines', (d, o) => { o.challenges[0].text = 'Uma.\nDuas.'; }, '«overview.challenges[0].text» é obrigatório'],
  ['no request', (d) => { delete d.request; }, '«request» é obrigatório'],
  ['request in two lines', (d) => { d.request = `${T(60)}\n${T(60)}`; }, '«request» é obrigatório'],
  ['request too short', (d) => { d.request = T(59); }, '«request» tem 59 caracteres, e precisa ter de 60 a 280'],
  ['request too long', (d) => { d.request = T(281); }, '«request» tem 281 caracteres, e precisa ter de 60 a 280'],
  ['request repeats the summary', (d) => { d.summary = T(150); d.request = d.summary; }, '«request» repete o «summary»'],
  ['repository is not an address of GitHub', (d) => { d.repository = 'https://gitlab.com/dono/projeto'; }, '«repository» precisa ser o endereço do repositório no GitHub'],
  ['repository with no project', (d) => { d.repository = 'https://github.com/dono'; }, '«repository» precisa ser o endereço do repositório no GitHub'],
  ['repository is not text', (d) => { d.repository = true; }, '«repository» precisa ser o endereço do repositório no GitHub'],
  ['hero with a layout, which left the kit', (d) => { d.hero = { layout: 'cinema' }; }, '«hero.layout» não existe: «hero» só aceita «video»'],
  /* the «Arquitetura» section */
  ['architecture is text', (d) => { d.architecture = 'ver o brief'; }, '«architecture» precisa ser um objeto'],
  ['unknown key in architecture', A((a) => { a.views = []; }), '«architecture.views» não existe'],
  ['no components', A((a) => { delete a.components; }), '«architecture.components» é obrigatório'],
  ['components with no drawing', A((a) => { a.components = {}; }), '«architecture.components» é obrigatório'],
  ['unknown drawing', A((a) => { a.components.physical = {}; }), '«architecture.components.physical» não existe'],
  ['provider in the logical drawing', A((a, lg) => { lg.provider = 'aws'; }), '«architecture.components.logical.provider» não existe'],
  ['unknown provider', A((a, lg, tc) => { tc.provider = 'gcp'; }), '«architecture.components.technical.provider» é "gcp"'],
  ['no lanes', A((a, lg) => { delete lg.lanes; }), '«architecture.components.logical.lanes» é obrigatório'],
  ['one lane', A((a, lg) => { lg.lanes = [lg.lanes[0]]; lg.links = []; }), 'precisa ter de 2 a 8 raias, contando as de dentro das molduras, e tem 1'],
  ['lane with no title', A((a, lg) => { delete lg.lanes[0].title; }), '«architecture.components.logical.lanes[0].title» é obrigatório'],
  ['lane title too long', A((a, lg) => { lg.lanes[0].title = T(21); }), '«architecture.components.logical.lanes[0].title» tem 21 caracteres, e o limite é 20'],
  ['lane with no blocks', A((a, lg) => { delete lg.lanes[2].blocks; }), '«architecture.components.logical.lanes[2].blocks» é obrigatório'],
  ['five blocks in a lane', A((a, lg) => { lg.lanes[2].blocks.push(blk(1), blk(2), blk(3)); }), '«architecture.components.logical.lanes[2].blocks» precisa ter de 1 a 4 itens, e tem 5'],
  ['a frame of the cloud in the logical drawing', A((a, lg) => { lg.lanes[1].frame = 'cloud'; }), '«architecture.components.logical.lanes[1].frame» é "cloud", e precisa ser um destes: group'],
  ['a frame three deep', A((a, lg, tc) => { const r = region(tc); r.lanes = [{ frame: 'vpc', title: 'VPC', lanes: r.lanes }]; }), 'é uma moldura dentro de 2 outras, e o limite é 2 níveis'],
  ['a frame with no lanes', A((a, lg, tc) => { region(tc).lanes = []; }), '.lanes» é obrigatório: as raias que ficam dentro da moldura'],
  ['block with no id', A((a, lg) => { delete lg.lanes[0].blocks[0].id; }), '«architecture.components.logical.lanes[0].blocks[0].id» é obrigatório'],
  ['block id with a space', A((a, lg) => { lg.lanes[0].blocks[0].id = 'o visitante'; }), '«architecture.components.logical.lanes[0].blocks[0].id» é obrigatório'],
  ['block id repeated', A((a, lg) => { lg.lanes[2].blocks[0].id = 'visitor'; }), 'repete «visitor»'],
  ['block called target', A((a, lg) => { lg.lanes[2].blocks[0].id = 'target'; }), 'não pode ser «target»'],
  ['service in the logical drawing', A((a, lg) => { lg.lanes[0].blocks[0].service = 's3'; }), '.service» não existe no diagrama lógico'],
  ['unknown service', A((a, lg, tc) => { borda(tc).blocks[0].service = 'cloudfunctions'; }), '.service» é "cloudfunctions"'],
  ['a service by its long name: the key of the kit is offered', A((a, lg, tc) => { borda(tc).blocks[0].service = 'api-gateway'; }), 'Parecidos: apigateway (API Gateway)'],
  ['a service by a name of its own: where to look is said', A((a, lg, tc) => { borda(tc).blocks[0].service = 'fila'; }), 'Procure com «list aws <termo>»'],
  ['service and icon', A((a, lg, tc) => { borda(tc).blocks[0].icon = 'domain'; }), 'tem «service» e «icon»'],
  ['service with no provider', A((a, lg, tc) => { delete tc.provider; tc.lanes[1].frame = 'group'; region(tc).frame = 'group'; }), '.service» pede «provider» no diagrama'],
  ['unknown icon', A((a, lg) => { lg.lanes[0].blocks[0].icon = 'robot'; }), '«architecture.components.logical.lanes[0].blocks[0].icon» é "robot"'],
  ['neither icon nor service', A((a, lg) => { delete lg.lanes[0].blocks[0].icon; }), '«architecture.components.logical.lanes[0].blocks[0].icon» é undefined'],
  ['role on a block with a service', A((a, lg, tc) => { borda(tc).blocks[0].role = 'DNS'; }), '.role» não entra num bloco com «service»'],
  ['technical block with no service and no role', A((a, lg, tc) => { delete tc.lanes[0].blocks[0].role; }), '«architecture.components.technical.lanes[0].blocks[0].role» é obrigatório'],
  ['block name too long', A((a, lg) => { lg.lanes[0].blocks[0].name = T(29); }), '.name» tem 29 caracteres, e o limite é 28'],
  ['block with no text', A((a, lg) => { delete lg.lanes[0].blocks[0].text; }), '«architecture.components.logical.lanes[0].blocks[0].text» é obrigatório'],
  ['block text too long', A((a, lg) => { lg.lanes[0].blocks[0].text = T(221); }), '.text» tem 221 caracteres, e o limite é 220'],
  ['external is false', A((a, lg) => { lg.lanes[0].blocks[0].external = false; }), '.external» só pode ser true'],
  ['unknown key in a block', A((a, lg) => { lg.lanes[0].blocks[0].owner = 'infra'; }), '.owner» não existe'],
  ['fifteen blocks', A((a, lg, tc) => { region(tc).lanes[0].blocks.push(blk(1), blk(2)); }), '«architecture.components.technical» tem 15 blocos, e o limite é 14'],
  ['line from nobody', A((a, lg) => { lg.links[0].from = 'nobody'; }), '«architecture.components.logical.links[0].from» é "nobody"'],
  ['line to nobody', A((a, lg) => { lg.links[0].to = 'nobody'; }), '«architecture.components.logical.links[0].to» é "nobody"'],
  ['line to itself', A((a, lg) => { lg.links[0].to = 'visitor'; }), 'liga «visitor» a ele mesmo'],
  ['the same line twice', A((a, lg) => { lg.links.push({ ...lg.links[0] }); }), 'repete a linha de «visitor» a «address»'],
  ['line name too long', A((a, lg) => { lg.links[0].label = T(25); }), '«architecture.components.logical.links[0].label» tem 25 caracteres, e o limite é 24'],
  ['line over a neighbour in the same lane', A((a, lg, tc) => { tc.links.push({ from: 'dns', to: 'cert', label: 'usa' }); }), 'liga dois blocos da mesma raia que não são vizinhos'],
  ['no lines', A((a, lg) => { lg.links = []; }), '«architecture.components.logical.links» está vazio'],
  ['unknown key in a line', A((a, lg) => { lg.links[0].protocol = 'https'; }), '.protocol» não existe'],
  ['paths, which left the kit', A((a, lg) => { lg.paths = [{ title: 'Um acesso', steps: [] }]; }), '«architecture.components.logical.paths» não existe'],
  ['paths in the delivery, which left the kit too', A((a, lg, tc, dv) => { dv.paths = []; }), '«architecture.delivery.paths» não existe'],
  ['delivery is a list', A((a) => { a.delivery = []; }), '«architecture.delivery» precisa ser um objeto'],
  ['unknown key in the delivery', A((a, lg, tc, dv) => { dv.external = []; }), '«architecture.delivery.external» não existe'],
  ['delivery with no target', A((a, lg, tc, dv) => { delete dv.target; }), '«architecture.delivery.target» é obrigatório'],
  ['target name too long', A((a, lg, tc, dv) => { dv.target.name = T(29); }), '«architecture.delivery.target.name» tem 29 caracteres, e o limite é 28'],
  ['target text too long', A((a, lg, tc, dv) => { dv.target.text = T(49); }), '«architecture.delivery.target.text» tem 49 caracteres, e o limite é 48'],
  ['no repositories', A((a, lg, tc, dv) => { delete dv.repositories; }), '«architecture.delivery.repositories» é obrigatório'],
  ['six repositories', A((a, lg, tc, dv) => { dv.repositories.push({ ...dv.repositories[1], id: 'r5' }, { ...dv.repositories[1], id: 'r6' }); }), '«architecture.delivery.repositories» precisa ter de 1 a 5 itens, e tem 6'],
  ['repository id repeated', A((a, lg, tc, dv) => { dv.repositories[2].id = 'api'; }), 'repete «api»'],
  ['repository called target', A((a, lg, tc, dv) => { dv.repositories[3].id = 'target'; }), 'usa o nome reservado «target»'],
  ['unknown kind of repository', A((a, lg, tc, dv) => { dv.repositories[1].kind = 'service'; }), '«architecture.delivery.repositories[1].kind» é "service"'],
  ['unknown logo of repository', A((a, lg, tc, dv) => { dv.repositories[1].icon = 'cobol'; }), '«architecture.delivery.repositories[1].icon» é "cobol"'],
  ['unknown visibility', A((a, lg, tc, dv) => { dv.repositories[1].visibility = 'internal'; }), '«architecture.delivery.repositories[1].visibility» é "internal"'],
  ['repository with no text', A((a, lg, tc, dv) => { delete dv.repositories[1].text; }), '«architecture.delivery.repositories[1].text» é obrigatório'],
  ['repository text too long', A((a, lg, tc, dv) => { dv.repositories[1].text = T(151); }), '«architecture.delivery.repositories[1].text» tem 151 caracteres, e o limite é 150'],
  ['stack too long', A((a, lg, tc, dv) => { dv.repositories[1].stack = T(17); }), '«architecture.delivery.repositories[1].stack» tem 17 caracteres, e o limite é 16'],
  ['five settings', A((a, lg, tc, dv) => { dv.repositories[2].settings.push({ name: 'A mais', text: 'x' }); }), '«architecture.delivery.repositories[2].settings» precisa ter de 0 a 4 itens, e tem 5'],
  ['setting name too long', A((a, lg, tc, dv) => { dv.repositories[1].settings[0].name = T(11); }), '.settings[0].name» tem 11 caracteres, e o limite é 10'],
  ['setting text too long', A((a, lg, tc, dv) => { dv.repositories[1].settings[0].text = T(65); }), '.settings[0].text» tem 65 caracteres, e o limite é 64'],
  ['creates a block that is not there', A((a, lg, tc, dv) => { dv.repositories[2].creates.push('queue'); }), '«architecture.delivery.repositories[2].creates» cita "queue", que não é bloco do diagrama técnico'],
  ['content is an empty list', A((a, lg, tc, dv) => { dv.repositories[1].content = []; }), '«architecture.delivery.repositories[1].content» precisa ser uma lista com ao menos um'],
  ['creates the same block twice', A((a, lg, tc, dv) => { dv.repositories[2].creates.push('dns'); }), '«architecture.delivery.repositories[2].creates» repete um bloco'],
  ['two principals', A((a, lg, tc, dv) => { dv.repositories[1].kind = 'principal'; }), 'tem mais de um «principal»'],
  ['delivery line from nobody', A((a, lg, tc, dv) => { dv.links[0].from = 'tfbox'; }), '«architecture.delivery.links[0].from» é "tfbox"'],
  ['to the target with nothing to put there', A((a, lg, tc, dv) => { dv.links.push({ from: 'portfolio', to: 'target', label: 'publica' }); }), 'leva «portfolio» ao ambiente alvo, mas ele não tem «creates» nem «content»'],
  ['unknown video', (d) => { d.hero = { video: 'nenhum' }; }, '«hero.video» é «nenhum», e precisa ser um destes: '],
  /* the «Custos e FinOps» section */
  ['cost is text', (d) => { d.cost = 'ver o brief'; }, '«cost» precisa ser um objeto'],
  ['cost is a list', (d) => { d.cost = []; }, '«cost» precisa ser um objeto'],
  ['basis, which left the kit', C((c) => { c.basis = '10 mil visitas'; }), '«cost.basis» não existe'],
  ['summary, which left the kit', C((c) => { c.summary = 'x'; }), '«cost.summary» não existe'],
  ['no unit', C((c) => { delete c.unit; }), '«cost.unit» é obrigatório'],
  ['unit too long', C((c) => { c.unit = 'US$$$'; }), '«cost.unit» tem 5 caracteres, e o limite é 4'],
  ['no source', C((c) => { delete c.source; }), '«cost.source» é obrigatório'],
  ['source too long', C((c) => { c.source = T(121); }), '«cost.source» tem 121 caracteres, e o limite é 120'],
  ['limit is a number', C((c) => { c.limit = 5; }), '«cost.limit» precisa ser um objeto'],
  ['unknown key in the limit', C((c) => { c.limit.per = 'mês'; }), '«cost.limit.per» não existe'],
  ['limit with no value', C((c) => { delete c.limit.value; }), '«cost.limit.value» é undefined'],
  ['limit of zero', C((c) => { c.limit.value = 0; }), '«cost.limit.value» é 0'],
  ['limit as text', C((c) => { c.limit.value = '5'; }), '«cost.limit.value» é "5"'],
  ['alert of zero', C((c) => { c.limit.alert = 0; }), '«cost.limit.alert» é 0'],
  ['alert equal to the limit', C((c) => { c.limit.alert = 5; }), '«cost.limit.alert» é 5, e precisa ser um número maior que zero e menor que «value»'],
  ['alert over the limit', C((c) => { c.limit.alert = 6; }), '«cost.limit.alert» é 6'],
  ['note of the limit too long', C((c) => { c.limit.note = T(101); }), '«cost.limit.note» tem 101 caracteres, e o limite é 100'],
  ['no items', C((c) => { delete c.items; }), '«cost.items» é obrigatório'],
  ['empty items', C((c) => { c.items = []; }), '«cost.items» precisa ter de 1 a 16 itens, e tem 0'],
  ['seventeen items', C((c, it) => { for (let i = 0; i < 6; i++) it.push(own({ id: `own${i}` })); }), '«cost.items» precisa ter de 1 a 16 itens, e tem 17'],
  ['an item is text', C((c, it) => { it[0] = 'DNS'; }), '«cost.items[0]» precisa ser um objeto'],
  ['item with no block and no id', C((c, it) => { delete it[0].block; }), '«cost.items[0]» precisa ter «block»'],
  ['item with block and id', C((c, it) => { it[0].id = 'x'; }), '«cost.items[0]» precisa ter «block»'],
  ['a block that is not there', C((c, it) => { it[0].block = 'queue'; }), '«cost.items[0].block» é "queue", e precisa ser o «id» de um bloco do diagrama técnico, como «visitor»'],
  ['a block with no technical drawing', C((c, it, sc, g, d) => { delete d.architecture.components.technical; delete d.architecture.delivery; }), '«cost.items[0].block» pede o diagrama técnico em «architecture»'],
  ['name on a block', C((c, it) => { it[0].name = 'DNS'; }), '«cost.items[0].name» não entra num item com «block»'],
  ['sub on a block', C((c, it) => { it[0].sub = 'x'; }), '«cost.items[0].sub» não entra num item com «block»'],
  ['icon on a block', C((c, it) => { it[0].icon = 'domain'; }), '«cost.items[0].icon» não entra num item com «block»'],
  ['own id with a space', C((c, it) => { it.push(own({ id: 'o domínio' })); }), '«cost.items[11].id» é obrigatório'],
  ['own id that is a block', C((c, it) => { it.push(own({ id: 'visitor' })); }), '«cost.items[11].id» é «visitor», que é o «id» de um bloco'],
  ['own id repeated', C((c, it) => { it.push(own(), own()); }), '«cost.items[12].id» repete «domain»'],
  ['block repeated', C((c, it) => { it[1].block = 'dns'; }), '«cost.items[1].block» repete «dns»'],
  ['own with no name', C((c, it) => { it.push(own({ name: undefined })); }), '«cost.items[11].name» é obrigatório'],
  ['own name too long', C((c, it) => { it.push(own({ name: T(23) })); }), '«cost.items[11].name» tem 23 caracteres, e o limite é 22'],
  ['own sub too long', C((c, it) => { it.push(own({ sub: T(33) })); }), '«cost.items[11].sub» tem 33 caracteres, e o limite é 32'],
  ['unknown icon of an item', C((c, it) => { it.push(own({ icon: 'robot' })); }), '«cost.items[11].icon» é "robot", e precisa ser um destes: person, domain'],
  ['the icon «none»', C((c, it) => { it.push(own({ icon: 'none' })); }), '«cost.items[11].icon» é "none"'],
  ['item with no «what»', C((c, it) => { delete it[0].what; }), '«cost.items[0].what» é obrigatório'],
  ['what too long', C((c, it) => { it[0].what = T(71); }), '«cost.items[0].what» tem 71 caracteres, e o limite é 70'],
  ['how too long', C((c, it) => { it[0].how = T(111); }), '«cost.items[0].how» tem 111 caracteres, e o limite é 110'],
  ['free too long', C((c, it) => { it[1].free = T(111); }), '«cost.items[1].free» tem 111 caracteres, e o limite é 110'],
  ['neither how nor free', C((c, it) => { delete it[2].how; }), '«cost.items[2]» precisa de «how»'],
  ['paid with no price', C((c, it) => { delete it[3].how; it[3].free = 'Uma parte'; }), '«cost.items[3]» custa no cenário «Uso esperado» e não tem «how»'],
  ['unknown key in an item', C((c, it) => { it[0].price = 0.5; }), '«cost.items[0].price» não existe'],
  ['no scenarios', C((c) => { delete c.scenarios; }), '«cost.scenarios» é obrigatório'],
  ['one scenario', C((c) => { c.scenarios = [stop(1)]; }), '«cost.scenarios» precisa ter de 2 a 5 itens, e tem 1'],
  ['six scenarios', C((c) => { c.scenarios = [1, 2, 3, 4, 5, 6].map((i) => stop(i)); }), '«cost.scenarios» precisa ter de 2 a 5 itens, e tem 6'],
  ['a scenario is text', C((c, it, sc) => { sc[1] = 'pico'; }), '«cost.scenarios[1]» precisa ser um objeto'],
  ['unknown key in a scenario', C((c, it, sc) => { sc[0].total = 1; }), '«cost.scenarios[0].total» não existe'],
  ['scenario with no id', C((c, it, sc) => { delete sc[0].id; }), '«cost.scenarios[0].id» é obrigatório'],
  ['scenario id repeated', C((c, it, sc) => { sc[1].id = sc[0].id; }), '«cost.scenarios[1].id» repete «expected»'],
  ['scenario with no name', C((c, it, sc) => { delete sc[0].name; }), '«cost.scenarios[0].name» é obrigatório'],
  ['scenario name too long', C((c, it, sc) => { sc[0].name = T(23); }), '«cost.scenarios[0].name» tem 23 caracteres, e o limite é 22'],
  ['scenario with no text', C((c, it, sc) => { delete sc[0].text; }), '«cost.scenarios[0].text» é obrigatório'],
  ['scenario text too long', C((c, it, sc) => { sc[0].text = T(45); }), '«cost.scenarios[0].text» tem 45 caracteres, e o limite é 44'],
  ['scenario with no note', C((c, it, sc) => { delete sc[0].note; }), '«cost.scenarios[0].note» é obrigatório'],
  ['scenario note too long', C((c, it, sc) => { sc[0].note = T(111); }), '«cost.scenarios[0].note» tem 111 caracteres, e o limite é 110'],
  ['scenario with no values', C((c, it, sc) => { delete sc[0].values; }), '«cost.scenarios[0].values» é obrigatório'],
  ['value of an item that is not there', C((c, it, sc) => { sc[0].values.queue = 1; }), '«cost.scenarios[0].values.queue» não existe'],
  ['negative value', C((c, it, sc) => { sc[0].values.dns = -1; }), '«cost.scenarios[0].values.dns» é -1'],
  ['value with five places', C((c, it, sc) => { sc[0].values.dns = 0.50005; }), '«cost.scenarios[0].values.dns» é 0.50005, e precisa ser um número de zero para cima, com até quatro casas'],
  ['a sum of floats written whole', C((c, it, sc) => { sc[0].values.dns = 0.30000000000000004; }), '«cost.scenarios[0].values.dns» é 0.30000000000000004'],
  ['charged under a cent with no price', C((c, it, sc) => { delete it[3].how; it[3].free = 'Uma parte'; sc.forEach((s) => { s.values.files = 0.001; }); }), '«cost.items[3]» custa no cenário «Uso esperado» e não tem «how»'],
  ['value as text', C((c, it, sc) => { sc[0].values.dns = '0,50'; }), '«cost.scenarios[0].values.dns» é "0,50"'],
  ['without is text', C((c, it, sc) => { sc[2].without = 'rate'; }), '«cost.scenarios[2].without» precisa ser uma lista'],
  ['without a protection that is not there', C((c, it, sc) => { sc[2].without = ['waf']; }), '«cost.scenarios[2].without» cita "waf"'],
  ['every scenario adds to nothing', C((c, it, sc) => { sc.forEach((s) => { s.values = { dns: 0 }; }); }), '«cost.scenarios» somam zero em todos'],
  ['guards is an object', C((c) => { bare(c); c.guards = {}; }), '«cost.guards» precisa ser uma lista'],
  ['seven protections', C((c) => { c.guards = [...c.guards, shield(5), shield(6), shield(7)]; }), '«cost.guards» precisa ter de 0 a 6 itens, e tem 7'],
  ['a protection is text', C((c, it, sc, g) => { g[2] = 'alarme'; }), '«cost.guards[2]» precisa ser um objeto'],
  ['protection with no id', C((c, it, sc, g) => { delete g[1].id; }), '«cost.guards[1].id» é obrigatório'],
  ['protection id repeated', C((c, it, sc, g) => { g[1].id = 'rate'; }), '«cost.guards[1].id» repete «rate»'],
  ['protection with no name', C((c, it, sc, g) => { delete g[0].name; }), '«cost.guards[0].name» é obrigatório'],
  ['protection name too long', C((c, it, sc, g) => { g[0].name = T(31); }), '«cost.guards[0].name» tem 31 caracteres, e o limite é 30'],
  ['protection with no text', C((c, it, sc, g) => { delete g[0].text; }), '«cost.guards[0].text» é obrigatório'],
  ['protection text too long', C((c, it, sc, g) => { g[0].text = T(91); }), '«cost.guards[0].text» tem 91 caracteres, e o limite é 90'],
  ['protection with no holds', C((c, it, sc, g) => { delete g[0].holds; }), '«cost.guards[0].holds» é obrigatório'],
  ['holds an item that is not there', C((c, it, sc, g) => { g[0].holds = ['queue']; }), '«cost.guards[0].holds» cita "queue"'],
  ['holds the same item twice', C((c, it, sc, g) => { g[0].holds = ['dns', 'dns']; }), '«cost.guards[0].holds» repete um item'],
  ['planned as text', C((c, it, sc, g) => { g[3].planned = 'sim'; }), '«cost.guards[3].planned» é "sim", e precisa ser true ou false'],
  ['«later», the old name of planned', C((c, it, sc, g) => { g[3].later = true; }), '«cost.guards[3].later» não existe'],
];
// [what, change]: on the limit, it has to pass
const ACCEPTED = [
  ['the valid data', () => {}],
  ['says of 100', (d, o) => { o.ai.says = T(100); }],
  ['says of 218', (d, o) => { o.ai.says = T(218); }],
  ['unknown agent with its name', (d, o) => { o.ai.agent = 'aider'; o.ai.agentName = T(38); }],
  ['known agent of each kind', (d, o) => { o.ai.agent = 'devin'; o.ai.model = T(38); }],
  ['leads of 145', (d, o) => { o.leads = { pains: T(145), stack: T(145), challenges: T(145) }; }],
  ['2 pains of 200', (d, o) => { o.pains = pains(2, 200); }],
  ['3 pains of 155', (d, o) => { o.pains = pains(3, 155); }],
  ['4 pains of 81, names of 28', (d, o) => { o.pains = pains(4, 81); o.pains.forEach((p) => { p.name = T(28); }); }],
  ['2 challenges of 200', (d, o) => { o.challenges = hard(2, 200); }],
  ['3 challenges of 153', (d, o) => { o.challenges = hard(3, 153); }],
  ['4 challenges of 104', (d, o) => { o.challenges = hard(4, 104); }],
  ['5 challenges of 75, names of 32', (d, o) => { o.challenges = hard(5, 75); o.challenges.forEach((p) => { p.name = T(32); }); }],
  ['1 layer of 3', (d, o) => { o.stack = layersOf(1, 3, { role: 130 }); }],
  ['1 layer of 6', (d, o) => { o.stack = layersOf(1, 6, { role: 130, name: 20, group: 33 }); }],
  ['2 layers of 4', (d, o) => { o.stack = layersOf(2, 4, { role: 130 }); }],
  ['2 layers of 5', (d, o) => { o.stack = layersOf(2, 5, { role: 95 }); }],
  ['2 layers of 6', (d, o) => { o.stack = layersOf(2, 6, { role: 85 }); }],
  ['3 layers of 3', (d, o) => { o.stack = layersOf(3, 3, { role: 130 }); }],
  ['3 layers of 4', (d, o) => { o.stack = layersOf(3, 4, { role: 91, name: 20, group: 33 }); }],
  ['3 layers of 5', (d, o) => { o.stack = layersOf(3, 5, { role: 53 }); }],
  ['3 layers of 2, 5 and 3', (d, o) => { o.stack = [layersOf(1, 2, { role: 53 })[0], layersOf(1, 5, { role: 53 })[0], layersOf(1, 3, { role: 53 })[0]]; }],
  ['4 layers of 3', (d, o) => { o.stack = layersOf(4, 3, { role: 66, name: 13, group: 23 }); }],
  ['4 layers of 2', (d, o) => { o.stack = layersOf(4, 2, { role: 66 }); }],
  ['a technology with no logo', (d, o) => { delete o.stack[0].items[0].icon; }],
  ['request on the lower limit', (d) => { d.request = T(60); }],
  ['request on the upper limit', (d) => { d.request = T(280); }],
  ['no repository: the button is left out', (d) => { delete d.repository; }],
  ['repository with a slash at the end', (d) => { d.repository = 'https://github.com/dono/projeto/'; }],
  ['no hero: the kit picks the video', (d) => { delete d.hero; }],
  ['hero naming a video of the kit', (d) => { d.hero = { video: VIDEOS[0].id }; }],
  ['no architecture: the section is left out', (d) => { delete d.architecture; delete d.cost; }],      // the items of «cost» are blocks of the technical drawing
  ['only the logical drawing', A((a, lg, tc, dv, d) => { delete a.components.technical; delete a.delivery; delete d.cost; })],
  ['only the technical drawing', A((a) => { delete a.components.logical; })],
  ['no delivery', A((a) => { delete a.delivery; })],
  ['the delivery over the logical drawing', A((a, lg, tc, dv, d) => { delete d.cost; delete a.components.technical; dv.repositories.forEach((r) => { delete r.creates; delete r.content; }); dv.repositories[1].creates = ['pages', 'store']; dv.links = [{ from: 'api', to: 'target' }]; })],
  ['a technical drawing of another place: no provider, no service', A((a, lg, tc) => { delete a.delivery; delete tc.provider; tc.lanes[1].frame = 'group'; region(tc).frame = 'group'; everyBlock(tc, (b) => { if (b.service) { delete b.service; b.icon = 'service'; b.role = 'um serviço'; } }); })],
  ['lines with no name', A((a, lg) => { lg.links.forEach((l) => { delete l.label; }); })],
  ['a service that is in the kit but not among the most used', A((a, lg, tc) => { borda(tc).blocks[0].service = 'global-accelerator'; })],
  ['block texts on the limit', A((a, lg) => { const b = lg.lanes[0].blocks[0]; b.name = T(28); b.role = T(40); b.text = T(220); lg.lanes[0].title = T(20); lg.links[0].label = T(24); })],
  ['fourteen blocks, four in a lane', A((a, lg, tc) => { region(tc).lanes[0].blocks.push(blk(1)); })],
  ['one repository that delivers alone', A((a, lg, tc, dv) => { dv.repositories = [{ id: 'app', name: 'app', kind: 'principal', text: T(150), creates: ['dns'], settings: [{ name: T(10), text: T(64) }] }]; dv.links = [{ from: 'app', to: 'target', label: 'publica' }]; dv.target = { name: T(28), text: T(48) }; })],
  /* the «Custos e FinOps» section */
  ['no cost: the section is left out', (d) => { delete d.cost; }],
  ['no limit', C((c) => { delete c.limit; })],
  ['a limit with no warning and no note', C((c) => { c.limit = { value: 5 }; })],
  ['unit of 4, source of 120, note of the limit of 100', C((c) => { c.unit = 'US$$'; c.source = T(120); c.limit.note = T(100); c.limit.alert = 4.99; })],
  ['one item, two scenarios, no protection', C((c) => { c.items = [c.items[0]]; c.scenarios = [stop(1), stop(2)]; delete c.guards; })],
  ['sixteen items with their texts on the limit', C((c, it, sc) => {
    const full = { what: T(70), free: T(110), how: T(110) };
    it.forEach((x) => Object.assign(x, full));
    it.push({ block: 'visitor', ...full }, { block: 'github', ...full }, ...[1, 2, 3].map((i) => own({ id: `own${i}`, name: T(22), sub: T(32), ...full })));
  })],
  ['an item of its own with no second line and no icon', C((c, it) => { it.push(own({ sub: undefined, icon: undefined })); })],
  ['items of their own with no technical drawing', C((c, it, sc, g, d) => { delete d.architecture; c.items = [own()]; c.scenarios = [stop(1, { values: { domain: 1 } }), stop(2, { values: { domain: 1 } })]; delete c.guards; })],
  ['five scenarios with their texts on the limit', C((c) => { bare(c); c.scenarios = [1, 2, 3, 4, 5].map((i) => stop(i, { name: T(22), text: T(44), note: T(110) })); })],
  ['six protections with their texts on the limit', C((c) => { bare(c); c.guards = [1, 2, 3, 4, 5, 6].map((i) => shield(i, { name: T(30), text: T(90), planned: i > 3 })); })],
  ['no protection: an empty list', C((c) => { bare(c); })],
  ['planned false, and a scenario without nothing', C((c, it, sc, g) => { g[0].planned = false; sc[0].without = []; })],
  ['a free first month and large values later', C((c, it, sc) => { sc[0].values = {}; sc[1].values = { dns: 1234567.89 }; sc[2].values = { dns: 0.01 }; })],
  ['values with four places, under half a cent', C((c, it, sc) => { sc[0].values = { dns: 0.5, table: 0.003, files: 0.0001 }; sc[1].values = { dns: 1234567.8901 }; sc[2].values = { dns: 1.0001 }; })],
];
let bad = 0;
for (const [what, change, want] of REFUSED) {
  const r = run(change), lines = r.out.split('\n').filter((l) => l.startsWith('erro: '));
  const ok = r.code === 1 && lines.some((l) => l.includes(want));
  if (!ok) { bad++; console.log(`FAIL refuse: ${what}\n     wanted: ${want}\n     got (${r.code}): ${lines.join(' | ').slice(0, 300) || r.out.slice(0, 300)}`); }
}
for (const [what, change] of ACCEPTED) {
  const r = run(change);
  if (r.code !== 0) { bad++; console.log(`FAIL accept: ${what}\n     got (${r.code}): ${r.out.split('\n').filter((l) => l.startsWith('erro: ')).join(' | ').slice(0, 300)}`); }
}
// The warning about a tangled drawing, said from the data alone: two lines or more of one drawing with two lanes or more between
// their ends, the lanes counted flat, inside the frames or not. It refuses nothing. [what, change, the warnings, one per drawing]
const more = (view, ...pairs) => pairs.forEach(([from, to]) => view.links.push({ from, to }));
const tangle = (drawing, a, b) => `no diagrama ${drawing}, as linhas ${a} e ${b} atravessam duas raias ou mais: aproxime os blocos que conversam`;
const TECHNICAL = 'técnico («architecture.components.technical»)', LOGICAL = 'lógico («architecture.components.logical»)';
const DRAWN = [
  ['the valid data: no drawing is tangled', () => {}, []],
  ['one line across the drawing is not a tangle', A((a, lg, tc) => { more(tc, ['visitor', 'token']); }), []],
  ['lines with one lane between their ends do not count', A((a, lg, tc) => { more(tc, ['visitor', 'files'], ['visitor', 'cert'], ['cdn', 'apiFunction'], ['dns', 'routes']); }), []],
  ['two lines across the technical drawing, one of them backwards', A((a, lg, tc) => { more(tc, ['visitor', 'token'], ['github', 'cdn']); }), [tangle(TECHNICAL, 13, 14)]],
  ['each drawing is told apart', A((a, lg, tc) => { more(lg, ['visitor', 'store'], ['visitor', 'github']); more(tc, ['visitor', 'table'], ['visitor', 'alerts']); }), [tangle(LOGICAL, 9, 10), tangle(TECHNICAL, 13, 14)]],
];
for (const [what, change, want] of DRAWN) {
  const r = run(change), got = r.out.split('\n').filter((l) => l.startsWith('aviso: ') && l.includes('atravessam'));
  if (r.code !== 0 || got.length !== want.length || !want.every((w, i) => got[i].includes(w))) { bad++; console.log(`FAIL warning: ${what}\n     wanted: ${want.join(' | ') || 'none'}\n     got (${r.code}): ${got.join(' | ') || 'none'}`); }
}
// the line about the video: with one in the kit it names it and nothing else; with more it says how it was chosen
for (const [how, change] of [['sorteado pelo nome do projeto', (d) => { delete d.hero; }], ['fixado em «hero»', (d) => { d.hero = { video: VIDEOS[0].id }; }]]) {
  const got = run(change).out.split('\n').find((l) => l.startsWith('vídeo: ')) || '';
  if (VIDEOS.length === 1 ? got !== `vídeo: ${VIDEOS[0].id}` : !got.endsWith(`(${how})`)) { bad++; console.log(`FAIL the line about the video, ${how}\n     got: ${got}`); }
}
// with nothing wrong, `check` gives back the story of each drawing: its lines in the order of the data, by the names of the blocks
{
  const valid = JSON.parse(fs.readFileSync(base, 'utf8')), said = run(() => {}).out;
  for (const [key, view] of Object.entries({ logical: 'lógico', technical: 'técnico' })) {
    const c = valid.architecture && valid.architecture.components[key];
    if (!c) continue;
    const names = {}, walk = (list) => list.forEach((it) => (it.lanes ? walk(it.lanes) : it.blocks.forEach((b) => { names[b.id] = b.name; })));
    walk(c.lanes);
    const want = [`sequência do ${view}:`, ...c.links.map((l, i) => `  ${i + 1}. ${names[l.from]} → ${names[l.to]}${l.label ? `: ${l.label}` : ''}`)].join('\n');
    if (!said.includes(`${want}\n`)) { bad++; console.log(`FAIL the sequence of the ${key} drawing\n     wanted: ${want}\n     got: ${said.slice(0, 900)}`); }
  }
}
// and the bill of the valid data, scenario by scenario, in the words of the page
{
  const said = run(() => {}).out;
  const want = ['custos: 11 itens, 3 cenários, 4 proteções; teto de US$ 5, aviso em US$ 3', '  Uso esperado: US$ 0,60 (dentro do aviso)', '  Abuso com limite: US$ 5,53 (passou do teto de US$ 5)', '  Abuso sem limite: US$ 26,02 (passou do teto de US$ 5)'].join('\n');
  if (!said.includes(`${want}\n`)) { bad++; console.log(`FAIL the bill\n     wanted: ${want}\n     got: ${said.slice(-600)}`); }
  const short = run(C((c) => { c.items = [c.items[0]]; c.scenarios = [stop(1), stop(2)]; delete c.guards; delete c.limit; })).out;
  if (!short.includes('custos: 1 item, 2 cenários\n  Cenário 1: US$ 0,50\n')) { bad++; console.log(`FAIL the bill with no limit and no protection\n     got: ${short.slice(-400)}`); }
  // under half a cent the bill says so, instead of zero; from half a cent on it is a cent
  const cent = run(C((c) => { c.items = [c.items[3]]; c.scenarios = [stop(1, { values: { files: 0.0049 } }), stop(2, { values: { files: 0.005 } })]; delete c.guards; delete c.limit; })).out;
  if (!cent.includes('  Cenário 1: < US$ 0,01\n  Cenário 2: US$ 0,01\n')) { bad++; console.log(`FAIL the bill under a cent\n     got: ${cent.slice(-400)}`); }
}
fs.rmSync(dir, { recursive: true, force: true });
console.log(bad ? `${bad} FAILED` : `all ok: ${REFUSED.length} wrong data refused, ${ACCEPTED.length} on the limit accepted, ${DRAWN.length} drawings warned or left alone`);
process.exit(bad ? 1 : 0);
