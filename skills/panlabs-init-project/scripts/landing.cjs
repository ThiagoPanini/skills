#!/usr/bin/env node
// Builds the landing page and the presentation of a project from its data file.
//
//   node landing.cjs build <dados.json> [--out <pasta>]   writes project-landing-page.html and project-presentation.html
//   node landing.cjs check <dados.json>                   checks the data and says what would be drawn
//   node landing.cjs list                                 lists the videos, the agents, the logos and what a diagram can use
//   node landing.cjs list aws <termo>                     looks for a service of AWS in the kit of official icons
//
// The look is fixed by the kit: each project brings only its words. The background video is one of those in
// assets/landing/media/media.json: with more than one, it is drawn from the project's name, so the same project
// always gets the same page, and a «hero» key in the data fixes it by hand.
// Each output is one offline file: fonts and video go inside it.
'use strict';
const fs = require('fs');
const path = require('path');

const KIT = path.join(__dirname, '..', 'assets', 'landing');
const AWS = path.join(__dirname, '..', 'assets', 'aws', 'icons.json');          // the official AWS Architecture Icons, ready to draw
const OUTPUTS = {
  page: { file: 'project-landing-page.html', what: 'Landing page do projeto', title: (name) => `${name} · Projeto Panlabs` },
  cover: { file: 'project-presentation.html', what: 'Apresentação do projeto', title: (name) => `${name} · Apresentação` },
};
const FACES = [
  { family: 'Geist', file: 'geist.woff2', weight: '100 900' },
  { family: 'Geist Mono', file: 'geist-mono.woff2', weight: '100 900' },
];
const NAME_MAX = 40, NAME_COMFORT = 16, SUMMARY_MIN = 30, SUMMARY_MAX = 220, REQUEST_MIN = 60, REQUEST_MAX = 280;
const KNOWN = ['name', 'summary', 'updated', 'request', 'repository', 'hero', 'overview', 'architecture', 'cost'];

// How much text each field of «overview» takes, in characters. Measured on the slide, whose height is fixed: it is the worst
// case, and on the site the page grows. A number of items that leaves less than 50 characters per text is not offered.
const SAYS = { min: 100, max: 218 }, MODEL_MAX = 38, AGENT_MAX = 38, LEAD_MAX = 145;
const PAINS = { name: 28, text: { 2: 200, 3: 155, 4: 81 } };                       // by how many pains there are
const CHALLENGES = { name: 32, text: { 2: 200, 3: 153, 4: 104, 5: 75 } };          // by how many challenges there are
const STACK = {
  total: 3,                                                                        // fewer technologies than this leave the block empty
  role: {                                                                          // by how many layers, then by the items of the longest one
    1: { 2: 130, 3: 130, 4: 130, 5: 130, 6: 130 },
    2: { 2: 130, 3: 130, 4: 130, 5: 95, 6: 85 },
    3: { 2: 130, 3: 130, 4: 91, 5: 53 },
    4: { 2: 66, 3: 66 },
  },
  group: { 1: 33, 2: 33, 3: 33, 4: 23 }, name: { 1: 20, 2: 20, 3: 20, 4: 13 },     // by how many layers
};

// The «Arquitetura» section, in characters and in items. A drawing has to fit a slide with its lines' names readable.
const ARCH = {
  lanes: [2, 8], perLane: 4, blocks: 14, depth: 2,
  title: 20, name: 28, role: 40, text: 220, label: 24,
  repos: 5, settings: 4, setName: 10, setText: 64, repoText: 150, stack: 16, target: 28, targetText: 48,
  // not a limit, only a warning: a line with this many lanes between its two ends crosses the drawing, and this many
  // such lines in one drawing make it hard to follow
  across: 2, crossing: 2,
};
const REPO_KINDS = ['principal', 'app', 'infra', 'lib'], VISIBILITY = ['public', 'private'], TARGET = 'target';

// The «Custos e FinOps» section, in characters and in items. The slide of each of its two parts has a fixed height: these are
// the numbers that fit there, and on the site, with everything at its limit.
const COST = {
  items: [1, 16], scenarios: [2, 5], guards: [0, 6],
  unit: 4, source: 120, limitNote: 100,
  name: 22, sub: 32, what: 70, how: 110, free: 110,
  scenarioName: 22, scenarioText: 44, note: 110,
  guardName: 30, guardText: 90,
};

const kit = (...parts) => path.join(KIT, ...parts);
const text = (...parts) => fs.readFileSync(kit(...parts), 'utf8');
const b64 = (...parts) => fs.readFileSync(kit(...parts)).toString('base64');
const videos = () => JSON.parse(text('media', 'media.json')).videos;
const icons = () => JSON.parse(text('icons.json'));
// What a diagram can use. The services and the frames of a provider come from its kit of icons: the file diagram.json says
// only which kit it is and how each frame is drawn.
let kitOfDiagrams = null;
const diagram = () => {
  if (kitOfDiagrams) return kitOfDiagrams;
  const d = JSON.parse(text('diagram.json')), aws = JSON.parse(fs.readFileSync(AWS, 'utf8'));
  d.providers.aws.services = aws.services; d.providers.aws.common = aws.common;
  for (const [key, f] of Object.entries(d.providers.aws.frames)) f.icon = aws.groups[key];
  return (kitOfDiagrams = d);
};
// The services whose key or name is nearest to what was written: for an error that helps, and for the search of «list».
const near = (services, term, most = 8) => {
  const t = String(term).toLowerCase().replace(/[^a-z0-9]+/g, '');
  const flat = (v) => v.toLowerCase().replace(/[^a-z0-9]+/g, '');
  const score = ([key, sv]) => { const k = flat(key), n = flat(sv.name), f = flat(sv.full || ''); return !t ? 0 : k === t || n === t ? 4 : k.startsWith(t) || n.startsWith(t) ? 3 : k.includes(t) || n.includes(t) || f.includes(t) ? 2 : t.includes(k) && k.length > 2 ? 1 : flat(sv.cat || '').includes(t) ? .5 : 0; };
  return Object.entries(services).map((e) => [score(e), e]).filter(([n]) => n > 0).sort((a, b) => b[0] - a[0] || a[1][0].length - b[1][0].length).slice(0, most).map(([, [key, sv]]) => `${key} (${sv.name})`);
};
// The same search for the logo of a technology, which has only its key: Simple Icons writes the dot of a name as «dot».
const noLogo = (tech, written) => {
  const like = near(Object.fromEntries(Object.keys(tech).map((k) => [k, { name: k.replace('dot', '.') }])), written).map((s) => s.split(' ')[0]);
  return `e o kit não tem logotipo com essa chave.${like.length ? ` Parecidos: ${like.join(', ')}.` : ''} Todas saem em «list»`;
};
const escapeHtml = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const isText = (v) => typeof v === 'string' && v.trim() !== '' && !/[\r\n]/.test(v);
const isObject = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
const size = (s) => [...s.trim()].length;
const range = (keys) => { const n = keys.map(Number); return `de ${Math.min(...n)} a ${Math.max(...n)}`; };

// FNV-1a, 32 bits: a stable number from the project's name.
const hash = (name) => {
  let h = 0x811c9dc5;
  for (const byte of Buffer.from(name.trim().toLowerCase(), 'utf8')) { h ^= byte; h = Math.imul(h, 0x01000193) >>> 0; }
  return h;
};

function load(file) {
  if (!file) usage();
  let raw;
  try { raw = fs.readFileSync(file, 'utf8'); } catch (_) { fail([`não achei o arquivo de dados: ${file}`]); }
  try { return JSON.parse(raw); } catch (e) { fail([`o arquivo de dados não é um JSON válido: ${e.message}`]); }
  return null;
}

// The «Visão geral» section. Every error names the field and says what it expects; the page is never built with one.
function checkOverview(data, errors, warnings) {
  const o = data.overview, at = 'overview';
  const { agents, tech } = icons();
  if (!isObject(o)) { errors.push(`«${at}» é obrigatório: a seção «Visão geral», com «ai», «leads», «pains», «stack» e «challenges»`); return; }
  const only = (v, keys, where) => Object.keys(v).filter((k) => !keys.includes(k))
    .forEach((k) => errors.push(`«${where}.${k}» não existe: «${where}» só aceita ${keys.map((x) => `«${x}»`).join(', ')}`));
  // one line of text, of at most max characters; «when» says what the limit depends on
  const line = (v, where, what, max, when = '') => {
    if (!isText(v)) { errors.push(`«${where}» é obrigatório: ${what}, numa linha`); return false; }
    if (size(v) > max) errors.push(`«${where}» tem ${size(v)} caracteres, e o limite é ${max}${when}`);
    return true;
  };
  // a list of objects with a number of items the kit can draw; gives back the items that are objects
  const list = (v, where, what, counts) => {
    if (!Array.isArray(v)) { errors.push(`«${where}» é obrigatório: ${what}`); return []; }
    if (!counts.includes(String(v.length))) errors.push(`«${where}» precisa ter ${range(counts)} itens, e tem ${v.length}`);
    return v.map((it, i) => { if (!isObject(it)) errors.push(`«${where}[${i}]» precisa ser um objeto`); return isObject(it) ? it : null; });
  };
  only(o, ['ai', 'leads', 'pains', 'stack', 'challenges'], at);

  /* who wrote the report, and the project in its words */
  const ai = o.ai;
  if (!isObject(ai)) errors.push(`«${at}.ai» é obrigatório: o agente que escreveu o relatório, com «agent», «model» e «says»`);
  else {
    only(ai, ['agent', 'agentName', 'model', 'says'], `${at}.ai`);
    const ids = Object.keys(agents).join(', ');
    if (!isText(ai.agent)) errors.push(`«${at}.ai.agent» é obrigatório: o agente desta sessão. Um destes: ${ids}. Outro qualquer pede também «agentName»`);
    else if (!agents[ai.agent.trim()] && !isText(ai.agentName)) errors.push(`«${at}.ai.agentName» é obrigatório quando «agent» não é um destes: ${ids}. É o nome do agente, como deve aparecer`);
    if (ai.agentName !== undefined) line(ai.agentName, `${at}.ai.agentName`, 'o nome do agente, como deve aparecer', AGENT_MAX);
    line(ai.model, `${at}.ai.model`, 'o modelo que roda esta sessão. Se você não sabe qual é, pergunte ao dono', MODEL_MAX);
    if (line(ai.says, `${at}.ai.says`, 'o projeto numa frase', SAYS.max)) {
      const says = ai.says.trim();
      if (size(says) < SAYS.min) errors.push(`«${at}.ai.says» tem ${size(says)} caracteres, e precisa ter de ${SAYS.min} a ${SAYS.max}`);
      if (/^["'“”‘’«»]|["'“”‘’«»]$/.test(says)) errors.push(`«${at}.ai.says» não leva aspas: a página já as põe`);
      if (isText(data.summary) && says.toLowerCase() === data.summary.trim().toLowerCase()) errors.push(`«${at}.ai.says» repete o «summary»: o subtítulo diz o que o projeto é, e a frase diz o que ele muda`);
      else if (isText(data.name) && !says.toLowerCase().includes(data.name.trim().toLowerCase())) warnings.push(`«${at}.ai.says» não cita o nome do projeto: a frase começa por ele`);
    }
  }

  /* one line about each group */
  const GROUPS = ['pains', 'stack', 'challenges'];
  if (!isObject(o.leads)) errors.push(`«${at}.leads» é obrigatório: uma linha sobre cada grupo, em «pains», «stack» e «challenges»`);
  else {
    only(o.leads, GROUPS, `${at}.leads`);
    GROUPS.forEach((g) => line(o.leads[g], `${at}.leads.${g}`, 'uma linha que resume o grupo', LEAD_MAX));
  }

  /* what hurts today, and what the project changes in it */
  const pains = list(o.pains, `${at}.pains`, `a lista das dores, ${range(Object.keys(PAINS.text))}`, Object.keys(PAINS.text));
  const painMax = PAINS.text[pains.length] || Math.min(...Object.values(PAINS.text));
  pains.forEach((it, i) => {
    if (!it) return;
    const where = `${at}.pains[${i}]`;
    only(it, ['name', 'text', 'relief'], where);
    line(it.name, `${where}.name`, 'a dor em poucas palavras', PAINS.name);
    line(it.text, `${where}.text`, 'como é hoje', painMax, ` com ${pains.length} dores`);
    line(it.relief, `${where}.relief`, 'como fica com o projeto', painMax, ` com ${pains.length} dores`);
  });

  /* the technologies, by layer, each with what it does here */
  const layers = list(o.stack, `${at}.stack`, `a lista das camadas, ${range(Object.keys(STACK.role))}`, Object.keys(STACK.role));
  const caps = STACK.role[layers.length] || STACK.role[4];
  const counts = Object.keys(caps), n = layers.length;
  const longest = Math.max(0, ...layers.map((g) => (g && Array.isArray(g.items) ? g.items.length : 0)));
  const roleMax = caps[longest] || Math.min(...Object.values(caps));
  const plain = [];
  let total = 0;
  layers.forEach((g, gi) => {
    if (!g) return;
    const where = `${at}.stack[${gi}]`;
    only(g, ['group', 'items'], where);
    line(g.group, `${where}.group`, 'o nome da camada', STACK.group[n] || STACK.group[4], ` com ${n} camadas`);
    if (!Array.isArray(g.items)) { errors.push(`«${where}.items» é obrigatório: as tecnologias da camada, ${range(counts)}`); return; }
    if (!counts.includes(String(g.items.length))) errors.push(`«${where}.items» precisa ter ${range(counts)} tecnologias quando há ${n} camadas, e tem ${g.items.length}`);
    total += g.items.length;
    g.items.forEach((it, ii) => {
      const here = `${where}.items[${ii}]`;
      if (!isObject(it)) { errors.push(`«${here}» precisa ser um objeto`); return; }
      only(it, ['name', 'icon', 'role'], here);
      line(it.name, `${here}.name`, 'o nome da tecnologia', STACK.name[n] || STACK.name[4], ` com ${n} camadas`);
      line(it.role, `${here}.role`, 'o que ela faz neste projeto', roleMax, ` com ${n} camadas e ${longest} tecnologias na maior`);
      if (it.icon !== undefined && !tech[it.icon]) errors.push(`«${here}.icon» é «${it.icon}», ${noLogo(tech, it.icon)}. Sem logotipo, tire o campo: saem as iniciais`);
      else if (it.icon === undefined && isText(it.name)) plain.push(it.name.trim());
    });
  });
  if (Array.isArray(o.stack) && layers.every(Boolean) && total < STACK.total) errors.push(`«${at}.stack» precisa de ao menos ${STACK.total} tecnologias, e tem ${total}`);
  if (plain.length) warnings.push(`sem logotipo, saem as iniciais: ${plain.join(', ')}`);

  /* what will be hard: each one is a peak, as tall as it is hard */
  const hard = list(o.challenges, `${at}.challenges`, `a lista dos desafios, ${range(Object.keys(CHALLENGES.text))}`, Object.keys(CHALLENGES.text));
  const hardMax = CHALLENGES.text[hard.length] || Math.min(...Object.values(CHALLENGES.text));
  hard.forEach((it, i) => {
    if (!it) return;
    const where = `${at}.challenges[${i}]`;
    only(it, ['name', 'level', 'text', 'plan'], where);
    line(it.name, `${where}.name`, 'o desafio em poucas palavras', CHALLENGES.name);
    if (![1, 2, 3].includes(it.level)) errors.push(`«${where}.level» é ${JSON.stringify(it.level)}, e precisa ser o número 1, 2 ou 3: a altura do pico`);
    line(it.text, `${where}.text`, 'por que é difícil', hardMax, ` com ${hard.length} desafios`);
    line(it.plan, `${where}.plan`, 'como enfrentar', hardMax, ` com ${hard.length} desafios`);
  });
}

// The same section as the page gets it: only the fields the kit knows, without spaces around the words.
function cleanOverview(o) {
  const t = (s) => s.trim();
  return {
    ai: { agent: t(o.ai.agent), ...(o.ai.agentName === undefined ? {} : { agentName: t(o.ai.agentName) }), model: t(o.ai.model), says: t(o.ai.says) },
    leads: { pains: t(o.leads.pains), stack: t(o.leads.stack), challenges: t(o.leads.challenges) },
    pains: o.pains.map((it) => ({ name: t(it.name), text: t(it.text), relief: t(it.relief) })),
    stack: o.stack.map((g) => ({ group: t(g.group), items: g.items.map((it) => ({ name: t(it.name), ...(it.icon === undefined ? {} : { icon: it.icon }), role: t(it.role) })) })),
    challenges: o.challenges.map((it) => ({ name: t(it.name), level: it.level, text: t(it.text), plan: t(it.plan) })),
  };
}

// The «Arquitetura» section: the components drawn twice (what each piece does; which service of the place it is) and the
// repositories that deliver them. Returns the section as the page gets it, or null when there is an error or no section.
function checkArchitecture(data, errors, warnings) {
  const a = data.architecture, at = 'architecture';
  if (a === undefined) return null;
  const before = errors.length;
  const kitD = diagram(), { tech } = icons();
  const t = (v) => v.trim();
  const only = (v, keys, where) => Object.keys(v).filter((k) => !keys.includes(k))
    .forEach((k) => errors.push(`«${where}.${k}» não existe: «${where}» só aceita ${keys.map((x) => `«${x}»`).join(', ')}`));
  const line = (v, where, what, max) => {
    if (!isText(v)) { errors.push(`«${where}» é obrigatório: ${what}, numa linha`); return false; }
    if (size(v) > max) errors.push(`«${where}» tem ${size(v)} caracteres, e o limite é ${max}`);
    return true;
  };
  const maybe = (v, where, what, max) => v === undefined || line(v, where, what, max);
  const items = (v, where, what, min, max) => {
    if (!Array.isArray(v)) { errors.push(`«${where}» é obrigatório: ${what}`); return []; }
    if (v.length < min || v.length > max) errors.push(`«${where}» precisa ter de ${min} a ${max} itens, e tem ${v.length}`);
    return v.map((it, i) => { if (!isObject(it)) errors.push(`«${where}[${i}]» precisa ser um objeto`); return isObject(it) ? it : null; });
  };
  const isId = (v) => typeof v === 'string' && /^[A-Za-z][\w-]*$/.test(v);
  // the lines between things that exist
  const wires = (v, where, froms, tos, same) => {
    const seen = new Set();
    return (v === undefined ? [] : items(v, where, 'as linhas, cada uma com «from», «to» e «label»', 0, 40)).map((l, i) => {
      if (!l) return null;
      const here = `${where}[${i}]`;
      only(l, ['from', 'to', 'label'], here);
      if (!froms.includes(l.from)) errors.push(`«${here}.from» é ${JSON.stringify(l.from)}, e precisa ser o «id» de quem começa a conversa: ${froms.join(', ')}`);
      if (!tos.includes(l.to)) errors.push(`«${here}.to» é ${JSON.stringify(l.to)}, e precisa ser um destes: ${tos.join(', ')}`);
      if (l.from === l.to) errors.push(`«${here}» liga «${l.from}» a ele mesmo`);
      if (seen.has(`${l.from}>${l.to}`)) errors.push(`«${here}» repete a linha de «${l.from}» a «${l.to}»: uma só, com um «label» que diga tudo`);
      seen.add(`${l.from}>${l.to}`);
      maybe(l.label, `${here}.label`, 'o que a linha faz, em poucas palavras', ARCH.label);
      if (same) same(l, here);
      return { from: l.from, to: l.to, ...(isText(l.label) ? { label: t(l.label) } : {}) };
    });
  };
  if (!isObject(a)) { errors.push(`«${at}» precisa ser um objeto com «components» e, se houver repositórios a mostrar, «delivery»`); return null; }
  only(a, ['components', 'delivery'], at);
  const out = { components: {} }, ids = {};

  /* the two drawings of the components */
  const c = a.components;
  if (!isObject(c) || !(isObject(c.logical) || isObject(c.technical))) errors.push(`«${at}.components» é obrigatório: os diagramas, em «logical» (o que cada peça faz) e «technical» (que serviço ela é)`);
  else {
    only(c, ['logical', 'technical'], `${at}.components`);
    for (const key of ['logical', 'technical']) {
      const v = c[key], where = `${at}.components.${key}`;
      if (v === undefined) continue;
      if (!isObject(v)) { errors.push(`«${where}» precisa ser um objeto com «lanes» e «links»`); continue; }
      only(v, key === 'technical' ? ['provider', 'lanes', 'links'] : ['lanes', 'links'], where);
      const provider = key === 'technical' && v.provider !== undefined ? kitD.providers[v.provider] : null;
      if (key === 'technical' && v.provider !== undefined && !provider) errors.push(`«${where}.provider» é ${JSON.stringify(v.provider)}, e precisa ser um destes: ${Object.keys(kitD.providers).join(', ')}. Em outro lugar, tire o campo e use «icon» nos blocos`);
      const frames = [...Object.keys(kitD.frames), ...Object.keys(provider ? provider.frames : {})];
      const lanes = [], order = {}, blocks = [];
      // a lane has blocks; a frame has lanes, and goes round them
      const walk = (list, here, depth) => (Array.isArray(list) ? list : []).map((it, i) => {
        const spot = `${here}[${i}]`;
        if (!isObject(it)) { errors.push(`«${spot}» precisa ser um objeto: uma raia, com «title» e «blocks», ou uma moldura, com «frame», «title» e «lanes»`); return null; }
        line(it.title, `${spot}.title`, it.lanes ? 'o nome da moldura' : 'o nome da raia', ARCH.title);
        const title = isText(it.title) ? t(it.title) : '';
        if (it.lanes !== undefined) {
          only(it, ['frame', 'title', 'lanes'], spot);
          if (depth >= ARCH.depth) errors.push(`«${spot}» é uma moldura dentro de ${depth} outras, e o limite é ${ARCH.depth} níveis`);
          if (!frames.includes(it.frame)) errors.push(`«${spot}.frame» é ${JSON.stringify(it.frame)}, e precisa ser um destes: ${frames.join(', ')}`);
          if (!Array.isArray(it.lanes) || !it.lanes.length) errors.push(`«${spot}.lanes» é obrigatório: as raias que ficam dentro da moldura`);
          return { frame: it.frame, title, lanes: walk(it.lanes, `${spot}.lanes`, depth + 1) };
        }
        only(it, ['title', 'blocks'], spot);
        const k = lanes.push(spot) - 1;
        const made = items(it.blocks, `${spot}.blocks`, 'os blocos da raia, de cima para baixo', 1, ARCH.perLane).map((b, bi) => {
          if (!b) return null;
          const bat = `${spot}.blocks[${bi}]`;
          only(b, ['id', 'name', 'icon', 'service', 'role', 'text', 'external'], bat);
          if (!isId(b.id)) errors.push(`«${bat}.id» é obrigatório: um nome curto sem espaços, que as linhas usam, como «cdn»`);
          else if (order[b.id]) errors.push(`«${bat}.id» repete «${b.id}»: cada bloco tem um «id» só seu no diagrama`);
          else if (b.id === TARGET) errors.push(`«${bat}.id» não pode ser «${TARGET}»: é o nome do ambiente alvo na entrega`);
          else order[b.id] = { lane: k, at: bi };
          const service = b.service !== undefined;
          if (service && !provider) errors.push(key === 'technical' ? `«${bat}.service» pede «provider» no diagrama: sem ele, use «icon»` : `«${bat}.service» não existe no diagrama lógico: ele não cita ferramenta. Use «icon»`);
          else if (service && !provider.services[b.service]) {
            const like = near(provider.services, b.service);
            errors.push(`«${bat}.service» é ${JSON.stringify(b.service)}, e o kit de ícones não tem serviço com essa chave.${like.length ? ` Parecidos: ${like.join(', ')}.` : ''} Procure com «list ${v.provider} <termo>». Se o serviço não existe no kit, use «icon» e diga o serviço em «role»`);
          }
          if (service && b.icon !== undefined) errors.push(`«${bat}» tem «service» e «icon»: fica só um, e o serviço já traz o desenho dele`);
          if (!service && !kitD.glyphs[b.icon]) errors.push(`«${bat}.icon» é ${JSON.stringify(b.icon)}, e precisa ser um destes: ${Object.keys(kitD.glyphs).filter((g) => g !== 'none').join(', ')}`);
          line(b.name, `${bat}.name`, service ? 'o recurso: o que este serviço é aqui, como «bucket privado das páginas»' : 'o nome do bloco', ARCH.name);
          if (service && b.role !== undefined) errors.push(`«${bat}.role» não entra num bloco com «service»: o serviço já diz o que ele é, e «name» diz o recurso`);
          else if (!service && key === 'technical') line(b.role, `${bat}.role`, 'o que o bloco é, em poucas palavras', ARCH.role);
          else maybe(b.role, `${bat}.role`, 'o que o bloco é, em poucas palavras', ARCH.role);
          line(b.text, `${bat}.text`, 'o que o bloco faz, em uma ou duas frases', ARCH.text);
          if (b.external !== undefined && b.external !== true) errors.push(`«${bat}.external» só pode ser true: marca o que está fora do projeto. Senão, tire o campo`);
          blocks.push(b.id);
          return { id: b.id, name: isText(b.name) ? t(b.name) : '', ...(service ? { service: b.service } : { icon: b.icon }), ...(isText(b.role) && !service ? { role: t(b.role) } : {}), text: isText(b.text) ? t(b.text) : '', ...(b.external === true ? { external: true } : {}) };
        });
        return { title, blocks: made };
      });
      if (!Array.isArray(v.lanes)) errors.push(`«${where}.lanes» é obrigatório: as raias, da esquerda para a direita, na ordem em que o pedido anda`);
      const made = walk(v.lanes, `${where}.lanes`, 0);
      if (Array.isArray(v.lanes) && (lanes.length < ARCH.lanes[0] || lanes.length > ARCH.lanes[1])) errors.push(`«${where}.lanes» precisa ter de ${ARCH.lanes[0]} a ${ARCH.lanes[1]} raias, contando as de dentro das molduras, e tem ${lanes.length}`);
      if (blocks.length > ARCH.blocks) errors.push(`«${where}» tem ${blocks.length} blocos, e o limite é ${ARCH.blocks}: junte peças ou tire o que não muda a história`);
      const known = Object.keys(order);
      const links = wires(v.links, `${where}.links`, known, known, (l, here) => {
        const p = order[l.from], q = order[l.to];
        if (p && q && p.lane === q.lane && Math.abs(p.at - q.at) > 1) errors.push(`«${here}» liga dois blocos da mesma raia que não são vizinhos, e a linha passaria por cima do que está entre eles: mude a ordem dos blocos da raia`);
      });
      if (!links.length && Array.isArray(v.links)) errors.push(`«${where}.links» está vazio: um diagrama sem linhas não diz como as peças se falam`);
      // A tangle is only seen on the screen, but most of it is known from the data: the lanes counted flat, left to
      // right, and the lines that travel over the ones in between, by their numbers on the drawing. One alone can
      // still be followed.
      const long = (Array.isArray(v.links) ? v.links : []).map((l, i) => {
        const p = l && order[l.from], q = l && order[l.to];
        return p && q && Math.abs(p.lane - q.lane) - 1 >= ARCH.across ? i + 1 : 0;
      }).filter(Boolean);
      if (long.length >= ARCH.crossing) warnings.push(`no diagrama ${key === 'logical' ? 'lógico' : 'técnico'} («${where}»), as linhas ${long.slice(0, -1).join(', ')} e ${long[long.length - 1]} atravessam duas raias ou mais: aproxime os blocos que conversam, trocando a ordem das raias ou mudando um bloco de raia`);
      ids[key] = known;
      out.components[key] = { ...(provider ? { provider: v.provider } : {}), lanes: made, links };
    }
  }

  /* the repositories and how they deliver */
  const d = a.delivery;
  if (d !== undefined && !isObject(d)) errors.push(`«${at}.delivery» precisa ser um objeto com «target», «repositories» e «links»`);
  else if (d !== undefined) {
    const where = `${at}.delivery`, pieces = ids.technical || ids.logical || [];
    only(d, ['target', 'repositories', 'links'], where);
    if (!isObject(d.target)) errors.push(`«${where}.target» é obrigatório: o ambiente onde o projeto roda, com «name» e, se quiser, «text»`);
    else { only(d.target, ['name', 'text'], `${where}.target`); line(d.target.name, `${where}.target.name`, 'o nome do ambiente alvo, como «Conta da AWS»', ARCH.target); maybe(d.target.text, `${where}.target.text`, 'uma linha sobre o ambiente', ARCH.targetText); }
    const taken = new Set([TARGET]);
    const own = (id, spot) => { if (!isId(id)) errors.push(`«${spot}.id» é obrigatório: um nome curto sem espaços, que as linhas usam, como «infra»`); else if (taken.has(id)) errors.push(`«${spot}.id» repete «${id}», ou usa o nome reservado «${TARGET}»`); taken.add(id); };
    const repos = items(d.repositories, `${where}.repositories`, 'os repositórios: o principal, se houver, e os outros na ordem em que são entregues', 1, ARCH.repos).map((r, i) => {
      if (!r) return null;
      const spot = `${where}.repositories[${i}]`;
      only(r, ['id', 'name', 'kind', 'stack', 'icon', 'visibility', 'text', 'settings', 'creates', 'content'], spot);
      own(r.id, spot);
      line(r.name, `${spot}.name`, 'o nome do repositório', ARCH.name);
      if (!REPO_KINDS.includes(r.kind)) errors.push(`«${spot}.kind» é ${JSON.stringify(r.kind)}, e precisa ser um destes: ${REPO_KINDS.join(', ')}`);
      maybe(r.stack, `${spot}.stack`, 'a ferramenta principal, como «Terraform»', ARCH.stack);
      if (r.icon !== undefined && !tech[r.icon]) errors.push(`«${spot}.icon» é ${JSON.stringify(r.icon)}, ${noLogo(tech, r.icon)}. Sem logotipo, tire o campo`);
      if (r.visibility !== undefined && !VISIBILITY.includes(r.visibility)) errors.push(`«${spot}.visibility» é ${JSON.stringify(r.visibility)}, e precisa ser ${VISIBILITY.join(' ou ')}`);
      line(r.text, `${spot}.text`, 'o que o repositório guarda e faz, em uma ou duas frases', ARCH.repoText);
      const settings = (r.settings === undefined ? [] : items(r.settings, `${spot}.settings`, 'as configurações que pesam na entrega, cada uma com «name» e «text»', 0, ARCH.settings)).map((st, k) => {
        if (!st) return null;
        only(st, ['name', 'text'], `${spot}.settings[${k}]`);
        line(st.name, `${spot}.settings[${k}].name`, 'quando ou onde vale, como «No merge»', ARCH.setName);
        line(st.text, `${spot}.settings[${k}].text`, 'o que acontece, em poucas palavras', ARCH.setText);
        return { name: isText(st.name) ? t(st.name) : '', text: isText(st.text) ? t(st.text) : '' };
      });
      const refs = (list, field, what) => {
        if (list === undefined) return {};
        if (!Array.isArray(list) || !list.length) { errors.push(`«${spot}.${field}» precisa ser uma lista com ao menos um «id» de bloco, ou não existir`); return {}; }
        list.forEach((id) => { if (!pieces.includes(id)) errors.push(`«${spot}.${field}» cita ${JSON.stringify(id)}, que não é bloco do diagrama ${ids.technical ? 'técnico' : 'lógico'}: ${what}`); });
        if (new Set(list).size !== list.length) errors.push(`«${spot}.${field}» repete um bloco`);
        return { [field]: list };
      };
      return {
        id: r.id, name: isText(r.name) ? t(r.name) : '', kind: r.kind, ...(isText(r.stack) ? { stack: t(r.stack) } : {}), ...(r.icon === undefined ? {} : { icon: r.icon }),
        ...(r.visibility === undefined ? {} : { visibility: r.visibility }), text: isText(r.text) ? t(r.text) : '', settings,
        ...refs(r.creates, 'creates', 'aqui entram os blocos que este repositório cria'), ...refs(r.content, 'content', 'aqui entram os blocos cujo código ou arquivos são deste repositório'),
      };
    });
    if (repos.filter((r) => r && r.kind === 'principal').length > 1) errors.push(`«${where}.repositories» tem mais de um «principal»: é um só, o que guarda os documentos`);
    const rids = repos.filter(Boolean).map((r) => r.id).filter(isId);
    const gives = (id) => { const r = repos.find((x) => x && x.id === id); return Boolean(r && (r.creates || r.content)); };
    const links = wires(d.links, `${where}.links`, rids, [...rids, TARGET], (l, here) => {
      if (l.to === TARGET && rids.includes(l.from) && !gives(l.from)) errors.push(`«${here}» leva «${l.from}» ao ambiente alvo, mas ele não tem «creates» nem «content»: diga o que ele põe lá, ou tire a linha`);
    });
    out.delivery = {
      target: isObject(d.target) ? { name: isText(d.target.name) ? t(d.target.name) : '', ...(isText(d.target.text) ? { text: t(d.target.text) } : {}) } : {},
      repositories: repos, links,
    };
  }
  return errors.length > before ? null : out;
}

// An amount of the bill as the page writes it: «0,60», «1.240»; and a round ceiling, «5»
const cents = (v) => Math.round(v * 100) / 100;
const figure = (v) => cents(v).toLocaleString('pt-BR', v >= 1000 ? { maximumFractionDigits: 0 } : { minimumFractionDigits: 2, maximumFractionDigits: 2 });
// with its currency; what is charged and is under half a cent says so, «< US$ 0,01», instead of turning into zero
const priced = (unit, v) => (v > 0 && cents(v) === 0 ? `< ${unit} ${figure(.01)}` : `${unit} ${figure(v)}`);

// The «Custos e FinOps» section: what is paid, what the month costs as the use grows, the ceiling and what protects the bill.
// Returns the section as the page gets it, or null when there is an error or no section.
function checkCost(data, errors) {
  const c = data.cost, at = 'cost';
  if (c === undefined) return null;
  const before = errors.length;
  const { glyphs } = diagram();
  const t = (v) => v.trim();
  const some = (key, v) => (isText(v) ? { [key]: t(v) } : {});
  const only = (v, keys, where) => Object.keys(v).filter((k) => !keys.includes(k))
    .forEach((k) => errors.push(`«${where}.${k}» não existe: «${where}» só aceita ${keys.map((x) => `«${x}»`).join(', ')}`));
  const line = (v, where, what, max) => {
    if (!isText(v)) { errors.push(`«${where}» é obrigatório: ${what}, numa linha`); return false; }
    if (size(v) > max) errors.push(`«${where}» tem ${size(v)} caracteres, e o limite é ${max}`);
    return true;
  };
  const maybe = (v, where, what, max) => v === undefined || line(v, where, what, max);
  const list = (v, where, what, [min, max]) => {
    if (!Array.isArray(v)) { errors.push(`«${where}» é obrigatório: ${what}`); return []; }
    if (v.length < min || v.length > max) errors.push(`«${where}» precisa ter de ${min} a ${max} itens, e tem ${v.length}`);
    return v.map((it, i) => { if (!isObject(it)) errors.push(`«${where}[${i}]» precisa ser um objeto`); return isObject(it) ? it : null; });
  };
  const isId = (v) => typeof v === 'string' && /^[A-Za-z][\w-]*$/.test(v);
  const amount = (v) => typeof v === 'number' && Number.isFinite(v) && v >= 0;
  if (!isObject(c)) { errors.push(`«${at}» precisa ser um objeto com «unit», «source», «items», «scenarios» e, se houver, «limit» e «guards»`); return null; }
  only(c, ['unit', 'source', 'limit', 'items', 'scenarios', 'guards'], at);
  line(c.unit, `${at}.unit`, 'a moeda da conta, como «US$» ou «R$»', COST.unit);
  line(c.source, `${at}.source`, 'de onde vêm os preços, e se a conta foi medida ou calculada', COST.source);

  /* the ceiling of the month, and the warning before it */
  const limit = c.limit;
  if (limit !== undefined && !isObject(limit)) errors.push(`«${at}.limit» precisa ser um objeto com «value» e, se quiser, «alert» e «note». Sem teto, tire o campo`);
  else if (limit !== undefined) {
    only(limit, ['value', 'alert', 'note'], `${at}.limit`);
    const high = amount(limit.value) && limit.value > 0;
    if (!high) errors.push(`«${at}.limit.value» é ${JSON.stringify(limit.value)}, e precisa ser um número maior que zero: o teto do mês. Sem teto, tire «limit»`);
    if (limit.alert !== undefined && !(amount(limit.alert) && limit.alert > 0 && (!high || limit.alert < limit.value))) errors.push(`«${at}.limit.alert» é ${JSON.stringify(limit.alert)}, e precisa ser um número maior que zero e menor que «value»: o aviso antes do teto`);
    maybe(limit.note, `${at}.limit.note`, 'uma linha sobre o que o teto faz e o que não faz', COST.limitNote);
  }

  /* what is paid: a piece of the technical drawing, by «block», or something of its own, by «id» */
  const blocks = new Set();
  const walk = (lanes) => (Array.isArray(lanes) ? lanes : []).filter(isObject).forEach((it) => {
    if (it.lanes !== undefined) walk(it.lanes);
    else (Array.isArray(it.blocks) ? it.blocks : []).forEach((b) => { if (isObject(b) && typeof b.id === 'string') blocks.add(b.id); });
  });
  walk((((data.architecture || {}).components || {}).technical || {}).lanes);
  const ids = [], paid = [];
  const items = list(c.items, `${at}.items`, 'o que a solução usa e paga, peça por peça', COST.items).map((it, i) => {
    if (!it) return null;
    const where = `${at}.items[${i}]`, byBlock = it.block !== undefined, own = it.id !== undefined;
    only(it, ['block', 'id', 'name', 'sub', 'icon', 'what', 'free', 'how'], where);
    let id = null;
    if (byBlock === own) errors.push(`«${where}» precisa ter «block» (uma peça do diagrama técnico) ou «id» (algo pago que não está no desenho): um dos dois`);
    else if (byBlock) {
      ['name', 'sub', 'icon'].filter((k) => it[k] !== undefined).forEach((k) => errors.push(`«${where}.${k}» não entra num item com «block»: o nome e o ícone vêm do diagrama. Tire o campo`));
      if (blocks.has(it.block)) id = it.block;
      else errors.push(blocks.size
        ? `«${where}.block» é ${JSON.stringify(it.block)}, e precisa ser o «id» de um bloco do diagrama técnico, como ${[...blocks].slice(0, 6).map((k) => `«${k}»`).join(', ')}. O que se paga e não está no desenho leva «id» e «name»`
        : `«${where}.block» pede o diagrama técnico em «architecture»: sem ele, use «id» e «name»`);
    } else {
      if (!isId(it.id)) errors.push(`«${where}.id» é obrigatório: um nome curto sem espaços, como «domain»`);
      else if (blocks.has(it.id)) errors.push(`«${where}.id» é «${it.id}», que é o «id» de um bloco do diagrama técnico: use «block», sem «name»`);
      else id = it.id;
      line(it.name, `${where}.name`, 'o nome do que se paga, como «Domínio»', COST.name);
      maybe(it.sub, `${where}.sub`, 'o que ele é aqui, em poucas palavras', COST.sub);
      if (it.icon !== undefined && (it.icon === 'none' || !Object.prototype.hasOwnProperty.call(glyphs, it.icon))) errors.push(`«${where}.icon» é ${JSON.stringify(it.icon)}, e precisa ser um destes: ${Object.keys(glyphs).filter((g) => g !== 'none').join(', ')}. Sem desenho, tire o campo`);
    }
    if (id !== null) {
      if (ids.includes(id)) errors.push(`«${where}.${byBlock ? 'block' : 'id'}» repete «${id}»: cada coisa paga entra uma vez`);
      else { ids.push(id); paid.push({ id, where, priced: it.how !== undefined }); }
    }
    line(it.what, `${where}.what`, 'o que a peça consome num mês, como «250 mil requisições»', COST.what);
    maybe(it.free, `${where}.free`, 'o que o free tier cobre', COST.free);
    maybe(it.how, `${where}.how`, 'o preço da unidade, ou por que não é cobrada', COST.how);
    if (it.free === undefined && it.how === undefined) errors.push(`«${where}» precisa de «how» (o preço da unidade, ou por que não é cobrada) ou de «free» (o que o free tier cobre)`);
    return {
      ...(byBlock ? { block: it.block } : { id: it.id, ...some('name', it.name), ...some('sub', it.sub), ...(it.icon === undefined ? {} : { icon: it.icon }) }),
      ...some('what', it.what), ...some('free', it.free), ...some('how', it.how),
    };
  });
  const known = ids.join(', ');

  /* what protects the bill */
  const shields = [];
  if (c.guards !== undefined && !Array.isArray(c.guards)) errors.push(`«${at}.guards» precisa ser uma lista: as proteções de custo, cada uma com «id», «name», «text» e «holds». Sem proteção, tire o campo`);
  const guards = (Array.isArray(c.guards) ? list(c.guards, `${at}.guards`, '', COST.guards) : []).map((g, i) => {
    if (!g) return null;
    const where = `${at}.guards[${i}]`;
    only(g, ['id', 'name', 'text', 'holds', 'planned'], where);
    if (!isId(g.id)) errors.push(`«${where}.id» é obrigatório: um nome curto sem espaços, como «rate»`);
    else if (shields.includes(g.id)) errors.push(`«${where}.id» repete «${g.id}»: cada proteção tem um «id» só seu`);
    else shields.push(g.id);
    line(g.name, `${where}.name`, 'a proteção em poucas palavras', COST.guardName);
    line(g.text, `${where}.text`, 'o que ela faz, em uma frase', COST.guardText);
    if (!Array.isArray(g.holds)) errors.push(`«${where}.holds» é obrigatório: os «id» dos itens que ela protege. Uma lista vazia vale para a conta toda`);
    else {
      g.holds.filter((h) => !ids.includes(h)).forEach((h) => errors.push(`«${where}.holds» cita ${JSON.stringify(h)}, que não é o «id» de um item: ${known}`));
      if (new Set(g.holds).size !== g.holds.length) errors.push(`«${where}.holds» repete um item`);
    }
    if (g.planned !== undefined && typeof g.planned !== 'boolean') errors.push(`«${where}.planned» é ${JSON.stringify(g.planned)}, e precisa ser true ou false: true marca a proteção que ainda não existe`);
    return { id: g.id, ...some('name', g.name), ...some('text', g.text), holds: g.holds, ...(g.planned === true ? { planned: true } : {}) };
  });

  /* the month, scenario by scenario: the first one is the expected use */
  const seen = [];
  const scenarios = list(c.scenarios, `${at}.scenarios`, 'os cenários de uso, começando pelo esperado', COST.scenarios).map((s, i) => {
    if (!s) return null;
    const where = `${at}.scenarios[${i}]`;
    only(s, ['id', 'name', 'text', 'note', 'values', 'without'], where);
    if (!isId(s.id)) errors.push(`«${where}.id» é obrigatório: um nome curto sem espaços, como «expected»`);
    else if (seen.includes(s.id)) errors.push(`«${where}.id» repete «${s.id}»: cada cenário tem um «id» só seu`);
    else seen.push(s.id);
    line(s.name, `${where}.name`, 'o nome do cenário, como «Uso esperado»', COST.scenarioName);
    line(s.text, `${where}.text`, 'o uso que o cenário supõe, como «10 mil visitas por mês»', COST.scenarioText);
    line(s.note, `${where}.note`, 'o que o cenário mostra, em uma ou duas frases', COST.note);
    const values = {};
    if (!isObject(s.values)) errors.push(`«${where}.values» é obrigatório: quanto cada item custa por mês neste cenário, pelo «id» dele. O que não entra vale zero`);
    else {
      Object.entries(s.values).forEach(([id, v]) => {
        if (!ids.includes(id)) errors.push(`«${where}.values.${id}» não existe: «values» só aceita o «id» de um item: ${known}`);
        else if (!amount(v) || Math.round(v * 1e4) / 1e4 !== v) errors.push(`«${where}.values.${id}» é ${JSON.stringify(v)}, e precisa ser um número de zero para cima, com até quatro casas: o custo no mês`);
        else values[id] = v;
      });
    }
    if (s.without !== undefined && !Array.isArray(s.without)) errors.push(`«${where}.without» precisa ser uma lista com os «id» das proteções que o cenário supõe que não existem`);
    else (s.without || []).filter((id) => !shields.includes(id)).forEach((id) => errors.push(`«${where}.without» cita ${JSON.stringify(id)}, que não é o «id» de uma proteção${shields.length ? `: ${shields.join(', ')}` : ', e não há «guards»'}`));
    return { id: s.id, ...some('name', s.name), ...some('text', s.text), ...some('note', s.note), values, ...(Array.isArray(s.without) && s.without.length ? { without: s.without } : {}) };
  });
  const whole = scenarios.filter(Boolean);
  if (whole.length && ids.length && whole.every((s) => !Object.values(s.values).some((v) => v > 0))) errors.push(`«${at}.scenarios» somam zero em todos: um projeto que não paga nada para rodar não leva a chave «cost»`);
  paid.filter((p) => !p.priced).forEach((p) => {
    const s = whole.find((x) => x.values[p.id] > 0);
    if (s) errors.push(`«${p.where}» custa no cenário «${s.name}» e não tem «how»: diga o preço da unidade`);
  });

  if (errors.length > before) return null;
  return {
    unit: t(c.unit), source: t(c.source),
    ...(limit === undefined ? {} : { limit: { value: limit.value, ...(limit.alert === undefined ? {} : { alert: limit.alert }), ...some('note', limit.note) } }),
    items, scenarios, ...(guards.length ? { guards } : {}),
  };
}

// Returns what is wrong with the data, what deserves a look, and the video the page will use.
function check(data) {
  const errors = [], warnings = [];
  const ids = videos().map((v) => v.id);
  if (!isObject(data)) return { errors: ['os dados precisam ser um objeto JSON'], warnings, hero: null };

  if (!isText(data.name)) errors.push('«name» é obrigatório: o nome do projeto, numa linha');
  else if (size(data.name) > NAME_MAX) errors.push(`«name» tem ${size(data.name)} caracteres, e o limite é ${NAME_MAX}`);
  else if (size(data.name) > NAME_COMFORT) warnings.push(`«name» tem mais de ${NAME_COMFORT} caracteres: o título encolhe para caber na tela`);

  if (!isText(data.summary)) errors.push('«summary» é obrigatório: uma frase que diz o que o projeto é');
  else {
    const n = size(data.summary);
    if (n < SUMMARY_MIN || n > SUMMARY_MAX) errors.push(`«summary» tem ${n} caracteres, e precisa ter de ${SUMMARY_MIN} a ${SUMMARY_MAX}`);
  }

  const day = typeof data.updated === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(data.updated) ? new Date(`${data.updated}T00:00:00Z`) : null;
  if (!day || Number.isNaN(day.getTime()) || day.toISOString().slice(0, 10) !== data.updated) errors.push('«updated» é obrigatório: a data do discovery, no formato AAAA-MM-DD');

  // what opens the page: the request, typed in a terminal as the owner would type it
  if (!isText(data.request)) errors.push('«request» é obrigatório: o pedido que abriu o projeto, resumido como o dono o digitaria, numa linha');
  else {
    const n = size(data.request);
    if (n < REQUEST_MIN || n > REQUEST_MAX) errors.push(`«request» tem ${n} caracteres, e precisa ter de ${REQUEST_MIN} a ${REQUEST_MAX}`);
    if (isText(data.summary) && data.request.trim().toLowerCase() === data.summary.trim().toLowerCase()) errors.push('«request» repete o «summary»: o subtítulo diz o que o projeto é, e o pedido é o que o dono pediu, na voz dele');
  }

  if (data.repository !== undefined && !(typeof data.repository === 'string' && /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/?$/.test(data.repository.trim()))) {
    errors.push('«repository» precisa ser o endereço do repositório no GitHub, como https://github.com/dono/projeto. Sem repositório que se possa mostrar, tire o campo: o botão não aparece');
  }

  const hero = data.hero === undefined ? {} : data.hero;
  if (!isObject(hero)) errors.push('«hero» precisa ser um objeto com «video», ou não existir');
  else {
    Object.keys(hero).filter((k) => k !== 'video').forEach((k) => errors.push(`«hero.${k}» não existe: «hero» só aceita «video»`));
    if (hero.video !== undefined && !ids.includes(hero.video)) errors.push(`«hero.video» é «${hero.video}», e precisa ser um destes: ${ids.join(', ')}`);
  }
  checkOverview(data, errors, warnings);
  const architecture = checkArchitecture(data, errors, warnings);
  const cost = checkCost(data, errors);
  Object.keys(data).filter((k) => !KNOWN.includes(k)).forEach((k) => warnings.push(`«${k}» ainda não é usado pelo kit e não entra na página`));
  if (errors.length) return { errors, warnings, hero: null };

  return {
    errors, warnings,
    hero: { video: hero.video || ids[(hash(data.name) >>> 8) % ids.length] },
    drawn: { video: !hero.video },
    overview: cleanOverview(data.overview), architecture, cost,
  };
}

function render(mode, data, result) {
  const out = OUTPUTS[mode], hero = result.hero;
  const video = videos().find((v) => v.id === hero.video);
  const project = {
    name: data.name.trim(), summary: data.summary.trim(), updated: data.updated, request: data.request.trim(),
    ...(data.repository === undefined ? {} : { repository: data.repository.trim().replace(/\/$/, '') }), hero, overview: result.overview, ...(result.architecture ? { architecture: result.architecture } : {}), ...(result.cost ? { cost: result.cost } : {}),
  };
  // Of the provider's kit of icons the page gets only the services this project draws: the kit has hundreds.
  const kitD = JSON.parse(JSON.stringify(diagram())), drawn = new Set();
  const collect = (list) => list.forEach((it) => (it.lanes ? collect(it.lanes) : it.blocks.forEach((b) => b.service && drawn.add(b.service))));
  if (result.architecture) Object.values(result.architecture.components).forEach((v) => collect(v.lanes));
  for (const p of Object.values(kitD.providers)) {
    p.services = Object.fromEntries(Object.entries(p.services).filter(([key]) => drawn.has(key)).map(([key, sv]) => [key, { name: sv.name, box: sv.box, bg: sv.bg, ink: sv.ink, g: sv.g }]));
    delete p.common;
  }
  // The same for the logos of the technologies: those the data names, and the one the kit's code asks for by name.
  const logos = icons(), named = new Set(['github']);          // 'github': the repository button and the foot of the site
  result.overview.stack.forEach((g) => g.items.forEach((it) => it.icon && named.add(it.icon)));
  ((result.architecture && result.architecture.delivery) || { repositories: [] }).repositories.forEach((r) => r.icon && named.add(r.icon));
  logos.tech = Object.fromEntries(Object.entries(logos.tech).filter(([key]) => named.has(key)));
  const values = {
    MODE: mode, LOOP: video.loop, GAIN: String(video.gain),
    TITLE: escapeHtml(out.title(data.name.trim())), WHAT: out.what,
    DATA: JSON.stringify(project, null, 2).replace(/</g, '\\u003c'),
    FONTS: FACES.map((f) => `@font-face{font-family:'${f.family}';src:url(data:font/woff2;base64,${b64('fonts', f.file)}) format('woff2');font-weight:${f.weight};font-style:normal;font-display:block}`).join('\n'),
    // The mark of the kit goes in once: the top bar, the block of the hero and the foot all draw from this one rule.
    BRAND: `.pl-mark{background-image:url(data:image/png;base64,${b64('brand.png')})}`,
    FAVICON: b64('favicon.png'),                       // the same mark, as the browser shows it on the tab
    CSS: text('kit.css').trimEnd(), JS: text('kit.js').trimEnd(), TOP: text('top.html').trimEnd(),
    SECTIONS_CSS: text('sections.css').trimEnd(), SECTIONS_JS: text('sections.js').trimEnd(),
    OVERVIEW_CSS: text('overview.css').trimEnd(), OVERVIEW_JS: text('overview.js').trimEnd(),
    ARCHITECTURE_CSS: text('architecture.css').trimEnd(), ARCHITECTURE_JS: text('architecture.js').trimEnd(),
    COST_CSS: text('cost.css').trimEnd(), COST_JS: text('cost.js').trimEnd(),
    FOOT_CSS: text('foot.css').trimEnd(), FOOT_JS: text('foot.js').trimEnd(),
    ICONS: JSON.stringify(logos).replace(/</g, '\\u003c'), DIAGRAM: JSON.stringify(kitD).replace(/</g, '\\u003c'),
    POSTER: `data:image/jpeg;base64,${b64('media', `${video.id}.jpg`)}`,
    VIDEO: b64('media', `${video.id}.mp4`),
  };
  // The template marks what belongs to only one of the two outputs; the other output drops it.
  const forMode = text('page.html').replace(/<!--\[(page|cover)\]-->\n?([\s\S]*?)<!--\[\/\1\]-->\n?/g, (_, m, body) => (m === mode ? body : ''));
  const html = forMode.replace(/\{\{([A-Z_]+)\}\}/g, (_, key) => {
    if (!(key in values)) throw new Error(`o modelo pede ${key}, que o script não conhece`);
    return values[key];
  });
  // One offline file: after the data block, nothing may point to the network. The way to the repository is in the data.
  const body = html.slice(html.indexOf('<!-- FIM DOS DADOS'));
  if (/\{\{[A-Z_]+\}\}/.test(body) || /https?:\/\//.test(body)) throw new Error(`${out.file} saiu com um campo vazio ou um endereço de rede: o kit está quebrado`);
  return { file: out.file, html };
}

function report(result) {
  result.warnings.forEach((w) => console.log(`aviso: ${w}`));
  result.errors.forEach((e) => console.log(`erro: ${e}`));
  if (result.hero) {
    const o = result.overview, known = icons().agents[o.ai.agent];
    const chosen = videos().length > 1 ? ` (${result.drawn.video ? 'sorteado pelo nome do projeto' : 'fixado em «hero»'})` : '';
    console.log(`vídeo: ${result.hero.video}${chosen}`);
    console.log(`visão geral: ${o.pains.length} dores, ${o.stack.reduce((n, g) => n + g.items.length, 0)} tecnologias em ${o.stack.length} camadas, ${o.challenges.length} desafios, picos ${o.challenges.map((c) => c.level).join(' ')}`);
    console.log(`agente: ${known ? known.name : o.ai.agentName}, com ${o.ai.model}`);
    const a = result.architecture;
    if (a) {
      const count = (v) => { let n = 0; const walk = (list) => list.forEach((it) => (it.lanes ? walk(it.lanes) : (n += it.blocks.length))); walk(v.lanes); return n; };
      const some = (n, one, many) => `${n} ${n === 1 ? one : many}`;
      const views = Object.entries({ logical: 'lógico', technical: 'técnico' }).filter(([k]) => a.components[k]).map(([k, name]) => `${name} com ${some(count(a.components[k]), 'bloco', 'blocos')} e ${some(a.components[k].links.length, 'linha', 'linhas')}`);
      console.log(`arquitetura: ${views.join(', ')}${a.delivery ? `; ${some(a.delivery.repositories.length, 'repositório', 'repositórios')} na entrega` : ''}`);
      // The story each drawing tells, as the reader follows it: the lines in the order of the data, by the names of the blocks.
      for (const [key, view] of Object.entries({ logical: 'lógico', technical: 'técnico' })) {
        const v = a.components[key];
        if (!v) continue;
        const names = {};
        const walk = (list) => list.forEach((it) => (it.lanes ? walk(it.lanes) : it.blocks.forEach((b) => { names[b.id] = b.name; })));
        walk(v.lanes);
        console.log(`sequência do ${view}:`);
        v.links.forEach((l, i) => console.log(`  ${i + 1}. ${names[l.from]} → ${names[l.to]}${l.label ? `: ${l.label}` : ''}`));
      }
    } else console.log('arquitetura: sem «architecture» nos dados, a seção não aparece');
    if (result.cost) reportCost(result.cost);
    else console.log('custos: sem «cost» nos dados, a seção não aparece');
  }
}

// The bill the reader will see, said back, in the words of the page: the totals must be the ones of the brief.
function reportCost(c) {
  const L = c.limit, round = (v) => `${c.unit} ${v % 1 ? figure(v) : v.toLocaleString('pt-BR')}`;
  const level = (v) => {
    if (v >= L.value) return `passou do teto de ${round(L.value)}`;
    if (L.alert !== undefined && v >= L.alert) return `passou do aviso de ${round(L.alert)}`;
    return L.alert === undefined ? 'dentro do teto' : 'dentro do aviso';
  };
  const some = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  const counts = [some(c.items.length, 'item', 'itens'), some(c.scenarios.length, 'cenário', 'cenários'), ...(c.guards ? [some(c.guards.length, 'proteção', 'proteções')] : [])];
  console.log(`custos: ${counts.join(', ')}${L ? `; teto de ${round(L.value)}${L.alert === undefined ? '' : `, aviso em ${round(L.alert)}`}` : ''}`);
  c.scenarios.forEach((s) => {
    const total = Object.values(s.values).reduce((a, v) => a + v, 0);        // of the real values: rounded only when written and compared
    console.log(`  ${s.name}: ${priced(c.unit, total)}${L ? ` (${level(cents(total))})` : ''}`);
  });
}

function fail(errors) {
  errors.forEach((e) => console.log(`erro: ${e}`));
  console.log(`${errors.length} erro${errors.length === 1 ? '' : 's'}`);
  process.exit(1);
}

function usage() {
  console.log('uso:\n  node landing.cjs build <dados.json> [--out <pasta>]\n  node landing.cjs check <dados.json>\n  node landing.cjs list\n  node landing.cjs list aws <termo>');
  process.exit(2);
}

const [command, file, ...rest] = process.argv.slice(2);
if (command === 'list' && file) {
  // the search in a provider's kit of icons: «list aws fila» has no answer, «list aws queue» and «list aws sqs» have
  const p = diagram().providers[file];
  if (!p || !rest.length) usage();
  const found = near(p.services, rest.join(' '), 24);
  console.log(found.length ? `provider ${file}: ${found.join(', ')}` : `provider ${file}: nenhum serviço com «${rest.join(' ')}» na chave, no nome ou na categoria. Os nomes do kit são os da AWS, em inglês. Uma parte de um serviço (um alarme, uma regra) se procura pelo serviço a que pertence`);
} else if (command === 'list') {
  const { agents, tech } = icons();
  videos().forEach((v) => console.log(`vídeo: ${v.id}  (${v.from})`));
  console.log(`agentes: ${Object.keys(agents).join(', ')}`);
  console.log(`logotipos: ${Object.keys(tech).join(', ')}`);
  const d = diagram();
  console.log(`ícones de bloco: ${Object.keys(d.glyphs).filter((g) => g !== 'none').join(', ')}`);
  console.log(`molduras: ${Object.keys(d.frames).join(', ')}`);
  for (const [id, p] of Object.entries(d.providers)) {
    console.log(`provider ${id}: molduras ${Object.keys(p.frames).join(', ')}`);
    console.log(`provider ${id}: serviços mais usados ${p.common.map((key) => `${key} (${p.services[key].name})`).join(', ')}`);
    console.log(`provider ${id}: o kit tem ${Object.keys(p.services).length} serviços, com o ícone oficial de cada um. Para achar outro: list ${id} <termo>`);
  }
} else if (command === 'check' || command === 'build') {
  const data = load(file);
  const flag = (name) => { const at = rest.indexOf(name); if (at !== -1 && !rest[at + 1]) usage(); return at === -1 ? null : rest[at + 1]; };
  const result = check(data);
  report(result);
  if (result.errors.length) { console.log(`${result.errors.length} erro${result.errors.length === 1 ? '' : 's'}`); process.exit(1); }
  if (command === 'build') {
    const dir = flag('--out') || path.dirname(file);
    fs.mkdirSync(dir, { recursive: true });
    for (const mode of Object.keys(OUTPUTS)) {
      const page = render(mode, data, result);
      fs.writeFileSync(path.join(dir, page.file), page.html);
      console.log(`${path.join(dir, page.file)}  ${(Buffer.byteLength(page.html) / 1048576).toFixed(2)} MB`);
    }
  }
  console.log('0 erros');
} else usage();
