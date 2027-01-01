// The checks of section 03, «Custos e FinOps», used by live.cjs.
// What the section has to show comes from the data of the page itself, so the same checks hold for another project. They cover the
// title and the two layers, the words («free tier», «sem custo», the protections), what is charged under a cent, the alignment of
// the two panels measured on the page, the dial (clicks, «?stop», the walk, the struck protection), the map under the pointer,
// the slides and the phone. What this project cannot show (many protections and few things paid, no provider, names alike in a
// long list) is built from the example of the skill, beside the pictures.
module.exports = ({ session, wait, dir, shots, PHONE }) => {
  const path = require('path'), fs = require('fs');
  const { spawnSync } = require('child_process');
  const SKILL = path.join(__dirname, '..', '..', '..', 'skills', 'panlabs-init-project');
  const WIDE = { width: 1440, height: 900 }, FULL = { width: 1920, height: 1080 }, SLIDE = { width: 1600, height: 900 };
  const PAGE = 'project-landing-page.html', DECK = 'project-presentation.html';
  const visit = (name, file, size, query, run) => () => session(`cost-${name}`, file, size, query, run);
  // the tallest tile over the natural height of a row, measured by letting everything be as tall as what it holds for a moment
  const heights = (t, scope = '#custos-e-finops') => t.js((sc) => {
    const root = document.querySelector(sc), tiles = [...root.querySelectorAll('.cm-tile')], now = tiles.map((e) => e.offsetHeight);
    const loose = [...root.querySelectorAll('.cm-grid')].map((e) => [e, { gridAutoRows: 'max-content', flex: 'none' }])
      .concat([[root.querySelector('.cm-frame'), { flex: 'none' }], [root.querySelector('.cm-rail'), { alignSelf: 'start' }], [root.querySelector('.cm-side'), { alignSelf: 'start' }]]);
    const was = loose.map(([e]) => e.getAttribute('style'));
    loose.forEach(([e, style]) => Object.assign(e.style, style));
    const natural = Math.max(...tiles.map((e) => e.offsetHeight));
    loose.forEach(([e], i) => { if (was[i] === null) e.removeAttribute('style'); else e.setAttribute('style', was[i]); });
    return { natural, tallest: Math.max(...now), most: +(Math.max(...now) / natural).toFixed(3) };
  }, scope);
  // another project built by the same kit: the example of the skill, changed. It is built beside the pictures
  const other = (folder, file) => path.resolve(shots, 'cost', folder, file);
  const built = (folder, change) => {
    const out = path.resolve(shots, 'cost', folder), file = path.join(out, 'data.json');
    const made = JSON.parse(fs.readFileSync(path.join(SKILL, 'assets', 'landing', 'example.json'), 'utf8'));
    change(made);
    fs.mkdirSync(out, { recursive: true });
    fs.writeFileSync(file, JSON.stringify(made));
    const r = spawnSync('node', [path.join(SKILL, 'scripts', 'landing.cjs'), 'build', file, '--out', out], { encoding: 'utf8' });
    return { status: r.status, out: r.stdout + r.stderr };
  };
  const held = (id, name, holds, more = {}) => ({ id, name, holds, text: 'Uma proteção com o que ela faz escrito por inteiro, numa frase de quase noventa letras.', ...more });
  // six protections and three things paid, all in the cloud: the left cell is far the taller one
  const manyGuards = (made) => {
    const c = made.cost;
    c.items = c.items.filter((it) => ['cdn', 'signup', 'sender'].includes(it.block));
    c.scenarios.forEach((s) => { s.values = { sender: s.values.sender, signup: s.values.signup || 0 }; });
    c.guards = [held('rate', 'Limite de envios', ['signup', 'sender']), held('alarm', 'Aviso de orçamento', []), held('captcha', 'Confirmação contra robôs', ['sender'], { planned: true }),
      held('cache', 'Cache na distribuição', ['cdn']), held('list', 'Só quem foi convidado', ['sender'], { planned: true }), held('stop', 'Parada no teto do provedor', [], { planned: true })];
  };
  // no provider: the services become drawings of the kit, and the frames of the cloud become groups
  const noProvider = (made) => {
    const tech = made.architecture.components.technical;
    delete tech.provider;
    const walk = (list) => list.forEach((it) => { if (it.lanes) { it.frame = 'group'; walk(it.lanes); } else it.blocks.forEach((b) => { if (b.service) { delete b.service; b.icon = 'service'; b.role = 'um serviço'; } }); });
    walk(tech.lanes);
  };
  // a long list with two buckets in it, items written from the cheapest, one that stops paying in the second stop (in the middle of
  // the list) and one that pays only in the third
  const alike = (made) => {
    const c = made.cost, tech = made.architecture.components.technical;
    tech.lanes[1].lanes[0].blocks.push({ id: 'archive', service: 's3', name: 'bucket do arquivo', text: 'Guarda o que já passou.' });
    const own = (id, name) => ({ id, name, what: 'o uso do mês', how: 'o preço da unidade' });
    const more = [['logs', 'Logs', .9], ['secret', 'Segredos', .8], ['images', 'Imagens', .7], ['backup', 'Cópias', .6], ['trial', 'Plano de teste', .95], ['support', 'Suporte', .1]];
    c.items.filter((it) => it.block === 'cdn').forEach((it) => { it.how = 'US$ 0,09 por GB acima do free tier'; });      // it pays in the third stop
    c.items = [...c.items, { block: 'archive', what: 'o arquivo', how: 'US$ 0,04 por GB guardado' }, ...more.map(([id, name]) => own(id, name))].reverse();
    c.scenarios.forEach((s, k) => {
      s.values = { bucket: .5 + k, archive: .4, table: .3 + k, sender: .2 + 2 * k, domain: 1, ...Object.fromEntries(more.map(([id, , v]) => [id, v])) };
      if (k === 1) s.values.trial = 0;
      if (k === 2) s.values.cdn = .2;
    });
  };
  // what the rows of the dial say and where they stand, and the order of the other places that list the items
  const rows = (t) => t.js(() => {
    const el = document.querySelector('.slide.on .cd-panel') || document.querySelector('.cd-panel'), list = el.querySelector('.cd-rows'), base = list.getBoundingClientRect();
    const k = base.width / list.offsetWidth || 1;
    const shown = [...el.querySelectorAll('.cd-row:not(.is-off)')];
    return {
      dense: el.dataset.dense, half: Number(el.style.getPropertyValue('--half')),
      rows: shown.map((r) => { const b = r.getBoundingClientRect(); return { k: Number(r.dataset.k), says: r.querySelector('.cd-who').innerText.replace(/\s+/g, ' ').trim(), x: Math.round((b.left - base.left) / k), y: Math.round((b.top - base.top) / k), h: Math.round(b.height / k) }; }),
      segs: [...el.querySelectorAll('.cd-seg')].map((e) => Number(e.dataset.k)),
      free: [...el.querySelectorAll('.cd-fi')].map((e) => Number(e.dataset.k)),
    };
  });
  // packed: the rows that pay fill the slots one after the other, down the first column and then down the second
  const packed = (r) => {
    const columns = [...new Set(r.rows.map((x) => x.x))].sort((a, b) => a - b);
    if (r.dense === 'two' && columns.length === 2) {
      return r.rows.every((x, i) => x.x === columns[Math.floor(i / r.half)] && (i % r.half === 0 ? x.y === r.rows[0].y : Math.abs(x.y - r.rows[i - 1].y - r.rows[i - 1].h) <= 1));
    }
    return columns.length === 1 && r.rows.every((x, i) => !i || Math.abs(x.y - r.rows[i - 1].y - r.rows[i - 1].h) <= 1);
  };
  const NARROW = { width: 320, height: 640 };

  const open = async (t, file, width, height, query) => {
    await t.b.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 700 });
    await t.b.goto('file://' + path.resolve(dir, file) + query);
    for (let n = 0; n < 80; n++) { if (await t.js(() => document.documentElement.classList.contains('is-in') && document.fonts.status === 'loaded')) break; await wait(50); }
    await wait(250);
  };
  const until = async (t, fn, ms = 5000) => { for (let n = 0; n < ms / 50; n++) { if (await t.js(fn)) return true; await wait(50); } return false; };
  const toView = (t, sel) => t.js((s) => { document.querySelector(s).scrollIntoView({ block: 'center', behavior: 'instant' }); return 1; }, sel);

  // the data of the page, and what it asks each piece of the section to say
  const data = (t) => t.js(() => JSON.parse(document.getElementById('project').textContent).cost);
  const idOf = (it) => it.block || it.id;
  const cents = (v) => Math.round(v * 100) / 100;
  const figure = (v) => cents(v).toLocaleString('pt-BR', v >= 1000 ? { maximumFractionDigits: 0 } : { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const total = (s) => Object.values(s.values).reduce((a, v) => a + v, 0);
  // what is charged and is under half a cent is written «< 0,01», never zero
  const tiny = (v) => v > 0 && cents(v) === 0;
  const amount = (v) => (tiny(v) ? '< 0,01' : figure(v));
  const price = (c, v) => (tiny(v) ? `< ${c.unit} 0,01` : `${c.unit} ${figure(v)}`);
  const tagOf = (c, it) => { const v = c.scenarios[0].values[idOf(it)] || 0; return v > 0 ? price(c, v) : (it.free ? 'free tier' : 'sem custo'); };
  const idleName = (c) => {
    const idle = c.items.filter((it) => c.scenarios.some((s) => !(s.values[idOf(it)] > 0)));
    return !idle.length ? null : idle.every((it) => it.free) ? 'Free tier' : idle.some((it) => it.free) ? 'Free tier ou sem custo' : 'Sem custo';
  };

  // the numbers of the alignment, measured on the page
  const lines = (t) => t.js(() => {
    const q = (s) => document.querySelector(s), R = (e) => e.getBoundingClientRect(), css = (e) => getComputedStyle(e);
    const cm = q('.cm-panel'), cd = q('.cd-panel'), rail = q('.cm-rail'), side = q('.cm-side'), frame = q('.cm-frame'), label = q('.cm-rail .cm-k'), out = q('.cm-out');
    const bar = q('.cd-bar'), free = q('.cd-free ul'), rows = [...document.querySelectorAll('.cd-row:not(.is-off)')];
    const edge = (e) => ({ left: R(e).left, right: R(e).right, radius: css(e).borderTopLeftRadius, border: `${css(e).borderTopWidth} ${css(e).borderTopStyle} ${css(e).borderTopColor}` });
    return {
      stacked: R(side).top >= R(rail).bottom - 1,
      short: q('.cm-map').classList.contains('is-short'),
      tops: +(R(frame).top - R(label).top).toFixed(2),
      foot: +(R(side).bottom - parseFloat(css(side).paddingBottom) - R(out || frame).bottom).toFixed(2),
      pads: [css(rail).paddingTop, css(rail).paddingBottom, css(side).paddingTop, css(side).paddingBottom],
      map: edge(cm), dial: edge(cd),
      note: [R(q('.cm-note')).left - R(cm).left, R(q('.cd-source')).left - R(cd).left],
      labels: +(R(q('.cd-from .cd-k')).top - R(q('.cd-sum .cd-k')).top).toFixed(2),
      bar: free ? +(R(bar).top + R(bar).height / 2 - R(free).top - R(free).height / 2).toFixed(2) : null,
      list: !free && rows.length ? +(R(bar).bottom - Math.max(...rows.map((e) => R(e).bottom))).toFixed(2) : null,
      side: document.documentElement.scrollWidth - innerWidth,
    };
  });
  const siblings = (g) => Math.abs(g.map.left - g.dial.left) <= 1 && Math.abs(g.map.right - g.dial.right) <= 1 && g.map.radius === g.dial.radius && g.map.border === g.dial.border && g.note.every((x) => Math.abs(x) <= 1);
  const lined = (g) => Math.abs(g.tops) <= 1 && (g.short ? g.foot > 0 : Math.abs(g.foot) <= 1) && new Set(g.pads).size === 1;
  const onBar = (g) => (g.bar !== null ? Math.abs(g.bar) <= 1 : Math.abs(g.list) <= 1) && Math.abs(g.labels) <= 1;

  // nothing cut, nothing that leaves its panel and nothing drawn over other words
  const whole = (t) => t.js(() => {
    const sel = '.cm-g-n, .cm-g-t, .cm-name, .cm-sub, .cm-tag, .cm-marks em, .cm-legend span, .cm-basis, .cm-limit p, .cm-total, .cm-k, .cm-note, .cd-stop-n, .cd-stop-t, .cd-note.is-on, .cd-gname, .cd-who b, .cd-who span, .cd-val, .cd-total, .cd-free p, .cd-lab, .cd-k, .cd-source, .cd-state.is-on';
    const scope = document.querySelector('.slide.on') || document.getElementById('custos-e-finops');
    const shown = [...scope.querySelectorAll(sel)].filter((e) => e.getClientRects().length && getComputedStyle(e).visibility === 'visible' && !e.closest('.cd-row.is-off') && e.getBoundingClientRect().width > 1);
    const cut = shown.filter((e) => getComputedStyle(e).overflow !== 'visible' && (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1)).map((e) => e.textContent.slice(0, 40));
    const dots = [...scope.querySelectorAll('*')].filter((e) => getComputedStyle(e).textOverflow === 'ellipsis' && e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent.slice(0, 40));
    const outside = shown.filter((e) => { const p = e.closest('.cm-tile') || e.closest('.cm-panel, .cd-panel'); if (!p) return false; const b = p.getBoundingClientRect(), r = e.getBoundingClientRect(); return r.right > b.right + 1 || r.left < b.left - 1 || r.bottom > b.bottom + 1 || r.top < b.top - 1; }).map((e) => e.textContent.slice(0, 40));
    const inked = shown.map((e) => { const g = document.createRange(); g.selectNodeContents(e); return { e, rects: [...g.getClientRects()] }; });
    const over = [];
    inked.forEach((a, i) => inked.slice(i + 1).forEach((b) => {
      if (a.e.contains(b.e) || b.e.contains(a.e)) return;
      if (a.rects.some((x) => b.rects.some((y) => Math.min(x.right, y.right) - Math.max(x.left, y.left) > 2 && Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top) > 3))) over.push(`${a.e.textContent.slice(0, 20)} x ${b.e.textContent.slice(0, 20)}`);
    }));
    return { cut: [...cut, ...dots].slice(0, 6), outside: outside.slice(0, 6), over: over.slice(0, 6), side: document.documentElement.scrollWidth - innerWidth };
  });
  const fine = (w) => !w.cut.length && !w.outside.length && !w.over.length && w.side <= 0;

  // what the dial says now
  const dial = (t) => t.js(() => {
    const el = document.querySelector('.slide.on .cd-panel') || document.querySelector('.cd-panel');
    const all = (s) => [...el.querySelectorAll(s)];
    return {
      at: Number(el.dataset.at), level: el.dataset.level,
      total: el.querySelector('.cd-v').textContent,
      pill: (el.querySelector('.cd-state.is-on') || {}).textContent || '',
      note: (el.querySelector('.cd-note.is-on') || {}).textContent || '',
      rows: all('.cd-row:not(.is-off)').map((r) => Number(r.dataset.k)),
      vals: all('.cd-row:not(.is-off) .cd-val').map((e) => e.textContent),
      idle: all('.cd-fi:not(.is-off)').map((r) => Number(r.dataset.k)),
      idleName: (el.querySelector('.cd-free p') || {}).textContent || null,
      gone: all('.cd-guard.is-gone').map((b) => Number(b.dataset.g)),
      lit: all('.cd-guard.is-on').map((b) => Number(b.dataset.g)),
      tag: all('.cd-guard.is-gone .cd-gone').filter((e) => getComputedStyle(e).visibility === 'visible').map((e) => e.textContent),
    };
  });
  // both layers list the items in one order: the dearest of the first stop first, then the order of the data
  const order = (c) => c.items.map((_, i) => i).sort((a, b) => (c.scenarios[0].values[idOf(c.items[b])] || 0) - (c.scenarios[0].values[idOf(c.items[a])] || 0) || a - b);
  const expected = (c, k) => {
    const s = c.scenarios[k];
    const rows = order(c).filter((i) => s.values[idOf(c.items[i])] > 0);
    return {
      total: amount(total(s)), note: s.note, rows,
      vals: rows.map((i) => amount(s.values[idOf(c.items[i])])),
      idle: idleName(c) === null ? [] : order(c).filter((i) => !(s.values[idOf(c.items[i])] > 0)),
      gone: (c.guards || []).map((g, i) => ((s.without || []).includes(g.id) ? i : -1)).filter((i) => i >= 0),
      // at work: an active protection of something whose bill is not the one of the first stop, or, when it watches the whole
      // bill, a total that is not the one of the first stop
      lit: (c.guards || []).map((g, i) => (!g.planned && !(s.without || []).includes(g.id) && (g.holds.length ? g.holds.some((id) => (s.values[id] || 0) !== (c.scenarios[0].values[id] || 0)) : cents(total(s)) !== cents(total(c.scenarios[0]))) ? i : -1)).filter((i) => i >= 0),
    };
  };
  const says = (d, e) => d.total === e.total && d.note === e.note && JSON.stringify([d.rows, d.vals, d.idle, d.gone, d.lit]) === JSON.stringify([e.rows, e.vals, e.idle, e.gone, e.lit]);

  return [
    visit('site', PAGE, WIDE, '?still&intro=0&auto=0', async (t) => {
      await open(t, PAGE, 1440, 900, '?still&intro=0&auto=0');
      const c = await data(t);
      const head = await t.js(() => {
        const sec = document.getElementById('custos-e-finops'), q = (s) => sec && sec.querySelector(s), sub = q('.shead-s');
        const nav = document.querySelector('.secs a[data-sec="custos-e-finops"]');
        return {
          there: Boolean(sec), title: q('.shead-t').textContent, sub: sub.textContent, oneLine: sub.getBoundingClientRect().height < parseFloat(getComputedStyle(sub).lineHeight) * 1.5,
          kickers: [...sec.querySelectorAll('.kicker')].map((k) => `${k.querySelector('i').textContent} ${k.querySelector('b').textContent}`),
          nav: nav ? nav.textContent : null, bar: [...document.querySelectorAll('.secs [data-sec]')].every((e) => e.tagName === 'A'),
        };
      });
      t.ok('the section is there: «Custos e FinOps», with its sub-title on one line', head.there && head.title === 'Custos e FinOps' && head.sub === 'Estimativa de custos da solução.' && head.oneLine, head);
      t.ok('two layers, the map and then the dial', JSON.stringify(head.kickers) === JSON.stringify(['03.01 O custo em cada peça', '03.02 A conta conforme o uso']), head.kickers);
      t.ok('the top bar links to it, and every name left in the bar is a link', head.nav === '03Custos e FinOps' && head.bar, head.nav);
      await t.js(() => { document.querySelector('.secs a[data-sec="custos-e-finops"]').click(); return 1; });
      t.ok('the link takes to the section', await until(t, () => Math.abs(document.getElementById('custos-e-finops').getBoundingClientRect().top - 64) < 40), await t.js(() => Math.round(document.getElementById('custos-e-finops').getBoundingClientRect().top)));

      const words = await t.js(() => {
        const sec = document.getElementById('custos-e-finops');
        return {
          text: `${sec.textContent} ${[...sec.querySelectorAll('[aria-label], [title]')].map((e) => `${e.getAttribute('aria-label') || ''} ${e.getAttribute('title') || ''}`).join(' ')}`,
          tags: [...sec.querySelectorAll('button.cm-tile')].map((b) => [Number(b.dataset.i), b.querySelector('.cm-tag').textContent]),
          legend: [...sec.querySelectorAll('.cm-legend span')].filter((e) => e.getClientRects().length).map((e) => e.textContent),
          title: (sec.querySelector('.cm-guards h4') || {}).textContent || null,
          when: [...sec.querySelectorAll('.cm-g.is-planned .cm-when:not(.is-wide)')].map((e) => e.textContent),
          list: (sec.querySelector('.cd-guards') || { getAttribute: () => null }).getAttribute('aria-label'),
        };
      });
      const old = words.text.match(/franquia|segura desde|entra depois|sem trava/gi);
      t.ok('the old words are nowhere in the section: no «franquia», «segura desde», «entra depois», «sem trava»', !old, old || '');
      const wrong = words.tags.filter(([i, tag]) => tag !== tagOf(c, c.items[i]));
      const charged = words.tags.filter(([i, tag]) => c.scenarios[0].values[idOf(c.items[i])] > 0 && (tag === 'sem custo' || tag === 'free tier'));
      t.ok('nothing that has a value above zero reads «sem custo» or «free tier»', !charged.length, charged);
      t.ok('each tile says its price, «free tier» or «sem custo», as the data asks', words.tags.length === c.items.length && !wrong.length, wrong.length ? wrong : words.tags.map(([, tag]) => tag).join(' · '));
      if (c.guards) {
        const held = c.guards.filter((g) => g.holds.length);
        const want = [...(held.some((g) => !g.planned) ? ['proteção ativa'] : []), ...(held.some((g) => g.planned) ? ['proteção planejada'] : [])];
        t.ok('the protections are called so: the list, the legend of the frame and the tag of a planned one', words.title === 'Proteções de custo' && words.list === 'Proteções de custo' && JSON.stringify(words.legend) === JSON.stringify(want) && words.when.every((w) => w === 'planejada') && words.when.length === c.guards.filter((g) => g.planned).length, [words.title, words.legend, words.when]);
      }
      t.ok('the line of what costs nothing is named for what is in it', (await dial(t)).idleName === idleName(c), [(await dial(t)).idleName, idleName(c)]);

      for (const [w, h] of [[1440, 900], [1920, 1080]]) {
        if (w !== 1440) await open(t, PAGE, w, h, '?still&intro=0&auto=0');
        const g = await lines(t);
        t.ok(`${w}: in the map, the first label of the left cell and the top of the frame are on one line, the frame ends at the cell's padding and both cells have the same paddings`, lined(g) && !g.stacked, [g.tops, g.foot, g.pads]);
        t.ok(`${w}: the two panels have the same edges, radius and border, and the source under each starts at its left edge`, siblings(g), [g.map, g.dial, g.note]);
        const tiles = await heights(t);
        t.ok(`${w}: no row of tiles is taller than 1.25 times its natural height`, tiles.most <= 1.25, tiles);
        for (let k = 0; k < c.scenarios.length; k++) {
          await t.js((i) => { document.querySelectorAll('.cd-stop')[i].click(); return 1; }, k);
          await wait(60);
          const at = await lines(t);
          t.ok(`${w}, stop ${k + 1}: the labels share a line and the bar ${at.bar !== null ? 'is centred on the icons of what costs nothing' : 'ends where the list ends'}`, onBar(at), [at.labels, at.bar, at.list]);
          const fit = await whole(t);
          t.ok(`${w}, stop ${k + 1}: nothing cut, nothing outside its panel or over other words, no sideways scroll`, fine(fit), fine(fit) ? '' : fit);
        }
        await toView(t, '.cm-panel'); await t.shot(`map-${w}`);
        await toView(t, '.cd-panel'); await t.shot(`dial-${w}`);
      }
    }),

    visit('dial', PAGE, WIDE, '?still&intro=0&auto=0', async (t) => {
      const c = await data(t), n = c.scenarios.length;
      await toView(t, '.cd-panel');
      let seen = [];
      for (let k = 0; k < n; k++) {
        await t.click('.cd-stop', k);
        await wait(80);
        const d = await dial(t), e = expected(c, k);
        seen.push(JSON.stringify([d.total, d.pill, d.rows]));
        const over = c.limit && cents(total(c.scenarios[k])) >= c.limit.value, warn = c.limit && c.limit.alert !== undefined && cents(total(c.scenarios[k])) >= c.limit.alert;
        const pill = !c.limit ? d.pill === '' : over ? d.pill.startsWith('passou do teto') : warn ? d.pill.startsWith('passou do aviso') : d.pill.startsWith('dentro do');
        t.ok(`click on stop ${k + 1}: the total, the state, the rows, what costs nothing and the protections (struck, or at work and never a planned one) are those of the data`, d.at === k && says(d, e) && pill && (!e.gone.length || d.tag.join() === e.gone.map(() => 'sem ela').join()), [d, e]);
      }
      t.ok('each stop says something of its own', new Set(seen).size > 1, seen.length);
      const third = Math.min(2, n - 1);
      await open(t, PAGE, 1440, 900, `?still&intro=0&auto=0&stop=${third}`);
      const d = await dial(t);
      t.ok(`«?stop=${third}» opens stop ${third + 1}`, d.at === third && says(d, expected(c, third)), d);
      const struck = c.scenarios.findIndex((s) => (s.without || []).length);
      if (struck >= 0) {
        await open(t, PAGE, 1440, 900, `?still&intro=0&auto=0&stop=${struck}`);
        await toView(t, '.cd-panel');
        const g = expected(c, struck).gone[0];
        const r = await t.at('.cd-guard', g);
        await t.move(r.x + r.w / 2, r.y + r.h / 2);
        const tip = await t.js(() => { const e = document.querySelector('.cd-tip'); return e.classList.contains('is-on') ? e.textContent : ''; });
        t.ok('the protection a scenario supposes is not there is struck, and its box says so', (await dial(t)).tag.join().includes('sem ela') && tip.includes('Este cenário supõe que ela não existe.') && tip.includes(c.guards[g].planned ? 'Proteção planejada' : 'Proteção ativa'), tip);
        await t.shot('struck');
      }
      const free = c.items.findIndex((it) => it.free && !(c.scenarios[0].values[idOf(it)] > 0));
      if (free >= 0) {
        await open(t, PAGE, 1440, 900, '?still&intro=0&auto=0');
        await toView(t, '.cd-panel');
        const r = await t.at(`.cd-fi[data-k="${free}"]`);
        await t.move(r.x + r.w / 2, r.y + r.h / 2);
        const tip = await t.js(() => [...document.querySelectorAll('.cd-tip.is-on dt')].map((e) => e.textContent));
        t.ok('the box of an item in that line has the row «Free tier»', tip.includes('Free tier') && !tip.includes('Franquia'), tip);
      }
    }),

    // with motion: the numbers count and have to end on the right words; and what is charged under a cent is never zero
    visit('cents', PAGE, WIDE, '?intro=0&auto=0', async (t) => {
      const c = await data(t), first = c.scenarios[0], sum = amount(total(first));
      const under = c.items.map((it, i) => ({ it, i, v: first.values[idOf(it)] || 0 })).filter((x) => tiny(x.v));
      await t.js(() => { document.querySelector('.cm-panel').scrollIntoView({ block: 'center', behavior: 'instant' }); return 1; });
      await wait(2000);
      t.ok('the total of the map counts up and ends on the sum of the data', await t.js(() => document.querySelector('.cm-n').textContent) === sum, [await t.js(() => document.querySelector('.cm-n').textContent), sum]);
      for (const { i, v } of under) {
        const tile = await t.js((k) => { const b = document.querySelector(`button.cm-tile[data-i="${k}"]`), share = b.querySelector('.cm-share b'), bar = b.querySelector('.cm-track i'); return { tag: b.querySelector('.cm-tag').textContent, paid: b.classList.contains('is-paid'), share: share && share.textContent, sliver: bar ? bar.getBoundingClientRect().width : 0 }; }, i);
        t.ok(`item ${i + 1}, under half a cent: its tile says «< ${c.unit} 0,01» as a paid one, with a sliver of the bar`, tile.tag === price(c, v) && tile.paid && tile.sliver >= 2 && (v / total(first) >= .01 || tile.share === '<1%'), tile);
        const r = await t.at(`button.cm-tile[data-i="${i}"]`);
        await t.move(r.x + r.w / 2, r.y + r.h / 2);
        const head = await t.js(() => (document.querySelector('.cm-tip.is-on .cm-tip-h b') || {}).textContent);
        t.ok(`item ${i + 1}: the head of its box says the same`, head === price(c, v), head);
        await t.shot(`under-tile-${i}`);
      }
      await t.move(5, 5);
      await t.js(() => { document.querySelector('.cd-panel').scrollIntoView({ block: 'center', behavior: 'instant' }); return 1; });
      await wait(1500);
      for (const k of [1, 0]) { await t.click('.cd-stop', k); await wait(1200); }      // away and back: every number counts twice
      await t.move(5, 5);
      const d = await dial(t), e = expected(c, 0);
      t.ok('after counting, the first stop ends on its total and on each row as written', d.total === e.total && JSON.stringify(d.vals) === JSON.stringify(e.vals) && JSON.stringify(d.rows) === JSON.stringify(e.rows), [d.total, d.vals, e.vals]);
      for (const { i } of under) t.ok(`item ${i + 1}: in the dial it is a row with «< 0,01», and not among what costs nothing`, d.rows.includes(i) && d.vals[d.rows.indexOf(i)] === '< 0,01' && !d.idle.includes(i), [d.rows, d.vals, d.idle]);
      await t.shot('under-dial');
    }),

    // the total of the map is drawn as the total of the dial is: the same face and the same tight separators, also while it counts
    visit('total', PAGE, WIDE, '?intro=0&auto=0', async (t) => {
      const c = await data(t);
      await t.js(() => { window.__seen = []; const n = document.querySelector('.cm-n'); new MutationObserver(() => window.__seen.push(n.innerHTML)).observe(n, { childList: true, subtree: true, characterData: true }); document.querySelector('.cm-panel').scrollIntoView({ block: 'center', behavior: 'instant' }); return 1; });
      await wait(1800);
      const counted = await t.js(() => window.__seen);
      t.ok('while it counts up, every separator stays marked', counted.length > 3 && counted.every((h) => !/[.,]/.test(h.replace(/<i>[.,]<\/i>/g, ''))), [counted.length, counted.slice(0, 2)]);
      await toView(t, '.cd-panel'); await wait(900);
      const faces = await t.js(() => ['.cm-n', '.cd-v'].map((s) => {
        const n = document.querySelector(s), i = n.querySelector('i'), st = getComputedStyle(n), px = parseFloat(st.fontSize);
        return { text: n.textContent, family: st.fontFamily, weight: st.fontWeight, spacing: +(parseFloat(st.letterSpacing) / px).toFixed(3), before: i ? +(parseFloat(getComputedStyle(i).marginLeft) / px).toFixed(3) : 0, after: i ? +(parseFloat(getComputedStyle(i).marginRight) / px).toFixed(3) : 0 };
      }));
      const [map, dialFace] = faces;
      t.ok('the total of the map reads as written, with the face and the tight separators of the total of the dial, and no gap round the comma', map.text === amount(total(c.scenarios[0])) && map.before < -.1 && map.after < -.1 && JSON.stringify([map.family, map.weight, map.spacing, map.before, map.after]) === JSON.stringify([dialFace.family, dialFace.weight, dialFace.spacing, dialFace.before, dialFace.after]), faces);
    }),

    // other projects, built from the example of the skill
    () => {
      const made = built('guards', manyGuards), page = other('guards', PAGE);
      return session('cost-guards', page, WIDE, '?still&intro=0&auto=0', async (t) => {
        t.ok('six protections and few things paid: the project builds', made.status === 0, made.status === 0 ? '' : made.out);
        const c = await data(t);
        const look = () => t.js(() => { const map = document.querySelector('.slide.on .cm-map') || document.querySelector('.cm-map'); return { compact: map.classList.contains('is-compact'), short: map.classList.contains('is-short'), lines: [...map.querySelectorAll('.cm-g')].map((e) => Math.round(e.offsetHeight)), words: [...map.querySelectorAll('.cm-g-t')].map((e) => e.getBoundingClientRect().width) }; });
        for (const [w, h] of [[1440, 900], [1920, 1080]]) {
          if (w !== 1440) await open(t, page, w, h, '?still&intro=0&auto=0');
          const s = await look(), tiles = await heights(t), g = await lines(t);
          t.ok(`${w}: each protection takes its name and tags only (a second line when both tags are long), its words kept for a box`, s.compact && s.lines.every((x) => x <= 52) && s.words.every((x) => x <= 1), s);
          t.ok(`${w}: no tile is hollow (at most 1.25 times its natural height); the frame is as tall as they ask, its top still on the line of the first label`, tiles.most <= 1.25 && s.short && lined(g), [tiles, g.tops, g.foot]);
          const fit = await whole(t);
          t.ok(`${w}: nothing cut, nothing outside its panel or over other words, no sideways scroll`, fine(fit), fine(fit) ? '' : fit);
        }
        const tip = () => t.js(() => { const e = document.querySelector('.cm-tip'); return e.classList.contains('is-on') ? [...e.querySelectorAll('p')].map((p) => p.textContent) : null; });
        const want = (i) => [c.guards[i].planned ? 'Proteção planejada' : 'Proteção ativa', c.guards[i].name, c.guards[i].text];
        await toView(t, '.cm-panel');
        let r = await t.at('button.cm-g', 2);
        await t.move(r.x + r.w / 2, r.y + r.h / 2); await wait(60);
        t.ok('the pointer on a protection opens the box with what it does', JSON.stringify(await tip()) === JSON.stringify(want(2)), await tip());
        await t.shot('box');
        await t.move(5, 5); await wait(60);
        await t.js(() => { document.querySelectorAll('button.cm-g')[0].focus(); return 1; });
        await t.key('Tab'); await wait(60);
        t.ok('the keyboard opens it too', JSON.stringify(await tip()) === JSON.stringify(want(1)), await tip());
        await t.click('button.cm-g', 4); await wait(60);
        t.ok('and a click or a tap holds it', JSON.stringify(await tip()) === JSON.stringify(want(4)), await tip());

        await open(t, other('guards', DECK), SLIDE.width, SLIDE.height, '?still&intro=0');
        await t.js(() => { document.querySelector('.secs a[data-sec="custos-e-finops"]').click(); return 1; });
        await t.key('ArrowRight'); await wait(300);
        const s = await look(), tiles = await heights(t, '.slide.on');
        t.ok('slide: the same list in one line each, and tiles that are not hollow, in a frame at the top of the cell', s.compact && s.words.every((x) => x <= 1) && s.short && tiles.most <= 1.25, [s, tiles]);
        r = await t.at('.slide.on .cm-g', 3);
        await t.move(r.x + r.w / 2, r.y + r.h / 2); await wait(60);
        const said = await t.js(() => { const e = document.querySelector('.slide.on .cm-tip'); return e.classList.contains('is-on') ? [...e.querySelectorAll('p')].map((p) => p.textContent) : null; });
        t.ok('slide: the pointer on a protection opens its box', JSON.stringify(said) === JSON.stringify(want(3)), said);
        const fit = await whole(t);
        await t.shot('slide');
        t.ok('slide: nothing cut or outside its panel', !fit.cut.length && !fit.outside.length, fit);
      });
    },

    () => {
      const made = built('no-provider', noProvider);
      return session('cost-no-provider', other('no-provider', PAGE), WIDE, '?still&intro=0&auto=0', async (t) => {
        t.ok('no provider: the project builds', made.status === 0, made.status === 0 ? '' : made.out);
        const f = await t.js(() => ({ title: document.querySelector('.cm-frame-t span').textContent, inside: document.querySelectorAll('.cm-frame .cm-tile').length, out: document.querySelectorAll('.cm-out').length }));
        const c = await data(t);
        t.ok('the plain frame is named «O que entra na conta», and everything paid stands in it', f.title === 'O que entra na conta' && f.inside === c.items.length && f.out === 0, f);
        await toView(t, '.cm-panel'); await t.shot('frame');
      });
    },

    () => {
      const made = built('alike', alike), page = other('alike', PAGE);
      return session('cost-alike', page, WIDE, '?still&intro=0&auto=0', async (t) => {
        t.ok('a long list with two buckets: the project builds', made.status === 0, made.status === 0 ? '' : made.out);
        const c = await data(t), wanted = order(c);
        const groups = await t.js(() => [...document.querySelectorAll('.cm-grid')].map((g) => [...g.querySelectorAll('.cm-tile')].map((b) => Number(b.dataset.i))));
        t.ok('the tiles go from the dearest to the cheapest, whatever the order of the data', groups.every((g) => JSON.stringify(g) === JSON.stringify(wanted.filter((i) => g.includes(i)))), [groups, wanted]);
        const alarm = c.guards.findIndex((g) => !g.holds.length && !g.planned);
        for (const [w, h] of [[1440, 900], [390, 844]]) {
          await open(t, page, w, h, '?still&intro=0&auto=0');
          for (let k = 0; k < c.scenarios.length; k++) {
            await t.js((i) => { document.querySelectorAll('.cd-stop')[i].click(); return 1; }, k);
            await wait(450);
            const r = await rows(t), e = expected(c, k), d = await dial(t);
            t.ok(`${w}, stop ${k + 1}: no two rows read the same, and no empty slot among those that pay`, new Set(r.rows.map((x) => x.says)).size === r.rows.length && packed(r), r);
            t.ok(`${w}, stop ${k + 1}: the rows, the segments of the bar and the free icons are in the order of the tiles`, JSON.stringify(r.rows.map((x) => x.k)) === JSON.stringify(e.rows) && [r.segs, r.free].every((list) => JSON.stringify(list) === JSON.stringify(wanted.filter((i) => list.includes(i)))), [r.rows.map((x) => x.k), e.rows, r.segs, r.free]);
            t.ok(`${w}, stop ${k + 1}: the protection of the whole bill is lit when the total is not the one of the first stop`, d.lit.includes(alarm) === (k > 0) && JSON.stringify(d.lit) === JSON.stringify(e.lit), [d.lit, e.lit]);
            const fit = await whole(t);
            t.ok(`${w}, stop ${k + 1}: nothing cut, nothing outside its panel or over other words`, fine(fit), fine(fit) ? '' : fit);
          }
          if (w === 1440) t.ok('on the wide screen the long list is in two columns', (await rows(t)).dense === 'two', (await rows(t)).dense);
          await toView(t, '.cd-read'); await t.shot(`rows-${w}`);
        }
        await open(t, other('alike', DECK), SLIDE.width, SLIDE.height, '?still&intro=0');
        await t.js(() => { document.querySelector('.secs a[data-sec="custos-e-finops"]').click(); return 1; });
        await t.key('ArrowRight'); await wait(300);
        const map = await t.js(() => [...document.querySelectorAll('.slide.on .cm-tile')].map((b) => [...b.querySelectorAll('.cm-name, .cm-sub')].filter((e) => e.getClientRects().length).map((e) => e.textContent).join(' ')));
        t.ok('map slide: no two tiles read the same', new Set(map).size === map.length, map);
        await t.shot('slide-map');
        for (let k = 0; k < c.scenarios.length; k++) {
          await t.key('ArrowRight'); await wait(450);
          const r = await rows(t);
          t.ok(`dial slide, stop ${k + 1}: no two rows read the same, no empty slot`, new Set(r.rows.map((x) => x.says)).size === r.rows.length && packed(r), r);
          await t.shot(`slide-dial-${k + 1}`);
        }
      });
    },

    visit('walk', PAGE, WIDE, '?intro=0', async (t) => {
      const c = await data(t);
      await t.fast();
      await t.js(() => { document.querySelector('.cd-panel').scrollIntoView({ block: 'center', behavior: 'instant' }); return 1; });
      await t.move(5, 5);
      const moved = await until(t, () => Number(document.querySelector('.cd-panel').dataset.at) > 0, 6000);
      t.ok('the choice walks by itself', moved || c.scenarios.length < 2, await t.js(() => document.querySelector('.cd-panel').dataset.at));
      const r = await t.at('.cd-note.is-on');
      await t.move(r.x + 4, r.y + 4);
      const held = await t.js(() => document.querySelector('.cd-panel').dataset.at);
      await wait(2200);                                                   // more than one whole turn of the clock at this speed
      t.ok('it waits while the pointer is over the panel', await t.js(() => document.querySelector('.cd-panel').dataset.at) === held, held);
      await t.move(5, 5);
      let again = false;
      for (let n = 0; n < 120 && !again; n++) { again = await t.js(() => document.querySelector('.cd-panel').dataset.at) !== held; await wait(50); }
      t.ok('and goes on when it leaves', again);
    }),

    visit('map', PAGE, WIDE, '?still&intro=0&auto=0', async (t) => {
      const c = await data(t), guards = c.guards || [];
      const lit = () => t.js(() => [...document.querySelectorAll('button.cm-tile.is-on')].map((b) => Number(b.dataset.i)).sort((a, z) => a - z));
      const over = async (sel, n = 0) => { await t.js((s, i) => { document.querySelectorAll(s)[i].scrollIntoView({ block: 'center', behavior: 'instant' }); return 1; }, sel, n); const r = await t.at(sel, n); await t.move(r.x + r.w / 2, r.y + r.h / 2); await wait(40); };
      for (let g = 0; g < guards.length; g++) {
        await over('button.cm-g', g);
        const want = c.items.map((it, i) => (!guards[g].holds.length || guards[g].holds.includes(idOf(it)) ? i : -1)).filter((i) => i >= 0);
        t.ok(`the pointer on the protection ${g + 1} lights what it protects${guards[g].holds.length ? '' : ': the whole bill'}`, JSON.stringify(await lit()) === JSON.stringify(want), [await lit(), want]);
        if (!g) await t.shot('guard');
      }
      let done = 0;
      const picks = c.items.map((it, i) => ({ it, i, held: guards.filter((g) => g.holds.includes(idOf(it))) }))
        .filter(({ it, held }, i, all) => i === all.findIndex((x) => Boolean(x.it.free) === Boolean(it.free) && Boolean(x.it.how) === Boolean(it.how) && Boolean(x.held.length) === Boolean(held.length)));
      for (const { it, i, held } of picks) {
        await over(`button.cm-tile[data-i="${i}"]`);
        const tip = await t.js(() => { const e = document.querySelector('.cm-tip'); return { on: e.classList.contains('is-on'), rows: [...e.querySelectorAll('dt')].map((d) => d.textContent), head: (e.querySelector('.cm-tip-h b') || {}).textContent, proofs: [...e.querySelectorAll('dd')].map((d) => d.textContent) }; });
        const rows = ['Uso no mês', ...(it.free ? ['Free tier'] : []), ...(it.how ? ['Como se conta'] : []), ...(held.length ? ['Proteções'] : [])];
        const planned = held.filter((g) => g.planned).every((g) => tip.proofs.some((p) => p.includes(`${g.name} (planejada)`)));
        t.ok(`the pointer on a tile (${rows.join(', ')}) opens its box with those rows`, tip.on && JSON.stringify(tip.rows) === JSON.stringify(rows) && tip.head === tagOf(c, it) && planned, tip);
        if (!done++) await t.shot('tile');
      }
      // a protection that is only planned: the tile says it has none yet
      const bare = c.items.map((it, i) => { const held = guards.filter((g) => g.holds.includes(idOf(it))); return held.length && held.every((g) => g.planned) ? i : -1; }).filter((i) => i >= 0);
      const said = await t.js(() => [...document.querySelectorAll('button.cm-tile')].filter((b) => b.querySelector('.cm-marks em')).map((b) => [Number(b.dataset.i), b.querySelector('.cm-marks em').textContent, b.querySelector('.cm-sr').textContent]));
      t.ok('a tile with only planned protections says «sem proteção ainda», and only those', said.length === bare.length && said.every(([i, word, sr]) => bare.includes(i) && word === 'sem proteção ainda' && sr.includes('Sem proteção até entrar:') && sr.includes('Proteções:')), [said, bare]);
    }),

    visit('deck', DECK, SLIDE, '?still&intro=0', async (t) => {
      const c = await data(t);
      const on = () => t.js(() => {
        const s = document.querySelector('.slide.on'), bar = document.querySelector('.deckbar').getBoundingClientRect();
        if (!s) return null;
        const panel = s.querySelector('.cm-panel, .cd-panel'), note = s.querySelector('.cm-note, .cd-source'), box = panel && panel.getBoundingClientRect();
        return {
          cls: s.className, sec: s.dataset.sec, title: (s.querySelector('.shead-t') || {}).textContent || null, sub: (s.querySelector('.shead-s') || {}).textContent || null,
          oneLine: s.querySelector('.shead-s') ? s.querySelector('.shead-s').offsetHeight < parseFloat(getComputedStyle(s.querySelector('.shead-s')).lineHeight) * 1.5 : null,
          kicker: s.querySelector('.kicker') ? `${s.querySelector('.kicker i').textContent} ${s.querySelector('.kicker b').textContent}` : null,
          room: panel ? Math.round(bar.top - Math.max(box.bottom, note.getBoundingClientRect().bottom)) : null,
          box: panel ? [box.left, box.top, box.width, box.height].map(Math.round) : null,
          tops: s.querySelector('.cm-frame') ? +(s.querySelector('.cm-frame').getBoundingClientRect().top - s.querySelector('.cm-rail .cm-k').getBoundingClientRect().top).toFixed(2) : null,
          foot: s.querySelector('.cm-side') ? +(s.querySelector('.cm-side').getBoundingClientRect().bottom - parseFloat(getComputedStyle(s.querySelector('.cm-side')).paddingBottom) - (s.querySelector('.cm-out') || s.querySelector('.cm-frame')).getBoundingClientRect().bottom).toFixed(2) : null,
          short: Boolean(s.querySelector('.cm-map.is-short')),
        };
      });
      await t.js(() => { document.querySelector('.secs a[data-sec="custos-e-finops"]').click(); return 1; });
      await wait(150);
      let s = await on();
      t.ok('the section opens with its title slide, the sub-title on one line', s.title === 'Custos e FinOps' && s.sub === 'Estimativa de custos da solução.' && s.oneLine, s);
      await t.key('ArrowRight'); await wait(150);
      const map = await on();
      t.ok('then the map, on one slide, above the bar, with the frame aligned to the cell', map.cls.includes('s-map') && map.kicker === '03.01 O custo em cada peça' && map.room >= 0 && Math.abs(map.tops) <= 1 && (map.short ? map.foot > 0 : Math.abs(map.foot) <= 1), map);
      const under = await t.js(() => [...document.querySelectorAll('.slide.on .cm-map:not(.cm-dense) .cm-tile')].filter((e) => e.querySelector('.cm-tag').getBoundingClientRect().top >= e.querySelector('.cm-ic').getBoundingClientRect().bottom - 1).map((e) => e.querySelector('.cm-tag').textContent));
      t.ok('map slide: every price stays beside its icon, so the names are level', !under.length, under);
      const slideTiles = await heights(t, '.slide.on');
      t.ok('map slide: no row of tiles is taller than 1.25 times its natural height', slideTiles.most <= 1.25, slideTiles);
      let fit = await whole(t);
      t.ok('map slide: nothing cut, outside its panel or over other words', fine(fit), fine(fit) ? '' : fit);
      await t.shot('map');
      for (let k = 0; k < c.scenarios.length; k++) {
        await t.key('ArrowRight'); await wait(150);
        s = await on();
        const d = await dial(t), e = expected(c, k);
        t.ok(`dial slide, step ${k + 1}: the stop of the data, above the bar, with the same edges as the map slide`, s.cls.includes('s-dial') && s.kicker === '03.02 A conta conforme o uso' && d.at === k && says(d, e) && s.room >= 0 && Math.abs(s.box[0] - map.box[0]) <= 1 && Math.abs(s.box[2] - map.box[2]) <= 1 && Math.abs(s.box[1] - map.box[1]) <= 1, [s, d]);
        fit = await whole(t);
        t.ok(`dial slide, step ${k + 1}: nothing cut, outside its panel or over other words`, fine(fit), fine(fit) ? '' : fit);
        await t.shot(`dial-${k + 1}`);
      }
      await t.key('ArrowRight'); await wait(150);
      s = await on();
      t.ok('one more → leaves the section', !s || s.sec !== 'custos-e-finops', s);
      await t.key('ArrowLeft'); await wait(150);
      t.ok('← comes back to the last stop', (await dial(t)).at === c.scenarios.length - 1);
    }),

    visit('phone', PAGE, PHONE, '?still&intro=0', async (t) => {
      await open(t, PAGE, PHONE.width, PHONE.height, '?still&intro=0');
      const c = await data(t);
      const g = await lines(t);
      t.ok('on a phone the two cells of the map stack, the bill first, and the panels keep the same edges', g.stacked && Math.abs(g.foot) <= 1 && siblings(g) && g.side <= 0, g);
      for (let k = 0; k < c.scenarios.length; k++) {
        await t.js((i) => { document.querySelectorAll('.cd-stop')[i].click(); return 1; }, k);
        await wait(80);
        const fit = await whole(t);
        t.ok(`phone, stop ${k + 1}: nothing cut, nothing outside its panel or over other words, no sideways scroll`, fine(fit), fine(fit) ? '' : fit);
      }
      await toView(t, '.cm-frame'); await t.shot('phone-map');
      await toView(t, '.cd-read'); await t.shot('phone-dial');
      await open(t, PAGE, NARROW.width, NARROW.height, '?still&intro=0');
      const fit = await whole(t);
      t.ok(`${NARROW.width} wide: nothing cut, every word inside its tile or panel, no sideways scroll`, fine(fit), fine(fit) ? '' : fit);
      await toView(t, '.cm-frame'); await t.shot('narrow-map');
    }),
  ];
};
