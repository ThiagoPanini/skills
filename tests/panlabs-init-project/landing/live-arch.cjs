// The checks of the «Arquitetura» section, used by live.cjs.
// 02.01: the components drawn twice, «Lógica» and «Técnica». 02.02: the delivery told twice, «Resumo» and «Detalhe». Each layer
// has its switch under its small title, on the left, with a faint line centred over it that says what to do. Around a drawing there is
// only its frame: no list of paths over it and no words under it. What is under the pointer (a block, a line, a service) is lit
// with what it talks to, and the lit lines run the way the talk goes.
// In 02.01 every line carries its number: its place in the «links» of its drawing, which is the order things happen. The checks
// of the numbers read nothing of the project but that order, and run on this project, on the example of the skill and on a
// drawing with as many lines as the data may have.
// The two slides of 02.02 have a fixed height: they are also looked at with as many entries as the data may have, every text at
// its limit, and with one, two, three and five repositories of the example of the skill.
module.exports = ({ session, wait, dir, shots, PHONE }) => {
  const fs = require('fs'), path = require('path');
  const { spawnSync } = require('child_process');
  const SKILL = path.join(__dirname, '..', '..', '..', 'skills', 'panlabs-init-project');
  const MOST_LINES = 40;                                                        // what «landing.cjs check» accepts in one drawing
  const page = fs.readFileSync(path.join(dir, 'project-landing-page.html'), 'utf8');
  const json = (id) => JSON.parse(page.split(`<script type="application/json" id="${id}">`)[1].split('</script>')[0]);
  const data = json('project'), KIT = json('diagram');
  const A = data.architecture, WIDE = { width: 1440, height: 900 };
  const blocks = (v) => { const out = []; const walk = (list) => list.forEach((it) => (it.lanes ? walk(it.lanes) : out.push(...it.blocks))); walk(v.lanes); return out; };
  const near = (v, id) => [...new Set(v.links.filter((l) => l.from === id || l.to === id).map((l) => (l.from === id ? l.to : l.from)))].sort();
  const visit = (name, file, size, query, run) => () => session(name, file, size, query, run);
  const to = (t, sel) => t.js((s) => { const e = document.querySelector(s); scrollBy({ top: e.getBoundingClientRect().top - 90, behavior: 'instant' }); return 1; }, sel);
  // what «Resumo» has to show in the target: each service once, in the order of the technical drawing, by the name of the kit
  const tc = A.components.technical, dv = A.delivery;
  const used = new Set(dv.repositories.flatMap((r) => [...(r.creates || []), ...(r.content || [])]));
  const pieces = [];
  blocks(tc).filter((b) => used.has(b.id)).forEach((b) => { const key = b.service ? `s:${b.service}` : `b:${b.id}`; let p = pieces.find((x) => x.key === key); if (!p) pieces.push(p = { key, name: b.service ? KIT.providers[tc.provider].services[b.service].name : b.name, ids: [] }); p.ids.push(b.id); });
  const gives = (r) => [...(r.creates || []), ...(r.content || [])];
  // what is drawn in the panel of one drawing: its blocks, what is lit, what is written on the lines, and what sits on what
  const drawn = (t, key) => t.js((k) => {
    const pn = document.querySelector(`.dgp-${k}`), dg = pn.querySelector('.dg, .dv'), r = (e) => e.getBoundingClientRect();
    const hit = (a, b, air = 0) => a.left < b.right - air && b.left < a.right - air && a.top < b.bottom - air && b.top < a.bottom - air;
    const blk = [...dg.querySelectorAll('.blk, .dv-card')], tags = [...dg.querySelectorAll('.dg-t')].filter((e) => getComputedStyle(e).display !== 'none'), lines = [...dg.querySelectorAll('.dg-w path:not(.hit)')];
    return {
      shown: !pn.hidden && r(pn).height > 0, blocks: blk.map((b) => b.dataset.id),
      lit: blk.filter((b) => b.classList.contains('is-lit')).map((b) => b.dataset.id), near: blk.filter((b) => b.classList.contains('is-near')).map((b) => b.dataset.id).sort(),
      dim: blk.filter((b) => Number(getComputedStyle(b).opacity) < .5).length,
      wires: lines.length, hits: dg.querySelectorAll('.dg-w path.hit').length, heads: dg.querySelectorAll('.dg-h').length,
      on: lines.filter((p) => p.classList.contains('is-on')).map((p) => `${p.dataset.a}>${p.dataset.z}`).sort(),
      runs: lines.filter((p) => p.classList.contains('is-on')).every((p) => { const s = getComputedStyle(p); return s.animationName === 'dg-flow' && s.strokeDasharray !== 'none' && s.animationDirection === (p.classList.contains('back') ? 'reverse' : 'normal'); }),
      still: lines.filter((p) => !p.classList.contains('is-on')).every((p) => getComputedStyle(p).animationName === 'none'),
      names: tags.map((e) => [...e.querySelectorAll(':scope > span')].map((s) => s.textContent).join('')),
      over: tags.filter((e) => blk.some((b) => hit(r(e), r(b), 3))).map((e) => e.textContent), stacked: tags.filter((e, i) => tags.some((o, j) => j > i && hit(r(e), r(o), 1))).map((e) => e.textContent),
      cut: [...dg.querySelectorAll('.blk')].filter((b) => [...b.children].some((c) => r(c).top < r(b).top + 1 || r(c).bottom > r(b).bottom - 1 || r(c).left < r(b).left || r(c).right > r(b).right)).map((b) => b.dataset.id),
      side: document.documentElement.scrollWidth - innerWidth,
    };
  }, key);
  const tip = (t, key) => t.js((k) => { const dg = document.querySelector(`.dgp-${k} .dg, .dgp-${k} .dv`), b = dg.querySelector('.tip'), r = b.getBoundingClientRect(), lit = dg.querySelector('.is-lit, .chip.is-same'), l = lit ? lit.getBoundingClientRect() : null;
    return { on: b.classList.contains('is-on') && Number(getComputedStyle(b).opacity) > .9, text: b.textContent, inside: r.left >= 0 && r.right <= innerWidth, covers: Boolean(l) && r.left < l.right && l.left < r.right && r.top < l.bottom && l.top < r.bottom }; }, key);
  const hover = async (t, sel, n = 0) => { const r = await t.at(sel, n); await t.move(r.x + r.w / 2, r.y + r.h / 2); await wait(450); };
  const away = async (t) => { await t.move(5, 400); await wait(350); };
  // the middle of a line, on the screen: where a pointer would touch it
  const onLine = (t, key, a, z) => t.js((k, from, end) => { const p = document.querySelector(`.dgp-${k} .dg-w path.hit[data-la="${from}"][data-lz="${end}"]`), at = p.getPointAtLength(p.getTotalLength() / 2), m = p.getScreenCTM(); return { x: m.a * at.x + m.c * at.y + m.e, y: m.b * at.x + m.d * at.y + m.f }; }, key, a, z);
  // the switch of a layer: where it is, what is over it, what it offers
  const pick = (t, holder) => t.js((h) => { const el = document.querySelector(h), r = (e) => e.getBoundingClientRect(), k = el.querySelector('.kicker'), seg = el.querySelector('.seg'), hint = el.querySelector('.pick-h'), frame = el.querySelector('.dgp:not([hidden])'), hs = hint ? getComputedStyle(hint) : null;
    return { offers: [...seg.querySelectorAll('button')].map((b) => `${b.textContent}:${b.getAttribute('aria-pressed')}`), left: Math.round(r(seg).left - r(k).left), under: r(seg).top >= r(k).bottom, over: r(seg).bottom <= r(frame).top, hint: hint ? hint.textContent : null,
      hintOver: hint ? r(hint).bottom <= r(seg).top && Math.abs((r(hint).left + r(hint).right) / 2 - (r(seg).left + r(seg).right) / 2) <= 1 : null, small: hs ? parseFloat(hs.fontSize) : null, faint: hs ? Number((hs.color.match(/[\d.]+\)$/) || ['1'])[0].replace(')', '')) : null }; }, holder);
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const switched = (p, names) => same(p.offers, names) && p.left >= 0 && p.left <= 4 && p.under && p.over && p.hint === 'Clique para alternar' && p.hintOver && p.small <= 12.5 && p.faint < .5;
  // The numbers of the lines of one drawing, as the screen has them: the line each one is on and what is read there, what each
  // one sits on (a block, the words of a name, another number), the size of its digits, whether they fit in the circle, how far
  // it is from its own words, and whether the names are as large and break as they would without the numbers.
  const numbers = (t, at) => t.js((sel) => {
    const dg = document.querySelector(`${sel} .dg`), r = (e) => e.getBoundingClientRect(), css = (e) => getComputedStyle(e);
    const words = (e) => { const g = document.createRange(); g.selectNodeContents(e); return [...g.getClientRects()].filter((x) => x.width); };
    const apart = (c, b) => Math.hypot(c.x - Math.min(Math.max(c.x, b.left), b.right), c.y - Math.min(Math.max(c.y, b.top), b.bottom)) - c.r;
    const tags = [...dg.querySelectorAll('.dg-t')], badges = tags.map((e) => e.querySelector(':scope > .dg-o'));
    const none = tags.filter((e, i) => !badges[i]).map((e) => e.textContent);
    if (!tags.length || none.length) return { none, lines: [], read: [], block: [], words: [], badge: [] };
    const circles = badges.map((b) => { const x = r(b); return { x: x.left + x.width / 2, y: x.top + x.height / 2, r: x.width / 2 }; });
    const blk = [...dg.querySelectorAll('.blk')].map(r), texts = tags.map((e) => [...e.querySelectorAll(':scope > span')]), said = texts.map((s) => s.flatMap(words));
    const sizes = () => tags.map((e, i) => `${r(e).width.toFixed(1)}x${r(e).height.toFixed(1)}:${texts[i].map((s) => words(s).length)}`).join();
    const carrying = sizes(); badges.forEach((b) => { b.style.display = 'none'; }); const bare = sizes(); badges.forEach((b) => { b.style.display = ''; });
    const n = badges.map((b) => Number(b.firstChild.textContent)), where = (hits) => n.filter((_, i) => hits(circles[i], i));
    return {
      none, lines: tags.map((e, i) => [e.dataset.a, e.dataset.z, n[i]]), read: tags.map((e) => e.textContent),
      block: where((c) => blk.some((b) => apart(c, b) < -.5)),
      words: where((c) => said.some((w) => w.some((b) => apart(c, b) < -.5))),
      badge: where((c, i) => circles.some((o, j) => j !== i && Math.hypot(c.x - o.x, c.y - o.y) < c.r + o.r - .5)),
      px: Math.min(...badges.map((b) => parseFloat(css(b).fontSize) * r(b).height / parseFloat(css(b).height))),
      fits: badges.every((b) => { const g = document.createRange(); g.selectNode(b.firstChild); return g.getBoundingClientRect().width <= r(b).width - 2; }),
      far: Math.round(Math.max(...circles.map((c, i) => (said[i].length ? Math.min(...said[i].map((w) => apart(c, w))) : 0)))),
      room: carrying === bare,
    };
  }, at);
  // every line of the data has its number, and the numbers are the order of the data, from 1
  const counted = (got, view) => !got.none.length && got.lines.length === view.links.length && new Set(got.lines.map((x) => x[2])).size === view.links.length
    && got.lines.every(([a, z, n], i) => view.links[n - 1] && view.links[n - 1].from === a && view.links[n - 1].to === z && got.read[i] === `${n}. ${view.links[n - 1].label || ''}`);
  const sitting = (got) => [...got.block, ...got.words, ...got.badge];
  const checkNumbers = async (t, at, view, what, least = 9.95) => {
    const got = await numbers(t, at);
    t.ok(`${what}: every line has its number, from 1, in the order of the data, read before its name`, counted(got, view), got.read);
    t.ok(`${what}: no number sits on a block, on the words of a name or on another number, and each stays by its own words`, !sitting(got).length && got.far <= 8, { block: got.block, words: got.words, badge: got.badge, far: got.far });
    t.ok(`${what}: the digits are large enough and fit in the circle, and the numbers take no room from the names`, got.px >= least && got.fits && got.room, { px: got.px, fits: got.fits, room: got.room });
  };
  // another project built by the same kit: the example of the skill, changed or not. It is built beside the pictures, never into
  // the build under test
  const other = (folder, page = 'project-landing-page.html') => path.resolve(shots, 'other', folder, page);
  const built = (folder, change) => {
    const out = path.resolve(shots, 'other', folder), file = path.join(out, 'data.json');
    const made = JSON.parse(fs.readFileSync(path.join(SKILL, 'assets', 'landing', 'example.json'), 'utf8'));
    if (change) change(made);
    fs.mkdirSync(out, { recursive: true });
    fs.writeFileSync(file, JSON.stringify(made));
    const r = spawnSync('node', [path.join(SKILL, 'scripts', 'landing.cjs'), 'build', file, '--out', out], { encoding: 'utf8' });
    return { data: made, status: r.status, out: r.stdout + r.stderr };
  };
  // a drawing as crowded as the data may be: the most blocks, two in each of seven lanes, and the most lines
  const crowd = (made) => {
    const ids = Array.from({ length: 14 }, (_, i) => `b${i}`), pairs = [];
    const add = (a, z) => { if (pairs.length < MOST_LINES && ids[a] && ids[z]) pairs.push({ from: ids[a], to: ids[z], label: 'chama' }); };
    for (let k = 0; k < 12; k += 2) [[0, 2], [0, 3], [1, 2], [1, 3]].forEach(([a, z]) => add(k + a, k + z));
    for (let k = 0; k < 14; k += 2) add(k, k + 1);
    for (let k = 0; k < 14; k++) add(k, k + 4);
    const lanes = () => Array.from({ length: 7 }, (_, k) => ({ title: `Raia ${k + 1}`, blocks: [0, 1].map((j) => ({ id: ids[2 * k + j], name: `Bloco ${2 * k + j + 1}`, icon: 'service', role: 'um bloco', text: 'Um bloco do desenho cheio.' })) }));
    made.architecture = { components: { logical: { lanes: lanes(), links: pairs }, technical: { lanes: lanes(), links: pairs } } };
    delete made.cost;                                                         // its items point at blocks of the drawing that was replaced
  };
  /* ---------- the delivery at both ends of what the data may have ---------- */
  // as many characters as asked, in words, so that the lines break as real ones do
  const WORDS = ['publica', 'o', 'pacote', 'com', 'a', 'versão', 'nova', 'e', 'avisa', 'quem', 'precisa', 'saber'];
  const prose = (n) => { let s = ''; for (let i = 0; s.length < n; i++) s += `${s ? ' ' : ''}${WORDS[i % WORDS.length]}`; return s.slice(0, n).replace(/ $/, 'a'); };
  // the most entries, with or without one that only organises, and every text of the delivery and every name it shows at the
  // limit of the guide: fourteen blocks, four settings in each repository, different names on the lines, one that goes round
  const atLimits = (principal) => (made) => {
    const a = made.architecture, ids = Array.from({ length: 14 }, (_, i) => `b${i}`);
    delete made.cost;                                                         // its items point at blocks of the drawing that is replaced
    const block = (k) => ({ id: ids[k], name: `${prose(25)} ${10 + k}`, icon: 'service', role: 'um bloco', text: 'Um bloco.' });
    Object.values(a.components).forEach((v) => { delete v.provider; v.lanes = Array.from({ length: 7 }, (_, k) => ({ title: `Raia ${k + 1}`, blocks: [block(2 * k), block(2 * k + 1)] })); v.links = [{ from: 'b0', to: 'b2', label: 'chama' }]; });
    const repo = (id, i, kind) => ({ id, name: `inscricoes-do-evento-anual-${i}`.slice(0, 28), kind, stack: 'React e Python 3', icon: 'python', visibility: 'private', text: prose(150), settings: ['Aprovação', 'No merge a', 'Na conta a', 'Versões aa'].map((name) => ({ name, text: prose(64) })) });
    const kids = ['r1', 'r2', 'r3', 'r4', 'r5'].slice(0, principal ? 4 : 5).map((id, i) => ({ ...repo(id, i + 1, i ? 'app' : 'infra'), ...(i ? { content: ids.filter((_, k) => k % 4 === (i - 1) % 4) } : { creates: ids }) }));
    const links = [...(principal ? kids.map((r, i) => ({ from: 'r0', to: r.id, label: i % 2 ? prose(24) : 'ponteiro' })) : []),
      { from: 'r1', to: 'r2', label: 'nomes dos recursos todos' }, { from: 'r2', to: 'r3', label: 'pacote com a versão nova' }, { from: 'r1', to: 'r4', label: 'endereços e permissões' },
      ...kids.map((r, i) => ({ from: r.id, to: 'target', label: i ? 'publica a imagem nova já' : 'cria e publica tudo lá' }))];
    a.delivery = { target: { name: prose(28), text: prose(48) }, repositories: [...(principal ? [repo('r0', 0, 'principal')] : []), ...kids], links };
  };
  // fewer repositories, taken from the example of the skill
  const alone = (made) => { const dv = made.architecture.delivery; dv.repositories = [{ ...dv.repositories[2], kind: 'app', creates: ['cdn', 'table', 'sender'] }]; dv.links = [{ from: 'app', to: 'target', label: 'publica' }]; };
  const pair = (made) => { const dv = made.architecture.delivery; dv.repositories.pop(); dv.repositories[1].content = ['bucket', 'signup']; dv.links = dv.links.filter((l) => l.from !== 'app' && l.to !== 'app'); };
  const five = (made) => { const dv = made.architecture.delivery; ['jobs', 'mail'].forEach((id) => { dv.repositories.push({ ...dv.repositories[2], id, name: `inscricoes-${id}` }); dv.links.push({ from: 'docs', to: id, label: 'ponteiro' }, { from: id, to: 'target', label: 'publica' }); }); };
  // one of the two slides of the delivery, as the screen has it (it has its size also when it is not the one that is shown): what
  // is lowest in it and where the bar begins, what is cut or leaves what holds it, the names of the lines that sit on a card or
  // on each other, the smallest words, and how much of the width of its frame the drawing spans
  const onSlide = (t, key) => t.js((k) => {
    const slide = document.querySelector(`.slide.s-${k}`), dv = slide.querySelector('.dv'), r = (e) => e.getBoundingClientRect(), shown = (e) => e.getClientRects().length > 0;
    const hit = (a, b) => a.left < b.right - 2 && b.left < a.right - 2 && a.top < b.bottom - 2 && b.top < a.bottom - 2;
    const all = [...dv.querySelectorAll('*')].filter((e) => shown(e) && !e.closest('.tip, svg, .sr')), tags = all.filter((e) => e.matches('.dg-t'));
    const parts = all.filter((e) => e.matches('.dv-card, .dv-frame, .dv-box')).map(r), zoom = Number(dv.style.zoom || 1);
    const held = all.filter((e) => e.matches('.chip, .svc, .dv-s, .dv-x, .dv-h')).filter((e) => { const a = r(e), b = r(e.closest('.dv-row, .dv-box, .dv-card')); return a.left < b.left - 1 || a.right > b.right + 1 || a.top < b.top - 1 || a.bottom > b.bottom + 1; });
    const short = all.filter((e) => e.matches('h4, dt, dd, .dv-x, .dv-id p, .chip span, .svc > span:last-child') && e.clientWidth && e.scrollWidth > e.clientWidth + 1);
    return {
      under: Math.round(r(document.querySelector('.deckbar')).top - Math.max(r(slide.querySelector('.dgp')).bottom, ...all.map((e) => r(e).bottom))),
      cards: all.filter((e) => e.matches('.dv-card')).length, chips: all.filter((e) => e.matches('.chip')).length, tiles: all.filter((e) => e.matches('.svc')).length,
      cut: [...held, ...short].map((e) => e.textContent.trim().slice(0, 30)),
      over: tags.filter((e) => all.some((c) => c.matches('.dv-card, .dv-box, .dv-row, .dv-o') && hit(r(e), r(c)))).map((e) => e.textContent),
      stacked: tags.filter((e, i) => tags.some((o, j) => j > i && hit(r(e), r(o)))).map((e) => e.textContent),
      px: Math.min(...all.filter((e) => [...e.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim())).map((e) => parseFloat(getComputedStyle(e).fontSize) * zoom)),
      span: (Math.max(...parts.map((x) => x.right)) - Math.min(...parts.map((x) => x.left))) / r(slide.querySelector('.dgp')).width,
      text: all.filter((e) => e.matches('.dv-x')).map((e) => e.textContent), card: Math.round(Math.max(...all.filter((e) => e.matches('.dv-card')).map((e) => r(e).width))),
    };
  }, key);
  // both slides of one build: everything of the data is there, above the bar, whole, and the drawing spans its frame
  const fitted = async (t, made, what, SPAN = .85) => {
    const d = made.data.architecture.delivery, pieces = d.repositories.reduce((n, r) => n + (r.creates || []).length + (r.content || []).length, 0), out = {};
    await open(t, other(made.folder, 'project-presentation.html'), 1600, '?intro=0#8');
    for (const [key, way] of [['brief', 'Resumo'], ['delivery', 'Detalhe']]) {
      if (key === 'delivery') await t.key('ArrowRight');
      await wait(900);
      const s = out[key] = await onSlide(t, key);
      t.ok(`${what}, «${way}»: every repository and what it puts in the target, above the bar (${s.under}px to spare)`, s.under >= 0 && s.cards === d.repositories.length && (key === 'brief' ? s.tiles > 0 : s.chips === pieces), s);
      t.ok(`${what}, «${way}»: nothing cut or out of what holds it, no name of a line on a card or on another, no word under 11px`, !s.cut.length && !s.over.length && !s.stacked.length && s.px >= 10.99, { cut: s.cut, over: s.over, stacked: s.stacked, px: s.px });
      t.ok(`${what}, «${way}»: the drawing spans ${Math.round(s.span * 100)}% of the width of its frame (at least ${SPAN * 100}%)`, s.span >= SPAN, s.span);
      await t.shot(`${made.folder}-${key}`);
    }
    return out;
  };

  // the same browser goes on to another page or another width
  const open = async (t, file, width, query = '?intro=0&auto=0') => {
    await t.b.send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: false });
    await t.b.goto('file://' + path.resolve(dir, file) + query);
    for (let n = 0; n < 80; n++) { if (await t.js(() => document.documentElement.classList.contains('is-in') && document.fonts.status === 'loaded')) break; await wait(50); }
  };
  // both drawings of one build at one width of the site
  const widely = async (t, file, of, width, what = '') => {
    await open(t, file, width, `?intro=0&auto=0&w=${width}`);
    await to(t, '.arch-comp'); await wait(900);
    for (const key of ['logical', 'technical']) {
      if (key === 'technical') { await t.click('.arch-comp .seg button[data-pick=technical]'); await wait(700); }
      await checkNumbers(t, `.dgp-${key}`, of.components[key], `${what}${width} wide, ${key}`);
    }
  };
  // the two slides of the diagram of one build, one → from the title of the section
  const slid = async (t, file, of, what, more) => {
    await open(t, file, 1600, '?intro=0#5');
    for (const key of ['logical', 'technical']) {
      await t.key('ArrowRight'); await wait(900);
      if (more) await more(key);
      await checkNumbers(t, '.slide.on', of.components[key], `${what}, slide of «${key}»`, 11.95);
      await t.shot(`${what.replace(/\W+/g, '-')}-${key}`);
    }
  };
  // which numbers are lit, and how many names are dimmed with theirs
  const lit = (t, key) => t.js((k) => {
    const paper = getComputedStyle(document.querySelector('.arch .seg button[aria-pressed=true]')).backgroundColor, tags = [...document.querySelectorAll(`.dgp-${k} .dg-t`)];
    return { lit: tags.filter((e) => getComputedStyle(e.querySelector('.dg-o')).backgroundColor === paper).map((e) => `${e.dataset.a}>${e.dataset.z}`).sort(), dim: tags.filter((e) => Number(getComputedStyle(e).opacity) < .5).length };
  }, key);

  const late = (v) => Object.assign(v, { late: true });                         // see live.cjs
  return [
    visit('arch-site', 'project-landing-page.html', WIDE, '?intro=0&auto=0', async (t) => {
      const lg = A.components.logical;
      const h = await t.js(() => { const s = document.getElementById('arquitetura'), nav = document.querySelector('.secs a[data-sec=arquitetura]'), v = document.getElementById('visao-geral'), q = (x) => s.querySelector(x);
        return { name: q('.shead-t').textContent, sub: q('.shead-s').textContent, parts: [...s.querySelectorAll('.kicker b')].map((e) => e.textContent), numbers: [...s.querySelectorAll('.kicker i')].map((e) => e.textContent), nav: Boolean(nav),
          gap: Math.round(q('.shead').getBoundingClientRect().top - v.querySelector('.layer-trio').getBoundingClientRect().bottom), gone: s.querySelectorAll('.dgp-bar, .dgp-tab, .dgp-ctl, .dgp-b, .dgp-foot, .lst-p, .dg-n').length,
          frames: [...s.querySelectorAll('.dgp:not([hidden])')].map((pn) => [...pn.children].filter((c) => c.getClientRects().length).map((c) => c.className.split(' ')[0]).join()) }; });
      t.ok('the section: its title, the line under it, and the two layers', h.name === 'Arquitetura' && h.sub === 'Visões arquiteturais de peças e integrações.' && same(h.parts, ['Diagrama de componentes', 'Repositórios e estratégia de delivery']) && same(h.numbers, ['02.01', '02.02']) && h.nav, h);
      t.ok('it starts near the end of the section before it', h.gap >= 90 && h.gap <= 190, h.gap);
      t.ok('around a drawing there is only its frame: no list of paths, no keys, no words under it', h.gone === 0 && same(h.frames, ['dg', 'dv']), [h.gone, h.frames]);
      let p = await pick(t, '.arch-comp');
      t.ok('components: the switch is under the small title, on the left, over the drawing, with a faint line centred over it that says what to do; it starts on the logical one', switched(p, ['Lógica:true', 'Técnica:false']), p);
      p = await pick(t, '.arch-dv');
      t.ok('delivery: the same switch, in the same place; it starts on «Resumo»', switched(p, ['Resumo:true', 'Detalhe:false']), p);

      /* the logical drawing */
      await to(t, '.arch-comp'); await wait(2300);
      let d = await drawn(t, 'logical');
      t.ok('logical: every block of the data, and none shows a service', d.shown && same(d.blocks.slice().sort(), blocks(lg).map((b) => b.id).sort()) && await t.js(() => document.querySelectorAll('.dgp-logical .is-svc').length === 0), d.blocks);
      t.ok('logical: one line with its arrow head for each link, and each says what it is for', d.wires === lg.links.length && d.hits === lg.links.length && d.heads === lg.links.length && same(d.names.slice().sort(), lg.links.map((l) => l.label).sort()), [d.wires, d.heads, d.names]);
      t.ok('logical: no name sits on a block or on another name, no block cuts its words, nothing is lit and no line runs', !d.over.length && !d.stacked.length && !d.cut.length && !d.lit.length && d.dim === 0 && !d.on.length && d.still && d.side <= 0, [d.over, d.stacked, d.cut]);
      await checkNumbers(t, '.dgp-logical', lg, '1440 wide, logical');
      let nb = await lit(t, 'logical');
      t.ok('logical: with nothing under the pointer no number is lit or dimmed', !nb.lit.length && nb.dim === 0, nb);
      await hover(t, '.dgp-logical .blk[data-id=edge]');
      d = await drawn(t, 'logical');
      t.ok('logical: pointing at a block lights it with what it talks to, and the others step back', same(d.lit, ['edge']) && same(d.near, near(lg, 'edge')) && d.dim === d.blocks.length - 1 - d.near.length && d.on.length === d.near.length, d);
      nb = await lit(t, 'logical');
      t.ok('logical: the numbers of the lines of that block light with them, and the others dim with their names', same(nb.lit, d.on) && nb.dim === lg.links.length - d.on.length, nb);
      t.ok('logical: the lit lines run the way the talk goes, from who starts it to who answers, and the others stand still', d.runs && d.still, [d.on, d.runs, d.still]);
      let b = await tip(t, 'logical');
      t.ok('logical: a small box says what the block is, beside it', b.on && b.text.includes('Entrega e cache') && b.text.includes(blocks(lg).find((x) => x.id === 'edge').text) && b.inside && !b.covers, b);
      await t.shot('logical-hover');
      await away(t);
      d = await drawn(t, 'logical');
      t.ok('logical: the pointer leaves and nothing stays lit', !d.lit.length && !d.on.length && !(await tip(t, 'logical')).on, d.lit);
      await t.click('.dgp-logical .blk[data-id=store]'); await away(t);
      d = await drawn(t, 'logical');
      t.ok('logical: a click holds a block lit after the pointer leaves, with its box', same(d.lit, ['store']) && (await tip(t, 'logical')).on, d.lit);
      await t.click('.dgp-logical .blk[data-id=store]'); await away(t);
      t.ok('logical: and another click lets it go', !(await drawn(t, 'logical')).lit.length);

      /* a line under the pointer */
      const one = lg.links.find((l) => l.from === 'edge' && l.to === 'activityApi');
      { const at = await onLine(t, 'logical', one.from, one.to); await t.move(at.x, at.y); await wait(450); }
      d = await drawn(t, 'logical');
      t.ok('logical: pointing at a line lights that line alone, running, with its two ends', same(d.on, ['edge>activityApi']) && d.runs && same(d.near, ['activityApi', 'edge']) && !d.lit.length && d.dim === d.blocks.length - 2 && !(await tip(t, 'logical')).on, d);
      t.ok('logical: and its number alone is lit', same((await lit(t, 'logical')).lit, ['edge>activityApi']));
      await t.shot('logical-line');
      await away(t);
      await hover(t, '.dgp-logical .dg-t[data-a=collector][data-z=github]');
      d = await drawn(t, 'logical');
      t.ok('logical: pointing at the name of a line does the same', same(d.on, ['collector>github']) && same(d.near, ['collector', 'github']), d.on);
      await away(t);

      /* the technical drawing */
      await t.click('.arch-comp .seg button', 1); await wait(500);
      d = await drawn(t, 'technical');
      t.ok('the switch shows the technical drawing in the place of the logical one', d.shown && !(await drawn(t, 'logical')).shown && await t.js(() => document.querySelector('.arch-comp .seg button[data-pick=technical]').getAttribute('aria-pressed') === 'true'));
      t.ok('technical: every block and every line of the data', same(d.blocks.slice().sort(), blocks(tc).map((x) => x.id).sort()) && d.wires === tc.links.length && d.heads === tc.links.length && same(d.names.slice().sort(), tc.links.map((l) => l.label).sort()), [d.blocks.length, d.wires]);
      t.ok('technical: no name sits on a block or on another name, and no block cuts its words', !d.over.length && !d.stacked.length && !d.cut.length && d.side <= 0, [d.over, d.stacked, d.cut]);
      await checkNumbers(t, '.dgp-technical', tc, '1440 wide, technical');
      const f = await t.js(() => { const dg = document.querySelector('.dgp-technical .dg'), r = (e) => e.getBoundingClientRect(), fr = [...dg.querySelectorAll('.dg-f')], inside = (a, b) => a.left >= b.left && a.right <= b.right && a.top >= b.top && a.bottom <= b.bottom;
        const svc = [...dg.querySelectorAll('.blk')].filter((x) => x.querySelector('.is-svc'));
        return { frames: fr.map((e) => e.textContent), signs: fr.filter((e) => e.querySelector('p svg.pv rect[fill]')).length, nested: inside(r(fr[1]), r(fr[0])), s3: inside(r(dg.querySelector('[data-id=files]')), r(fr[1])), cdn: inside(r(dg.querySelector('[data-id=cdn]')), r(fr[0])) && !inside(r(dg.querySelector('[data-id=cdn]')), r(fr[1])), out: !inside(r(dg.querySelector('[data-id=visitor]')), r(fr[0])),
          services: svc.length, named: svc.map((x) => `${x.querySelector('.blk-n').textContent} · ${x.querySelector('.blk-s').textContent}`).slice(0, 3),
          whole: svc.every((x) => { const v = x.querySelector('.is-svc svg.pv'), box = r(x.querySelector('.is-svc')); return v && v.querySelector('rect[fill]') && v.querySelectorAll('g path[d]').length > 0 && Math.abs(r(v).width - box.width) < 1; }), tones: [...new Set(svc.map((x) => x.querySelector('.is-svc svg.pv rect').getAttribute('fill')))].length }; });
      t.ok('technical: the frames of the place, one inside the other, each with its sign, with the right blocks inside and outside them', same(f.frames, ['AWS Cloud', 'Região sa-east-1']) && f.signs === 2 && f.nested && f.s3 && f.cdn && f.out, f);
      t.ok('technical: a service shows its official icon, whole, in the colour of its family, its name first and the resource under it', f.services === blocks(tc).filter((x) => x.service).length && f.named[0] === 'Route 53 · zona thiagopanini.dev' && f.whole && f.tones >= 4, f);
      await hover(t, '.dgp-technical .blk[data-id=collector]');
      d = await drawn(t, 'technical'); b = await tip(t, 'technical');
      t.ok('technical: pointing lights the block with what it talks to, its lines run, and the box says who delivers it', same(d.lit, ['collector']) && same(d.near, near(tc, 'collector')) && d.runs && b.on && b.text.includes('Criado por portfolio-infra') && b.text.includes('Conteúdo de portfolio-api') && !b.covers, [d.near, b.text]);
      await t.shot('technical-hover');
      await away(t);
      await t.js(() => { document.querySelector('.dgp-technical .blk[data-id=cdn]').focus(); return 1; }); await wait(300);
      t.ok('technical: the keyboard does the same as the pointer', same((await drawn(t, 'technical')).lit, ['cdn']) && (await tip(t, 'technical')).on);
      await t.js(() => { document.activeElement.blur(); return 1; });

      /* the delivery, in short */
      const kids = dv.repositories.filter((r) => r.creates || r.content || r.kind !== 'principal'), sides = dv.repositories.filter((r) => !kids.includes(r));
      await to(t, '.arch-dv'); await wait(1200);
      const s = await t.js(() => { const pn = document.querySelector('.dgp-brief'), bd = pn.querySelector('.dv'), r = (e) => e.getBoundingClientRect(), cards = [...bd.querySelectorAll('.dv-card[data-col=mid]')], box = r(bd.querySelector('.dv-box')), tiles = [...bd.querySelectorAll('.svc')];
        const shown = (e) => e.getClientRects().length > 0, inside = (a) => a.left >= box.left && a.right <= box.right && a.top >= box.top && a.bottom <= box.bottom;
        return { shown: !pn.hidden && document.querySelector('.dgp-delivery').hidden, order: cards.map((c) => `${c.querySelector('.dv-o').textContent} ${c.querySelector('h4').textContent}`), down: cards.every((c, i) => !i || r(c).top > r(cards[i - 1]).bottom), side: [...bd.querySelectorAll('.dv-side h4')].map((e) => e.textContent),
          closed: [...bd.querySelectorAll('.dv-card')].every((c) => [...c.querySelectorAll('.dv-id p, .dv-x, .dv-s, .dv-in')].filter(shown).length === 0 && r(c).height < 90), oneLine: [...bd.querySelectorAll('.dv-card h4')].every((e) => r(e).height < 26),
          target: bd.querySelector('.dv-c3').textContent, sign: Boolean(bd.querySelector('.dv-c3 svg.pv')), tiles: tiles.map((e) => e.textContent), ids: tiles.map((e) => e.dataset.ids), inBox: tiles.every((e) => inside(r(e))), icons: tiles.every((e) => e.querySelector('.blk-i svg')), right: box.left > Math.max(...cards.map((c) => r(c).right)),
          uncut: tiles.every((e) => { const n = e.lastElementChild; return n.scrollWidth <= n.clientWidth + 1; }), wires: bd.querySelectorAll('.dg-w path:not(.hit)').length, heads: bd.querySelectorAll('.dg-h').length, names: [...bd.querySelectorAll('.dg-t')].map((e) => e.textContent).sort(),
          arrive: [...bd.querySelectorAll('.dg-h[data-z=target]')].every((e) => Math.abs(r(e).left + r(e).width / 2 - box.left) < 6 && r(e).top > box.top && r(e).bottom < box.bottom),
          over: [...bd.querySelectorAll('.dg-t')].filter((e) => [...bd.querySelectorAll('.dv-card, .dv-box')].some((c) => { const a = r(e), q = r(c); return a.left < q.right - 3 && q.left < a.right - 3 && a.top < q.bottom - 3 && q.top < a.bottom - 3; })).map((e) => e.textContent) }; });
      t.ok('«Resumo»: it is the one that opens; the repositories in the order of the data, numbered, one under the other; who only organises stands on the left', s.shown && same(s.order, kids.map((r, i) => `${i + 1} ${r.name}`)) && s.down && same(s.side, sides.map((r) => r.name)), s);
      t.ok('«Resumo»: every card is closed, with only the name of its repository, on one line', s.closed && s.oneLine, [s.closed, s.oneLine]);
      t.ok('«Resumo»: the target is one box on the right, with the sign of the place, and in it each service once, with its icon and its name', s.right && s.sign && s.target.includes(dv.target.name) && same(s.tiles, pieces.map((x) => x.name)) && same(s.ids, pieces.map((x) => x.ids.join(' '))) && new Set(s.tiles).size === s.tiles.length && s.inBox && s.icons && s.uncut, [s.tiles, pieces.map((x) => x.name)]);
      t.ok('«Resumo»: one line for each link, each with its name; the ones that deliver arrive at the box; no name on a card', s.wires === dv.links.length && s.heads === dv.links.length && same(s.names, [...new Set(dv.links.map((l) => `${l.from}|${l.label}`))].map((x) => x.split('|')[1]).sort()) && s.arrive && !s.over.length, s);
      const litTiles = () => t.js(() => { const all = [...document.querySelectorAll('.dgp-brief .svc')]; return { lit: all.filter((e) => e.classList.contains('is-lit')).map((e) => e.textContent), near: all.filter((e) => e.classList.contains('is-near')).map((e) => e.textContent), dim: all.filter((e) => Number(getComputedStyle(e).opacity) < .5).map((e) => e.textContent), box: document.querySelector('.dgp-brief .dv-box').classList.contains('is-near') }; });
      const web = dv.repositories.find((r) => r.id === 'web'), infra = dv.repositories.find((r) => r.id === 'infra');
      await hover(t, '.dgp-brief .dv-card[data-id=web]');
      d = await drawn(t, 'brief'); let ti = await litTiles(); b = await tip(t, 'brief');
      const of = (r) => pieces.filter((x) => x.ids.some((id) => gives(r).includes(id))).map((x) => x.name);
      t.ok('«Resumo»: pointing at a repository lights it with the ones it talks to and the box it delivers to; its lines run', same(d.lit, ['web']) && same(d.near, ['infra', 'portfolio']) && ti.box && d.runs && same(d.on, dv.links.filter((l) => l.from === 'web' || l.to === 'web').map((l) => `${l.from}>${l.to}`).sort()), [d, ti.box]);
      t.ok('«Resumo»: and in the box only the services it puts there stay lit', same(ti.near, of(web)) && ti.dim.length === pieces.length - of(web).length, ti);
      t.ok('«Resumo»: the small box says what «Detalhe» shows of it: what it is, what it holds, what it runs', b.on && b.text.includes(web.name) && b.text.includes(web.text) && web.settings.every((x) => b.text.includes(x.text)) && b.inside && !b.covers, b.text);
      await t.shot('brief-repo');
      await hover(t, '.dgp-brief .dv-card[data-id=infra]');
      ti = await litTiles();
      t.ok('«Resumo»: a repository that creates everything keeps every service lit', same(ti.near, of(infra)) && ti.dim.length === pieces.length - of(infra).length, ti);
      const twin = pieces.findIndex((x) => x.ids.length > 1);
      await hover(t, '.dgp-brief .svc', twin);
      d = await drawn(t, 'brief'); ti = await litTiles(); b = await tip(t, 'brief');
      const owners = dv.repositories.filter((r) => gives(r).some((id) => pieces[twin].ids.includes(id))).map((r) => r.id).sort();
      t.ok('«Resumo»: pointing at a service lights it, the repositories that put it there and the lines by which it gets there', same(ti.lit, [pieces[twin].name]) && ti.dim.length === pieces.length - 1 && same(d.near, owners) && d.on.length > 0 && d.on.every((l) => owners.includes(l.split('>')[0])) && d.runs, [ti, d.near, d.on]);
      t.ok('«Resumo»: its box names every resource of that service, and who creates and who fills them', b.on && b.text.includes(`Serviço da ${KIT.providers[tc.provider].name}`) && pieces[twin].ids.every((id) => b.text.includes(blocks(tc).find((x) => x.id === id).name)) && b.text.includes('Criado por portfolio-infra') && b.text.includes('Conteúdo de portfolio-api'), b.text);
      await t.shot('brief-service');
      await away(t);
      { const at = await onLine(t, 'brief', 'api', 'infra'); await t.move(at.x, at.y); await wait(450); }
      d = await drawn(t, 'brief');
      t.ok('«Resumo»: a line under the pointer is lit alone, with its two repositories', same(d.on, ['api>infra']) && same(d.near, ['api', 'infra']) && d.runs, d);
      await away(t);

      /* the delivery, in full */
      await t.click('.arch-dv .seg button', 1); await wait(700);
      const g = await t.js(() => { const pn = document.querySelector('.dgp-delivery'), bd = pn.querySelector('.dv'), r = (e) => e.getBoundingClientRect(), cards = [...bd.querySelectorAll('.dv-card[data-col=mid]')], rows = [...bd.querySelectorAll('.dv-row')], frame = r(bd.querySelector('.dv-frame'));
        return { shown: !pn.hidden && document.querySelector('.dgp-brief').hidden, order: cards.map((c) => `${c.querySelector('.dv-o').textContent} ${c.querySelector('h4').textContent}`), down: cards.every((c, i) => !i || r(c).top > r(cards[i - 1]).bottom), side: [...bd.querySelectorAll('.dv-side h4')].map((e) => e.textContent),
          beside: cards.every((c, i) => Math.abs((r(c).top + r(c).bottom) / 2 - (r(rows[i]).top + r(rows[i]).bottom) / 2) < 2 && r(rows[i]).left > r(c).right), inFrame: rows.every((x) => r(x).left >= frame.left && r(x).right <= frame.right + 1 && r(x).top >= frame.top - 1 && r(x).bottom <= frame.bottom + 1),
          chips: rows.map((x) => x.querySelectorAll('.chip').length), settings: cards.map((c) => c.querySelectorAll('.dv-s div').length), texts: cards.every((c) => c.querySelector('.dv-x').textContent.length > 10 && c.querySelector('.dv-id p').textContent.length > 2), target: bd.querySelector('.dv-c3').textContent,
          wires: bd.querySelectorAll('.dg-w path:not(.hit)').length, heads: bd.querySelectorAll('.dg-h').length, names: [...bd.querySelectorAll('.dg-t')].map((e) => e.textContent).sort(),
          over: [...bd.querySelectorAll('.dg-t')].filter((e) => [...bd.querySelectorAll('.dv-card')].some((c) => { const a = r(e), q = r(c); return a.left < q.right - 3 && q.left < a.right - 3 && a.top < q.bottom - 3 && q.top < a.bottom - 3; })).map((e) => e.textContent) }; });
      t.ok('«Detalhe»: the switch puts it in the place of «Resumo»: every repository open, numbered, in the order of the data', g.shown && same(g.order, kids.map((r, i) => `${i + 1} ${r.name}`)) && g.down && same(g.side, sides.map((r) => r.name)) && g.texts, g);
      t.ok('«Detalhe»: beside each repository, inside the frame of the target, the pieces it creates and the ones it fills', g.beside && g.inFrame && same(g.chips, kids.map((r) => gives(r).length)) && g.target.includes(dv.target.name), g);
      t.ok('«Detalhe»: each repository shows its settings', same(g.settings, kids.map((r) => r.settings.length)), g.settings);
      t.ok('«Detalhe»: one line for each link; a name that repeats from the same block is said once; no name on a card', g.wires === dv.links.length && g.heads === dv.links.length && same(g.names, [...new Set(dv.links.map((l) => `${l.from}|${l.label}`))].map((x) => x.split('|')[1]).sort()) && !g.over.length, g);
      await hover(t, '.dgp-delivery .dv-card[data-id=api] .dv-h');
      d = await drawn(t, 'delivery');
      t.ok('«Detalhe»: pointing at a repository lights it with the ones it gives to and gets from, its lines run, and no box comes: it already says all', same(d.lit, ['api']) && same(d.near, ['infra', 'portfolio']) && d.dim > 0 && d.runs && !(await tip(t, 'delivery')).on, d);
      await t.shot('detail-hover');
      await hover(t, '.dgp-delivery .dv-row[data-id="target@api"] .chip');
      const c = await t.js(() => ({ same: [...document.querySelectorAll('.dgp-delivery .chip.is-same')].map((e) => e.closest('.dv-row').dataset.id).sort(), ref: document.querySelector('.dgp-delivery .chip.is-same').dataset.ref }));
      b = await tip(t, 'delivery');
      t.ok('«Detalhe»: a piece is lit wherever it is named, and the box says what it is in the technical drawing', same(c.same, ['target@api', 'target@infra']) && b.on && b.text.includes(blocks(tc).find((x) => x.id === c.ref).text), [c, b.text]);
      await away(t);
      await t.click('.arch-dv .seg button', 0); await wait(600);
      t.ok('and the switch brings «Resumo» back, with its lines', await t.js((n) => !document.querySelector('.dgp-brief').hidden && document.querySelector('.dgp-delivery').hidden && document.querySelectorAll('.dgp-brief .dg-w path:not(.hit)').length === n, dv.links.length));
    }),

    // a narrower window: the drawing is drawn smaller, whole, and its box still lands beside the block; the address chooses what opens
    visit('arch-1080', 'project-landing-page.html', { width: 1080, height: 800 }, '?intro=0&auto=0&view=technical&delivery=detail', async (t) => {
      await to(t, '.arch-comp'); await wait(2300);
      const d = await drawn(t, 'technical');
      const z = await t.js(() => { const dg = document.querySelector('.dgp-technical .dg'), a = dg.getBoundingClientRect(), p = dg.parentNode.getBoundingClientRect(); return { zoom: Number(dg.style.zoom), fits: a.left >= p.left - 1 && a.right <= p.right + 1 }; });
      t.ok('narrow window: the technical drawing is drawn smaller and fits its frame, with no word cut', d.shown && z.zoom < 1 && z.zoom >= .76 && z.fits && !d.cut.length && d.side <= 0, [z, d.cut]);
      await hover(t, '.dgp-technical .blk[data-id=table]');
      const b = await tip(t, 'technical');
      t.ok('narrow window: the box still lands beside the block it speaks of', b.on && b.inside && !b.covers, b);
      await t.shot('technical');
      await away(t);
      t.ok('the address opens the delivery on «Detalhe»', await t.js(() => !document.querySelector('.dgp-delivery').hidden && document.querySelector('.dgp-brief').hidden && document.querySelector('.arch-dv .seg button[data-pick=delivery]').getAttribute('aria-pressed') === 'true'));
      await to(t, '.arch-dv'); await wait(200); await t.click('.arch-dv .seg button', 0); await wait(900);
      const s = await t.js(() => { const bd = document.querySelector('.dgp-brief .dv'), r = (e) => e.getBoundingClientRect(), box = r(bd.querySelector('.dv-box')), fr = r(bd);
        return { oneLine: [...bd.querySelectorAll('.dv-card h4')].every((e) => r(e).height < 26), inside: [...bd.querySelectorAll('.svc')].every((e) => r(e).left >= box.left && r(e).right <= box.right && r(e).bottom <= box.bottom), fits: box.right <= fr.right && [...bd.querySelectorAll('.dv-card')].every((c) => r(c).left >= fr.left), wires: bd.querySelectorAll('.dg-w path:not(.hit)').length, side: document.documentElement.scrollWidth - innerWidth }; });
      t.ok('narrow window: «Resumo» keeps every name on one line and every service inside the box', s.oneLine && s.inside && s.fits && s.wires === dv.links.length && s.side <= 0, s);
      await t.shot('brief');
    }),

    // a phone: the drawings become lists
    visit('arch-phone', 'project-landing-page.html', PHONE, '?intro=0&auto=0', async (t) => {
      const lg = A.components.logical;
      await to(t, '#arquitetura'); await wait(300);
      const m = await t.js(() => { const s = document.getElementById('arquitetura'), shown = (e) => e && e.getClientRects().length > 0, pn = s.querySelector('.dgp-logical'), bf = s.querySelector('.dgp-brief');
        return { drawing: shown(pn.querySelector('.dg')), rows: [...pn.querySelectorAll('.lst .lst-b .row-n')].filter(shown).map((e) => e.textContent), segs: [...s.querySelectorAll('.seg')].filter(shown).length, hints: [...s.querySelectorAll('.pick-h')].filter(shown).map((e) => e.textContent),
          side: document.documentElement.scrollWidth - innerWidth, lines: shown(bf.querySelector('.dg-w')), cards: [...bf.querySelectorAll('.dv-card h4')].filter(shown).map((e) => e.textContent), gets: [...bf.querySelectorAll('.dv-in li')].filter(shown).length,
          tiles: [...bf.querySelectorAll('.svc')].filter(shown).length, under: bf.querySelector('.dv-box').getBoundingClientRect().top >= [...bf.querySelectorAll('.dv-card')].pop().getBoundingClientRect().bottom, wide: [...bf.querySelectorAll('.svc')].every((e) => e.getBoundingClientRect().right <= innerWidth) }; });
      t.ok('phone: the drawing gives way to a list with every block; the switches stay, each with its line', !m.drawing && m.rows.length === blocks(lg).length && m.segs === 2 && same(m.hints, ['Clique para alternar', 'Clique para alternar']) && m.side <= 0, m);
      t.ok('phone: «Resumo» is one column: the names, in words what each one gets and where it delivers, and under them the box with every service', !m.lines && same(m.cards, dv.repositories.map((r) => r.name)) && m.gets === dv.links.length && m.tiles === pieces.length && m.under && m.wide, m);
      await t.js(() => { const b = document.querySelectorAll('.dgp-logical .lst-b')[2]; scrollBy({ top: b.getBoundingClientRect().top - 300, behavior: 'instant' }); return 1; });
      await t.click('.dgp-logical .lst-b', 2);
      const id = blocks(lg)[2].id;
      t.ok('phone: a touch on a block opens its words and, with no lines to show it, whom it talks to', await t.js((n) => { const b = document.querySelectorAll('.dgp-logical .lst-b')[2], x = b.nextElementSibling; return b.getAttribute('aria-expanded') === 'true' && !x.hidden && x.querySelector('p').textContent.length > 20 && x.querySelectorAll('.lst-l li').length === n; }, lg.links.filter((l) => l.from === id || l.to === id).length));
      await t.shot('list');
      const lists = await t.js(() => ['logical', 'technical'].map((k) => [...document.querySelectorAll(`.dgp-${k} .lst-l`)].map((ul) => [...ul.children].map((li) => ({ n: Number(li.querySelector('.dg-o').firstChild.textContent), first: li.firstElementChild.className, label: li.lastElementChild.textContent })))));
      const listed = (ls, view) => { const rows = ls.flat(); return rows.length === 2 * view.links.length && rows.every((x) => x.first === 'dg-o' && x.label === view.links[x.n - 1].label) && view.links.every((_, i) => rows.filter((x) => x.n === i + 1).length === 2) && ls.every((l) => l.every((x, i) => !i || x.n > l[i - 1].n)); };
      t.ok('phone: in the lists each line has its number, the same as on the drawing, and they are read in order', listed(lists[0], lg) && listed(lists[1], A.components.technical), lists[0]);
      const seen = await t.js(() => [...document.querySelectorAll('.dgp-logical .lst-l .dg-o')].filter((e) => e.getClientRects().length).map((e) => ({ px: parseFloat(getComputedStyle(e).fontSize), round: Math.abs(e.getBoundingClientRect().width - e.getBoundingClientRect().height) < .5 })));
      t.ok('phone: and the numbers are seen, round, with digits of 10px or more', seen.length === lg.links.filter((l) => l.from === id || l.to === id).length && seen.every((x) => x.px >= 10 && x.round), seen);
      await t.js(() => { const b = document.querySelector('.arch-dv .seg'); scrollBy({ top: b.getBoundingClientRect().top - 200, behavior: 'instant' }); return 1; });
      await t.click('.arch-dv .seg button', 1); await wait(400);
      const dt = await t.js(() => { const s = document.querySelector('.dgp-delivery'), shown = (e) => e && e.getClientRects().length > 0; return { shown: !s.hidden && document.querySelector('.dgp-brief').hidden, cards: [...s.querySelectorAll('.dv-card h4')].filter(shown).length, stacked: [...s.querySelectorAll('.dv-card[data-col=mid]')].every((c) => c.nextElementSibling.getBoundingClientRect().top >= c.getBoundingClientRect().bottom - 1), gets: [...s.querySelectorAll('.dv-in li')].filter(shown).length, side: document.documentElement.scrollWidth - innerWidth }; });
      t.ok('phone: the switch works there too; «Detalhe» is one column, each repository over what it puts in the target', dt.shown && dt.cards === dv.repositories.length && dt.stacked && dt.gets === dv.links.filter((l) => l.to !== 'target').length && dt.side <= 0, dt);
      await t.shot('detail');
    }),

    // the presentation: the title, then one slide for each drawing and for each way of telling the delivery; one → for each
    visit('arch-deck', 'project-presentation.html', { width: 1600, height: 900 }, '?intro=0#5', async (t) => {
      const c = A.components;
      const here = () => t.js(() => { const s = document.querySelector('.slide.on'), pn = s.querySelector('.dgp'), bar = document.querySelector('.deckbar').getBoundingClientRect(), box = pn ? pn.getBoundingClientRect() : null, k = s.querySelector('.kicker b');
        return { now: document.getElementById('deck-now').textContent, all: document.getElementById('deck-all').textContent.trim(), part: k ? k.textContent : s.querySelector('.shead-t').textContent, key: pn ? pn.dataset.key : null, panels: s.querySelectorAll('.dgp').length, room: box ? Math.round(bar.top - box.bottom) : null, wide: box ? box.left >= 0 && box.right <= innerWidth : null,
          way: [...s.querySelectorAll('.seg button')].filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.textContent).join(), hint: s.querySelectorAll('.pick-h').length, gone: s.querySelectorAll('.dgp-bar, .dgp-tab, .dgp-foot').length }; });
      let s = await here();
      const all = Number(s.all.replace('/', ''));                            // the sections after this one add their slides to the count
      t.ok('the presentation has the title of the section and four slides after it', s.now === '05' && all >= 9 && s.part === 'Arquitetura', s);
      for (const [key, name, way] of [['logical', 'Diagrama de componentes', 'Lógica'], ['technical', 'Diagrama de componentes', 'Técnica'], ['brief', 'Repositórios e estratégia de delivery', 'Resumo'], ['delivery', 'Repositórios e estratégia de delivery', 'Detalhe']]) {
        const before = s.now;
        await t.key('ArrowRight'); await wait(900);
        s = await here();
        t.ok(`slide of «${key}»: one → brings it; the whole drawing, above the bar and inside the frame; the switch only says which one it is`, Number(s.now) === Number(before) + 1 && s.key === key && s.panels === 1 && s.part === name && s.way === way && s.hint === 0 && s.gone === 0 && s.room >= 0 && s.wide, s);
        const d = await drawn(t, key);
        if (c[key]) t.ok(`slide of «${key}»: no name on a block or on another name, no block cuts its words`, !d.over.length && !d.stacked.length && !d.cut.length, [d.over, d.stacked, d.cut]);
        if (c[key]) await checkNumbers(t, '.slide.on', c[key], `slide of «${key}»`, 11.95);
        else t.ok(`slide of «${key}»: every line is there, and no name sits on a card`, d.wires === dv.links.length && !d.over.length, [d.wires, d.over]);
        if (key === 'brief') t.ok('slide of «brief»: every service in the box, every name on one line', await t.js((n) => { const bd = document.querySelector('.slide.on .dv'), r = (e) => e.getBoundingClientRect(), box = r(bd.querySelector('.dv-box')); return bd.querySelectorAll('.svc').length === n && [...bd.querySelectorAll('.svc')].every((e) => r(e).left >= box.left && r(e).right <= box.right && r(e).bottom <= box.bottom) && [...bd.querySelectorAll('.dv-card h4')].every((e) => r(e).height < 34); }, pieces.length));
        await t.shot(key);
      }
      await t.key('ArrowRight'); await wait(300);
      const next = Math.min(10, all);                                        // the first slide of what comes after, or the last one again
      t.ok('one more → leaves the section, or stays when it is the last', Number((await here()).now) === next);
      await t.key('ArrowLeft'); await wait(300);
      t.ok('one ← goes back one slide', Number((await here()).now) === next - 1);
    }),

    // the numbers at the other widths of the site, where the technical drawing is drawn smaller and its numbers keep their size,
    // and in a window that changes its width, where they look for their corners again
    late(visit('arch-widths', 'project-landing-page.html', WIDE, '?intro=0&auto=0&view=technical', async (t) => {
      await to(t, '.arch-comp'); await wait(900);
      await t.b.send('Emulation.setDeviceMetricsOverride', { width: 1024, height: 900, deviceScaleFactor: 1, mobile: false });
      await wait(900);
      await checkNumbers(t, '.dgp-technical', tc, 'from 1440 to 1024 wide, technical');
      for (const width of [1280, 1024]) await widely(t, 'project-landing-page.html', A, width);
    })),

    // other projects, built by the same kit from the example of the skill: as it is; with no names on the lines, which the kit
    // accepts; with four blocks in a lane, which the slide draws smaller; and with as many lines as the data may have, where the
    // names themselves cover each other, so only what the kit answers for is asked
    late(() => {
      const example = built('example');
      const unnamed = built('unnamed', (d) => Object.values(d.architecture.components).forEach((v) => v.links.forEach((l) => { delete l.label; })));
      const tall = built('tall', (d) => Object.values(d.architecture.components).forEach((v) => {
        for (let i = v.lanes[0].blocks.length; i < 4; i++) v.lanes[0].blocks.push({ id: `more${i}`, name: `Bloco ${i}`, icon: 'service', role: 'um bloco a mais', text: 'Um bloco a mais na raia.' });
      }));
      const full = built('most', crowd);
      const of = (made) => made.data.architecture;
      return session('arch-others', other('example'), WIDE, '?intro=0&auto=0', async (t) => {
        for (const made of [example, unnamed, tall, full]) t.ok('another project builds', made.status === 0, made.status === 0 ? '' : made.out);
        for (const width of [1440, 1280, 1024]) { await widely(t, other('example'), of(example), width, 'example, '); await t.shot(`example-${width}`); }
        await slid(t, other('example', 'project-presentation.html'), of(example), 'example');
        await open(t, other('unnamed'), 1440);
        await to(t, '.arch-comp'); await wait(900);
        await checkNumbers(t, '.dgp-logical', of(unnamed).components.logical, 'lines with no name');
        await slid(t, other('tall', 'project-presentation.html'), of(tall), 'four blocks in a lane', async (key) => {
          const zoom = await t.js(() => Number(document.querySelector('.slide.on .dg').style.zoom));
          t.ok(`four blocks in a lane, slide of «${key}»: the drawing is drawn smaller`, zoom < 1, zoom);
        });
        await open(t, other('most'), 1440);
        await to(t, '.arch-comp'); await wait(900);
        const view = of(full).components.logical, got = await numbers(t, '.dgp-logical');
        t.ok(`${MOST_LINES} lines: each one has its number, up to two digits, in the order of the data`, view.links.length === MOST_LINES && counted(got, view), got.read);
        t.ok(`${MOST_LINES} lines: two digits fit in the circle, at the same size, and take no room`, got.fits && got.px >= 9.95 && got.room, { px: got.px, fits: got.fits, room: got.room });
        t.ok(`${MOST_LINES} lines: the numbers were placed (of ${MOST_LINES}, on a block, on words, on another number: ${got.block.length}, ${got.words.length}, ${got.badge.length})`, true);
        await t.shot('most');
      });
    }),

    // the delivery on a slide, at both ends of what the data may have: the most entries with every text at its limit, with and
    // without one that only organises, then one, two, three and five repositories
    late(() => {
      const make = (folder, change) => ({ folder, ...built(folder, change) });
      const most = [make('entries-limits', atLimits(true)), make('entries-limits-kids', atLimits(false))];
      const one = make('entries-one', alone), few = [make('entries-two', pair), make('entries-three'), make('entries-five', five)];
      return session('arch-entries', other('entries-one', 'project-presentation.html'), { width: 1600, height: 900 }, '?intro=0#8', async (t) => {
        for (const made of [...most, one, ...few]) t.ok(`${made.folder}: it builds`, made.status === 0, made.status === 0 ? '' : made.out);
        await fitted(t, most[0], 'five entries at the limits');
        await fitted(t, most[1], 'five that deliver, at the limits');
        const got = await fitted(t, one, 'one repository');
        const repo = one.data.architecture.delivery.repositories[0];
        t.ok('one repository, «Detalhe»: its card says what it is, as on the site, and is wide enough for it', same(got.delivery.text, [repo.text]) && got.delivery.card >= 560, [got.delivery.text, got.delivery.card]);
        await fitted(t, few[0], 'two entries');
        await fitted(t, few[1], 'the three entries of the example');
        await fitted(t, few[2], 'five entries of the example');
      });
    }),
  ];
};
