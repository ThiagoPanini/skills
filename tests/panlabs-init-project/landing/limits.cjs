// Usage: node limits.cjs <out-dir with the two html files>
// How much text fits in each field of «overview», measured in the page itself. It draws the section again and again with invented data
// and looks for the longest text where nothing is cut. At each length it tries many texts, whose words break in different places, and
// all of them have to fit: the number is the worst case. The slide is what limits, because its height is fixed; on the site the page
// grows. These are the numbers `landing.cjs check` needs to refuse data that would not fit.
const path = require('path');
const { launch } = require('../cdp.cjs');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const LANES = 4;
// runs in the page, once; then each measure is one call
const LAB = `() => {
  const V = window.PL_VIEWS.find((v) => v.SEC.key === 'overview'), all = JSON.parse(document.getElementById('project').textContent), base = all.overview, deck = document.documentElement.dataset.mode === 'cover';
  const WORDS = 'O pedido chega por e-mail e some no meio da fila de cada área porque ninguém sabe quem responde por ele nem quando a resposta sai, e por isso todo mês alguém refaz à mão uma planilha que já estava pronta em outro lugar, com números que não batem com os do sistema antigo'.split(' ');
  const text = (n, from) => { let s = ''; for (let i = from; ; i++) { const t = (s ? s + ' ' : '') + WORDS[i % WORDS.length]; if (t.length > n) return s || t.slice(0, n); s = t; } };
  const list = (n, make) => Array.from({ length: n }, (_, i) => make(i));
  const r = (e) => e.getBoundingClientRect();
  const small = { ...base, pains: base.pains.slice(0, 1), stack: base.stack.slice(0, 1), challenges: base.challenges.slice(0, 1) };
  const draw = (change, k) => {                              // the section with other data in it, open on group k; without k, the sentence
    const o = { ...small, ...change };
    if (!deck) { const el = document.querySelector('.sec'); el.innerHTML = V.site({ ...all, overview: o }); return el; }
    const s = V.slides({ ...all, overview: o })[k === undefined ? 1 : 2], el = document.createElement('section'); el.className = 'slide on ' + s.cls; el.innerHTML = s.html;
    document.getElementById('slides').replaceChildren(el); if (k !== undefined) V.step(el, k); return el;
  };
  const written = (el) => [...el.querySelectorAll('*')].filter((e) => [...e.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim()) && getComputedStyle(e).position !== 'absolute').map((e) => { const g = document.createRange(); g.selectNodeContents(e); return r(g); });
  const inside = (el) => { const box = r(el.querySelector('.vit-stage')), all = written(el.querySelector('.vp.is-on')); return Math.max(...all.map((a) => a.bottom)) <= box.bottom - 10 && Math.max(...all.map((a) => a.right)) <= box.right - 10; };
  const longest = (from, to, fits) => {                      // 0: not even the shortest one fits
    const always = (n) => { for (let s = 0; s < 14; s++) if (!fits((len, i) => text(len, s * 11 + i * 5), n)) return false; return true; };
    if (!always(from)) return 0;
    let a = from, b = to + 1; while (b - a > 1) { const m = a + b >> 1; if (always(m)) a = m; else b = m; } return a;
  };
  const M = window.LAB = {
    pains: (n, name) => longest(20, 200, (w, len) => inside(draw({ pains: list(n, (i) => ({ name: w(name, i), text: w(len, i + 1), relief: w(len, i + 2) })) }, 0))),
    stack: (g, n) => longest(12, 130, (w, len) => inside(draw({ stack: list(g, (a) => ({ group: 'Infra e entrega', items: list(n, (i) => ({ name: 'Parameter Store', role: w(len, a * 3 + i) })) })) }, 1))),
    climb: (n, name) => longest(20, 200, (w, len) => inside(draw({ challenges: list(n, (i) => ({ name: w(name, i), level: 3, text: w(len, i + 1), plan: w(len, i + 2) })) }, 2))),
    lead: () => longest(60, 200, (w, len) => r(draw({ leads: { pains: w(len, 0), stack: '', challenges: '' } }, 0).querySelector('.vt.is-on .vt-i')).height >= 76),
    line: (what, k, width, to) => {                          // the longest label that still takes one line, wherever it shows
      const make = { group: (t) => ({ stack: list(width, () => ({ group: t, items: list(4, () => ({ name: 'Kafka', role: 'O que faz' })) })) }), tech: (t) => ({ stack: list(width, () => ({ group: 'Site', items: list(4, () => ({ name: t, role: 'O que faz' })) })) }),
        model: (t) => ({ ai: { ...base.ai, model: t } }), agent: (t) => ({ ai: { ...base.ai, agent: 'other', agentName: t } }) }[what];
      const sel = { group: '.stack-g h4', tech: '.row-n', model: '.say-role', agent: '.say-name' }[what], tall = (el) => [...el.querySelectorAll(sel)].map((e) => r(e).height);
      const short = tall(draw(make('A'), k));
      return longest(3, to, (w, len) => { const el = draw(make(w(len, 0)), k); return tall(el).every((h, i) => h <= short[i] + 1) && [...el.querySelectorAll(sel)].every((e) => e.scrollWidth <= e.clientWidth + 1 || getComputedStyle(e).display.startsWith('inline')) && written(el).every((a) => a.right <= innerWidth); });
    },
    // until the sentence, with who said it, no longer fits between the small title and the foot of the slide, or takes more than five
    // lines: it stands alone in the middle, and longer than that it reads as a paragraph
    says: () => longest(100, 400, (w, len) => { const el = draw({ ai: { ...base.ai, says: w(len, 0) } }), say = r(el.querySelector('.say-main')), p = el.querySelector('.say-text p'), foot = r(el).bottom - parseFloat(getComputedStyle(el).paddingBottom);
      return say.top >= r(el.querySelector('.kicker')).bottom + 8 && say.bottom <= foot + .5 && r(p).height <= 5 * parseFloat(getComputedStyle(p).lineHeight) + 1; }),
  };
  return true;
}`;
const DECK = 'project-presentation.html', SITE = 'project-landing-page.html';
const TASKS = [
  ...[2, 3, 4, 5, 6].map((n) => ['dores, nome de 28', `${n}`, `pains(${n}, 28)`]), ...[3, 4].map((n) => ['dores, nome de 44', `${n}`, `pains(${n}, 44)`]),
  ...[1, 2, 3, 4].flatMap((g) => [3, 4, 5, 6].map((n) => ['stack, camadas x itens', `${g}x${n}`, `stack(${g}, ${n})`])),
  ...[2, 3, 4, 5, 6].map((n) => ['desafios, nome de 32', `${n}`, `climb(${n}, 32)`]), ...[3, 4].flatMap((g) => [['nome da camada', `${g} camadas`, `line('group', 1, ${g}, 60)`], ['nome da tecnologia', `${g} camadas`, `line('tech', 1, ${g}, 60)`]]), ['modelo', 'slide', `line('model', undefined, 0, 80)`], ['agente', 'slide', `line('agent', undefined, 0, 80)`], ['linha do grupo', 'slide', 'lead()'], ['frase', 'slide', 'says()'],
].map((t) => [DECK, { width: 1600, height: 900 }, ...t]).concat(['model', 'agent'].map((x) => [SITE, { width: 390, height: 844 }, x === 'model' ? 'modelo' : 'agente', 'site 390', `line('${x}', undefined, 0, 80)`]));
(async () => {
  const dir = process.argv[2], got = {}, queue = TASKS.map((t, i) => [i, ...t]);
  await Promise.all(Array.from({ length: LANES }, async () => {
    const b = await launch({ width: 1600, height: 900 });
    let at = '';
    try {
      while (queue.length) {
        const [i, file, size, , , call] = queue.shift();
        if (at !== file + size.width) {
          at = file + size.width;
          await b.send('Emulation.setDeviceMetricsOverride', { ...size, deviceScaleFactor: 1, mobile: false });
          await b.goto('file://' + path.resolve(dir, file) + '?still');
          for (let k = 0; k < 80; k++) { if (await b.evaluate(`() => document.documentElement.classList.contains('is-in') && document.fonts.status === 'loaded'`)) break; await wait(50); }
          await b.evaluate(LAB);
        }
        got[i] = await b.evaluate(`() => window.LAB.${call}`);
      }
    } finally { await b.close(); }
  }));
  const rows = {};
  TASKS.forEach(([, , name, label], i) => (rows[name] ||= []).push(`${label}: ${got[i]}`));
  for (const [name, l] of Object.entries(rows)) console.log(`${name.padEnd(24)} ${l.join('   ')}`);
})().catch((e) => { console.error(String(e)); process.exit(1); });
