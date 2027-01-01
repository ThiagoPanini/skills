// The «Custos e FinOps» section: its title, then two layers, both told from the key «cost» of the data.
// 03.01 O custo em cada peça. The «map»: the place where the project runs, drawn as section 02 draws it, with a price on each
//       piece and the marks of what protects it. One panel in two cells: on the left the bill of the expected month (the first
//       scenario), the limit and the protections; on the right the provider's frame with one tile per item, the dearest first.
// 03.02 A conta conforme o uso. The «dial»: the stops are the project's own scenarios and the wall is the limit. One panel in
//       three bands: the stops (the choice walks by itself, as in section 01), the reading (the bill and its bar on the left,
//       what pays on the right) and the foot (what the stop means, and what protects the bill).
// The data:
//   unit, source                              the currency and where the prices come from
//   limit      { value, alert, note }         optional: the ceiling of the month and the warning before it
//   items      [{ block | id, name, sub, icon, what, free, how }]    an item that is a block of the technical drawing takes its
//                                             names and its icon from it
//   scenarios  [{ id, name, text, note, values, without }]          values by item, up to four places: what is charged is never zero;
//                                             without: protections the scenario supposes are not there
//   guards     [{ id, name, text, holds, planned }]                 the protections; holds: ids of items, none means the whole bill
// On the slides there is the title, one slide for each layer, and in the second one each key press walks to the next stop. In the
// address: «stop=1» opens the second stop, «auto=0» holds the clock. Nothing here is particular to a project.
(window.PL_VIEWS = window.PL_VIEWS || []).push((() => {
  'use strict';
  const { esc, clamp, seen } = window.PL;
  const KIT = JSON.parse(document.getElementById('diagram').textContent);
  const query = new URLSearchParams(location.search);
  const SEC = { n: '03', id: 'custos-e-finops', key: 'cost', name: 'Custos e FinOps', sub: 'Estimativa de custos da solução.' };
  const PARTS = ['O custo em cada peça', 'A conta conforme o uso'];
  const GROW = 1.25;                                     // how far a row of tiles may grow past its natural height
  const head = () => window.PL.head(SEC);
  const kicker = (i) => window.PL.kicker(SEC, i, PARTS[i]);

  /* ---------- helpers ---------- */
  const cents = (v) => Math.round(v * 100) / 100;
  const pays = (v) => v > 0;                             // anything charged, however little
  const tiny = (v) => pays(v) && cents(v) === 0;         // under half a cent: the bill would not show a cent of it
  // «0,57», «1.240»: two places under a thousand, none from there on
  const fig = (v) => cents(v).toLocaleString('pt-BR', v >= 1000 ? { maximumFractionDigits: 0 } : { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  // an amount or a price as it is written: what is under half a cent says so, «< 0,01», instead of turning into zero
  const amount = (v) => (tiny(v) ? `< ${fig(.01)}` : fig(v));
  const money = (m, v) => (tiny(v) ? `< ${m.unit} ${fig(.01)}` : `${m.unit} ${fig(v)}`);
  // a large number with its separators marked, so the stylesheet draws them closer to the figures; its text is still the number
  const split = (s) => esc(s).replace(/[.,]/g, '<i>$&</i>');
  // the limit and the alert are round numbers most of the time: «US$ 5», not «US$ 5,00»
  const short = (m, v) => `${m.unit} ${v % 1 ? fig(v) : v.toLocaleString('pt-BR')}`;
  const alerts = (m) => Boolean(m.limit && m.limit.alert < m.limit.value);
  // the level of a total: under the warning, from the warning on, from the ceiling on
  const level = (limit, v) => (!limit ? 'calm' : (cents(v) >= limit.value ? 'over' : (cents(v) >= limit.alert ? 'warn' : 'calm')));
  const stateWords = (m, lv) => (!m.limit ? '' : {
    calm: alerts(m) ? 'dentro do aviso' : 'dentro do teto',
    warn: `passou do aviso de ${short(m, m.limit.alert)}`,
    over: `passou do teto de ${short(m, m.limit.value)}`,
  }[lv]);
  const mark = (ic) => `<svg class="pv" viewBox="0 0 ${ic.box} ${ic.box}" aria-hidden="true"><rect width="${ic.box}" height="${ic.box}" fill="${ic.bg}"/><g fill="${ic.ink}">${ic.g}</g></svg>`;
  const glyph = (name) => `<svg class="ln" viewBox="0 0 24 24" aria-hidden="true">${KIT.glyphs[name] || KIT.glyphs.none}</svg>`;
  const blocksOf = (lanes) => (lanes || []).flatMap((l) => (l.lanes ? blocksOf(l.lanes) : l.blocks || []));

  /* ---------- where the project runs, as the technical drawing says it: the frame, and which items stand in it ---------- */
  // Without a provider there is one plain frame, with everything that is paid in it: it is named for that, and not for a place.
  // With a provider, what is not drawn inside its frames is outside.
  const placeOf = (tech) => {
    const p = tech && tech.provider ? KIT.providers[tech.provider] : null;
    if (!p) return { title: 'O que entra na conta', within: () => true };
    const drawn = new Set(), inside = new Set(), external = new Set();
    let title = '', framed = false;
    const walk = (list, within) => (list || []).forEach((it) => {
      if (it.lanes) {
        const own = Boolean(p.frames[it.frame]);                                 // a frame of the provider, not a plain group
        if (own) framed = true;
        if (it.frame === p.mark && !title) title = it.title;
        walk(it.lanes, within || own);
      } else (it.blocks || []).forEach((b) => { drawn.add(b.id); if (b.external) external.add(b.id); else if (within) inside.add(b.id); });
    });
    walk(tech.lanes, false);
    const f = p.frames[p.mark] || {};
    return { title: title || `${p.name} Cloud`, tone: f.tone, icon: f.icon, within: (id) => drawn.has(id) && (framed ? inside.has(id) : !external.has(id)) };
  };

  /* ---------- the data, made ready ----------
     unit, source, place
     order      the items as both layers list them: the dearest of the first stop first, then the order of the data
     limit      { value, alert, note } or null; without a warning of its own, alert is the value itself
     items      [{ id, name, sub, twin, icon, tone, service, what, free, how }]: name is the service («Route 53») and sub the
                resource when the item is a block; twin: another item has the same name; icon is HTML; tone is the colour of the
                service's official icon, or null
     scenarios  [{ id, name, text, note, values, total, level, without }]: values follow the order of items
     guards     [{ id, name, text, holds, planned }] */
  const model = (data) => {
    const c = data.cost;
    const tech = ((data.architecture || {}).components || {}).technical;
    const blocks = Object.fromEntries(blocksOf(tech && tech.lanes).map((b) => [b.id, b]));
    const services = ((tech && KIT.providers[tech.provider]) || {}).services || {};
    const limit = c.limit ? { alert: c.limit.value, note: '', ...c.limit } : null;
    const items = c.items.map((it) => {
      const b = blocks[it.block] || null;
      const s = b && b.service ? services[b.service] : null;
      return {
        id: it.block || it.id, service: Boolean(s), tone: s ? s.bg : null,
        name: s ? s.name : (b ? b.name : it.name), sub: s ? b.name : (b ? b.role || '' : it.sub || ''),
        icon: s ? mark(s) : glyph(b ? b.icon : it.icon), what: it.what || '', free: it.free || '', how: it.how || '',
      };
    });
    const scenarios = c.scenarios.map((sc) => {
      const values = items.map((it) => Number((sc.values || {})[it.id]) || 0);
      const total = values.reduce((a, v) => a + v, 0);           // of the real values: rounded only when written and compared
      return { id: sc.id, name: sc.name, text: sc.text || '', note: sc.note || '', values, total, level: level(limit, total), without: sc.without || [] };
    });
    // No two items may read the same. Where a name repeats (three buckets, two functions) the second line tells them apart, and
    // takes the place of the name wherever there is room for one line only; if even that repeats, they are numbered
    const names = items.reduce((n, it) => n.set(it.name, (n.get(it.name) || 0) + 1), new Map()), read = new Map();
    items.forEach((it) => {
      it.twin = Boolean(it.sub) && names.get(it.name) > 1;
      const key = it.twin ? 'sub' : 'name', word = it[key], n = (read.get(word) || 0) + 1;
      read.set(word, n);
      if (n > 1) it[key] = `${word} (${n})`;
    });
    const first = scenarios[0].values;
    const order = items.map((_, i) => i).sort((a, b) => first[b] - first[a] || a - b);
    return {
      unit: c.unit, source: c.source, limit, items, order, scenarios, place: placeOf(tech),
      guards: (c.guards || []).map((g) => ({ id: g.id, name: g.name, text: g.text || '', holds: g.holds || [], planned: Boolean(g.planned) })),
    };
  };

  /* =================================================== 03.01: the map =================================================== */
  const MAP = (() => {
    const TILE = 148, GAP = 10, PHONE = 520;                                     // px: the least width of a tile, the room between two
    const hintOf = () => `${matchMedia('(hover: none)').matches ? 'Toque' : 'Passe o mouse'} para ver o que cada uma protege`;

    /* ---------- the expected month, piece by piece ---------- */
    const read = (m) => {
      const sc = m.scenarios[0];
      const guards = m.guards.map((g, i) => ({ ...g, i, wide: !g.holds.length }));   // wide: it watches the whole bill
      const list = m.order.map((i) => {
        const it = m.items[i], value = sc.values[i];
        const holders = guards.filter((g) => g.holds.includes(it.id));
        return { ...it, i, value, paid: pays(value), share: sc.total > 0 ? value / sc.total : 0, holders, exposed: holders.length > 0 && holders.every((g) => g.planned) };
      });
      return { sc, guards, list };
    };
    // what costs nothing: a free tier covers it, or it is simply not charged
    const nothing = (t) => (t.free ? 'free tier' : 'sem custo');
    const share = (v) => (v * 100 < 1 ? '<1%' : `${v < 1 ? Math.min(99, Math.round(v * 100)) : 100}%`);
    const until = (t) => `Sem proteção até entrar: ${t.holders.map((g) => g.name).join(', ')}`;

    /* ---------- the left cell: the bill, the limit, the protections ---------- */
    const meter = (m, sc) => {
      const L = m.limit;
      if (!L) return '';
      const fill = clamp(sc.total / L.value, 0, 1) * 100;
      const warning = alerts(m) ? clamp(L.alert / L.value, 0, 1) * 100 : null;
      const cap = `<em>${esc(short(m, L.value))}</em>`, first = warning === null ? '' : `<em>${esc(short(m, L.alert))}</em>`;
      const said = {
        calm: `Teto de ${cap}${first && ` · aviso em ${first}`}`,
        warn: `<b>Passou do aviso de ${first}</b> · teto de ${cap}`,
        over: `<b>Bateu no teto de ${cap}</b>${first && ` · aviso em ${first}`}`,
      }[sc.level];
      return `<div class="cm-limit is-${sc.level}"${L.note ? ` title="${esc(L.note)}"` : ''}>
          <div class="cm-meter" aria-hidden="true">${sc.total > 0 ? `<span class="cm-fill" style="width:${fill.toFixed(2)}%"></span>` : ''}${warning === null ? '' : `<i class="cm-tick" style="left:${warning.toFixed(2)}%"></i>`}</div>
          <p>${said}</p>
        </div>`;
    };
    const guard = (g, warn, live) => {
      const tags = `${g.planned ? `<i class="cm-when${warn ? ' is-warn' : ''}">planejada</i>` : ''}${g.wide ? '<i class="cm-when is-wide">a conta toda</i>' : ''}`;
      const inner = `<span class="cm-g-i" aria-hidden="true">${glyph('shield')}</span><span class="cm-g-n">${esc(g.name)}${tags}</span>${g.text ? `<span class="cm-g-t">${esc(g.text)}</span>` : ''}`;
      const cls = `cm-g${g.planned ? ' is-planned' : ''}`;
      return `<li>${live ? `<button type="button" class="${cls}" data-g="${g.i}" aria-pressed="false">${inner}</button>` : `<div class="${cls}" data-g="${g.i}">${inner}</div>`}</li>`;
    };
    const rail = (m, v, live) => {
      const exposing = new Set(v.list.filter((t) => t.exposed).flatMap((t) => t.holders.map((g) => g.i)));
      return `<div class="cm-rail">
        <div class="cm-bill">
          <p class="cm-k">Conta do mês</p>
          <p class="cm-total"><small>${esc(m.unit)} </small><span class="cm-n">${split(amount(v.sc.total))}</span></p>
          ${v.sc.text ? `<p class="cm-basis">com ${esc(v.sc.text)}</p>` : ''}
          ${meter(m, v.sc)}
        </div>
        ${v.guards.length ? `<div class="cm-guards">
          <h4 class="cm-k">Proteções de custo</h4>
          ${live ? `<p class="cm-hint">${hintOf()}</p>` : ''}
          <ul>${v.guards.map((g) => guard(g, exposing.has(g.i), live)).join('')}</ul>
        </div>` : ''}
      </div>`;
    };

    /* ---------- a tile: the icon, the price tag, what it is, its share of the bill and what protects it ---------- */
    const shield = (g, warn) => `<i class="cm-m${g.planned ? ' is-planned' : ''}${warn ? ' is-warn' : ''}" data-g="${g.i}">${glyph('shield')}</i>`;
    const tile = (m, t, k, live) => {
      const tag = t.paid ? `<span class="cm-tag is-paid">${esc(money(m, t.value))}</span>` : `<span class="cm-tag">${nothing(t)}</span>`;
      const bar = t.paid ? `<span class="cm-share" aria-hidden="true"><span class="cm-track"><i style="width:${(t.share * 100).toFixed(2)}%;background:${t.tone || 'var(--t-2)'}"></i></span><b>${share(t.share)}</b></span>` : '';
      const said = [t.holders.length ? `Proteções: ${t.holders.map((g) => g.name).join(', ')}` : '', t.exposed ? until(t) : ''].filter(Boolean).join('. ');
      const inner = `<span class="cm-top"><span class="cm-ic${t.service ? ' is-svc' : ''}" aria-hidden="true">${t.icon}</span>${tag}</span>
          <span class="cm-name">${esc(t.name)}</span>${t.sub ? `<span class="cm-sub">${esc(t.sub)}</span>` : ''}
          <span class="cm-end">${bar}<span class="cm-marks" aria-hidden="true">${t.holders.map((g) => shield(g, t.exposed)).join('')}${t.exposed ? '<em>sem proteção ainda</em>' : ''}</span></span>${said ? `<span class="cm-sr">${esc(said)}</span>` : ''}`;
      const cls = `cm-tile${t.paid ? ' is-paid' : ''}${t.twin ? ' is-twin' : ''}`;
      return `<li style="--i:${k}">${live ? `<button type="button" class="${cls}" data-i="${t.i}">${inner}</button>` : `<div class="${cls}">${inner}</div>`}</li>`;
    };

    /* ---------- how many columns: the most that fit, or one or two less when that leaves the last row less empty ---------- */
    const best = (n, max, min) => {
      let pick = max, top = -1;
      for (let c = Math.max(1, min); c <= max; c++) {
        const score = ((n % c) || c) / c + c * .001;
        if (score > top) { top = score; pick = c; }
      }
      return pick;
    };
    // on a slide there is no measuring: three rows at most for a group, six columns at most
    const slideCols = (n) => {
      if (n <= 4) return Math.max(3, n);
      const min = Math.min(6, Math.max(3, Math.ceil(n / 3)));
      let pick = min, top = -1;
      for (let c = min; c <= 6; c++) {
        const score = ((n % c) || c) / c - (c - min) * .1;
        if (score > top) { top = score; pick = c; }
      }
      return pick;
    };
    // the same number of columns for every group, so that the tiles are all as wide
    const columns = (map) => {
      const grids = [...map.querySelectorAll('.cm-grid')];
      const n = Math.max(0, ...grids.map((g) => g.children.length)), w = grids.length ? grids[0].clientWidth : 0;
      if (!n || !w) return;
      const tag = Math.max(0, ...[...map.querySelectorAll('.cm-tag')].map((e) => e.offsetWidth));
      const least = Math.max(TILE, tag + 40 + 8 + 28);                             // the icon and the longest price stay side by side
      const max = Math.max(1, Math.min(n, Math.floor((w + GAP) / (least + GAP))));
      const cols = w < PHONE ? Math.min(2, n) : best(n, max, Math.max(Math.min(n, 2), max - 2));
      grids.forEach((g) => g.style.setProperty('--cols', cols));
    };

    /* ---------- the map: one panel in two cells, and under it where the figures come from ---------- */
    const draw = (m, live) => {
      const v = read(m), at = m.place;
      const inside = v.list.filter((t) => at.within(t.id)), outside = v.list.filter((t) => !at.within(t.id));
      // when nothing that is paid stands in the frame of the place, what there is stands in a plain one
      const boxed = inside.length ? { at, list: inside, rest: outside } : { at: { title: 'Na conta' }, list: outside, rest: [] };
      const grid = (list, from) => `<ul class="cm-grid">${list.map((t, k) => tile(m, t, from + k, live)).join('')}</ul>`;
      const marked = v.list.flatMap((t) => t.holders);
      const legend = [
        marked.some((g) => !g.planned) ? `<span><i class="cm-m">${glyph('shield')}</i>proteção ativa</span>` : '',
        marked.some((g) => g.planned) ? `<span><i class="cm-m is-planned">${glyph('shield')}</i>proteção planejada</span>` : '',
        !live && v.list.some((t) => t.exposed) ? `<span class="cm-lg-bare"><i class="cm-m is-planned is-warn">${glyph('shield')}</i>sem proteção ainda</span>` : '',      // shown only when the tiles lie down: they have no room for the words
      ].join('');
      return `<div class="cm-map"${live ? '' : ` style="--cols:${slideCols(Math.max(boxed.list.length, boxed.rest.length))}"`}>
        <div class="cm-panel">
          ${rail(m, v, live)}
          <div class="cm-side">
            <div class="cm-frame${boxed.at.tone ? '' : ' is-plain'}"${boxed.at.tone ? ` style="--tone:${boxed.at.tone}"` : ''}>
              <div class="cm-frame-h"><p class="cm-frame-t">${boxed.at.icon ? mark(boxed.at.icon) : ''}<span>${esc(boxed.at.title)}</span></p>${legend ? `<p class="cm-legend">${legend}</p>` : ''}</div>
              ${grid(boxed.list, 0)}
            </div>
            ${boxed.rest.length ? `<div class="cm-out"><p class="cm-k">Também na conta</p>${grid(boxed.rest, boxed.list.length)}</div>` : ''}
          </div>
        </div>
        ${m.source ? `<p class="cm-note">${esc(m.source)}</p>` : ''}
        <div class="cm-tip" id="cm-tip" role="status"></div>
      </div>`;
    };

    /* ---------- the small box of a tile ---------- */
    const words = (m, t) => {
      const k = t.service ? t.name : t.sub, h = t.service ? t.sub || t.name : t.name;
      const row = (name, text) => (text ? `<div><dt>${name}</dt><dd>${esc(text)}</dd></div>` : '');
      const rows = row('Uso no mês', t.what) + row('Free tier', t.free) + row('Como se conta', t.how)
        + row('Proteções', t.holders.map((g) => `${g.name}${g.planned ? ' (planejada)' : ''}`).join(' · '));
      return `${k ? `<p class="cm-tip-k">${esc(k)}</p>` : ''}<p class="cm-tip-h"><span>${esc(h)}</span><b>${esc(t.paid ? money(m, t.value) : nothing(t))}</b></p>${rows ? `<dl>${rows}</dl>` : ''}${t.exposed ? `<p class="cm-tip-w">${esc(until(t))}</p>` : ''}`;
    };
    // the small box of a protection written in one line: what it does
    const guardWords = (g) => `<p class="cm-tip-k">${g.planned ? 'Proteção planejada' : 'Proteção ativa'}</p><p class="cm-tip-h"><span>${esc(g.name)}</span></p>${g.text ? `<p class="cm-tip-t">${esc(g.text)}</p>` : ''}`;
    // beside the tile, where it covers least of what is lit and stays on the screen
    const hang = (map, el, near) => {
      const box = map.querySelector('.cm-tip');
      const base = map.getBoundingClientRect(), k = base.width / map.offsetWidth || 1;
      const R = (e) => { const r = e.getBoundingClientRect(); return { x: (r.left - base.left) / k, y: (r.top - base.top) / k, w: r.width / k, h: r.height / k }; };
      const b = R(el), w = box.offsetWidth, h = box.offsetHeight, W = map.offsetWidth, H = map.offsetHeight, gap = 10;
      const top = Math.max(0, (64 - base.top) / k), foot = Math.min(H, (innerHeight - base.top) / k);       // under the top bar, above the foot of the window
      const xs = [b.x + b.w / 2 - w / 2, b.x, b.x + b.w - w], ys = [b.y, b.y + b.h - h, b.y + b.h / 2 - h / 2];
      const spots = [...ys.map((y) => [b.x + b.w + gap, y]), ...ys.map((y) => [b.x - gap - w, y]), ...xs.map((x) => [x, b.y + b.h + gap]), ...xs.map((x) => [x, b.y - gap - h])]
        .map(([x, y]) => [clamp(x, 0, Math.max(0, W - w)), y]);
      const over = (a, x, y) => Math.max(0, Math.min(x + w, a.x + a.w) - Math.max(x, a.x)) * Math.max(0, Math.min(y + h, a.y + a.h) - Math.max(y, a.y));
      const busy = near.map(R);
      const cost = ([x, y], i) => over(b, x, y) * 50 + busy.reduce((s, a) => s + over(a, x, y), 0) + (Math.max(0, top - y) + Math.max(0, y + h - foot)) * w * 3 + i;
      const at = spots.map((s, i) => [s, cost(s, i)]).sort((p, q) => p[1] - q[1])[0][0];
      box.style.left = `${at[0].toFixed(0)}px`; box.style.top = `${at[1].toFixed(0)}px`;
    };

    /* ---------- what is lit: a protection lights what it holds, a tile lights what protects it ---------- */
    const wire = (map, m) => {
      const v = read(m), by = new Map(v.list.map((t) => [String(t.i), t]));
      const tiles = [...map.querySelectorAll('button.cm-tile')], rows = [...map.querySelectorAll('button.cm-g')];
      const tip = map.querySelector('.cm-tip');
      let held = null;
      const show = (el) => {
        const t = el && el.dataset.i !== undefined ? by.get(el.dataset.i) : null;
        const g = el && el.dataset.g !== undefined ? v.guards[Number(el.dataset.g)] : null;
        if (el) map.classList.remove('is-waiting');                                // touched before the tiles came: they are there at once
        map.classList.toggle('cm-lit', Boolean(el));
        tiles.forEach((b) => {
          const own = by.get(b.dataset.i);
          b.classList.toggle('is-on', Boolean((g && (g.wide || own.holders.includes(g))) || b === el));
          b.classList.toggle('is-at', b === el);
          b.querySelectorAll('.cm-m').forEach((x) => x.classList.toggle('is-hot', Boolean(g && Number(x.dataset.g) === g.i)));
          if (b === el) b.setAttribute('aria-describedby', 'cm-tip'); else b.removeAttribute('aria-describedby');
        });
        rows.forEach((b) => {
          const own = v.guards[Number(b.dataset.g)], on = Boolean((g && own === g) || (t && t.holders.includes(own)));
          b.classList.toggle('is-on', on);
          b.classList.toggle('is-dim', Boolean(el) && !on && !(t && own.wide));     // one that watches it all is neither lit nor put out by a tile
        });
        const said = t ? words(m, t) : (g && map.classList.contains('is-compact') ? guardWords(g) : '');
        tip.classList.toggle('is-on', Boolean(said));
        if (!said) return;
        tip.innerHTML = said;
        hang(map, el, (t ? rows : tiles).filter((b) => b.classList.contains('is-on')));
      };
      const hold = (el) => { held = el; rows.forEach((b) => b.setAttribute('aria-pressed', b === el)); };
      [...tiles, ...rows].forEach((b) => {
        b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') show(b); });
        b.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') show(held); });
        b.addEventListener('focus', () => { if (b.matches(':focus-visible')) show(b); });
        b.addEventListener('blur', () => show(held));
        // a click or a touch holds it; the next one on the same thing lets it go
        b.addEventListener('click', () => { const off = held === b; hold(off ? null : b); show(off ? null : b); });
      });
      map.addEventListener('click', (e) => { if (!e.target.closest('button')) { hold(null); show(null); } });
      map.addEventListener('keydown', (e) => { if (e.key === 'Escape') { hold(null); show(null); } });
    };

    /* ---------- it comes once, when it is on screen: the tiles, their tags, the bars; and the total counts up ---------- */
    const count = (el, to) => {
      const last = amount(to), t0 = performance.now(), len = 900;
      const places = to >= 1000 ? 0 : 2;
      const step = (now) => {
        const p = clamp((now - t0) / len, 0, 1);
        if (p === 1) { el.innerHTML = split(last); return; }
        el.innerHTML = split((to * (1 - (1 - p) ** 3)).toLocaleString('pt-BR', { minimumFractionDigits: places, maximumFractionDigits: places }));
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    /* ---------- the two cells of the site ---------- */
    // They end together while that asks of a row of tiles no more than a quarter over its natural height. Past that, the
    // protections are written one line each, their words going to a small box; and if the left cell is still the taller one, the
    // frame keeps the height its tiles ask and stands at the top: a shorter frame is better than hollow tiles.
    const across = (el) => getComputedStyle(el).gridTemplateColumns.split(' ').length;
    const balance = (map) => {
      const panel = map.querySelector('.cm-panel'), rail = map.querySelector('.cm-rail'), side = map.querySelector('.cm-side'), grid = side.querySelector('.cm-frame > .cm-grid');
      map.classList.remove('is-compact', 'is-short');
      map.style.removeProperty('--row');
      if (across(panel) < 2) return;                                             // narrow: the cells are one over the other
      map.classList.add('is-natural');                                           // each cell as tall as what it holds
      const row = Math.max(...[...grid.children].map((li) => li.offsetHeight));
      const give = (GROW - 1) * row * Math.ceil(grid.children.length / across(grid));
      const over = () => rail.offsetHeight > side.offsetHeight + give;
      if (over()) map.classList.add('is-compact');
      if (over()) { map.classList.add('is-short'); map.style.setProperty('--row', `${Math.floor(row * GROW)}px`); }
      map.classList.remove('is-natural');
    };

    /* ---------- a slide has one height, whatever the data: both cells are tried until what they hold fits ---------- */
    const fitSlide = (map) => {
      const panel = map.querySelector('.cm-panel'), rail = map.querySelector('.cm-rail'), side = map.querySelector('.cm-side');
      const tall = (el) => el.scrollHeight > el.clientHeight + 1;
      const px = (el, ...of) => { const st = getComputedStyle(el); return of.reduce((a, p) => a + (parseFloat(st[p]) || 0), 0); };
      map.classList.remove('is-compact', 'is-short', 'is-snug', 'cm-dense', 'cm-stack', 'cm-slim', 'cm-tiny');
      panel.classList.remove('is-tight');
      rail.style.removeProperty('--z');

      // the right cell: the rows of tiles share what is left of it after the head of the frame and the label of what stands
      // outside. Tiles that do not fit standing lie down; lying, the shields take a line of their own, then the second name goes,
      // then the type gets smaller. Each way is tried with the columns that leave the fewest holes and then with others
      const grids = [...side.querySelectorAll('.cm-grid')];
      const frame = side.querySelector('.cm-frame'), out = side.querySelector('.cm-out');
      const first = slideCols(Math.max(...grids.map((g) => g.children.length)));
      const outer = (el) => el.offsetHeight + px(el, 'marginTop', 'marginBottom');
      let each = 0;                                                             // the height a row gets when the rows fill the cell
      const share = (cols) => {
        map.style.setProperty('--cols', cols);
        const rows = grids.map((g) => Math.ceil(g.children.length / cols));
        const chrome = px(frame, 'paddingTop', 'paddingBottom', 'borderTopWidth', 'borderBottomWidth') + outer(frame.querySelector('.cm-frame-h'))
          + (out ? px(out, 'marginTop') + outer(out.querySelector('.cm-k')) : 0)
          + rows.reduce((a, r) => a + (r - 1) * px(grids[0], 'rowGap'), 0);
        const room = side.clientHeight - px(side, 'paddingTop', 'paddingBottom') - chrome;
        each = Math.floor(room / rows.reduce((a, r) => a + r, 0));
        map.style.setProperty('--h', `${Math.min(250, each)}px`);
      };
      // nothing passes its tile and nothing is drawn over anything else
      const clean = (t) => {
        if (tall(t)) return false;
        const box = t.getBoundingClientRect();
        const parts = [...t.querySelectorAll('.cm-ic, .cm-tag, .cm-name, .cm-sub, .cm-marks, .cm-share b, .cm-track')]
          .map((e) => e.getBoundingClientRect()).filter((r) => r.width && r.height);
        return parts.every((a, i) => a.right <= box.right + .5 && a.bottom <= box.bottom + .5
          && parts.slice(i + 1).every((b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) < 1 || Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) < 1));
      };
      const fits = () => !tall(side) && [...side.querySelectorAll('.cm-tile')].every(clean);
      const some = [...new Set([first, 6, 5, 4, 7, 3])];
      const ways = [['', [first]], ['cm-dense', some], ['cm-dense cm-stack', some], ['cm-dense cm-slim', some], ['cm-dense cm-slim cm-stack', some], ['cm-dense cm-slim cm-stack cm-tiny', some]];
      const found = ways.some(([classes, columnsOf]) => {
        map.classList.remove('cm-dense', 'cm-stack', 'cm-slim', 'cm-tiny');
        if (classes) map.classList.add(...classes.split(' '));
        return columnsOf.some((cols) => { share(cols); return fits(); });
      });
      if (!found) share(first);
      // a price too long to stay beside its icon («< US$ 0,01» in a narrow tile): icons and tags get smaller, so the names stay level
      const dropped = (t) => t.querySelector('.cm-tag').getBoundingClientRect().top >= t.querySelector('.cm-ic').getBoundingClientRect().bottom - 1;
      if (!map.classList.contains('cm-dense') && [...side.querySelectorAll('.cm-tile')].some(dropped)) map.classList.add('is-snug');

      // no row grows more than a quarter over its natural height: past that, the frame is as tall as its tiles ask, at the top
      map.classList.add('is-content');
      const natural = Math.max(...[...side.querySelectorAll('.cm-tile')].map((t) => t.offsetHeight));
      map.classList.remove('is-content');
      const h = Math.min(250, each, Math.floor(natural * GROW));
      map.style.setProperty('--h', `${h}px`);
      map.classList.toggle('is-short', h < each);

      // the left cell: whole when it is no taller than the right one and the slide holds it; else one line for each protection,
      // then smaller type, and at last all of it drawn smaller
      const high = (el) => { map.classList.add('is-natural'); const v = el.offsetHeight; map.classList.remove('is-natural'); return v; };
      if (tall(rail) || high(rail) > high(side) + 1) map.classList.add('is-compact');
      if (tall(rail)) panel.classList.add('is-tight');
      for (let z = .95; tall(rail) && z > .6; z -= .05) rail.style.setProperty('--z', z.toFixed(2));
      const compact = map.classList.contains('is-compact');
      map.querySelectorAll('.cm-g').forEach((el) => { if (compact) el.tabIndex = 0; else el.removeAttribute('tabindex'); });
    };

    // on a slide nothing lights; a protection written in one line still says what it does, a pointer, a key or a tap away
    const tell = (map, m) => {
      const tip = map.querySelector('.cm-tip');
      let held = null;
      const show = (el) => {
        const on = Boolean(el) && map.classList.contains('is-compact');
        tip.classList.toggle('is-on', on);
        if (!on) return;
        tip.innerHTML = guardWords(m.guards[Number(el.dataset.g)]);
        hang(map, el, []);
      };
      map.querySelectorAll('.cm-g').forEach((el) => {
        el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') show(el); });
        el.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') show(held); });
        el.addEventListener('focus', () => { if (el.matches(':focus-visible')) show(el); });
        el.addEventListener('blur', () => show(held));
        el.addEventListener('click', () => { held = held === el ? null : el; show(held); });
      });
      map.addEventListener('keydown', (e) => { if (e.key === 'Escape') { held = null; show(null); } });
    };
    const mount = (map, m, opts) => {
      if (opts.deck) { fitSlide(map); document.fonts.ready.then(() => fitSlide(map)); tell(map, m); return; }
      const fit = () => { columns(map); balance(map); };
      let wide = 0;
      new ResizeObserver(() => { if (map.clientWidth !== wide) { wide = map.clientWidth; requestAnimationFrame(fit); } }).observe(map);
      fit(); document.fonts.ready.then(fit);
      wire(map, m);
      if (opts.frozen) return;
      // the bill and its limit start when the total is on screen, the tiles when the frame is: on a phone one is far above the other
      const bill = map.querySelector('.cm-bill'), total = map.querySelector('.cm-n'), to = read(m).sc.total;
      total.innerHTML = split(fig(0)); bill.classList.add('is-waiting');
      seen(total, 1, () => { bill.classList.replace('is-waiting', 'is-run'); count(total, to); });
      map.classList.add('is-waiting');
      seen(map.querySelector('.cm-frame'), map.clientWidth < PHONE ? .12 : .33, () => {
        map.classList.replace('is-waiting', 'is-run');
        setTimeout(() => map.classList.remove('is-run'), 1400 + m.items.length * 40);
      });
    };

    return { draw, mount };
  })();

  /* =================================================== 03.02: the dial =================================================== */
  const DIAL = (() => {
    const WALKS = query.get('auto') !== '0';
    const HINT = 'Clique para alternar';
    const GONE = 'sem ela';                               // the tag of a protection that a scenario supposes is not there
    const GONE_WORDS = 'Este cenário supõe que ela não existe.';
    const SPAN = 700;                                     // how long a number counts and the bar moves (the same in the stylesheet)
    let open = Math.max(0, Math.floor(Number(query.get('stop'))) || 0);      // the chosen stop; survives a redraw

    /* ---------- the colour of each item: the one of its service's icon ---------- */
    // Two items of the same colour take two steps of it, so the bar and the list can still tell them apart. No tone: a grey.
    const GREYS = [72, 46, 30, 58, 38].map((a) => `rgb(247 248 248 / ${a / 100})`);
    const STEPS = [(c) => c, (c) => `color-mix(in srgb, ${c} 52%, #fff)`, (c) => `color-mix(in srgb, ${c} 56%, #07080A)`, (c) => `color-mix(in srgb, ${c} 28%, #fff)`];
    const facts = (m) => {
      const listed = m.items.map((_, i) => m.scenarios.some((s) => pays(s.values[i])));      // pays in some stop: it has a row
      const used = {}, colour = [];
      let grey = 0;
      m.order.forEach((i) => {
        const it = m.items[i];
        if (!listed[i]) colour[i] = it.tone || GREYS[0];
        else if (!it.tone) colour[i] = GREYS[grey++ % GREYS.length];
        else { used[it.tone] = (used[it.tone] || 0) + 1; colour[i] = STEPS[(used[it.tone] - 1) % STEPS.length](it.tone); }
      });
      // what costs nothing in some stop has a place in the line at the foot of the list, named for what those items are
      const idle = m.items.filter((_, i) => m.scenarios.some((s) => !pays(s.values[i])));
      const idleName = idle.every((it) => it.free) ? 'Free tier' : (idle.some((it) => it.free) ? 'Free tier ou sem custo' : 'Sem custo');
      return { listed, colour, idle: idle.length > 0, idleName, most: Math.max(1, ...m.scenarios.map((s) => s.values.filter(pays).length)) };
    };
    // how tight the rows of the list must be for the longest stop to fit
    const dense = (f, deck) => (f.most <= (deck ? 5 : 6) ? 'full' : (f.most <= (deck ? 8 : 9) ? 'compact' : 'two'));

    /* ---------- the bar ---------- */
    const scaleOf = (m, s) => (m.limit ? Math.max(m.limit.value, s.total) : s.total) * 1.08 || 1;
    // where each item starts on the scale and how wide it is, from 0 to 1. Every item that pays is seen: one too thin to show
    // takes a sliver from the widest, so the bar still ends at the total
    const MIN = .006;
    const parts = (m, s) => {
      const full = scaleOf(m, s);
      const w = s.values.map((v) => (pays(v) ? v / full : 0));
      let owed = 0;
      w.forEach((x, i) => { if (x && x < MIN) { owed += MIN - x; w[i] = MIN; } });
      if (owed) { const big = w.indexOf(Math.max(...w)); w[big] = Math.max(MIN, w[big] - owed); }
      const where = [];
      let at = 0;
      m.order.forEach((i) => { where[i] = [at, w[i]]; at += w[i]; });
      return where;
    };

    /* ---------- the drawing: everything that any stop needs is there, and show() says what this one shows ---------- */
    const icon = (it, cls) => `<span class="${cls}${it.icon.includes('class="pv"') ? '' : ' is-line'}">${it.icon}</span>`;

    const stops = (m, deck) => {
      const n = m.scenarios.length;
      // each name stands under its stop, the first and the last held by the edges. Up to three stops equal columns do it; from four
      // on, only half columns at the ends keep the others centred under theirs
      const cols = Array.from({ length: n }, (_, i) => `minmax(0, ${n > 3 && (i === 0 || i === n - 1) ? '.5fr' : '1fr'})`).join(' ');
      return `<div class="cd-stops">
          ${deck ? '' : `<p class="cd-hint">${HINT}</p>`}
          <div class="cd-slider">
            <div class="cd-track" aria-hidden="true"><i class="cd-line"></i><i class="cd-done"></i>${m.scenarios.map((_, i) => `<i class="cd-dot" style="--i:${i}"></i>`).join('')}<i class="cd-knob"></i></div>
            <div class="cd-opts" role="group" aria-label="Cenários de uso" style="grid-template-columns:${cols}">${m.scenarios.map((s, i) => `
              <button type="button" class="cd-stop" data-i="${i}" aria-pressed="false"><span class="cd-stop-n">${esc(s.name)}</span>${s.text ? `<span class="cd-stop-t">${esc(s.text)}</span>` : ''}<span class="cd-time" aria-hidden="true"><i></i></span></button>`).join('')}
            </div>
          </div>
        </div>`;
    };

    const gauge = (m, f, deck) => `<div class="cd-gauge${m.limit ? '' : ' is-bare'}">
        ${alerts(m) ? `<span class="cd-lab cd-lab-a">aviso ${esc(short(m, m.limit.alert))}</span>` : ''}
        <div class="cd-bar">
          <div class="cd-segs" aria-hidden="true">${m.order.map((i) => (f.listed[i] ? `<i class="cd-seg" data-k="${i}" style="--c:${f.colour[i]}"></i>` : '')).join('')}${m.limit ? '<i class="cd-over"></i>' : ''}</div>
          ${alerts(m) ? '<i class="cd-tick cd-tick-a" aria-hidden="true"></i>' : ''}
          ${m.limit ? '<i class="cd-tick cd-tick-l" aria-hidden="true"></i>' : ''}
        </div>
        ${m.limit ? `<span class="cd-lab cd-lab-l${m.limit.note && !deck ? ' has-note" tabindex="0' : ''}">teto ${esc(short(m, m.limit.value))}</span>` : ''}
      </div>`;

    const rows = (m, f) => `<ul class="cd-rows">${m.order.filter((i) => f.listed[i]).map((i) => { const it = m.items[i]; return `
        <li class="cd-row${it.twin ? ' is-twin' : ''}" data-k="${i}" style="--c:${f.colour[i]}"><div class="cd-clip"><div class="cd-item">
          <i class="cd-sw" aria-hidden="true"></i>${icon(it, 'cd-ic')}
          <span class="cd-who"><b>${esc(it.name)}</b>${it.sub ? `<span>${esc(it.sub)}</span>` : ''}</span>
          <span class="cd-val"></span>
        </div></div></li>`; }).join('')}</ul>`;

    // The reading is two columns that share their two rows: what is read on top and, at the foot, the bar on one side and what
    // costs nothing on the other, centred on the same line. With nothing of that kind, the list goes down to the foot of the bar.
    const draw = (m, deck) => {
      const f = facts(m), tight = dense(f, deck);
      const widest = Math.max(4, ...m.scenarios.flatMap((s) => s.values.map((v) => amount(v).length)));
      return `<div class="cd-panel" data-dense="${tight}" style="--n:${m.scenarios.length};--most:${f.most};--half:${Math.ceil(f.most / 2)};--vw:${widest}ch" role="group" aria-label="Simulador da conta do mês">
        ${stops(m, deck)}
        <div class="cd-read${f.idle ? '' : ' is-full'}">
          <div class="cd-sum">
            <div class="cd-top">
              <p class="cd-k">Conta do mês</p>
              <p class="cd-total"><span class="cd-u">${esc(m.unit)}</span> <span class="cd-v"></span> <span class="cd-per">por mês</span></p>
              ${m.limit ? `<div class="cd-states">${m.scenarios.map((s) => `<p class="cd-state is-${s.level}"><i aria-hidden="true"></i>${esc(stateWords(m, s.level))}</p>`).join('')}</div>` : ''}
            </div>
            ${gauge(m, f, deck)}
          </div>
          <div class="cd-from">
            <div class="cd-top">
              <p class="cd-k"><span>De onde vem</span><span aria-hidden="true">${esc(m.unit)} / mês</span></p>
              <div class="cd-list">${rows(m, f)}<p class="cd-none">Nada é cobrado neste cenário.</p></div>
            </div>
            ${f.idle ? `<div class="cd-free"><p>${f.idleName}</p><ul>${m.order.map((i) => { const it = m.items[i]; return `<li class="cd-fi" data-k="${i}"${deck ? '' : ' tabindex="0"'} aria-label="${esc([it.name, it.sub].filter(Boolean).join(', '))}">${icon(it, 'cd-fic')}</li>`; }).join('')}</ul></div>` : ''}
          </div>
        </div>
        <div class="cd-foot">
          <div class="cd-notes">${m.scenarios.map((s) => `<p class="cd-note">${esc(s.note)}</p>`).join('')}</div>
          ${m.guards.length ? `<ul class="cd-guards" aria-label="Proteções de custo">${m.guards.map((g, i) => `
            <li><button type="button" class="cd-guard${g.planned ? ' is-planned' : ''}" data-g="${i}"${deck ? ' tabindex="-1"' : ''}><span class="cd-shield">${glyph('shield')}</span><span class="cd-gname">${esc(g.name)}</span>${m.scenarios.some((s) => s.without.includes(g.id)) ? `<span class="cd-gone">${GONE}</span>` : ''}</button></li>`).join('')}</ul>` : ''}
        </div>
        <div class="cd-tip" role="tooltip"></div>
        <p class="cd-sr" aria-live="polite"></p>
      </div>${m.source ? `<p class="cd-source">${esc(m.source)}</p>` : ''}`;
    };

    /* ---------- one stop, shown ---------- */
    // A number counts from what it shows to its new value and ends exactly on it.
    const count = (el, to, write, still) => {
      cancelAnimationFrame(el.cdFrame);
      const from = el.cdAt === undefined ? to : el.cdAt;
      const set = (v) => { el.cdAt = v; el.innerHTML = write(v); };
      if (still || from === to) { set(to); return; }
      const t0 = performance.now();
      const frame = (t) => {
        const p = clamp((t - t0) / SPAN, 0, 1);
        set(p < 1 ? from + (to - from) * (1 - (1 - p) ** 3) : to);
        if (p < 1) el.cdFrame = requestAnimationFrame(frame);
      };
      el.cdFrame = requestAnimationFrame(frame);
    };
    const big = (v) => split(amount(v));
    const small = (v) => esc(amount(v));
    const vars = (el, o) => { if (el) Object.entries(o).forEach(([k, v]) => el.style.setProperty(k, v)); };

    // how: 'still' = at once; 'empty' = nothing on it yet, so the first stop can fill it
    const show = (el, m, k, how) => {
      const s = m.scenarios[k], empty = how === 'empty', still = Boolean(how);
      const one = (sel) => el.querySelector(sel), all = (sel) => [...el.querySelectorAll(sel)];
      el.dataset.at = k; el.dataset.level = s.level;
      el.style.setProperty('--at', k);
      all('.cd-stop').forEach((b, i) => { b.classList.toggle('is-on', i === k); b.setAttribute('aria-pressed', i === k); });
      count(one('.cd-v'), empty ? 0 : s.total, big, still);
      all('.cd-state').forEach((p, i) => { p.classList.toggle('is-on', i === k); p.setAttribute('aria-hidden', i !== k); });
      all('.cd-note').forEach((p, i) => { p.classList.toggle('is-on', i === k); p.setAttribute('aria-hidden', i !== k); });

      const at = parts(m, s), last = m.order.reduce((z, i) => (pays(s.values[i]) ? i : z), -1);
      all('.cd-seg').forEach((seg) => {
        const i = Number(seg.dataset.k);
        vars(seg, { '--x': empty ? 0 : at[i][0], '--w': empty ? 0 : at[i][1] });
        seg.classList.toggle('is-end', i === last);
        seg.classList.toggle('is-off', !pays(s.values[i]));
      });
      if (m.limit) {
        const full = scaleOf(m, s), past = Math.max(0, s.total - m.limit.value) / full;
        vars(one('.cd-over'), { '--x': m.limit.value / full, '--w': empty ? 0 : past });
        [one('.cd-tick-l'), one('.cd-lab-l')].forEach((e) => vars(e, { '--p': m.limit.value / full }));
        [one('.cd-tick-a'), one('.cd-lab-a')].forEach((e) => vars(e, { '--p': m.limit.alert / full }));
      }

      all('.cd-row').forEach((row) => {
        const i = Number(row.dataset.k), on = pays(s.values[i]);
        row.classList.toggle('is-off', !on);
        row.setAttribute('aria-hidden', !on);
        if (on && !el.classList.contains('is-deck')) row.tabIndex = 0; else row.removeAttribute('tabindex');
        count(row.querySelector('.cd-val'), empty ? 0 : s.values[i], small, still);
      });
      one('.cd-none').classList.toggle('is-on', !s.values.some(pays));
      const idle = all('.cd-fi');
      idle.forEach((li) => { const off = pays(s.values[Number(li.dataset.k)]); li.classList.toggle('is-off', off); li.setAttribute('aria-hidden', off); });
      if (idle.length) one('.cd-free').classList.toggle('is-empty', s.values.every(pays));

      // the protection at work here: one that holds an item whose bill is not the one of the first stop, or one that watches the
      // whole bill, when the total is not the one of the first stop. A planned one is not there yet, and one the stop supposes is
      // not there (it is struck through) are never at work
      const moved = new Set(m.items.filter((_, i) => s.values[i] !== m.scenarios[0].values[i]).map((it) => it.id));
      const grew = cents(s.total) !== cents(m.scenarios[0].total);
      all('.cd-guard').forEach((b) => {
        const g = m.guards[Number(b.dataset.g)], gone = s.without.includes(g.id);
        b.classList.toggle('is-gone', gone);
        b.classList.toggle('is-on', !gone && !g.planned && (g.holds.length ? g.holds.some((id) => moved.has(id)) : grew));
      });
    };

    /* ---------- the small box, and what is lit with it ---------- */
    const light = (el, set) => {
      el.classList.toggle('has-lit', Boolean(set && set.length));
      el.querySelectorAll('[data-k]').forEach((n) => n.classList.toggle('is-lit', Boolean(set && set.includes(Number(n.dataset.k)))));
    };
    const box = (k, h, t, more, warn) => `${k ? `<p class="cd-tip-k">${esc(k)}</p>` : ''}<p class="cd-tip-h">${esc(h)}</p>${warn ? `<p class="cd-tip-w">${esc(warn)}</p>` : ''}${t ? `<p class="cd-tip-t">${esc(t)}</p>` : ''}${more.length ? `<dl class="cd-tip-s">${more.map(([n, v]) => `<div><dt>${n}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''}`;
    const itemWords = (it) => box(it.sub ? it.name : '', it.sub || it.name, it.what, [['Free tier', it.free], ['Preço', it.how]].filter(([, v]) => v));
    // over the thing; under it when there is no room, or when asked (the box of a protection would cover the rows it lights)
    const hang = (el, tip, anchor, below) => {
      const p = el.getBoundingClientRect(), a = anchor.getBoundingClientRect(), k = p.width / el.offsetWidth || 1;
      const w = tip.offsetWidth, h = tip.offsetHeight;
      const x = clamp((a.left + a.width / 2 - p.left) / k - w / 2, 0, Math.max(0, el.offsetWidth - w));
      const under = a.top - (h + 10) * k < 72 || (below && a.bottom + (h + 10) * k < innerHeight);
      tip.style.left = `${x.toFixed(0)}px`;
      tip.style.top = `${(under ? (a.bottom - p.top) / k + 10 : (a.top - p.top) / k - h - 10).toFixed(0)}px`;
    };
    const words = (el, m) => {
      const tip = el.querySelector('.cd-tip');
      let held = null;
      const hide = () => { held = null; tip.classList.remove('is-on'); light(el, null); };
      const wire = (node, set, html, below) => {
        const over = () => {                                 // the words may depend on the stop: then they are asked for now
          held = node; light(el, set);
          const inner = typeof html === 'function' ? html() : html;
          if (!inner) return;
          tip.innerHTML = inner; tip.classList.add('is-on'); hang(el, tip, node, below);
        };
        node.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') over(); });
        node.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') hide(); });
        node.addEventListener('focus', () => { if (node.matches(':focus-visible')) over(); });
        node.addEventListener('blur', hide);
        node.addEventListener('click', () => { if (matchMedia('(hover: none)').matches) { if (held === node) hide(); else over(); } });
      };
      el.querySelectorAll('.cd-row, .cd-fi').forEach((n) => wire(n, [Number(n.dataset.k)], itemWords(m.items[Number(n.dataset.k)])));
      el.querySelectorAll('.cd-seg').forEach((n) => wire(n, [Number(n.dataset.k)], ''));
      el.querySelectorAll('.cd-guard').forEach((n) => {
        const g = m.guards[Number(n.dataset.g)];
        const set = m.items.map((it, i) => (g.holds.includes(it.id) ? i : -1)).filter((i) => i >= 0);
        wire(n, set, () => {
          const warn = n.classList.contains('is-gone') ? GONE_WORDS : '';
          return box(g.planned ? 'Proteção planejada' : 'Proteção ativa', g.name, g.text, [], warn);
        }, true);
      });
      const wall = el.querySelector('.cd-lab-l.has-note');
      if (wall) wire(wall, null, box('Teto', short(m, m.limit.value), m.limit.note, []));
      el.addEventListener('keydown', (e) => { if (e.key === 'Escape') hide(); });
      return hide;
    };

    /* ---------- the rows of the list are all as tall as the tallest one asks, so the panel keeps its height from stop to stop ---------- */
    const evenRows = (el) => {
      el.style.removeProperty('--rh');
      el.classList.add('is-measuring');
      const tallest = Math.max(0, ...[...el.querySelectorAll('.cd-item')].map((it) => it.offsetHeight));
      el.classList.remove('is-measuring');
      if (tallest > parseFloat(getComputedStyle(el).getPropertyValue('--rh'))) el.style.setProperty('--rh', `${tallest}px`);
    };

    /* ---------- a slide has one height, whatever the data ---------- */
    // When the reading does not fit in it: first the list is set tighter, then the whole panel, and if the data still does not fit
    // (many protections, long names) the panel is drawn smaller, whole.
    const fit = (el) => {
      const read = el.querySelector('.cd-read'), tight = ['full', 'compact', 'two'];
      const over = () => read.scrollHeight > read.clientHeight + 1;
      let at = tight.indexOf(el.dataset.first);
      el.dataset.dense = tight[at];
      el.classList.remove('is-tight');
      el.style.height = el.style.zoom = '';
      evenRows(el);
      while (at < 2 && over()) { el.dataset.dense = tight[++at]; evenRows(el); }
      if (over()) { el.classList.add('is-tight'); evenRows(el); }
      if (!over()) return;
      const room = el.offsetHeight;
      el.style.height = 'auto';
      el.style.zoom = Math.min(1, room / el.offsetHeight).toFixed(3);
    };

    /* ---------- on the page: the stops, the clock and the first filling ---------- */
    const again = (bar) => bar.getAnimations().forEach((a) => { a.currentTime = 0; });
    // opts: frozen = no motion wanted; deck = the slides say which stop shows, and there is no pointer
    const mount = (el, m, opts) => {
      const n = m.scenarios.length, deck = Boolean(opts.deck), calm = opts.frozen || matchMedia('(prefers-reduced-motion: reduce)').matches;
      el.classList.toggle('is-deck', deck);
      let hide = () => {};
      const go = (k) => {
        const i = clamp(k, 0, n - 1);
        if (!deck) open = i;
        hide();
        el.classList.remove('is-waiting');
        show(el, m, i, calm ? 'still' : '');
      };
      el.cdGo = go;
      el.classList.add('is-still');
      const waits = !deck && !calm;
      show(el, m, deck ? 0 : clamp(open, 0, n - 1), waits ? 'empty' : 'still');
      requestAnimationFrame(() => requestAnimationFrame(() => el.classList.remove('is-still')));
      if (!deck) {
        hide = words(el, m);
        let wide = 0;
        new ResizeObserver(() => { if (el.clientWidth !== wide) { wide = el.clientWidth; requestAnimationFrame(() => evenRows(el)); } }).observe(el);
        evenRows(el);
        document.fonts.ready.then(() => evenRows(el));
      } else { el.dataset.first = el.dataset.dense; fit(el); document.fonts.ready.then(() => fit(el)); }
      if (waits) {                                                             // it fills the first time it is on the screen
        el.classList.add('is-waiting');
        seen(el, .3, () => { if (el.classList.contains('is-waiting')) go(clamp(open, 0, n - 1)); });
      }

      el.querySelectorAll('.cd-stop').forEach((b) => b.addEventListener('click', () => {
        const i = Number(b.dataset.i), s = m.scenarios[i];
        go(i);
        b.querySelectorAll('.cd-time i').forEach(again);                      // a click gives the clicked one its whole time again
        el.querySelector('.cd-sr').textContent = `${s.name}: ${money(m, s.total)} por mês${m.limit ? `, ${stateWords(m, s.level)}` : ''}.`;
        if (opts.onOpen) opts.onOpen(i);
      }));

      // the choice walks by itself: the thin line under the chosen stop is the clock. It waits while the pointer is over the
      // panel, while the keyboard is in it and while it is off the screen
      if (!WALKS || calm || deck || n < 2 || matchMedia('(hover: none)').matches) return;
      let near = false;
      const away = () => el.classList.toggle('is-away', !near || document.hidden);
      el.classList.add('is-auto', 'is-away');
      new IntersectionObserver(([e]) => { near = e.isIntersecting; away(); }, { threshold: .35 }).observe(el);
      document.addEventListener('visibilitychange', away);
      el.addEventListener('animationend', (e) => {
        if (e.animationName !== 'cd-turn') return;
        if (e.elapsedTime < 1) again(e.target);      // Chrome may report at once the end of a clock that was held since it was made: it starts over
        else go((Number(el.dataset.at) + 1) % n);
      });
    };

    return { draw, mount };
  })();

  /* ================================================= the section itself ================================================= */
  let M = null;                                                                  // the data, as the last drawing got it
  const site = (data) => {
    M = model(data);
    return `<div class="wrap">${head()}</div><div class="cost">
      <div class="layer"><div class="wrap">${kicker(0)}${MAP.draw(M, true)}</div></div>
      <div class="layer"><div class="wrap">${kicker(1)}${DIAL.draw(M, false)}</div></div></div>`;
  };
  const slides = (data) => {
    M = model(data);
    return [{ cls: 's-title', html: head() },
      { cls: 's-cost s-map', html: `${kicker(0)}${MAP.draw(M, false)}` },
      { cls: 's-cost s-dial', steps: M.scenarios.length, html: `${kicker(1)}${DIAL.draw(M, true)}` }];
  };
  const mount = (root, opts = {}) => {
    root.querySelectorAll('.cm-map').forEach((el) => MAP.mount(el, M, opts));
    root.querySelectorAll('.cd-panel').forEach((el) => DIAL.mount(el, M, opts));
  };
  const step = (slide, k) => { const el = slide.querySelector('.cd-panel'); if (el && el.cdGo) el.cdGo(k); };

  return { SEC, has: (data) => Boolean(data.cost), site, slides, mount, step };
})());
