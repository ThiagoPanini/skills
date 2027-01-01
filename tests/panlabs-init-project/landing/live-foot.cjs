// The checks of the foot of the report, used by live.cjs: the footer of the site and the closing slide of the presentation.
// What they must say comes from the data of the page itself, so they hold for the build of any project: with or without a
// repository or an architecture, with a short or a long name, with a known agent or not.
module.exports = ({ session, wait, dir }) => {
  const path = require('path');
  const WIDE = { width: 1440, height: 900 };
  const SIZES = [[320, 700], [390, 844], [820, 1180], [1440, 900], [2560, 1440]];
  const COMMAND = '/panlabs-init-project';
  const LEGAL = 'Ícones e logotipos pertencem aos seus donos.';
  const AWS = 'Os ícones da AWS são usados como a AWS permite, em diagramas de arquitetura.';

  // what the data says, read apart from what the kit drew
  const facts = (t) => t.js(() => {
    const data = JSON.parse(document.getElementById('project').textContent), ai = data.overview.ai;
    const known = JSON.parse(document.getElementById('icons').textContent).agents[ai.agent];
    const [y, m, d] = data.updated.split('-');
    return {
      name: data.name, date: `${Number(d)} ${['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'][Number(m) - 1]} ${y}`,
      repository: data.repository || null, who: known ? known.name : (ai.agentName || ai.agent), model: ai.model,
      aws: /"service":/.test(JSON.stringify(data.architecture || {})),
    };
  });

  // what the footer shows, measured on the page
  const foot = (t) => t.js(() => {
    const f = document.querySelector('footer'), q = (s) => f.querySelector(s), all = (s) => [...f.querySelectorAll(s)];
    const text = (e) => (e ? e.textContent.replace(/\s+/g, ' ').trim() : null);
    const shown = (e) => Boolean(e) && e.getClientRects().length > 0;
    const edge = q('.ft-wrap').getBoundingClientRect();
    // the words as they are painted: none may leave the column of the page
    const out = [];
    const words = document.createTreeWalker(f, NodeFilter.SHOW_TEXT);
    while (words.nextNode()) {
      const range = document.createRange(); range.selectNodeContents(words.currentNode);
      if ([...range.getClientRects()].some((r) => r.width && (r.left < edge.left - 1 || r.right > edge.right + 1))) out.push(text(words.currentNode));
    }
    // and no block of the footer is written over another
    const boxes = all('.ft-id, .ft-col').map((block) => {
      const r = [...block.querySelectorAll('*')].map((e) => e.getBoundingClientRect()).filter((b) => b.width);
      return { name: block.className, l: Math.min(...r.map((b) => b.left)), r: Math.max(...r.map((b) => b.right)), t: Math.min(...r.map((b) => b.top)), b: Math.max(...r.map((b) => b.bottom)) };
    });
    const over = boxes.flatMap((a, i) => boxes.slice(i + 1).filter((z) => a.l < z.r - 1 && z.l < a.r - 1 && a.t < z.b - 1 && z.t < a.b - 1).map((z) => `${a.name} / ${z.name}`));
    const sections = [...document.querySelectorAll('.sections > .sec')];
    return {
      there: shown(f) && !f.hasAttribute('aria-hidden'), last: f === document.querySelector('main').nextElementSibling,
      brand: text(q('.ft-brand')), top: text(document.querySelector('.top .brand')), line: text(q('.ft-line')), stamp: all('.ft-stamp span').map(text),
      heads: all('.ft-col .ft-h').map(text),
      report: all('.ft-sec').map((a) => [a.dataset.to, a.querySelector('i').textContent, text(a.querySelector('span'))]),
      sections: sections.map((s) => { const a = document.querySelector(`.secs a[data-sec="${s.id}"]`); return [s.id, a ? a.querySelector('i').textContent : null, s.getAttribute('aria-label')]; }),
      project: all('.ft-col-project .ft-a').map((a) => [text(a), a.getAttribute('href')]),
      made: all('.ft-col-made li').map(text), legal: text(q('.ft-legal')), up: text(q('.ft-up')),
      over, out, clipped: all('*').filter((e) => shown(e) && getComputedStyle(e).overflowX !== 'visible' && e.scrollWidth > e.clientWidth + 1).map(text),
      side: document.documentElement.scrollWidth - innerWidth, gone: !/próximas camadas/.test(document.body.textContent), others: document.querySelectorAll('.bench').length,
    };
  });
  const open = async (t, file, width, height, query) => {
    await t.b.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 700 });
    await t.b.goto('file://' + path.resolve(dir, file) + query);
    for (let n = 0; n < 80; n++) { if (await t.js(() => document.documentElement.classList.contains('is-in') && document.fonts.status === 'loaded')) break; await wait(50); }
    await wait(150);
  };
  const toEnd = (t) => t.js(() => { scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }); return 1; });
  // where the page stands once it has stopped moving
  const rest = async (t) => { let was = -1; for (let n = 0; n < 60; n++) { await wait(120); const y = await t.js(() => scrollY); if (y === was) return y; was = y; } return was; };
  // a section is reached when its top stands under the top bar, or when the page cannot go further down
  const reached = (t, id) => t.js((s) => { const r = document.getElementById(s).getBoundingClientRect(), end = document.documentElement.scrollHeight - innerHeight; return { top: Math.round(r.top), y: Math.round(scrollY), end: Math.round(end) }; }, id);
  const near = (p) => Math.abs(p.top - 63) <= 3 || (p.y >= p.end - 2 && p.top >= 0);
  const links = async (t, what) => {
    const ids = await t.js(() => [...document.querySelectorAll('footer .ft-sec')].map((a) => a.dataset.to));
    for (let i = 0; i < ids.length; i++) {
      await toEnd(t); await rest(t);
      await t.click('footer .ft-sec', i); await rest(t);
      const p = await reached(t, ids[i]);
      t.ok(`${what}«Relatório»: the link to «${ids[i]}» goes to its section`, near(p), p);
    }
    await toEnd(t); await rest(t);
    const low = await t.js(() => scrollY);
    await t.click('footer .ft-up'); await rest(t);
    t.ok(`${what}«Voltar ao topo» goes to the top`, low > 0 && await t.js(() => scrollY) === 0, [low, await t.js(() => scrollY)]);
  };
  const visit = (name, file, size, query, run) => () => session(name, file, size, query, run);
  return [
    visit('foot-site', 'project-landing-page.html', WIDE, '?still&intro=0&auto=0', async (t) => {
      const d = await facts(t), g = await foot(t);
      t.ok('the footer is there, after the sections, and the placeholder and the proposal panel are not', g.there && g.last && g.gone && g.others === 0, [g.there, g.last, g.gone, g.others]);
      t.ok('the brand of the top bar, the line with the name of the project and the stamp with the date', g.brand === g.top && g.line === `Relatório de discovery de ${d.name}, gerado por ${COMMAND}.` && JSON.stringify(g.stamp) === JSON.stringify(['Discovery', d.date]), [g.brand, g.line, g.stamp]);
      t.ok('three columns: «Relatório», «Projeto» and «Feito com»', JSON.stringify(g.heads) === JSON.stringify(['Relatório', 'Projeto', 'Feito com']), g.heads);
      t.ok('«Relatório» has one link for each section that exists, with its number and name', g.report.length > 0 && JSON.stringify(g.report) === JSON.stringify(g.sections), [g.report, g.sections]);
      const project = [...(d.repository ? [['Repositório no GitHub', d.repository]] : []), ['Ver como apresentação', 'project-presentation.html']];
      t.ok(`«Projeto» has ${d.repository ? 'the repository and ' : 'no repository, only '}the presentation`, JSON.stringify(g.project) === JSON.stringify(project), g.project);
      t.ok('«Feito com» has the agent and the model that signed the report', JSON.stringify(g.made) === JSON.stringify([d.who, d.model]), g.made);
      t.ok(`the bar: the line about the icons${d.aws ? ', with the sentence of AWS,' : ', without AWS,'} and «Voltar ao topo»`, g.legal === (d.aws ? `${LEGAL} ${AWS}` : LEGAL) && g.up === 'Voltar ao topo', [g.legal, g.up]);
      await toEnd(t); await wait(100); await t.shot('wide');
      await links(t, '');
      for (const [w, h] of SIZES) {
        await open(t, 'project-landing-page.html', w, h, '?still&intro=0&auto=0');
        const s = await foot(t);
        t.ok(`${w} wide: nothing cut, out of its column or over another block, no sideways scroll`, s.there && !s.out.length && !s.clipped.length && !s.over.length && s.side <= 0, [s.out, s.clipped, s.over, s.side]);
        await toEnd(t); await wait(100); await t.shot(`${w}`);
      }
    }),
    // with its motion: the way to a section and back is travelled, and it arrives
    visit('foot-moving', 'project-landing-page.html', WIDE, '?intro=0&auto=0', (t) => links(t, 'with motion, ')),
    visit('foot-deck', 'project-presentation.html', { width: 1600, height: 900 }, '?still&intro=0', async (t) => {
      const d = await facts(t);
      const end = () => t.js(() => {
        const s = document.querySelector('.slide.on'), text = (e) => (e ? e.textContent.replace(/\s+/g, ' ').trim() : null);
        const low = document.querySelector('.deckbar').getBoundingClientRect().top, high = document.querySelector('.top').getBoundingClientRect().bottom;
        const out = [];
        const words = s ? document.createTreeWalker(s, NodeFilter.SHOW_TEXT) : null;
        while (words && words.nextNode()) {
          const range = document.createRange(); range.selectNodeContents(words.currentNode);
          if ([...range.getClientRects()].some((r) => r.width && (r.left < 40 || r.right > innerWidth - 40 || r.top < high || r.bottom > low))) out.push(text(words.currentNode));
        }
        const link = s && s.querySelector('.ft-end a');
        return {
          closing: Boolean(s) && s.classList.contains('s-end'), now: Number(document.getElementById('deck-now').textContent), all: Number(document.getElementById('deck-all').textContent.replace('/', '')),
          line: text(s && s.querySelector('.ft-end-k')), name: text(s && s.querySelector('.ft-end-name')),
          facts: s ? [...s.querySelectorAll('.ft-end-facts > div')].map((f) => [text(f.querySelector('dt')), text(f.querySelector('dd'))]) : [],
          href: link ? link.getAttribute('href') : null, lit: document.querySelectorAll('.secs a.on').length, out,
        };
      });
      await t.key('End'); await wait(300);
      let s = await end();
      t.ok('the last slide of the presentation is the closing one', s.closing && s.now === s.all, [s.closing, s.now, s.all]);
      t.ok('it has who generated the report and the name of the project', s.line === `Relatório de discovery gerado por ${COMMAND}` && s.name === d.name, [s.line, s.name]);
      const wanted = [...(d.repository ? [['Repositório', d.repository.replace(/^https?:\/\/(www\.)?/, '')]] : []), ['Discovery', d.date], ['Feito com', `${d.who}${d.model}`]];
      t.ok(`then ${d.repository ? 'the repository, ' : ''}the date and who made it`, JSON.stringify(s.facts) === JSON.stringify(wanted) && s.href === d.repository, [s.facts, s.href]);
      t.ok('all of it inside the slide, between the top bar and the bar of the slides, and no section lit on top', !s.out.length && s.lit === 0, [s.out, s.lit]);
      await t.shot('end');
      await t.key('ArrowRight'); await wait(200);
      t.ok('→ stays on it', (await end()).closing && (await end()).now === s.all);
      await t.key('ArrowLeft'); await wait(200);
      const back = await end();
      t.ok('← goes back to the last slide of the sections', !back.closing && back.now === s.all - 1, [back.closing, back.now]);
    }),
  ];
};
