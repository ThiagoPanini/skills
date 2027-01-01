// Usage: cd <tests directory> && node landing/render.cjs        (no env.sh: the script under test finds its libraries itself)
// The render check of the skill (scripts/render-check.cjs), on what it must say and what it must not:
//   1. four reports that are right: exit 0, no failure; the hints of each are printed
//   2. one defect planted in a built page for each ruler: that ruler says it, in the right place, with exit 1 (a hint: exit 0)
//   3. the kit as it was before the fix of a cut slide: the cut is said. That kit is in the history of the repository
//      where the skill was born, at commit 2fe4fcd; without a clone of it beside this one (or at PL_PORTFOLIO), this
//      part is left out, and says so
//   4. no browser, a browser that does not open, no files, an old Node, a page that never answers: the code and the last line
// Every check prints ok or FAIL with what it saw; the process ends with 1 if anything failed.
const fs = require('fs'), os = require('os'), path = require('path');
const { spawnSync, execSync } = require('child_process');

const T = path.join(__dirname, '..');
const ROOT = path.join(T, '..', '..');
const SKILL = path.join(ROOT, 'skills', 'panlabs-init-project');
// the repository where the skill was born: its history still holds the kit of each day
const BORN = process.env.PL_PORTFOLIO || path.join(ROOT, '..', 'portfolio');
const OLD_KIT = '2fe4fcd';
const CHECK = path.join(SKILL, 'scripts', 'render-check.cjs');
const OUT = path.join(T, 'out', 'r');
const SEED = path.join(T, 'out', 'seed');
const SITE = 'project-landing-page.html', DECK = 'project-presentation.html';
const REPORTS = {
  portfolio: path.join(T, 'samples', 'portfolio', 'docs', 'project.json'),
  example: path.join(SKILL, 'assets', 'landing', 'example.json'),
  central: path.join(T, 'samples', 'central-de-notas', 'docs', 'project.json'),
  estudio: path.join(T, 'samples', 'estudio-agenda', 'docs', 'project.json'),
};
let failed = 0;
const ok = (what, pass, saw = '') => {
  if (!pass) failed += 1;
  console.log(`${pass ? 'ok  ' : 'FAIL'} ${what}${saw !== '' ? ` | ${typeof saw === 'string' ? saw : JSON.stringify(saw)}` : ''}`);
};

const build = (kit, data, dir) => {
  const r = spawnSync(process.execPath, [path.join(kit, 'scripts', 'landing.cjs'), 'build', data, '--out', dir], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`build of ${data} failed: ${r.stdout}${r.stderr}`);
};

// runs the check with no library path of this shell's: what it needs, it finds by itself
const run = (dir, { env = {}, node = [], json = true } = {}) => {
  const clean = { ...process.env, ...env };
  delete clean.LD_LIBRARY_PATH;
  for (const key of Object.keys(env)) if (env[key] === undefined) delete clean[key];
  const file = path.join(dir, 'check.json');
  fs.rmSync(file, { force: true });
  const from = Date.now();
  const r = spawnSync(process.execPath, [...node, CHECK, dir, ...(json ? ['--json', file] : [])], { encoding: 'utf8', env: clean, timeout: 200000 });
  const out = `${r.stdout}${r.stderr}`.trim();
  return { status: r.status, out, last: out.split('\n').pop(), ms: Date.now() - from, ...(fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : { findings: [] }) };
};

// a built report with something wrong put into it: html before </body>, or the embedded data changed
const plant = (name, from, { html = {}, data }) => {
  const dir = path.join(SEED, name);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  for (const file of [SITE, DECK]) {
    let page = fs.readFileSync(path.join(from, file), 'utf8');
    if (data) {
      page = page.replace(/(<script type="application\/json" id="project">)([\s\S]*?)(<\/script>)/, (_, a, body, z) => {
        const project = JSON.parse(body);
        data(project);
        return `${a}\n${JSON.stringify(project, null, 2).replace(/</g, '\\u003c')}\n${z}`;
      });
    }
    const add = html[file === SITE ? 'site' : 'deck'];
    if (add) {
      const at = page.lastIndexOf('</body>');
      page = `${page.slice(0, at)}${add}${page.slice(at)}`;
    }
    fs.writeFileSync(path.join(dir, file), page);
  }
  return dir;
};
const both = (html) => ({ html: { site: html, deck: html } });
const css = (rule) => `<style>${rule}</style>`;
const js = (code) => `<script>${code}</script>`;

/* ---------- 1. the four reports that are right ---------- */
console.log('— reports that are right');
const seen = {};
for (const [name, data] of Object.entries(REPORTS)) {
  const dir = path.join(OUT, name);
  build(SKILL, data, dir);
  const r = run(dir);
  seen[name] = r;
  ok(`${name}: exit 0 and no failure (${(r.ms / 1000).toFixed(1)} s)`, r.status === 0 && r.failures === 0 && /^render: 0 reprovações, \d+ indícios?$/.test(r.last), r.status === 0 ? r.last : r.out);
  for (const f of r.findings) console.log(`       hint ${f.ruler} · ${f.where} · ${f.part} · ${f.thing} · ${f.measure}`);
}
const tangled = (name) => seen[name].findings.filter((f) => f.ruler === 'tangled-drawing');
ok('the drawings of the portfolio are not called tangled', !tangled('portfolio').length, tangled('portfolio').length ? tangled('portfolio') : '');
ok('the technical drawing of central-de-notas, sixteen lines, is', tangled('central').some((f) => f.part === '02.01 Técnica'), tangled('central').map((f) => f.part));

/* ---------- 2. one planted defect for each ruler ---------- */
console.log('— planted defects (on the example of the skill)');
const base = path.join(OUT, 'example');
const PLANTS = [
  { name: 'script-error', ruler: 'script-error', what: { ...both(js('throw new Error("defeito plantado")')) }, where: /site 1440.*slide 1/, thing: /defeito plantado/ },
  { name: 'remote-request', ruler: 'remote-request', what: { html: { site: '<img src="http://example.invalid/x.png" alt="">' } }, where: /site 1440, site 390/, thing: /example\.invalid/ },
  { name: 'sideways-scroll', ruler: 'sideways-scroll', what: { html: { site: css('#arquitetura .shead-s{white-space:nowrap;width:max-content;font-size:26px}') } }, where: /site 390/, part: /^02 Arquitetura$/ },
  { name: 'text-cut, clipped', ruler: 'text-cut', what: both(css('.cm-tile .cm-name{display:block;width:30px;overflow:hidden;white-space:nowrap}')), where: /site 1440.*slide 11/, part: /^03\.01$/, measure: /cortados/ },
  { name: 'text-cut, out of the card', ruler: 'text-cut', what: { html: { site: css('.cm-map .cm-tile{height:56px!important;min-height:0!important;justify-content:flex-start}') } }, where: /site 1440/, part: /^03\.01$/, measure: /do cartão/ },
  { name: 'out-of-frame, slide', ruler: 'out-of-frame', what: { html: { deck: css('.slide.s-logical .dg{position:relative;top:250px}') } }, where: /slide 6/, part: /^02\.01 Lógica$/, measure: /da barra/ },
  { name: 'out-of-frame, site', ruler: 'out-of-frame', what: { html: { site: css('#custos-e-finops .cm-frame .cm-grid li:first-child .cm-tile{transform:translateY(600px)}') } }, where: /site 1440/, part: /^03\.01$/, measure: /do quadro/ },
  { name: 'text-overlap', ruler: 'text-overlap', what: { html: { site: css('#visao-geral .shead-s{position:relative;top:-52px}') } }, where: /site 1440/, part: /^01 Visão geral$/ },
  { name: 'small-text', ruler: 'small-text', what: both(css('.dgp-logical .dg-t > span{font-size:7px!important}')), where: /site 1440.*slide 6/, part: /^02\.01 Lógica$/, measure: /o mínimo é/ },
  { name: 'missing-part, a list of the site emptied', ruler: 'missing-part', what: { html: { site: js('document.querySelector("#custos-e-finops .cm-frame > .cm-grid").innerHTML=""') } }, where: /site 1440/, part: /^03\.01$/ },
  { name: 'missing-part, a section emptied', ruler: 'missing-part', what: { html: { site: js('document.querySelector("#arquitetura").innerHTML=""') } }, where: /site 1440/, part: /^02 Arquitetura$/ },
  { name: 'missing-part, a slide emptied', ruler: 'missing-part', what: { html: { deck: js('document.querySelector(".slides .slide.s-map").innerHTML=""') } }, where: /slide 11/, measure: /vazio/ },
  { name: 'broken-word', hint: true, ruler: 'broken-word', what: { data: (p) => { p.cost.guards[0].name = 'Superdimensionamentoautomáticoobrigatório'; } }, where: /site/, part: /^03\.0[12]$/, measure: /«Superdim.*»/ },
  {
    name: 'tangled-drawing', hint: true, ruler: 'tangled-drawing', part: /^02\.01 Técnica$/, where: /site 1440/, measure: /cruzamento/,
    what: { data: (p) => { const links = p.architecture.components.technical.links; for (const [from, to] of [['person', 'table'], ['person', 'sender'], ['bucket', 'sender'], ['cdn', 'table'], ['bucket', 'signup'], ['cdn', 'sender'], ['bucket', 'table'], ['person', 'bucket']]) links.push({ from, to, label: `liga ${from}` }); } },
  },
];
for (const p of PLANTS) {
  const r = run(plant(p.name.replace(/\W+/g, '-'), base, p.what));
  const match = r.findings.find((f) => f.ruler === p.ruler && (!p.where || p.where.test(f.where)) && (!p.part || p.part.test(f.part))
    && (!p.thing || p.thing.test(f.thing)) && (!p.measure || p.measure.test(f.measure)));
  const exit = p.hint ? r.status === 0 : r.status === 1;
  ok(`${p.name}: said by ${p.ruler}, exit ${p.hint ? 0 : 1}`, Boolean(match) && exit && match.level === (p.hint ? 'hint' : 'failure'),
    match && exit ? `${match.where} · ${match.part} · ${match.thing.slice(0, 50)} · ${match.measure.slice(0, 60)}` : `exit ${r.status}\n${r.out}`);
}

/* ---------- 3. the kit before the fix of a cut slide ---------- */
console.log(`— the kit of ${OLD_KIT}`);
const old = fs.mkdtempSync(path.join(os.tmpdir(), 'pl-oldkit-'));
const there = spawnSync('git', ['-C', BORN, 'cat-file', '-e', `${OLD_KIT}^{commit}`]).status === 0;
if (!there) console.log(`     left out: no clone with commit ${OLD_KIT} at ${BORN} (set PL_PORTFOLIO to one)`);
else try {
  execSync(`git -C ${JSON.stringify(BORN)} archive ${OLD_KIT} .agents/skills/panlabs-init-project | tar -x -C ${JSON.stringify(old)}`);
  const kit = path.join(old, '.agents', 'skills', 'panlabs-init-project');
  const known = new Set(Object.keys(JSON.parse(fs.readFileSync(path.join(kit, 'assets', 'landing', 'icons.json'), 'utf8')).tech));
  for (const [name, source] of [['central', REPORTS.central], ['estudio', REPORTS.estudio]]) {
    // the logos the old kit did not have yet go out of a copy of the data
    const data = JSON.parse(fs.readFileSync(source, 'utf8'));
    const items = [...data.overview.stack.flatMap((g) => g.items), ...((data.architecture.delivery || {}).repositories || [])];
    items.forEach((it) => { if (it.icon && !known.has(it.icon)) delete it.icon; });
    const file = path.join(old, `${name}.json`);
    fs.writeFileSync(file, JSON.stringify(data));
    const dir = path.join(old, name);
    build(kit, file, dir);
    const r = run(dir);
    if (name === 'central') {
      const cut = r.findings.find((f) => f.ruler === 'out-of-frame' && /slide 8/.test(f.where) && /central-de-notas-web/.test(f.thing) && /da barra/.test(f.measure));
      ok('the fourth repository of central-de-notas passes under the deck bar on slide 8', r.status === 1 && Boolean(cut), cut ? `${cut.where} · ${cut.thing} · ${cut.measure}` : r.out);
    } else {
      // half of the slide empty and a drawing with a hollow side are not defects any ruler sees: said here, so it is not taken for checked
      console.log(`     estudio-agenda with the old kit, exit ${r.status}:\n${r.out.replace(/^/gm, '       ')}`);
    }
  }
} finally { /* removed below, with or without the old kit */ }
fs.rmSync(old, { recursive: true, force: true });

/* ---------- 4. when there is no verdict to give ---------- */
console.log('— without a verdict');
const empty = fs.mkdtempSync(path.join(os.tmpdir(), 'pl-empty-'));
try {
  const none = run(empty, { json: false });
  ok('a directory without the two files: exit 2', none.status === 2 && /não há project-landing-page\.html/.test(none.last), none.last);

  const bare = run(base, { env: { PATH: empty, HOME: empty, CHROME_BIN: undefined }, json: false });
  ok('no Chrome on the machine: exit 3', bare.status === 3 && bare.last === 'render: não conferido: não há Chrome nem Chromium nesta máquina', bare.last);

  const shut = run(base, { env: { CHROME_BIN: '/bin/false' }, json: false });
  ok('a Chrome that does not open: exit 3', shut.status === 3 && /^render: não conferido: o Chrome não abriu \(/.test(shut.last), shut.last);

  const olden = run(base, { node: ['--no-experimental-websocket'], json: false });
  ok('a Node without WebSocket (older than 22): exit 3', olden.status === 3 && olden.last === 'render: não conferido: precisa de Node 22 ou mais novo', `${olden.status} ${olden.last}`);

  const stuck = run(plant('stuck', base, { html: { site: js('for(;;){}') } }), { json: false });
  ok(`a page that never answers: exit 4, named (${(stuck.ms / 1000).toFixed(0)} s)`, stuck.status === 4 && /a conferência quebrou: a página parou de responder no site 1440/.test(stuck.last) && stuck.ms < 75000, stuck.last);
} finally { fs.rmSync(empty, { recursive: true, force: true }); }

console.log(failed ? `${failed} failed` : 'all ok');
process.exit(failed ? 1 : 0);
