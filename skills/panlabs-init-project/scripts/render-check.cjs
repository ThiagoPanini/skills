#!/usr/bin/env node
// The render check: opens the report that scripts/landing.cjs built, in the machine's Chrome or Chromium, measures what the
// browser painted with the rulers of scripts/render-rulers/ and prints a short verdict in text. No picture is made or looked at,
// and the report is never edited.
//
//   node scripts/render-check.cjs <dir with the two html files> [--json <file>]
//
// TWO KINDS OF FINDING. A FAILURE («reprovação») means the report must not be delivered as it is; a HINT («indício») points at
// a place worth a change and does not hold the delivery. The exit code is the verdict:
//   0  no failure, hints or not
//   1  at least one failure
//   2  the two files are not in that directory
//   3  not rendered: no Chrome or Chromium on the machine, or it could not be started, or Node older than 22
//   4  no verdict: the check itself broke (a ruler threw, a page stopped answering, Chrome went away)
// The last line of the output always says which of these it was, and with no finding it is the only line.
//
// WHAT IT VISITS, everything still (?still&intro=0&auto=0):
//   the site at 1440 x 900 with a mouse and at 390 x 844 as a phone, once for each state a click would show: the three groups of
//   01.02 (open=N), the two drawings of 02.01 (view=technical), the two ways of 02.02 (delivery=detail) and every stop of 03.02
//   (stop=N). The states of different sections go together in one load, so there are three or four loads for each width. On the
//   phone every row of the drawings, which are lists there, is opened;
//   the presentation on its 1600 x 900 stage: every slide, and every step of the slides that have steps, walked with the arrow.
//
// A RULER IS ONE FILE in scripts/render-rulers/, found by listing that folder; a file whose name starts with «_» is not a ruler.
// It exports
//   level    'failure' or 'hint'
//   order    where it speaks among the others
//   fix      one line in Portuguese, printed once over its findings: what to change in project.json
//   inPage   (rc) => [{ part, thing, measure, n, key?, visit? }], run in the page on each visit, with `rc` from
//            scripts/render-rulers/_page.cjs; `n` is how bad it is, the worst of the visits is the one said
//   fromRun  instead of inPage, for what only the browser tells: ({ errors, requests }) => the same entries
// The same finding seen on several visits is said once, with the visits listed.
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { pathToFileURL } = require('url');
const { launch, findChrome } = require('./cdp.cjs');
const pageKit = require('./render-rulers/_page.cjs');

const FILES = { site: 'project-landing-page.html', deck: 'project-presentation.html' };
const RULERS = path.join(__dirname, 'render-rulers');
// Where this machine keeps the shared libraries its Chrome lacks; PL_BROWSER_LIBS names another place.
const LIBS = path.join(os.homedir(), '.cache', 'panlabs', 'chrome-libs', 'root', 'usr', 'lib', 'x86_64-linux-gnu');
const SCREENS = [{ width: 1440, height: 900, phone: false }, { width: 390, height: 844, phone: true }];
const STAGE = { width: 1600, height: 900, phone: false };
// a headless Chrome has no pointer that hovers: without this the desktop site would read as a touch screen
const MOUSE = '--blink-settings=primaryHoverType=2,availableHoverTypes=2,primaryPointerType=4,availablePointerTypes=4';
const SHOWN = 8;                              // findings said under each ruler; the rest are counted
const WHOLE_MS = 180000;                      // the whole check, however many commands each answered in time

const say = (line) => console.log(line);
// The last line, and the exit code. The process ends on its own; the timer is for a handle that would hold it.
function finish(code, line) {
  say(`render: ${line}`);
  process.exitCode = code;
  setTimeout(() => process.exit(code), 3000).unref();
}

const loadRulers = () => fs.readdirSync(RULERS).filter((f) => f.endsWith('.cjs') && !f.startsWith('_')).map((file) => {
  const ruler = require(path.join(RULERS, file));
  return { name: path.basename(file, '.cjs'), ...ruler };
}).sort((a, b) => a.order - b.order);

// The data the page was built with, read from the file as the page itself reads it.
function dataOf(file) {
  const text = fs.readFileSync(file, 'utf8');
  const from = text.indexOf('<script type="application/json" id="project">');
  if (from < 0) throw new Error(`não achei os dados do projeto em ${path.basename(file)}: monte de novo com scripts/landing.cjs`);
  const body = text.slice(text.indexOf('>', from) + 1, text.indexOf('</script>', from));
  try { return JSON.parse(body); } catch (error) { throw new Error(`os dados embutidos em ${path.basename(file)} não são um JSON: ${error.message}`); }
}

// «site 1440, slide 8, slide 12, passo 2»: where a finding was seen
function where(visits) {
  const out = [];
  const sites = [...new Set(visits.filter((v) => v.site).map((v) => v.site))];
  sites.forEach((w) => out.push(`site ${w}`));
  const slides = new Map();
  for (const v of visits.filter((x) => x.slide)) {
    if (!slides.has(v.slide)) slides.set(v.slide, { steps: v.steps, at: new Set() });
    slides.get(v.slide).at.add(v.step);
  }
  const list = [...slides].sort((a, b) => a[0] - b[0]).map(([n, { steps, at }]) => {
    if (at.size >= steps) return `slide ${n}`;
    const k = [...at].sort((a, b) => a - b);
    return `slide ${n}, passo${k.length > 1 ? 's' : ''} ${k.length > 1 ? `${k.slice(0, -1).join(', ')} e ${k[k.length - 1]}` : k[0]}`;
  });
  out.push(...list.slice(0, 4), ...(list.length > 4 ? [`e mais ${list.length - 4} slides`] : []));
  out.push(...new Set(visits.filter((v) => v.text).map((v) => v.text)));
  return out.join(', ');
}

async function check(dir, ctxData, rulers, deadline) {
  const urls = { site: pathToFileURL(path.join(dir, FILES.site)).href, deck: pathToFileURL(path.join(dir, FILES.deck)).href };
  const inPage = rulers.filter((r) => r.inPage);
  const errors = [];
  const requests = [];
  const found = new Map();
  let visit = { site: SCREENS[0].width };
  let going = 'ao abrir o relatório';
  let browser;
  try {
    browser = await launch({ width: SCREENS[0].width, height: SCREENS[0].height, flags: [MOUSE] });
  } catch (error) {
    throw Object.assign(error, { code: error.code === 'NO_CHROME' ? 'NO_CHROME' : 'NO_LAUNCH' });
  }
  deadline.browser = browser;

  const add = (ruler, f, seenAt) => {
    // a ruler names a visit of its own, in words, only for what belongs to the whole presentation
    const at = typeof f.visit === 'string' ? { text: f.visit } : seenAt;
    const kind = String(f.measure).replace(/[\d.,×]+/g, '#');
    const key = `${ruler.name}|${f.key || `${f.part}|${f.thing}`}|${kind}`;
    let e = found.get(key);
    if (!e) found.set(key, e = { ruler: ruler.name, level: ruler.level, part: f.part, thing: f.thing, measure: f.measure, n: f.n || 0, visits: [] });
    else if ((f.n || 0) > e.n) Object.assign(e, { n: f.n, measure: f.measure, thing: f.thing });
    e.visits.push(at);
  };

  try {
    // one expression runs every ruler over the same reading of the page
    const measure = (ctx) => `() => {
      const rc = (${pageKit})(${JSON.stringify(ctx)});
      const out = {};
      for (const [name, ruler] of [${inPage.map((r) => `[${JSON.stringify(r.name)}, ${r.inPage}]`).join(',\n')}]) {
        try { out[name] = ruler(rc); } catch (error) { out[name] = { broke: String((error && error.message) || error) }; }
      }
      return out;
    }`;
    const look = async (ctx) => {
      const out = await browser.evaluate(measure(ctx));
      for (const ruler of inPage) {
        const got = out[ruler.name];
        if (got && got.broke) throw new Error(`a régua ${ruler.name} quebrou ${going}: ${got.broke}`);
        (got || []).forEach((f) => add(ruler, f, visit));
      }
    };
    // the page is ready when its curtain is up, its fonts have come and what measures on them has had two frames and a moment
    const ready = () => browser.evaluate(`() => new Promise((done) => {
      let n = 0;
      const wait = () => {
        const html = document.documentElement;
        if ((html.classList.contains('is-in') && document.fonts.status === 'loaded') || n++ > 60) {
          document.fonts.ready.then(() => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(done, 150))));
        } else setTimeout(wait, 50);
      };
      wait();
    })`);
    const screen = async ({ width, height, phone }) => {
      await browser.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: phone });
      await browser.send('Emulation.setTouchEmulationEnabled', { enabled: phone });
    };

    browser.onAny(({ method, params }) => {
      if (method === 'Fetch.requestPaused') {
        browser.send('Fetch.failRequest', { requestId: params.requestId, errorReason: 'BlockedByClient' }).catch(() => { /* the page is gone */ });
      } else if (method === 'Network.requestWillBeSent' || method === 'Network.webSocketCreated') {
        const url = params.request ? params.request.url : params.url;
        if (!/^(file|data|blob|about):/.test(url)) requests.push({ url, visit });
      } else if (method === 'Runtime.exceptionThrown') {
        const d = params.exceptionDetails;
        const text = ((d.exception && d.exception.description) || d.text || 'exceção').split('\n')[0];
        errors.push({ text, place: 'exceção não tratada', visit });
      } else if (method === 'Runtime.consoleAPICalled' && (params.type === 'error' || params.type === 'assert')) {
        errors.push({ text: params.args.map((a) => (a.value !== undefined ? String(a.value) : a.description || a.type)).join(' '), place: 'console.error', visit });
      } else if (method === 'Log.entryAdded' && params.entry.level === 'error' && !/ERR_BLOCKED_BY_CLIENT/.test(params.entry.text)) {
        // the requests blocked above are the check's own doing; the remote-request ruler says each of them
        errors.push({ text: params.entry.text, place: params.entry.url ? path.basename(params.entry.url.split(/[?#]/)[0]).slice(0, 40) : 'console', visit });
      }
    });
    await browser.send('Network.enable');
    await browser.send('Fetch.enable', { patterns: ['http://*', 'https://*', 'ftp://*'].map((urlPattern) => ({ urlPattern })) });
    await browser.send('Network.setBlockedURLs', { urls: ['ws://*', 'wss://*'] });
    await browser.send('Log.enable');

    // ---------- the site ----------
    const states = Math.max(ctxData.overview ? 3 : 1, ctxData.architecture ? 2 : 1, ctxData.cost ? ctxData.cost.scenarios.length : 1);
    for (const size of SCREENS) {
      await screen(size);
      visit = { site: size.width };
      for (let n = 0; n < states; n += 1) {
        going = `no site ${size.width}`;
        await browser.goto(`${urls.site}?still&intro=0&auto=0&open=${n % 3}&stop=${n}${n ? '&view=technical&delivery=detail' : ''}`);
        await ready();
        if (size.phone) {
          await browser.evaluate("() => new Promise((done) => { document.querySelectorAll('.lst-b[aria-expanded=\"false\"]').forEach((b) => b.click()); requestAnimationFrame(() => requestAnimationFrame(done)); })");
        }
        await look({ mode: 'site', width: size.width, data: ctxData });
      }
    }

    // ---------- the presentation ----------
    await screen(STAGE);
    visit = { slide: 1, step: 1, steps: 1 };
    going = 'no slide 1';
    await browser.goto(`${urls.deck}?still&intro=0&auto=0`);
    await ready();
    const total = await browser.evaluate("() => 1 + document.querySelectorAll('.slides .slide').length");
    const press = () => browser.evaluate("() => new Promise((done) => { dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })); requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(done, 60))); })");
    for (let s = 1; s <= total; s += 1) {
      const at = await browser.evaluate("() => Number((document.getElementById('deck-now') || {}).textContent) || 1");
      if (at !== s) {
        if (errors.length) break;                                              // the script error already says why
        throw new Error(`a apresentação não passou do slide ${s - 1} com a seta`);
      }
      // the two kinds of slide with steps say how many: the groups of 01.02 and the stops of 03.02
      const steps = await browser.evaluate(`() => {
        const on = ${s} > 1 && document.querySelector('.slides .slide.on');
        return (on && (on.querySelectorAll('.vit .vt').length || on.querySelectorAll('.cd-stop').length)) || 1;
      }`);
      for (let k = 1; k <= steps; k += 1) {
        visit = { slide: s, step: k, steps };
        going = `no slide ${s}`;
        await look({ mode: 'deck', width: STAGE.width, data: ctxData });
        if (s < total || k < steps) await press();
      }
    }

    for (const ruler of rulers.filter((r) => r.fromRun)) ruler.fromRun({ errors, requests }).forEach((f) => add(ruler, f, f.visit));
    return [...found.values()];
  } catch (error) {
    if (error.code === 'PAGE_STUCK') throw new Error(`a página parou de responder ${going}: um script que não termina (${error.message})`);
    if (error.code === 'CHROME_GONE') throw new Error(`o Chrome fechou ${going}, em geral por falta de memória: rode de novo, sozinha na máquina`);
    throw error;
  } finally {
    await browser.close();
  }
}

function report(found, rulers) {
  const total = { failure: 0, hint: 0 };
  for (const level of ['failure', 'hint']) {
    for (const ruler of rulers.filter((r) => r.level === level)) {
      const mine = found.filter((f) => f.ruler === ruler.name).sort((a, b) => b.n - a.n);
      if (!mine.length) continue;
      total[level] += mine.length;
      say(`${level === 'failure' ? 'REPROVAÇÃO' : 'INDÍCIO'} ${ruler.name}: ${ruler.fix}`);
      for (const f of mine.slice(0, SHOWN)) say(`  ${where(f.visits)} · ${f.part} · ${f.thing} · ${f.measure}`);
      if (mine.length > SHOWN) say(`  e mais ${mine.length - SHOWN}`);
    }
  }
  return total;
}

async function main() {
  const args = process.argv.slice(2);
  const jsonAt = args.indexOf('--json');
  const jsonFile = jsonAt >= 0 ? args.splice(jsonAt, 2)[1] : null;
  const dir = args[0] && path.resolve(args[0]);
  if (!dir || (jsonAt >= 0 && !jsonFile)) return finish(2, 'não conferido: uso: node scripts/render-check.cjs <pasta com os dois html> [--json <arquivo>]');
  const absent = Object.values(FILES).filter((f) => !fs.existsSync(path.join(dir, f)));
  if (absent.length) return finish(2, `não conferido: não há ${absent.join(' nem ')} em ${dir}; monte antes com scripts/landing.cjs build`);
  if (typeof WebSocket !== 'function') return finish(3, 'não conferido: precisa de Node 22 ou mais novo');
  if (!findChrome()) return finish(3, 'não conferido: não há Chrome nem Chromium nesta máquina');
  // the browser is a child of this process: what is added here reaches it, and nothing of this process changes
  if (process.env.PL_BROWSER_LIBS || fs.existsSync(LIBS)) {
    process.env.LD_LIBRARY_PATH = [process.env.PL_BROWSER_LIBS || LIBS, process.env.LD_LIBRARY_PATH].filter(Boolean).join(path.delimiter);
  }

  const deadline = { browser: null };
  const rulers = loadRulers();
  const data = dataOf(path.join(dir, FILES.site));
  const timer = setTimeout(() => {
    finish(4, `a conferência quebrou: passou de ${WHOLE_MS / 1000} s sem terminar`);
    if (deadline.browser) deadline.browser.close().finally(() => process.exit(4)); else process.exit(4);
  }, WHOLE_MS);
  let found;
  try {
    found = await check(dir, data, rulers, deadline);
  } finally {
    clearTimeout(timer);
  }
  const total = report(found, rulers);
  if (jsonFile) {
    const findings = found.map((f) => ({ ruler: f.ruler, level: f.level, part: f.part, thing: f.thing, measure: f.measure, where: where(f.visits) }));
    fs.writeFileSync(jsonFile, `${JSON.stringify({ failures: total.failure, hints: total.hint, findings }, null, 2)}\n`);
  }
  const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  return finish(total.failure ? 1 : 0, `${count(total.failure, 'reprovação', 'reprovações')}, ${count(total.hint, 'indício', 'indícios')}`);
}

// A short reason: what Chrome said on its way down, without the path to its binary. The driver words it in English.
const reason = (error) => String(error.message).replace(/^chrome \([^)]*\) did not open a debugging port within (\d+) s/, 'não abriu a porta de depuração em $1 s')
  .split('\n')[0].slice(0, 200);

function failed(error) {
  if (error.code === 'NO_CHROME') return finish(3, 'não conferido: não há Chrome nem Chromium nesta máquina');
  if (error.code === 'NO_LAUNCH') return finish(3, `não conferido: o Chrome não abriu (${reason(error)})`);
  return finish(4, `a conferência quebrou: ${String(error.message).split('\n')[0].slice(0, 300)}`);
}

if (require.main === module) {
  for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => process.exit(signal === 'SIGINT' ? 130 : 143));
  // a binary that cannot be executed is reported by an event nobody in the driver listens to
  process.once('uncaughtException', (error) => { failed(Object.assign(error, { code: /spawn|ENOEXEC|EACCES/.test(error.message) ? 'NO_LAUNCH' : error.code })); process.exit(process.exitCode); });
  main().catch(failed);
}
