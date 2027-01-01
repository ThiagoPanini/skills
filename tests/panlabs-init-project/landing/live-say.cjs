// The checks of the opening, of the hero and of the first layer («Resumo»), used by live.cjs. The block of the hero has its own
// checks, in live-hero.cjs.
// The opening: a terminal alone on the dark, where the project is asked for and made; when its talk ends the window grows past the
// screen and the hero comes. It plays by the clock, once, and a key, a click or the wheel ends it. «Resumo»: the sentence alone in
// the middle of the page, and right under it, on the right, who said it, ending where the widest line ends. Nothing stands beside it.
module.exports = ({ session, wait, dir, PHONE }) => {
  const fs = require('fs'), path = require('path');
  const data = JSON.parse(fs.readFileSync(path.join(dir, 'project-landing-page.html'), 'utf8').split('<script type="application/json" id="project">')[1].split('</script>')[0]);
  const WIDE = { width: 1440, height: 900 };
  const state = (t) => t.js(() => { const h = document.documentElement.classList, b = document.getElementById('boot'); return { booting: h.contains('booting'), in: h.contains('is-in'), boot: b ? (b.hidden ? 'hidden' : b.className) : null, over: getComputedStyle(document.documentElement).overflowY, now: (document.getElementById('deck-now') || {}).textContent }; });
  const until = async (t, test, ms = 4000) => { for (let n = 0; n < ms / 50; n++) { if (test(await state(t))) return true; await wait(50); } return false; };
  const lines = (t) => t.js(() => [...document.querySelectorAll('.boot .tl')].map((p) => p.querySelector(':scope > span').textContent.replace('|/-\\', '').trim()));
  const TALK = ['claude', `Sessão aberta com ${data.overview.ai.model}`, `/panlabs-init-project ${data.request}`, 'Skill · panlabs-init-project', 'Gerando artefatos do projeto', `Informações sobre o projeto ${data.name} geradas com sucesso`];
  const open = (name, file, size, run, query = '') => () => session(name, file, size, query, run);
  // How far, in the pixels of the page or of the slide, the author ends from where the sentence ends as it is painted: the right end
  // of its widest line. The closing quote mark stands after the last word and no box of a word holds it, so it is measured apart.
  const signed = (t, root) => t.js((at) => {
    const say = document.querySelector(`${at} .say`), p = say.querySelector('.say-text p'), words = [...p.querySelectorAll('.qw')], s = getComputedStyle(p);
    const scale = p.getBoundingClientRect().width / p.offsetWidth, pen = document.createElement('canvas').getContext('2d');
    pen.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
    const widest = Math.max(...words.map((w, i) => w.getBoundingClientRect().right + (i === words.length - 1 ? pen.measureText('\u201D').width * scale : 0)));
    return Math.round((say.querySelector('.say-id').getBoundingClientRect().right - widest) / scale * 10) / 10;
  }, root);
  return [
    // the whole opening, by the clock: the talk, the way in, the hero
    open('say-open-whole', 'project-landing-page.html', WIDE, async (t) => {
      const a = await state(t);
      t.ok('the page opens on the terminal, alone: no hero yet, and the page does not scroll', a.booting && !a.in && /\brun\b/.test(a.boot) && a.over === 'hidden', a);
      t.ok('the talk: the session, the request that calls the skill, the skill, the artifacts, the success', JSON.stringify(await lines(t)) === JSON.stringify(TALK), await lines(t));
      t.ok('the owner calls the skill himself: its command opens the line he types, in another colour', await t.js(() => { const c = document.querySelector('.boot .tl-you .tl-cmd'), row = c.closest('.tl').querySelector(':scope > span'); return c.textContent === '/panlabs-init-project' && row.firstElementChild === c && getComputedStyle(c).color !== getComputedStyle(row).color; }));
      t.ok('by the clock, in about twelve seconds, with the request typed letter by letter', await t.js((n) => { const b = document.querySelector('.boot .term-body'), s = getComputedStyle(b); const len = parseFloat(s.animationDuration); return s.animationName === 'term-talk' && len > 7 && len < 16 && b.querySelectorAll('.tl-you .tp').length >= n; }, data.request.length));
      t.ok('a screen reader does not hear the letters one by one, and can leave', await t.js(() => document.querySelector('.boot-win').getAttribute('aria-hidden') === 'true' && document.querySelector('.boot-skip').textContent.startsWith('Pular')));
      await t.fast();
      const seen = [];
      for (let n = 0; n < 300; n++) { const s = await state(t); if (seen[seen.length - 1] !== s.boot) seen.push(s.boot); if (s.in && s.boot === null) break; await wait(30); }
      const z = seen.findIndex((c) => /zoom/.test(c || ''));
      t.ok('when the talk ends the window grows past the screen, and then the hero comes', z > 0 && seen[seen.length - 1] === null && (await state(t)).in, seen);
      await t.settle();
      const h = await t.js(() => { const g = document.querySelector('.gh'), r = (q) => document.querySelector(q).getBoundingClientRect(), c = r('.copy');
        return { eyebrow: document.querySelector('.eyebrow').textContent, title: document.querySelector('.title .line').textContent, mid: Math.abs((c.left + c.right) / 2 - innerWidth / 2), over: getComputedStyle(document.documentElement).overflowY,
          href: g && g.getAttribute('href'), under: Boolean(g) && r('.gh').top >= r('.lede').bottom, centred: Boolean(g) && Math.abs((r('.gh').left + r('.gh').right) / 2 - innerWidth / 2) < 2, blank: g && g.target === '_blank' && /noopener/.test(g.rel), said: g && g.textContent, seen: g && Number(getComputedStyle(g).opacity) > .9 }; });
      t.ok('the hero: who made it over the title, and the title in the middle', h.eyebrow === 'Um projeto gerado por/panlabs-init-project' && h.title === data.name && h.mid < 2 && h.over !== 'hidden', h);
      t.ok('the way to the repository is a button under the words, in the middle, and opens in another tab', h.href === data.repository && h.under && h.centred && h.blank && h.said === 'Repositório no GitHub' && h.seen, h);
      t.ok('under the button comes how the report was made, and nothing else: no proposal is in the kit', await t.js(() => { const c = document.querySelector('.copy').children; return c.length === 5 && c[4].classList.contains('hmade') && !document.querySelector('.bench'); }));
      await t.shot('hero');
    }),
    // the three ways of leaving it early
    open('say-open-key', 'project-landing-page.html', WIDE, async (t) => {
      await t.key('Escape');
      t.ok('a key ends the opening at once', await until(t, (s) => s.in && !s.booting, 1500), await state(t));
      await wait(900);
      t.ok('and the terminal is gone', (await state(t)).boot === null);
    }),
    open('say-open-wheel', 'project-landing-page.html', WIDE, async (t) => {
      await t.b.send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: 700, y: 400, deltaX: 0, deltaY: 240 });
      t.ok('the wheel ends the opening: nothing holds the page', await until(t, (s) => s.in && !s.booting && s.over !== 'hidden', 1500), await state(t));
    }),
    open('say-open-click', 'project-landing-page.html', PHONE, async (t) => {
      const fits = await t.js(() => { const r = document.querySelector('.boot-win').getBoundingClientRect(); return { left: r.left, right: innerWidth - r.right, top: r.top, bottom: innerHeight - r.bottom, side: document.documentElement.scrollWidth - innerWidth }; });
      t.ok('phone: the terminal fits the screen', fits.left >= 8 && fits.right >= 8 && fits.top >= 8 && fits.bottom >= 8 && fits.side <= 0, fits);
      await t.shot('boot');
      await t.click('.boot-skip');
      t.ok('phone: a touch on «Pular» ends the opening', await until(t, (s) => s.in && !s.booting, 1500), await state(t));
      await t.settle();
      t.ok('phone: the way to the repository is under the words there too, and nothing runs off the screen', await t.js(() => { const g = document.querySelector('.gh'); return Boolean(g) && g.getBoundingClientRect().top >= document.querySelector('.lede').getBoundingClientRect().bottom && g.getBoundingClientRect().bottom <= innerHeight && document.documentElement.scrollWidth <= innerWidth; }));
    }),
    // the presentation: the first key only ends the opening; opened on another slide, or asked not to, there is none
    open('say-open-deck', 'project-presentation.html', { width: 1600, height: 900 }, async (t) => {
      t.ok('the presentation opens on the terminal too', (await state(t)).booting);
      await t.key('ArrowRight');
      t.ok('the first → ends the opening and stays on the cover', await until(t, (s) => s.in && !s.booting, 1500) && (await state(t)).now === '01', await state(t));
      await t.key('ArrowRight');
      t.ok('the next → goes on', (await state(t)).now === '02');
    }),
    open('say-open-none', 'project-presentation.html', { width: 1600, height: 900 }, async (t) => {
      const s = await state(t);
      t.ok('opened on another slide, the presentation has no opening', s.in && !s.booting && s.boot === 'hidden' && s.now === '03', s);
      const e = await t.js(() => { const sl = document.querySelector('.slide.on'), r = (q) => sl.querySelector(q).getBoundingClientRect(), a = r('.say-text'), w = r('.say-who'), bar = document.querySelector('.deckbar').getBoundingClientRect(), mid = (x) => (x.left + x.right) / 2;
        return { centre: Math.round(mid(a) - 800), align: getComputedStyle(sl.querySelector('.say-text')).textAlign, under: Math.round(w.top - a.bottom), room: Math.round(bar.top - w.bottom), beside: sl.querySelectorAll('.say-side, .made, .term').length, quotes: [getComputedStyle(sl.querySelector('.say-text p'), '::before').content, getComputedStyle(sl.querySelector('.say-text p'), '::after').content].join(''), lines: Math.round(a.height / parseFloat(getComputedStyle(sl.querySelector('.say-text p')).lineHeight)) }; });
      t.ok('its slide has the sentence alone in the middle, between its quote marks, and who said it right under it', Math.abs(e.centre) <= 2 && e.align === 'center' && e.under > 20 && e.under < 70 && e.room >= 0 && e.beside === 0 && e.quotes === '"“""”"' && e.lines <= 5, e);
      const off = await signed(t, '.slide.on');
      t.ok('on the slide who said it ends on the right, where the widest line ends', Math.abs(off) <= 2, off);
      await t.shot('slide');
    }, '#3'),
    // «Resumo» on the site
    open('say-alone', 'project-landing-page.html', WIDE, async (t) => {
      t.ok('asked not to play, the opening is left out', (await state(t)).boot === 'hidden' && (await state(t)).in);
      await t.js(() => { scrollBy({ top: document.querySelector('.layer-say').getBoundingClientRect().top - 84, behavior: 'instant' }); return 1; });
      await t.settle();
      const g = await t.js(() => { const q = (s) => document.querySelector(s), b = (s) => q(s).getBoundingClientRect(), all = (s) => [...document.querySelectorAll(s)], wrap = b('.layer-say .wrap'), text = b('.say-text'), who = b('.say-who'), mid = (r) => (r.left + r.right) / 2, p = q('.say-text p');
        return { centre: Math.round(mid(text) - mid(wrap)), align: getComputedStyle(q('.say-text')).textAlign, said: p.textContent, quotes: [getComputedStyle(p, '::before').content, getComputedStyle(p, '::after').content].join(''), lines: Math.round(text.height / parseFloat(getComputedStyle(p).lineHeight)),
          wide: Math.round(text.width), room: Math.round(wrap.width), beside: all('.say-side, .made, .road, .stop, .sections .term').length, alone: q('.say').children.length, under: Math.round(who.top - text.bottom), name: q('.say-name').textContent, role: q('.say-role').textContent,
          gap: Math.round(b('.layer-say .kicker').top - b('.shead').bottom), kicker: Math.round(b('.layer-say .kicker').left - wrap.left), next: Math.round(b('.layer-trio .kicker').top - who.bottom) }; });
      t.ok('the sentence stands alone in the middle of the page, its words centred, between its quote marks', Math.abs(g.centre) <= 2 && g.align === 'center' && g.said.length > 80 && g.quotes === '"“""”"' && g.lines >= 2 && g.lines <= 5 && g.wide < g.room * .8, g);
      t.ok('nothing stands beside it: how the report was made, the road and the terminal left this layer', g.beside === 0 && g.alone === 1, [g.beside, g.alone]);
      t.ok('who said it is right under the sentence', g.under >= 20 && g.under <= 34 && g.name.length > 2 && g.role.startsWith('Feito com '), [g.under, g.name, g.role]);
      let off = await signed(t, '.layer-say');
      t.ok('and on the right, ending where the widest line ends', Math.abs(off) <= 2, off);
      t.ok('the small title stays on the left, near the title of the section, and the next layer is near', g.gap >= 40 && g.gap <= 70 && g.kicker === 0 && g.next >= 50 && g.next <= 100, [g.gap, g.kicker, g.next]);
      await t.shot('alone');
      await t.b.send('Emulation.setDeviceMetricsOverride', { width: 1024, height: 768, deviceScaleFactor: 1, mobile: false });
      await wait(400);
      off = await signed(t, '.layer-say');
      t.ok('in a narrower window the lines break again and who said it follows them', Math.abs(off) <= 2, off);
    }, '?intro=0&auto=0'),
    open('say-alone-phone', 'project-landing-page.html', PHONE, async (t) => {
      await t.js(() => { scrollBy({ top: document.querySelector('.layer-say').getBoundingClientRect().top - 84, behavior: 'instant' }); return 1; });
      await t.settle();
      const g = await t.js(() => { const b = (s) => document.querySelector(s).getBoundingClientRect(), text = b('.say-text'), who = b('.say-who');
        return { left: Math.round(text.left), right: Math.round(innerWidth - text.right), side: document.documentElement.scrollWidth - innerWidth, size: parseFloat(getComputedStyle(document.querySelector('.say-text')).fontSize), under: who.top >= text.bottom, whoIn: who.left >= 0 && who.right <= innerWidth }; });
      t.ok('phone: the sentence fits the page, with who said it under it', g.left >= 16 && g.right >= 16 && g.side <= 0 && g.size >= 20 && g.under && g.whoIn, g);
      const off = await signed(t, '.layer-say');
      t.ok('phone: who said it ends on the right, where the widest line ends', Math.abs(off) <= 2, off);
      await t.shot('alone-phone');
    }, '?intro=0&auto=0'),
  ];
};
