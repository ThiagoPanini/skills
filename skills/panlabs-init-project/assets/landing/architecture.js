// The «Arquitetura» section: its title, then two layers, each under a small title of its own and with a switch under that title.
// 02.01 Diagrama de componentes: the same system drawn twice. «Lógica» says what each piece does, without naming a tool;
//       «Técnica» names the services of the place where it runs, with the official icon of each one, inside the frames of that
//       place (the cloud, the region). In both, the lanes are columns, a line goes from who starts the talk to who answers, and
//       every line says what it is for.
// 02.02 Repositórios e estratégia de delivery: the same delivery told twice. «Resumo» shows only the names of the repositories,
//       what goes from one to the other and, in the place where the project runs, each service once. «Detalhe» opens every
//       repository: what it runs on a pull request and on a merge, and which pieces of the technical drawing it puts there.
// In every drawing, what is under the pointer is lit with what it talks to, and the lit lines run the way the talk goes: from who
// starts it to who answers. A small box beside a block says what it is. Nothing here is tied to the scroll. On a narrow screen
// the drawings become plain lists.
// In 02.01 the lines of the data are in the order things happen, and each one carries its number in that order, from 1.
(window.PL_VIEWS = window.PL_VIEWS || []).push((() => {
  'use strict';
  const { esc, clamp, ICONS, logo, seen } = window.PL;
  const KIT = JSON.parse(document.getElementById('diagram').textContent);
  const query = new URLSearchParams(location.search);
  const SEC = { n: '02', id: 'arquitetura', key: 'arch', name: 'Arquitetura', sub: 'Visões arquiteturais de peças e integrações.' };
  const PARTS = ['Diagrama de componentes', 'Repositórios e estratégia de delivery'];
  const WAYS = [['logical', 'Lógica'], ['technical', 'Técnica']];               // the two drawings of the components
  const TELLS = [['brief', 'Resumo'], ['delivery', 'Detalhe']];                 // the two ways of telling the delivery
  const SWITCH = 'Clique para alternar';
  const TARGET = 'target';                                                      // in the delivery: the place where the project runs
  const KIND = { principal: 'principal', app: 'app', infra: 'infra', lib: 'biblioteca' };
  const SEEN = { public: 'público', private: 'privado' };
  const LANE = 158, SMALLEST = .76;                                             // the width a lane needs, in pixels, and how small a drawing may get to give it
  const head = () => window.PL.head(SEC);
  const kicker = (i) => window.PL.kicker(SEC, i, PARTS[i]);
  const glyph = (name) => `<svg class="ln" viewBox="0 0 24 24" aria-hidden="true">${KIT.glyphs[name] || KIT.glyphs.none}</svg>`;
  // An icon of a provider's kit, as its maker draws it: the square in its colour and the shape over it.
  const mark = (ic) => `<svg class="pv" viewBox="0 0 ${ic.box} ${ic.box}" aria-hidden="true"><rect width="${ic.box}" height="${ic.box}" fill="${ic.bg}"/><g fill="${ic.ink}">${ic.g}</g></svg>`;

  let ARCH = null;                                                              // the data of the section, as the last drawing got it
  const MODELS = {};                                                            // by drawing: its blocks and its lines
  let which = WAYS.some(([key]) => key === query.get('view')) ? query.get('view') : 'logical';      // the drawing that is chosen; survives a redraw. In the address: ?view=technical
  let tells = query.get('delivery') === 'detail' ? 'delivery' : 'brief';                             // the same for the delivery. In the address: ?delivery=detail

  /* ---------- a view of the components: its lanes, which may sit inside frames, flattened ---------- */
  const flat = (items, up = [], out = { lanes: [], frames: [] }) => {
    items.forEach((it) => {
      if (!Array.isArray(it.lanes)) { out.lanes.push({ ...it, up }); return; }
      const f = { kind: it.frame || 'group', title: it.title, depth: up.length, a: out.lanes.length, up };
      out.frames.push(f);
      flat(it.lanes, [...up, f], out);
      f.z = out.lanes.length - 1;
    });
    return out;
  };
  const model = (key, view) => {
    const blocks = new Map();
    if (view.lanes) flat(view.lanes).lanes.forEach((lane) => lane.blocks.forEach((b) => blocks.set(b.id, b)));
    MODELS[key] = { key, view, blocks, links: view.links || [] };
    return MODELS[key];
  };
  const provider = (view) => KIT.providers[view.provider];
  const frameOf = (view, kind) => ((provider(view) || {}).frames || {})[kind] || KIT.frames[kind] || KIT.frames.group;
  // What a block shows. In the technical view a service comes first, with its official icon, and under it the resource;
  // what is not a service of the place (a person, something outside) shows its name and what it is.
  const face = (b, view) => {
    const p = provider(view), s = p && b.service ? p.services[b.service] : null;
    if (s) return { tile: `<span class="blk-i is-svc">${mark(s)}</span>`, name: s.name, sub: b.name, kind: s.name, title: b.name, service: true };
    return { tile: `<span class="blk-i">${glyph(b.icon)}</span>`, name: b.name, sub: view.provider ? (b.role || '') : '', kind: b.role || '', title: b.name };
  };
  const block = (b, view, style) => {
    const f = face(b, view);
    return `<button type="button" class="blk${b.external ? ' is-out' : ''}" data-id="${esc(b.id)}" style="${style}">${f.tile}<span class="blk-n">${esc(f.name)}</span>${f.sub ? `<span class="blk-s">${esc(f.sub)}</span>` : ''}</button>`;
  };
  // who puts a block of the technical view where it runs, as the delivery says it
  const who = (ids) => {
    const repos = (ARCH.delivery && ARCH.delivery.repositories) || [];
    const by = (field, word) => repos.filter((r) => (r[field] || []).some((id) => ids.includes(id))).map((r) => `<p class="by">${word} <b>${esc(r.name)}</b></p>`).join('');
    return by('creates', 'Criado por') + by('content', 'Conteúdo de');
  };

  /* ---------- where each block goes ---------- */
  // One layer per lane, in the order of the data, and the blocks of a lane in their order too. A line that jumps over lanes gets
  // a place of its own in each lane it crosses, beside the blocks, so no line runs behind a block. c is where a block stands
  // down its lane, counted in blocks from the middle; a passing line takes less room than a block.
  const PASS = .42;
  const lay = (lanes, links) => {
    const layers = lanes.map((lane, k) => lane.blocks.map((b) => ({ b, k, w: 1 })));
    const of = {};
    layers.flat().forEach((n) => { of[n.b.id] = n; });
    const place = (L) => { let s = 0; L.forEach((n) => { n.c = s + n.w / 2; s += n.w; }); L.forEach((n) => { n.c -= s / 2; }); };
    layers.forEach(place);
    const wires = links.filter((l) => of[l.from] && of[l.to] && l.from !== l.to).map((l) => {
      const a = of[l.from], z = of[l.to], back = a.k > z.k;
      return { l, a, z, lo: back ? z : a, hi: back ? a : z, back, via: [] };
    });
    const tied = (p, q) => wires.some((e) => (e.a === p && e.z === q) || (e.a === q && e.z === p));
    layers.forEach((L, k) => {
      wires.filter((e) => e.lo.k < k && e.hi.k > k)
        .map((e) => ({ e, want: (e.via[e.via.length - 1] || e.lo).c }))
        .sort((p, q) => p.want - q.want)
        .forEach(({ e, want }) => {                                            // the gap between blocks that is nearest to where the line comes from,
          let best = 0, far = Infinity;                                        // and never one between two blocks that talk to each other: their line would be crossed
          for (let g = 0; g <= L.length; g++) {
            if (g > 0 && g < L.length && tied(L[g - 1], L[g])) continue;
            const edge = !L.length ? 0 : g === 0 ? L[0].c - L[0].w / 2 : L[g - 1].c + L[g - 1].w / 2;
            if (Math.abs(edge - want) <= far + 1e-6) { far = Math.abs(edge - want); best = g; }
          }
          const pass = { pass: true, k, w: PASS, e };
          L.splice(best, 0, pass); e.via.push(pass); place(L);
        });
    });
    return { layers, wires, size: Math.max(...layers.map((L) => L.reduce((s, n) => s + n.w, 0))) };
  };
  // A line is three things on the page, all with the names of its two ends: the line, a wide unseen one over it that feels the
  // pointer, and its arrow head. «back» is a line drawn against the way its talk goes.
  const ends = (l) => `data-a="${esc(l.from)}" data-z="${esc(l.to)}"`;
  const line = (l, d, back) => `<path ${ends(l)}${back ? ' class="back"' : ''} d="${d}"/><path class="hit" data-la="${esc(l.from)}" data-lz="${esc(l.to)}" d="${d}"/>`;
  // The number of a line: its place in the data. It is read before the name, as «1. name».
  const badge = (n) => (n ? `<i class="dg-o">${n}<span class="sr">. </span></i>` : '');
  const tag = (l, style, cls = '', n = 0) => `<span class="dg-t${l.label ? '' : ' is-bare'}${cls}" ${ends(l)} style="${style}">${badge(n)}${l.label ? `<span>${esc(l.label)}</span>` : ''}</span>`;
  const tip = '<div class="tip" role="status"></div>';

  /* ---------- the drawing: the lanes are columns; x is a share of the width, y is in pixels ---------- */
  // o: u, the room a block takes down its lane; card, its height; cw, its share of the lane's width (and never more than «wide»
  // of the drawing for each lane there is); top, the room of the lanes' names; fh and fb, what each frame takes over and under;
  // max, on a slide, the height the drawing has: it is drawn larger or smaller, whole, to take that height.
  const columns = (key, view, o) => {
    const { lanes, frames } = flat(view.lanes);
    const g = lay(lanes, view.links || []), n = lanes.length;
    const D = frames.length ? Math.max(...frames.map((f) => f.depth)) + 1 : 0;
    const top = 10 + D * o.fh + o.top, H = top + g.size * o.u + o.foot + D * o.fb, cw = Math.min(o.cw, o.wide * n);
    const X = (k, side) => (k + .5 + side * cw / 2) / n;                       // side: -1 the left edge of a block, 1 its right edge, 0 its middle
    const Y = (node) => top + (node.c + g.size / 2) * o.u;
    const P = (x, y) => `${(x * 1000).toFixed(1)} ${y.toFixed(1)}`;
    const bend = (x0, y0, x1, y1) => `C${P((x0 + x1) / 2, y0)} ${P((x0 + x1) / 2, y1)} ${P(x1, y1)}`;
    const pct = (v) => `${(v * 100).toFixed(3)}%`;
    const wires = [], heads = [], names = [];
    g.wires.forEach((e) => {
      let d, at, end, turn, room;
      if (e.a.k === e.z.k) {                                                   // in the same lane: straight from one to the other
        const down = e.z.c > e.a.c ? 1 : -1, x = X(e.a.k, 0);
        const y0 = Y(e.a) + down * o.card / 2, y1 = Y(e.z) - down * o.card / 2;
        const free = !g.wires.some((w) => w !== e && (w.a === e.a || w.a === e.z || w.z === e.a || w.z === e.z) && w.hi.k > e.a.k);      // no other line of these two goes right: the name may use that gap
        d = `M${P(x, y0)}L${P(x, y1)}`; at = [x, (y0 + y1) / 2]; end = [x, y1]; turn = down * 90; room = free ? `calc(${pct(.5 / n)} - 4px)` : `calc(${pct(cw / n / 2)} - 2px)`;
      } else {
        const pts = [[X(e.lo.k, 1), Y(e.lo)]];
        e.via.forEach((p) => pts.push([p.k / n, Y(p)], [(p.k + 1) / n, Y(p), true]));
        pts.push([X(e.hi.k, -1), Y(e.hi)]);
        d = `M${P(...pts[0])}${pts.slice(1).map((p, j) => (p[2] ? `L${P(p[0], p[1])}` : bend(pts[j][0], pts[j][1], p[0], p[1]))).join('')}`;
        at = e.via.length ? [(e.via[0].k + .5) / n, Y(e.via[0])] : [(pts[0][0] + pts[1][0]) / 2, (pts[0][1] + pts[1][1]) / 2];
        room = e.via.length ? `calc(${pct(1 / n)} - 18px)` : `calc(${pct((1 - cw) / n)} - 12px)`;
        end = e.back ? pts[0] : pts[pts.length - 1]; turn = e.back ? 180 : 0;
      }
      wires.push(line(e.l, d, e.back));
      heads.push(`<i class="dg-h" ${ends(e.l)} style="left:${pct(end[0])};top:${end[1].toFixed(1)}px;--turn:${turn}deg"></i>`);
      names.push({ l: e.l, x: at[0], y: at[1], room, side: e.a.k === e.z.k });
    });
    // two names in the same gap never sit on each other: the lower one moves down
    const by = {};
    names.filter((t) => !t.side).forEach((t) => { (by[t.x.toFixed(4)] = by[t.x.toFixed(4)] || []).push(t); });
    Object.values(by).forEach((col) => col.sort((p, q) => p.y - q.y).forEach((t, i) => { if (i && t.y - col[i - 1].y < o.apart) t.y = col[i - 1].y + o.apart; }));
    const edge = (f, right) => 8 + 7 * f.up.filter((u) => (right ? u.z === f.z : u.a === f.a)).length;
    const boxes = frames.map((f) => {
      const F = frameOf(view, f.kind);
      return `<div class="dg-f is-${F.line}" style="--tone:${F.tone};left:calc(${pct(f.a / n)} + ${edge(f, 0)}px);right:calc(${pct((n - 1 - f.z) / n)} + ${edge(f, 1)}px);top:${10 + f.depth * o.fh}px;bottom:${8 + f.depth * o.fb}px"><p>${F.icon ? mark(F.icon) : ''}<span>${esc(f.title)}</span></p></div>`;
    }).join('');
    const titles = lanes.map((lane, k) => `<div class="dg-lane" style="left:${pct(k / n)};width:${pct(1 / n)}"><h4 style="margin-top:${10 + D * o.fh + 12}px">${esc(lane.title)}</h4></div>`).join('');
    const blocks = g.layers.flat().filter((nd) => !nd.pass).map((nd) => block(nd.b, view, `left:${pct(X(nd.k, -1))};width:${pct(cw / n)};top:${(Y(nd) - o.card / 2).toFixed(1)}px;height:${o.card}px`)).join('');
    const zoom = o.max ? clamp(o.max / H, SMALLEST - .06, o.grow || 1) : 1;      // on a slide; on the site the zoom is of «fit», below
    const sized = o.max ? `;zoom:${zoom.toFixed(3)};--z:${Math.min(zoom, 1).toFixed(3)}` : '';
    return `<div class="dg dg-col${D ? '' : ' is-open'}${view.provider ? ' is-tech' : ''}" data-lanes="${n}" style="height:${H.toFixed(0)}px${sized}">${boxes}${titles}
      <svg class="dg-w" viewBox="0 0 1000 ${H.toFixed(0)}" preserveAspectRatio="none" aria-hidden="true">${wires.join('')}</svg>${blocks}${heads.join('')}
      ${names.map((t) => tag(t.l, `left:${pct(t.x)};top:${t.y.toFixed(1)}px;--room:${t.room}`, t.side ? ' is-side' : '', view.links.indexOf(t.l) + 1)).join('')}${tip}</div>`;
  };

  /* ---------- the corner of each number ---------- */
  // The number hangs on a corner of the words of its line and takes no room: the name is as wide with it as without it. It is
  // hung from the words, not from the box of the name, which may be wider than them: at the top from the first line of the
  // name, at the bottom from the last. Each corner is tried in two ways, beside the words and over them (under them, at the
  // bottom), from the top left on, and the first place that is clear keeps it: of blocks, words, other numbers, arrow heads,
  // other lines and the words of a neighbour. When none is clear, the one that covers the least: a block, a word or a number
  // weighs more than being near a neighbour or on a line. The names are taken in the order of the data, so the same drawing
  // always comes out the same. Beside the short line between two blocks of a lane there is no corner free: there the number
  // sits on the line itself, by the css, as it does on a line with no name. Those are placed before the others choose.
  const SPOTS = ['', 'is-over', 'is-tr', 'is-tr is-over', 'is-bl', 'is-bl is-over', 'is-br', 'is-br is-over'];
  const seat = (dg, again) => {
    const size = `${dg.offsetWidth} ${dg.style.zoom}`;
    if (!dg.offsetWidth || (!again && dg.dataset.seated === size)) return;       // not on the screen, or measured at this size already
    dg.dataset.seated = size;
    const box = (e) => e.getBoundingClientRect();
    const words = (e) => { const r = document.createRange(); r.selectNodeContents(e); return [...r.getClientRects()]; };
    const scale = box(dg).width / dg.offsetWidth;                               // the screen's pixels for one of the drawing's
    const tags = [...dg.querySelectorAll('.dg-t')];
    const solid = [...[...dg.querySelectorAll('.blk, .dg-h, .dg-f p')].map(box), ...[...dg.querySelectorAll('.dg-lane h4')].flatMap(words)];
    const said = tags.map((t) => [...t.querySelectorAll(':scope > span')].flatMap(words));
    const svg = dg.querySelector('.dg-w'), on = box(svg), view = svg.viewBox.baseVal;
    const lines = [...svg.querySelectorAll('path:not(.hit)')].map((p) => {
      const all = p.getTotalLength(), points = [];
      for (let at = 0; at <= all; at += 3) { const q = p.getPointAtLength(at); points.push([on.left + q.x / view.width * on.width, on.top + q.y / view.height * on.height]); }
      return { a: p.dataset.a, z: p.dataset.z, points };
    });
    // how far the first and the last line of each name are from the edges of its box: the number is hung from the words
    tags.forEach((t, i) => {
      if (!said[i].length) return;
      const r = box(t), first = said[i][0], last = said[i][said[i].length - 1], edge = (name, px) => t.style.setProperty(name, `${(px / scale).toFixed(1)}px`);
      edge('--wl', first.left - r.left); edge('--wr', r.right - first.right); edge('--wt', first.top - r.top);
      edge('--ll', last.left - r.left); edge('--lr', r.right - last.right); edge('--lb', r.bottom - last.bottom);
    });
    // how much of a box the circle covers, in pixels
    const into = (c, r) => Math.max(0, c.r - Math.hypot(c.x - clamp(c.x, r.left, r.right), c.y - clamp(c.y, r.top, r.bottom)));
    const circle = (e) => { const r = box(e); return { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width / 2 }; };
    const fixed = (t) => t.classList.contains('is-side') || t.classList.contains('is-bare');
    const taken = tags.filter(fixed).map((t) => t.querySelector('.dg-o')).filter(Boolean).map(circle);      // the numbers that have their place
    const cost = (c, i) => {
      const hard = [...solid, ...said.flat()].reduce((sum, r) => sum + into(c, r), 0)
        + taken.reduce((sum, o) => sum + Math.max(0, c.r + o.r - Math.hypot(c.x - o.x, c.y - o.y)), 0);
      const near = said.filter((w, j) => j !== i && w.some((r) => into({ ...c, r: c.r + 6 * scale }, r))).length;      // it would read as the number of that name
      const crossed = lines.filter((l) => l.a !== tags[i].dataset.a || l.z !== tags[i].dataset.z)
        .filter((l) => l.points.some(([x, y]) => Math.hypot(c.x - x, c.y - y) < c.r)).length;
      return hard * 100 + near * 4 + crossed;
    };
    const hang = (t, spot) => ['is-tr', 'is-bl', 'is-br', 'is-over'].forEach((c) => t.classList.toggle(c, spot.split(' ').includes(c)));
    tags.forEach((t, i) => {
      const n = t.querySelector('.dg-o');
      if (!n || fixed(t)) return;
      let best = '', least = Infinity;
      SPOTS.forEach((spot) => {
        if (!least) return;
        hang(t, spot);
        const k = cost(circle(n), i);
        if (k < least) { least = k; best = spot; }
      });
      hang(t, best);
      taken.push(circle(n));
    });
  };

  /* ---------- on a narrow screen: the lanes as a plain list; a block that is touched says what it is and whom it talks to ---------- */
  const talks = (m, id) => {
    const name = (other) => { const b = m.blocks.get(other); return b ? face(b, m.view).title : other; };
    // in the order of the data, each with its number, as on the drawing
    const rows = m.links.map((l, i) => ({ l, n: i + 1 })).filter(({ l }) => l.from === id || l.to === id)
      .map(({ l, n }) => (l.from === id ? ['→', l.to, l.label, n] : ['←', l.from, l.label, n]));
    return rows.length ? `<ul class="lst-l">${rows.map(([way, other, label, n]) => `<li>${badge(n)}<i aria-hidden="true">${way}</i><b>${esc(name(other))}</b>${label ? `<span>${esc(label)}</span>` : ''}</li>`).join('')}</ul>` : '';
  };
  const row = (b, m) => {
    const f = face(b, m.view);
    return `<li><button type="button" class="row lst-b" aria-expanded="false">${f.tile.replace('blk-i', 'tile blk-i')}<span class="row-n">${esc(f.name)}</span><span class="row-r">${esc(f.sub || f.kind)}</span></button>
          <div class="lst-t" hidden><p>${esc(b.text)}</p>${talks(m, b.id)}${m.key === 'technical' ? who([b.id]) : ''}</div></li>`;
  };
  const list = (m) => `<div class="lst">${flat(m.view.lanes).lanes.map((lane) => `
      <section class="lst-g"><h4>${esc([...lane.up.map((f) => f.title), lane.title].join(' · '))}</h4><ul>${lane.blocks.map((b) => row(b, m)).join('')}</ul></section>`).join('')}</div>`;

  /* ---------- what every drawing has around it: its frame. Over it, under the small title of the layer, the switch ---------- */
  const panel = (m, body, hidden) => `<div class="dgp dgp-${m.key}" data-key="${m.key}"${hidden ? ' hidden' : ''}>${body}</div>`;
  // The switch between two ways of showing the same thing: what is chosen is the light one. On a slide it only says which one this is.
  const pick = (name, options, on, live) => (options.length < 2 ? '' : `<div class="pick">${live ? `<p class="pick-h">${SWITCH}</p>` : ''}
        <div class="seg" role="group" aria-label="${name}">${options.map(([key, word]) => `<button type="button" data-pick="${key}" aria-pressed="${key === on}"${live ? '' : ' tabindex="-1"'}>${word}</button>`).join('')}</div></div>`);

  /* ---------- 02.01: the two drawings of the components ---------- */
  const SIZE = {                                                                // on the site, then on a slide
    logical: [{ u: 126, card: 92, top: 44, foot: 22, cw: .56, wide: .112, fh: 30, fb: 8, apart: 30 }, { u: 172, card: 124, top: 54, foot: 26, cw: .56, wide: .112, fh: 32, fb: 8, apart: 34, max: 630, grow: 1.12 }],
    technical: [{ u: 144, card: 112, top: 44, foot: 22, cw: .64, wide: .12, fh: 30, fb: 8, apart: 30 }, { u: 152, card: 118, top: 38, foot: 16, cw: .66, wide: .12, fh: 28, fb: 8, apart: 32, max: 630 }],      // with seven lanes the names of the lines have no room to give: it does not grow
  };
  const ways = (c) => WAYS.filter(([key]) => c[key]);
  const chosen = (c) => (c[which] ? which : ways(c)[0][0]);
  const drawing = (key, c, deck, hidden) => { const m = model(key, c[key]); return panel(m, columns(key, c[key], SIZE[key][deck ? 1 : 0]) + list(m), hidden); };

  /* ---------- 02.02: the repositories in the order they are delivered, and what they put where the project runs ---------- */
  const tech = () => MODELS.technical || MODELS.logical;                        // the drawing the delivery points at
  const repoTile = (r) => `<span class="tile dv-t">${r.icon && ICONS.tech[r.icon] ? logo(ICONS.tech[r.icon]) : glyph(r.kind === 'principal' ? 'document' : 'repository')}</span>`;
  const about = (r) => [KIND[r.kind] || r.kind, r.stack, SEEN[r.visibility]].filter(Boolean).join(' · ');
  const order = (n) => (n ? `<i class="dv-o" aria-label="${n}º na ordem de entrega">${n}</i>` : '');
  // What comes to a repository from the others, in words: on a narrow screen, where there are no lines. In «Resumo», where a
  // repository has no row of its own inside the target, also what it takes there.
  const into = (dv, r, out) => {
    const names = Object.fromEntries(dv.repositories.map((x) => [x.id, x.name]));
    const rows = [...(dv.links || []).filter((l) => l.to === r.id).map((l) => ['←', names[l.from] || l.from, l.label, '']),
      ...(out ? (dv.links || []).filter((l) => l.from === r.id && l.to === TARGET).map((l) => ['→', dv.target.name, l.label, ' class="dv-out"']) : [])];
    return rows.length ? `<ul class="dv-in">${rows.map(([way, name, label, cls]) => `<li${cls}><i>${way}</i><b>${esc(name)}</b><span>${esc(label || '')}</span></li>`).join('')}</ul>` : '';
  };
  const delivers = (r) => (r.creates || []).length + (r.content || []).length > 0;
  // who only organises stands on the left; the others are delivered, in their order
  const split = (dv) => { const side = dv.repositories.filter((r) => r.kind === 'principal' && !delivers(r)); return { side, kids: dv.repositories.filter((r) => !side.includes(r)) }; };
  const caps = (dv, left, kids, sign = '') => `${left ? '<p class="dv-c" style="grid-column:1">Organiza</p>' : ''}<p class="dv-c" style="grid-column:${left ? 2 : 1}">${kids.length > 1 ? 'Entregam, nesta ordem' : 'Entrega'}</p><p class="dv-c dv-c3" style="grid-column:${left ? 3 : 2}">Ambiente alvo<b>${sign}${esc(dv.target.name)}</b>${dv.target.text ? `<span>${esc(dv.target.text)}</span>` : ''}</p>`;

  // a line between two repositories that are not next to each other goes round the ones in between: on a slide the drawing keeps
  // room for its name
  const round = (dv, kids) => ((dv.links || []).some((l) => { const a = kids.findIndex((r) => r.id === l.from), z = kids.findIndex((r) => r.id === l.to); return a >= 0 && z >= 0 && Math.abs(a - z) > 1; }) ? ' has-round' : '');

  /* «Detalhe»: every repository open, and beside each one the pieces it puts in the target */
  const chip = (id, i, all) => {
    const m = tech(), b = m && m.blocks.get(id);
    if (!b) return '';
    const f = face(b, m.view), twin = all.some((o) => o !== id && m.blocks.get(o) && face(m.blocks.get(o), m.view).name === f.name);
    return `<button type="button" class="chip${twin ? ' is-twin' : ''}" data-ref="${esc(id)}">${f.tile}<span class="chip-r">${esc(f.title)}</span><span class="chip-s" aria-hidden="true">${esc(f.name)}</span></button>`;      // the resource; on a slide, where there is less room, the service, unless two in the row are the same service
  };
  const card = (dv, r, n) => `<article class="dv-card" data-id="${esc(r.id)}" data-col="${n ? 'mid' : 'side'}"${n ? ` data-row="${n}" style="grid-row:${n + 1}"` : ''} tabindex="0">
        ${order(n)}
        <header class="dv-h">${repoTile(r)}<div class="dv-id"><h4>${esc(r.name)}</h4><p>${esc(about(r))}</p></div></header>
        <p class="dv-x">${esc(r.text)}</p>
        ${(r.settings || []).length ? `<dl class="dv-s">${r.settings.map((s) => `<div><dt>${esc(s.name)}</dt><dd>${esc(s.text)}</dd></div>`).join('')}</dl>` : ''}
        ${into(dv, r)}
      </article>`;
  const lands = (r, n, dv) => {
    const part = (ids, word) => ((ids || []).length ? `<div class="dv-g"><p>${word}</p><div class="chips">${ids.map(chip).join('')}</div></div>` : '');
    const body = part(r.creates, 'Cria') + part(r.content, 'Dá o conteúdo de');
    return `<div class="dv-row" data-id="${TARGET}@${esc(r.id)}" data-col="end" style="grid-row:${n + 1}"><p class="dv-m">Em ${esc(dv.target.name)}</p>${body || '<p class="dv-none">Nada direto: o que ele faz chega por outro repositório.</p>'}</div>`;
  };
  const board = (dv) => {
    const { side, kids } = split(dv), left = side.length;
    return `<div class="dv${left ? '' : ' no-side'}${round(dv, kids)}" style="--rows:${kids.length}">
      ${caps(dv, left, kids)}
      ${left ? `<div class="dv-side">${side.map((r) => card(dv, r, 0)).join('')}</div>` : ''}
      <div class="dv-frame" aria-hidden="true"></div>
      ${kids.map((r, i) => card(dv, r, i + 1) + lands(r, i + 1, dv)).join('')}
      <svg class="dg-w" aria-hidden="true"></svg>${tip}</div>`;
  };

  /* «Resumo»: only the names of the repositories, and in the target each service once, with its icon and its name */
  // What the repositories put in the target, in the order of the technical drawing. Two resources of one service are one piece.
  const pieces = (dv) => {
    const m = tech(), used = new Set(dv.repositories.flatMap((r) => [...(r.creates || []), ...(r.content || [])])), out = [];
    if (m) m.blocks.forEach((b, id) => {
      if (!used.has(id)) return;
      const f = face(b, m.view), key = b.service ? `s:${b.service}` : `b:${id}`;
      let p = out.find((x) => x.key === key);
      if (!p) out.push(p = { key, tile: f.tile, name: f.name, ids: [] });
      p.ids.push(id);
    });
    return out;
  };
  const mini = (dv, r, n) => `<article class="dv-card is-mini" data-id="${esc(r.id)}" data-col="${n ? 'mid' : 'side'}"${n ? ` data-row="${n}" style="grid-row:${n + 1}"` : ''} tabindex="0">
        ${order(n)}<header class="dv-h">${repoTile(r)}<div class="dv-id"><h4>${esc(r.name)}</h4></div></header>${into(dv, r, true)}
      </article>`;
  const brief = (dv) => {
    const { side, kids } = split(dv), left = side.length, m = tech(), p = m && provider(m.view);
    const sign = p && p.mark && p.frames[p.mark] && p.frames[p.mark].icon ? mark(p.frames[p.mark].icon) : '';
    return `<div class="dv is-brief${left ? '' : ' no-side'}${round(dv, kids)}" style="--rows:${kids.length}">
      ${caps(dv, left, kids, sign)}
      ${left ? `<div class="dv-side">${side.map((r) => mini(dv, r, 0)).join('')}</div>` : ''}
      ${kids.map((r, i) => mini(dv, r, i + 1)).join('')}
      <div class="dv-box" data-id="${TARGET}" data-col="end"><p class="dv-m">Em ${esc(dv.target.name)}</p>
        <ul class="svcs">${pieces(dv).map((x) => `<li><button type="button" class="svc" data-ids="${esc(x.ids.join(' '))}">${x.tile}<span>${esc(x.name)}</span></button></li>`).join('')}</ul></div>
      <svg class="dg-w" aria-hidden="true"></svg>${tip}</div>`;
  };
  // In the data a line of the delivery ends in «target». In «Detalhe» it ends in the row of that repository inside the target;
  // in «Resumo», in the target itself.
  const deliveryModels = (dv) => {
    const end = (l) => ({ ...l, to: l.to === TARGET ? `${TARGET}@${l.from}` : l.to });
    const blocks = new Map(dv.repositories.map((r) => [r.id, r]));
    MODELS.delivery = { key: 'delivery', view: dv, blocks, links: (dv.links || []).map(end) };
    MODELS.brief = { key: 'brief', view: dv, blocks, links: dv.links || [] };
  };
  // The lines of the delivery are measured on what the browser laid out: a card is as tall as its words. Under another card a
  // line goes straight down; to the side it bends. Lines that leave one block with the same name say it once, near the block.
  const wire = (pn) => {
    const dv = pn.querySelector('.dv'), m = MODELS[pn.dataset.key];
    if (!dv || !dv.offsetWidth || getComputedStyle(dv).display !== 'grid') return;
    const base = dv.getBoundingClientRect(), k = base.width / dv.offsetWidth || 1;      // a slide is drawn at another size
    const R = (el) => { const r = el.getBoundingClientRect(); return { x: (r.left - base.left) / k, y: (r.top - base.top) / k, w: r.width / k, h: r.height / k }; };
    const node = (id) => { const el = dv.querySelector(`[data-id="${CSS.escape(id)}"]`); return el ? { ...R(el), col: el.dataset.col, row: Number(el.dataset.row || 0) } : null; };
    const frame = R(dv.querySelector('.dv-frame, .dv-box'));
    const N = (v) => v.toFixed(1);
    const paths = [], extra = [], said = new Set(), deck = Boolean(pn.closest('.slide'));
    const same = (l) => m.links.filter((o) => o.from === l.from && (o.label || '') === (l.label || '')).length;
    // the lines that come to a card from the side arrive apart, down its edge, in the order of where they come from
    const beside = (l) => { const a = node(l.from), z = node(l.to); return a && z && a.col !== z.col && z.col !== 'end'; };
    const landing = (l, z) => { const all = m.links.filter((o) => o.to === l.to && beside(o)).sort((p, q) => node(p.from).y - node(q.from).y); return z.y + z.h * (all.indexOf(l) + 1) / (all.length + 1); };
    m.links.forEach((l) => {
      const a = node(l.from), z = node(l.to);
      if (!a || !z) return;
      let d, end, turn, at, cls = '', room = '';
      if (a.col === z.col && Math.abs(a.row - z.row) === 1) {                   // the next one in the order: straight down, or up
        const down = z.y > a.y, x = a.x + a.w / 2, y0 = down ? a.y + a.h : a.y, y1 = down ? z.y : z.y + z.h;
        d = `M${N(x)} ${N(y0)}V${N(y1)}`; end = [x, y1]; turn = down ? 90 : -90; at = [x, (y0 + y1) / 2];
      } else if (a.col === z.col) {                                             // further in the same column: round the others, on the left
        const y0 = a.y + a.h / 2, y1 = z.y + z.h / 2, x = a.x - 26;
        d = `M${N(a.x)} ${N(y0)}C${N(x)} ${N(y0)} ${N(x)} ${N(y1)} ${N(z.x)} ${N(y1)}`; end = [z.x, y1]; turn = 0; at = [x + 6, (y0 + y1) / 2];
        if (deck) {                                                             // on a slide its name stays left of the line, outside the card
          const side = dv.querySelector('.dv-side'), edge = side ? R(side).x + R(side).w : 0;
          at = [x + 16, at[1]]; cls = ' is-round'; room = `;--room:${Math.max(84, a.x - edge - 16).toFixed(0)}px`;
        }
      } else {
        const out = z.col === 'end', x0 = a.x + a.w, y0 = a.y + a.h / 2, x1 = out ? frame.x : z.x;
        const y1 = !out ? landing(l, z) : l.to === TARGET ? clamp(y0, z.y + 18, z.y + z.h - 18) : z.y + z.h / 2, mx = (x0 + x1) / 2;      // into the target as one box, a line goes straight across
        d = `M${N(x0)} ${N(y0)}C${N(mx)} ${N(y0)} ${N(mx)} ${N(y1)} ${N(x1)} ${N(y1)}`; end = [x1, y1]; turn = 0;
        if (out) at = [mx, (y0 + y1) / 2]; else { at = [x0 + 9, y0]; cls = ' is-lead'; }      // from the side, the name stands where the line leaves
        room = `;--room:${Math.max(40, x1 - x0 - (deck && !out && x1 - x0 > 100 ? 28 : 18)).toFixed(0)}px`;      // a name longer than the gap breaks into lines; where the gap is wide, it stops short of the number of the card
      }
      paths.push(line(l, d));
      extra.push(`<i class="dg-h" ${ends(l)} style="left:${N(end[0])}px;top:${N(end[1])}px;--turn:${turn}deg"></i>`);
      const once = `${l.from}|${l.label || ''}`;
      if (same(l) > 1 && said.has(once)) return;
      said.add(once);
      extra.push(tag(l, `left:${N(at[0])}px;top:${N(at[1])}px${room}`, cls).replace(ends(l), same(l) > 1 ? `data-a="${esc(l.from)}" data-all="${esc(l.label || '')}"` : ends(l)));
    });
    const svg = dv.querySelector('.dg-w');
    svg.setAttribute('viewBox', `0 0 ${dv.offsetWidth} ${dv.offsetHeight}`);
    svg.innerHTML = paths.join('');
    dv.querySelectorAll('.dg-h, .dg-t').forEach((e) => e.remove());
    svg.insertAdjacentHTML('afterend', extra.join(''));
    if (deck) unstack(dv);
    paint(pn);
  };
  // On a slide, where a name cannot be pointed at to be read, one that would sit on a card or on another name (two lines that
  // leave one block with different names, say) moves up or down, to the nearest free place.
  const unstack = (dv) => {
    const taken = [...dv.querySelectorAll('.dv-card, .dv-box, .dv-row, .dv-o')].map((e) => e.getBoundingClientRect());
    const free = (r) => !taken.some((o) => r.left < o.right - 2 && o.left < r.right - 2 && r.top < o.bottom - 2 && o.top < r.bottom - 2);
    dv.querySelectorAll('.dg-t:not(.is-bare)').forEach((t) => {
      const top = parseFloat(t.style.top), moves = [0];
      for (let by = 6; by <= 180; by += 6) moves.push(-by, by);
      const found = moves.find((by) => { t.style.top = `${(top + by).toFixed(1)}px`; return free(t.getBoundingClientRect()); });
      if (found === undefined) t.style.top = `${top.toFixed(1)}px`;
      taken.push(t.getBoundingClientRect());
    });
  };

  /* ---------- on a slide: the delivery in the height it has ---------- */
  // A slide gives the delivery the height under its switch, down to its foot, and no more. With one or two repositories that
  // deliver it is drawn larger, if that fits, and each card also says what its repository is. When the drawing as it is does not
  // fit, it is tightened: in «Detalhe» a card lies down, who it is on the left and its settings on the right. And if that is
  // not enough it is drawn smaller, whole, with the least reduction that fits; the target is given more width when its pieces
  // need it.
  const SMALLER = [1, .96, .92, .88, .84, .8, .76, .72, .68, .64];            // under .88 only with more than any real project has
  const suit = (pn) => {
    const dv = pn.querySelector('.dv'), slide = pn.closest('.slide');
    const room = slide.clientHeight - parseFloat(getComputedStyle(slide).paddingBottom) - pn.offsetTop;
    const fits = (mode, zoom = 1, target = 0) => {
      dv.classList.toggle('is-roomy', mode === 'roomy');
      dv.classList.toggle('is-tight', mode === 'tight');
      dv.style.zoom = zoom === 1 ? '' : zoom;
      if (target) dv.style.setProperty('--target', `${target}px`); else dv.style.removeProperty('--target');
      return pn.offsetHeight <= room;
    };
    if (Number(dv.style.getPropertyValue('--rows')) <= 2 && [1, .94].some((z) => fits('roomy', z))) return;
    if (fits('')) return;
    SMALLER.some((z) => [360, 440, 540].some((width) => fits('tight', z, width)));
  };

  /* ---------- what is lit: what is under the pointer, with what it talks to ---------- */
  // A thing that can be lit is one of three: a block (a piece of a drawing, a repository), by its id; some lines, with their two
  // ends; or, in «Resumo», a service of the target, which stands for the pieces of the technical drawing that are of it.
  const STATE = new WeakMap();
  const stage = (pn) => pn.querySelector('.dg, .dv');
  const owners = (ids) => ((ARCH.delivery && ARCH.delivery.repositories) || []).filter((r) => [...(r.creates || []), ...(r.content || [])].some((id) => ids.includes(id))).map((r) => r.id);
  const paint = (pn, hover = null) => {
    const st = STATE.get(pn), m = MODELS[pn.dataset.key], dg = stage(pn);
    if (!st || !dg) return;
    dg.querySelectorAll('.is-lit, .is-near, .is-on').forEach((e) => e.classList.remove('is-lit', 'is-near', 'is-on'));
    const lit = hover || st.held;
    const on = (l) => {
      dg.querySelectorAll(`[data-a="${CSS.escape(l.from)}"][data-z="${CSS.escape(l.to)}"]`).forEach((e) => e.classList.add('is-on'));
      dg.querySelectorAll(`.dg-t[data-all][data-a="${CSS.escape(l.from)}"]`).forEach((e) => { if (e.dataset.all === (l.label || '')) e.classList.add('is-on'); });
    };
    const put = (id, cls) => dg.querySelectorAll(`[data-id="${CSS.escape(id)}"]`).forEach((e) => e.classList.add(cls));
    const svcs = (ids, cls) => dg.querySelectorAll('.svc').forEach((e) => { if (e.dataset.ids.split(' ').some((id) => ids.includes(id))) e.classList.add(cls); });
    if (lit && lit.block !== undefined) {
      m.links.filter((l) => l.from === lit.block || l.to === lit.block).forEach((l) => { on(l); put(l.from === lit.block ? l.to : l.from, 'is-near'); });
      put(lit.block, 'is-lit');
      const r = m.blocks.get(lit.block);
      if (r) svcs([...(r.creates || []), ...(r.content || [])], 'is-near');     // in «Resumo»: what this repository puts in the target
    } else if (lit && lit.links) {
      lit.links.forEach((l) => { on(l); put(l.from, 'is-near'); put(l.to, 'is-near'); });
    } else if (lit && lit.pieces) {
      const from = owners(lit.pieces);
      svcs(lit.pieces, 'is-lit');
      from.forEach((id) => put(id, 'is-near'));
      m.links.filter((l) => from.includes(l.from) && (l.to === TARGET || from.includes(l.to))).forEach(on);      // how it gets there: who puts it, and what one of them hands to the other
    }
    dg.classList.toggle('has-lit', Boolean(lit));
  };
  // what an element of a drawing stands for
  const thing = (el) => (el.dataset.ids !== undefined ? { pieces: el.dataset.ids.split(' ') } : { block: el.dataset.id });
  const linesOf = (m, el) => {
    if (el.dataset.all !== undefined) return m.links.filter((l) => l.from === el.dataset.a && (l.label || '') === el.dataset.all);
    const a = el.dataset.la || el.dataset.a, z = el.dataset.lz || el.dataset.z;
    return m.links.filter((l) => l.from === a && l.to === z);
  };

  /* ---------- the small box with the words of a block: beside it, where it covers least of what is lit ---------- */
  const hang = (dg, el, near) => {
    const box = dg.querySelector('.tip');
    const base = dg.getBoundingClientRect(), k = base.width / dg.offsetWidth || 1;      // a slide is drawn at another size
    const R = (r) => ({ x: (r.left - base.left) / k, y: (r.top - base.top) / k, w: r.width / k, h: r.height / k });
    const b = R(el.getBoundingClientRect()), w = box.offsetWidth, h = box.offsetHeight, W = dg.offsetWidth, gap = 12;
    const xs = [b.x, b.x + b.w - w, b.x + b.w / 2 - w / 2], ys = [b.y, b.y + b.h - h, b.y + b.h / 2 - h / 2];
    const spots = [...ys.map((y) => [b.x + b.w + gap, y]), ...ys.map((y) => [b.x - gap - w, y]), ...xs.map((x) => [x, b.y + b.h + gap]), ...xs.map((x) => [x, b.y - gap - h])]
      .map(([x, y]) => [clamp(x, 0, Math.max(0, W - w)), y]);
    const busy = [b, ...near.map((e) => R(e.getBoundingClientRect()))];
    const cost = ([x, y]) => busy.reduce((sum, r) => sum + Math.max(0, Math.min(x + w, r.x + r.w + 8) - Math.max(x, r.x - 8)) * Math.max(0, Math.min(y + h, r.y + r.h + 8) - Math.max(y, r.y - 8)), 0);
    const best = spots.map((sp, i) => [sp, cost(sp) + i]).sort((p, q) => p[1] - q[1])[0][0];      // with the same cost, the first: right, left, under, over
    box.style.left = `${best[0].toFixed(0)}px`; box.style.top = `${best[1].toFixed(0)}px`;
  };
  // The words of what the box is about: a piece of a drawing, a repository of «Resumo» or a service of its target.
  const pieceWords = (m, id) => {
    const b = m.blocks.get(id), f = face(b, m.view);
    return `<p class="tip-k">${esc(f.kind)}</p><h5>${esc(f.title)}</h5><p class="tip-t">${esc(b.text)}</p>${m.key === 'technical' ? who([id]) : ''}`;
  };
  const repoWords = (r) => `<p class="tip-k">${esc(about(r))}</p><h5>${esc(r.name)}</h5><p class="tip-t">${esc(r.text)}</p>${(r.settings || []).length ? `<dl class="tip-s">${r.settings.map((s) => `<div><dt>${esc(s.name)}</dt><dd>${esc(s.text)}</dd></div>`).join('')}</dl>` : ''}`;
  const serviceWords = (ids) => {
    const m = tech(), bs = ids.map((id) => m.blocks.get(id)).filter(Boolean), f = face(bs[0], m.view), p = provider(m.view);
    if (!f.service) return pieceWords(m, ids[0]) + (m.key === 'technical' ? '' : who(ids));
    return `<p class="tip-k">${esc(`Serviço da ${p.name}`)}</p><h5>${esc(f.name)}</h5><ul class="tip-l">${bs.map((b) => `<li><b>${esc(b.name)}</b>${bs.length < 3 ? `<span>${esc(b.text)}</span>` : ''}</li>`).join('')}</ul>${who(ids)}`;
  };
  const words = (pn, el) => {
    const m = MODELS[pn.dataset.key];
    if (el.classList.contains('blk')) return pieceWords(m, el.dataset.id);
    if (el.classList.contains('svc')) return serviceWords(el.dataset.ids.split(' '));
    if (el.classList.contains('is-mini')) return repoWords(m.blocks.get(el.dataset.id));
    return '';                                                                  // in «Detalhe» a repository already shows all it has to say
  };
  const showTip = (pn, el, html) => {
    const dg = stage(pn), box = dg && dg.querySelector('.tip');
    if (!box) return;
    box.classList.toggle('is-on', Boolean(el && html));
    if (!el || !html) return;
    box.innerHTML = html;
    hang(dg, el, [...dg.querySelectorAll('.is-near, .is-lit, .dg-t.is-on, .dg-t.is-on > .dg-o')].filter((e) => e !== el && e.matches('.blk, .dv-card, .svc, .dg-t, .dg-o')));      // what is lit, and the names and numbers of the lit lines, stay in sight
  };

  const mount = (root, opts = {}) => {
    root.querySelectorAll('.dgp').forEach((pn) => {
      const m = MODELS[pn.dataset.key], st = { held: null, at: null };
      STATE.set(pn, st);
      const rest = () => { paint(pn); showTip(pn, st.at, st.at ? words(pn, st.at) : ''); };      // nothing under the pointer: what a click held stays
      // a block: the pointer or the focus lights it, a click or a touch holds it lit until the next one
      pn.querySelectorAll('.blk, .dv-card, .svc').forEach((b) => {
        const over = () => { paint(pn, thing(b)); showTip(pn, b, words(pn, b)); };
        b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') over(); });
        b.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') rest(); });
        b.addEventListener('focus', over);
        b.addEventListener('blur', rest);
        b.addEventListener('click', () => { const off = st.at === b; st.at = off ? null : b; st.held = off ? null : thing(b); paint(pn, st.held); showTip(pn, st.at, st.at ? words(pn, b) : ''); });
      });
      // a line, or its name: it is lit with its two ends
      const dg = stage(pn);
      const wired = (e) => (e.pointerType === 'mouse' && e.target.closest ? e.target.closest('.hit, .dg-t') : null);
      dg.addEventListener('pointerover', (e) => { const el = wired(e); if (el) { paint(pn, { links: linesOf(m, el) }); showTip(pn, null); } });
      dg.addEventListener('pointerout', (e) => { if (wired(e)) rest(); });
      // a piece of the technical drawing, named inside «Detalhe»: the same piece is lit wherever it is named
      pn.querySelectorAll('.chip').forEach((c) => {
        const ref = c.dataset.ref, t = tech();
        const all = (on) => pn.querySelectorAll(`.chip[data-ref="${CSS.escape(ref)}"]`).forEach((e) => e.classList.toggle('is-same', on));
        const over = () => { all(true); showTip(pn, c, pieceWords(t, ref) + (t.key === 'technical' ? '' : who([ref]))); };
        const out = () => { all(false); showTip(pn, null); };
        c.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') over(); });
        c.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') out(); });
        c.addEventListener('focus', over);
        c.addEventListener('blur', out);
      });
      paint(pn);
    });
    // the switch of a layer: the other drawing takes the place of this one
    root.querySelectorAll('.seg button').forEach((b) => b.addEventListener('click', () => {
      const holder = b.closest('.arch-comp, .arch-dv');
      if (!holder || b.tabIndex === -1) return;
      if (holder.classList.contains('arch-comp')) which = b.dataset.pick; else tells = b.dataset.pick;
      holder.querySelectorAll('.seg button').forEach((x) => x.setAttribute('aria-pressed', x === b));
      holder.querySelectorAll('.dgp').forEach((pn) => { const st = STATE.get(pn); st.held = st.at = null; paint(pn); showTip(pn, null); pn.hidden = pn.dataset.key !== b.dataset.pick; });
      holder.querySelectorAll('.dgp:not([hidden])').forEach((pn) => { if (pn.querySelector('.dv')) wire(pn); });
    }));
    root.querySelectorAll('.lst-b').forEach((b) => b.addEventListener('click', () => {
      const text = b.nextElementSibling, was = !text.hidden;
      text.hidden = was; b.setAttribute('aria-expanded', !was);
    }));
    // a drawing of the components whose frame is too narrow for its lanes is drawn smaller, whole, all but the numbers of the
    // lines, which keep their size on the screen (--z), and then each one looks for its corner again
    const fit = () => root.querySelectorAll('.dg-col').forEach((dg) => {
      const room = dg.parentNode.clientWidth;
      if (!room) return;
      const z = clamp(room / (Number(dg.dataset.lanes) * LANE), SMALLEST, 1).toFixed(3);
      dg.style.zoom = z; dg.style.setProperty('--z', z); seat(dg);
    });
    if (root.querySelector('.dg-col') && !opts.deck) { fit(); new ResizeObserver(fit).observe(root.querySelector('.arch-comp')); root.querySelectorAll('.arch-comp .seg button').forEach((b) => b.addEventListener('click', fit)); }
    // the numbers find their corners when the drawing has its size: at first, when it comes to the screen, when its width changes
    // and when the fonts arrive
    root.querySelectorAll('.dg-col').forEach((dg) => { new ResizeObserver(() => seat(dg)).observe(dg); document.fonts.ready.then(() => seat(dg, true)); });
    root.querySelectorAll('.dgp').forEach((pn) => {
      const dv = pn.querySelector('.dv');
      if (!dv) return;
      const lay = () => { if (opts.deck) suit(pn); wire(pn); };              // a slide measures again when the fonts arrive
      lay();
      new ResizeObserver(() => wire(pn)).observe(dv);
      document.fonts.ready.then(lay);
    });
    if (opts.frozen || opts.deck) return;
    root.querySelectorAll('.dg, .dv').forEach((dg) => { dg.classList.add('is-waiting'); seen(dg, .3, () => dg.classList.remove('is-waiting')); });
  };

  /* ---------- the site: the title and the two layers ---------- */
  const comp = (c, deck, only) => {
    const on = only || chosen(c);
    return `<div class="arch-comp">${kicker(0)}${pick('Versão do diagrama', ways(c), on, !deck)}${(deck ? [[on]] : ways(c)).map(([key]) => drawing(key, c, deck, key !== on)).join('')}</div>`;
  };
  const deliv = (dv, deck, only) => {
    const on = only || tells;
    deliveryModels(dv);
    const draw = { brief: () => brief(dv), delivery: () => board(dv) };
    return `<div class="arch-dv">${kicker(1)}${pick('Quanto mostrar da entrega', TELLS, on, !deck)}${(deck ? [[on]] : TELLS).map(([key]) => panel(MODELS[key], draw[key](), key !== on)).join('')}</div>`;
  };
  const site = (data) => {
    ARCH = data.architecture;
    const c = ARCH.components, dv = ARCH.delivery;
    return `<div class="wrap">${head()}</div><div class="arch">
      <div class="layer"><div class="wrap">${comp(c, false)}</div></div>
      ${dv ? `<div class="layer"><div class="wrap">${deliv(dv, false)}</div></div>` : ''}</div>`;
  };

  /* ---------- the presentation: the title, one slide for each drawing of the components and one for each way of telling the delivery ---------- */
  const slides = (data) => {
    ARCH = data.architecture;
    const c = ARCH.components, dv = ARCH.delivery;
    ways(c).forEach(([key]) => model(key, c[key]));                           // the delivery names pieces of them
    return [{ cls: 's-title', html: head() },
      ...ways(c).map(([key]) => ({ cls: `s-arch arch s-${key}`, html: comp(c, true, key) })),
      ...(dv ? TELLS.map(([key]) => ({ cls: `s-arch arch s-${key}`, html: deliv(dv, true, key) })) : [])];
  };

  const has = (data) => Boolean(data.architecture && data.architecture.components && ways(data.architecture.components).length);
  return { SEC, has, site, slides, mount, step: () => {} };
})());
