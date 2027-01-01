// Usage: node proposals/draft.cjs <project.json> <out dir> [<proposals dir>]     (the proposals dir: this folder)
// Shows on the real page the proposals that are still open. It builds the report with the skill's own script and then puts in
// the two files what the proposals dir holds, in the order of the names: every .css at the end of the page's styles, and every
// .js before the kit's last script block, the one that draws the sections, so that a proposal registers itself before they
// are drawn (a new section in window.PL_VIEWS, a choice of the panel with window.PL_DRAFT.add, from 00-bench.js). It also marks
// <html data-draft> and gives the page the keys of the data the kit does not know yet. None of this is part of the skill.
'use strict';
const fs = require('fs'), path = require('path');
const { spawnSync } = require('child_process');

const SCRIPT = path.join(__dirname, '..', '..', '..', 'skills', 'panlabs-init-project', 'scripts', 'landing.cjs');
const PAGES = ['project-landing-page.html', 'project-presentation.html'];
const DATA_OPEN = '<script type="application/json" id="project">\n';
const stop = (message, code = 1) => { console.log(message); process.exit(code); };

const [data, out, from = __dirname] = process.argv.slice(2);
if (!data || !out) stop('usage: node proposals/draft.cjs <project.json> <out dir> [<proposals dir>]', 2);
if (!fs.existsSync(from) || !fs.statSync(from).isDirectory()) stop(`no such proposals dir: ${from}`);

const files = (ext) => fs.readdirSync(from).filter((f) => f.endsWith(ext)).sort();
const read = (f) => {
  const content = fs.readFileSync(path.join(from, f), 'utf8').trimEnd();
  if (/https?:\/\//.test(content)) stop(`${f} points to the network: the page is one offline file`);
  return content;
};
const css = files('.css'), js = files('.js');
const styles = css.map((f) => `${read(f)}\n`).join('');
const scripts = js.map((f) => `\n<script>\n${read(f)}\n</script>`).join('');

const built = spawnSync(process.execPath, [SCRIPT, 'build', data, '--out', out], { stdio: 'inherit' });
if (built.status !== 0) process.exit(built.status === null ? 1 : built.status);

const source = JSON.parse(fs.readFileSync(data, 'utf8'));
const added = new Set();
for (const name of PAGES) {
  const file = path.join(out, name);
  let html = fs.readFileSync(file, 'utf8');
  // every place is looked for by name: a template that changed shape stops the tool, instead of losing a proposal in silence
  const find = (at, what) => { if (at < 0) stop(`${name} has no ${what}: the kit's template changed, adjust proposals/draft.cjs`); return at; };
  const put = (at, text) => { html = html.slice(0, at) + text + html.slice(at); };

  const tag = find(html.indexOf('<html '), '<html>');
  put(find(html.indexOf('>', tag), 'end of <html>'), ' data-draft');

  const open = find(html.indexOf(DATA_OPEN), 'data block') + DATA_OPEN.length;
  const close = find(html.indexOf('\n</script>', open), 'end of the data block');
  const project = JSON.parse(html.slice(open, close));
  for (const key of Object.keys(source)) if (!(key in project)) { project[key] = source[key]; added.add(key); }
  html = html.slice(0, open) + JSON.stringify(project, null, 2).replace(/</g, '\\u003c') + html.slice(close);

  put(find(html.lastIndexOf('</style>', html.indexOf('</head>')), '</style> in the head'), styles);
  put(find(html.lastIndexOf('\n<script>\n'), 'script block'), scripts);
  fs.writeFileSync(file, html);
}
console.log(`with the proposals of ${from}: ${[...css, ...js].join(', ') || 'no file'}; keys of the data given to the page: ${[...added].join(', ') || 'none'}`);
