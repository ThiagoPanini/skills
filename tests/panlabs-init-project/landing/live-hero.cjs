// The checks of the block of the hero, «Como este relatório foi feito», used by live.cjs.
// It stands under the button of the repository, in the middle, with the same words in every project: three things go into the
// skill and three come out. It has to be there, whole and with air around it, on tall, low, narrow and small screens and on the
// cover of the presentation.
module.exports = ({ session, wait, dir, PHONE }) => {
  const path = require('path');
  const WIDE = { width: 1440, height: 900 };
  const SIZES = [[1920, 1080], [1440, 900], [1536, 730], [1366, 660], [1280, 600], [1024, 768], [820, 1180], [640, 800], [390, 844], [375, 667]];
  const IN = [['O pedido', 'a definição do problema'], ['O que existe', 'códigos e documentos'], ['As respostas', 'o que só o dono sabe']];
  const OUT = [['Brief e arquitetura', 'decisões e componentes do MVP'], ['Custos e FinOps', 'quanto custa a solução'], ['Setup agêntico', 'configuração mono ou multi-repo']];
  // what the hero shows, measured on the page
  const hero = (t) => t.js(() => {
    const q = (s) => document.querySelector(s), all = (s) => [...document.querySelectorAll(s)], r = (e) => (typeof e === 'string' ? q(e) : e).getBoundingClientRect(), shown = (e) => Boolean(e) && e.getClientRects().length > 0;
    const mid = (x) => (x.left + x.right) / 2, meet = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
    const scene = r('.scene'), block = r('.hmade'), bar = r('.top'), parts = ['.eyebrow', '.title', '.lede', '.gh', '.hmade'].map(r), core = r('.hm-core');
    // the date in the corner only counts when the block is over it
    const stamp = shown(q('.meta')) ? r('.meta') : null, deck = q('.deckbar') ? r('.deckbar') : null, beside = stamp && block.left > stamp.right + 16;
    const foot = Math.min(scene.bottom - 24, stamp && !beside ? stamp.top : Infinity, deck ? deck.top : Infinity);
    const texts = all('.hmade b, .hmade code, .hmade p, .hm-h span, .hm-col span').filter(shown);
    // the words as they are painted, which a line that does not wrap may carry past its column
    const painted = (e) => { const g = document.createRange(); g.selectNodeContents(e); return [...g.getClientRects()]; };
    const side = (cls) => all(`.${cls} li`).map((li) => [li.querySelector('b').textContent, li.querySelector('span').textContent]);
    return {
      there: shown(q('.hmade')), head: q('.hm-h').textContent, centred: Math.round(mid(r('.hm-h span')) - mid(scene)), whole: Math.round(mid(block) - mid(scene)),
      ins: side('hm-a'), outs: side('hm-z'), skill: q('.hm-core code').textContent, does: q('.hm-core p').textContent,
      order: parts.every((p, i) => !i || p.top >= parts[i - 1].bottom - 26), under: Math.round(block.top - parts[3].bottom),
      top: Math.round(parts[0].top - bar.bottom), bottom: Math.round(foot - block.bottom), sides: Math.round(Math.min(block.left - scene.left, scene.right - block.right)),
      cut: texts.filter((e) => getComputedStyle(e).overflowX !== 'visible' && e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent),
      broken: all('.hm-col b, .hm-col span').filter(shown).filter((e) => painted(e).length > 1).map((e) => e.textContent),
      over: all('.hm-col b, .hm-col span').filter(shown).filter((e) => painted(e).some((x) => meet(x, core) || x.left < 0 || x.right > innerWidth)).map((e) => e.textContent),
      small: Math.min(...texts.map((e) => parseFloat(getComputedStyle(e).fontSize))), described: all('.hm-col span').filter(shown).length, side: document.documentElement.scrollWidth - innerWidth,
      lines: all('.hm-w').map((w) => [...w.querySelectorAll('g')].filter(shown).map((g) => `${g.getAttribute('class')}:${g.querySelectorAll('path').length}`).join()).join('|'),
      others: all('.bench').length,
    };
  });
  const open = async (t, file, width, height, query) => {
    await t.b.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 700 });
    await t.b.goto('file://' + path.resolve(dir, file) + query);
    for (let n = 0; n < 80; n++) { if (await t.js(() => document.documentElement.classList.contains('is-in') && document.fonts.status === 'loaded')) break; await wait(50); }
    await wait(150);
    return hero(t);
  };
  const fits = (g) => g.there && g.order && g.top >= 20 && g.bottom >= 20 && g.sides >= 14 && !g.cut.length && !g.broken.length && !g.over.length && g.small >= 10 && g.side <= 0;
  const visit = (name, file, size, query, run) => () => session(name, file, size, query, run);
  return [
    visit('hero-sizes', 'project-landing-page.html', WIDE, '?still&intro=0', async (t) => {
      let g = await hero(t);
      t.ok('the block is in the hero, titled in the middle: «Como este relatório foi feito»', g.there && g.head === 'Como este relatório foi feito' && Math.abs(g.centred) <= 1 && Math.abs(g.whole) <= 1, [g.head, g.centred, g.whole]);
      t.ok('three things go in, the skill is in the middle, three come out', JSON.stringify([g.ins, g.skill, g.does, g.outs]) === JSON.stringify([IN, '/panlabs-init-project', 'Lê, pesquisa, questiona e atua', OUT]), [g.ins, g.skill, g.does, g.outs]);
      t.ok('each side has its three lines, and they run side by side', g.lines === 'fan-h:3|fan-h:3', g.lines);
      t.ok('it stands under the button, in order, with air between them, and no proposal panel is on the page', g.order && g.under >= 24 && g.others === 0, [g.order, g.under, g.others]);
      await t.shot('made');
      for (const [w, h] of SIZES) {
        g = await open(t, 'project-landing-page.html', w, h, '?still&intro=0');
        t.ok(`${w}x${h}: the whole fits between the top bar and the foot, with air, nothing cut or broken, no tiny text, no sideways scroll`, fits(g), g);
        if (w < 640) t.ok(`${w}x${h}: the lines run from top to bottom, and only the names of the three are shown`, g.lines === 'fan-v:3|fan-v:3' && g.described === 0, [g.lines, g.described]);
        else t.ok(`${w}x${h}: under each name its description, unless the screen is too low for it`, g.described === (h < 700 ? 0 : 6), g.described);
      }
    }),
    visit('hero-cover', 'project-presentation.html', { width: 1600, height: 900 }, '?still&intro=0', async (t) => {
      const g = await hero(t);
      t.ok('the cover of the presentation has the same block, larger, above the bar', fits(g) && g.small >= 12 && g.described === 6 && Math.abs(g.centred) <= 1, g);
      await t.shot('cover');
    }),
  ];
};
