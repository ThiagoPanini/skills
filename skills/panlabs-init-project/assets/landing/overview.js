// The «Visão geral» section: its title, then two layers, each under a small title of its own.
// 01.01 Resumo: one sentence about the project in the AI's words, alone in the middle of the page, and under it, on the right, who
// said it.
// 01.02 Contexto e tecnologia: three groups, what hurts today, what the project is made with and what will be hard. They are stacked
// on the left; the chosen one opens there and fills the large block on the right. On the site the choice walks by itself, from
// one group to the next and back to the first, and a click starts the time of the clicked one again.
// Nothing here is tied to the scroll. What moves plays by the clock, when it can be seen.
(window.PL_VIEWS = window.PL_VIEWS || []).push((() => {
  'use strict';
  const { esc, clamp, ICONS, logo, seen } = window.PL;
  const SEC = { n: '01', id: 'visao-geral', key: 'overview', name: 'Visão geral', sub: 'O que é o projeto, que dores ele resolve e o que vai ser difícil.' };

  const PARTS = ['Resumo', 'Contexto e tecnologia'];

  const initials = (name) => {
    const w = String(name).trim().split(/\s+/).filter(Boolean);
    return w.length > 1 ? (w[0][0] + w[1][0]).toUpperCase() : w[0].slice(0, 2);
  };
  // A line icon from the kit's set, by name; an unknown name falls back to the initials of what it stands for.
  const line = (name, label) => (ICONS.ui[name]
    ? `<svg class="ln" viewBox="0 0 24 24" aria-hidden="true">${ICONS.ui[name].map(([tag, at]) => `<${tag} ${Object.entries(at).map(([k, v]) => `${k}="${v}"`).join(' ')}/>`).join('')}</svg>`
    : `<em>${esc(initials(label || name))}</em>`);
  const techIcon = (it) => (it.icon && ICONS.tech[it.icon] ? logo(ICONS.tech[it.icon]) : `<em>${esc(initials(it.name))}</em>`);

  /* ---------- the title of the section, and the small one of each layer ---------- */
  const head = () => window.PL.head(SEC);
  const kicker = (i) => window.PL.kicker(SEC, i, PARTS[i]);

  /* ---------- the sentence: who says it is the agent that wrote the report ---------- */
  const agent = (ai) => {
    const known = ICONS.agents[ai.agent];
    if (known) return { name: known.name, pic: `<span class="pic" style="--pic-bg:${known.bg};--pic-ink:${known.ink};--pic-pad:${known.pad || .23}">${logo(known)}</span>` };
    const name = ai.agentName || ai.agent;
    return { name, pic: `<span class="pic pic-mono">${esc(initials(name))}</span>` };
  };

  const say = (data) => {
    const ai = data.overview.ai, who = agent(ai);
    const words = String(ai.says).trim().split(/\s+/);
    const text = words.map((w, i) => `<span class="qw" style="--p:${i}">${esc(w)}</span>`).join(' ');
    return `<div class="say">
      <figure class="say-main" style="--pc:${words.length + 2};--pw:${words.length}">
        <blockquote class="say-text"><p>${text}</p></blockquote>
        <figcaption class="say-who">${who.pic}<span class="say-id"><b class="say-name">${esc(who.name)}</b><span class="say-role">Feito com ${esc(ai.model)}</span></span></figcaption>
      </figure>
    </div>`;
  };

  // Who said it ends where the sentence ends as it is painted. Its lines are balanced, so they stop before their box does, and the
  // author goes to the end of the widest one. A line is centred: it reaches as far to one side of the middle as to the other,
  // which also counts the quote mark beside a word, that no measure of the words holds.
  const sign = (el) => {
    const p = el.querySelector('.say-text p'), who = el.querySelector('.say-who');
    const place = () => {
      const box = p.getBoundingClientRect(), mid = (box.left + box.right) / 2;
      if (!box.width) return;
      const reach = Math.max(...[...p.querySelectorAll('.qw')].flatMap((w) => [...w.getClientRects()]).map((r) => Math.max(r.right - mid, mid - r.left)));
      const scale = box.width / p.offsetWidth;                                  // a slide is drawn scaled: back to its own pixels
      who.style.marginRight = `${Math.max(0, (box.width / 2 - reach) / scale).toFixed(2)}px`;
    };
    // once when it is first laid out and again whenever its size changes, each time after the fonts it asked for have come
    new ResizeObserver(() => document.fonts.ready.then(place)).observe(p);
  };

  /* ---------- what fills each of the three groups. Each one is drawn in its own way (FILL). ---------- */
  const FILL = {};

  // Pains, read as a change to code is read: what hurts today is the line that leaves, and what the project gives is the line
  // that comes in, one under the other. The row under the pointer is lit and the others step back.
  FILL.pains = (items) => `<div class="pains">
      <p class="pains-h" aria-hidden="true"><span><i>−</i>Hoje</span><span><i>+</i>Com o projeto</span></p>
      <ul>${items.map((it, i) => `
        <li class="pain" style="--i:${i}">
          <h4>${esc(it.name)}</h4>
          <div class="pain-l">
            <p class="pain-a"><i aria-hidden="true">−</i><b>Hoje</b><span>${esc(it.text)}</span></p>
            <p class="pain-b"><i aria-hidden="true">+</i><b>Com o projeto</b><span>${esc(it.relief)}</span></p>
          </div>
        </li>`).join('')}
      </ul></div>`;

  // Technologies: by layer, each with what it does here.
  FILL.stack = (layers) => `<div class="stack" style="--g:${layers.length};--r:${Math.max(...layers.map((g) => g.items.length))}">${layers.map((g, gi) => `
      <section class="stack-g"><h4>${esc(g.group)}</h4><ul>${g.items.map((it, ii) => `
        <li class="row tech" style="--i:${gi + ii}"><span class="tile">${techIcon(it)}</span><span class="row-n">${esc(it.name)}</span><span class="row-r">${esc(it.role)}</span></li>`).join('')}
      </ul></section>`).join('')}</div>`;

  // Challenges: a mountain range. One peak each, in the order they come, as tall as the challenge is hard (level 1 to 3).
  const level = (it) => clamp(Math.round(it.level) || 2, 1, 3);
  const tall = (it) => [.34, .62, .92][level(it) - 1];
  const HARD = ['baixa', 'média', 'alta'];                        // the same thing in words, in the name a screen reader says: the range is hidden from it
  const RIDGE = { w: 1000, h: 300, lines: 9 };                    // line 0 is the outline; the others are the slopes in front of it
  const rough = (() => {                                          // broken straight lines, as rock has; the same data always draws the same range
    const rnd = (a) => { const v = Math.sin(a * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
    return (x, seed) => {
      let v = 0, amp = 1, f = 1 / 52, all = 0;
      for (let o = 0; o < 4; o++) { const t = x * f, i = Math.floor(t), u = t - i, s = seed * 53 + o * 97; v += amp * ((1 - u) * rnd(i + s) + u * rnd(i + 1 + s)); all += amp; amp *= .55; f *= 2.3; }
      return v / all;
    };
  })();
  // How high line k is at x, from 0 to 1; and the same line between x0 and x1, as a path.
  const high = (items, k, x) => {
    const step = RIDGE.w / items.length;
    let y = 0;
    items.forEach((it, n) => {
      const h = tall(it), d = Math.abs(x - step * (n + .5)) / (step * (.36 + h * .34));
      if (d < 1) y = Math.max(y, h * (1 - d) ** 1.12 * (1 - k * .085) + (rough(x, k + 1) - .5) * .2 * h * Math.min(1, d * 5) * (1 - d));
    });
    return y + rough(x, k + 40) * .05 - k * .034 + .05;
  };
  const slope = (items, k, x0, x1) => {
    const p = [];
    for (let i = Math.floor(x0 / 4); i <= Math.ceil(x1 / 4); i++) p.push(`${i * 4} ${((1 - high(items, k, i * 4)) * RIDGE.h).toFixed(1)}`);
    return `M${p.join('L')}`;
  };
  const ridge = (items) => {                                      // the lines run out at both sides, to the edge of the block; they are closed far under the ground, and what is under it is cut away
    const step = RIDGE.w / items.length, x0 = -120, x1 = RIDGE.w + 120;
    return `<svg class="ridge" viewBox="0 0 ${RIDGE.w} ${RIDGE.h}" preserveAspectRatio="none" aria-hidden="true">
      <g class="ridge-l">${Array.from({ length: RIDGE.lines }, (_, k) => `<path style="--k:${k}" d="${slope(items, k, x0, x1)}V400H${x0}Z"/>`).join('')}</g>
      <path class="ridge-g" d="M${x0} ${RIDGE.h - .7}H${x1}"/>
      <g class="ridge-s">${items.map((_, i) => `<path d="${slope(items, 0, i ? i * step : x0, i < items.length - 1 ? (i + 1) * step : x1)}"/>`).join('')}</g></svg>`;
  };
  FILL.climb = (items) => `<div class="climb" style="--n:${items.length}">
      <p class="climb-h">Quanto mais alto, mais difícil</p>
      <div class="climb-in">${ridge(items)}
      <ul class="peaks" role="list">${items.map((it, i) => `
        <li class="peak" style="--i:${i}">
          <h4 aria-label="${esc(`${it.name}. Dificuldade ${HARD[level(it) - 1]}.`)}">${esc(it.name)}</h4><p class="peak-t">${esc(it.text)}</p>
          <p class="plan"><b>Como enfrentar</b>${esc(it.plan)}</p>
        </li>`).join('')}
      </ul></div></div>`;

  /* ---------- the three groups: on the left their names, on the right what fills the chosen one ---------- */
  const groups = (o) => [
    { id: 'dores', kind: 'pains', icon: 'activity', name: 'Principais dores', lead: o.leads.pains, items: o.pains },
    { id: 'stack', kind: 'stack', icon: 'laptop', name: 'Stack tecnológica', lead: o.leads.stack, items: o.stack },
    { id: 'desafios', kind: 'climb', icon: 'mountain', name: 'Desafios', lead: o.leads.challenges, items: o.challenges },
  ];
  let open = clamp(Number(new URLSearchParams(location.search).get('open')) || 0, 0, 2);      // the chosen one; survives a redraw. In the address: ?open=1
  const MORE = matchMedia('(hover: none)').matches ? 'Toque para ver mais' : 'Clique para ver mais';      // under the name of a group that is closed
  const WALKS = new URLSearchParams(location.search).get('auto') !== '0';                                   // the choice walks by itself. In the address, «auto=0» holds it, for a picture
  const trio = (o) => {
    const gs = groups(o);
    return `<div class="vit" data-open="${open}">
      <div class="vit-list" role="tablist" aria-orientation="vertical" aria-label="${PARTS[1]}">${gs.map((g, i) => `
        <button class="vt${i === open ? ' is-on' : ''}" type="button" role="tab" id="vt-${g.id}" aria-controls="vp-${g.id}" aria-selected="${i === open}" tabindex="${i === open ? 0 : -1}" style="--i:${i}">
          <span class="vt-i" aria-hidden="true"><span class="mark">${line(g.icon, g.name)}</span></span>
          <span class="vt-t">${g.name}</span>
          <span class="vt-m" aria-hidden="true"><span>${MORE}</span></span>
          <span class="vt-h"><span>${esc(g.lead)}</span></span>
          <span class="vt-bar" aria-hidden="true"><i></i></span>
        </button>`).join('')}
      </div>
      <div class="vit-stage">${gs.map((g, i) => `
        <section class="vp vp-${g.kind}${i === open ? ' is-on' : ''}" role="tabpanel" id="vp-${g.id}" aria-labelledby="vt-${g.id}" style="--i:${i}"><div class="vp-pad">${FILL[g.kind](g.items)}</div></section>`).join('')}
      </div></div>`;
  };
  const choose = (el, i) => {
    if (Number(el.dataset.open) === i) return;
    el.dataset.open = open = i;
    el.querySelectorAll('.vt').forEach((t, k) => { t.classList.toggle('is-on', k === i); t.setAttribute('aria-selected', k === i); t.tabIndex = k === i ? 0 : -1; });
    el.querySelectorAll('.vp').forEach((p, k) => p.classList.toggle('is-on', k === i));
  };
  // told hears which one was chosen, so on the slides the arrows go on from there. With «turns», the choice walks by itself: the
  // thin line at the foot of the open block is the clock, and when it is full the next group opens. It waits while the pointer is
  // over the groups, while the keyboard is in them and while they are off the screen, so nothing changes under who is reading.
  const mountTrio = (el, told, turns) => {
    const tabs = [...el.querySelectorAll('.vt')], side = el.querySelector('.vit-list');
    const again = (i) => tabs[i].querySelectorAll('.vt-bar i').forEach((bar) => bar.getAnimations().forEach((a) => { a.currentTime = 0; }));
    const pick = (i) => {
      const y = tabs[i].getBoundingClientRect().top;
      choose(el, i);
      // on a phone all is in one column (the list has no box of its own): closing a tall one above must not carry away the one that was touched
      const moved = side.getClientRects().length ? 0 : tabs[i].getBoundingClientRect().top - y;
      if (Math.abs(moved) > 1) scrollBy({ top: moved, behavior: 'instant' });
      again(i);                                                   // a click gives the clicked one its whole time again
      told(i);
    };
    if (turns) {
      let near = false;
      const away = () => el.classList.toggle('is-away', !near || document.hidden);
      el.classList.add('is-auto', 'is-away');
      new IntersectionObserver(([e]) => { near = e.isIntersecting; away(); }, { threshold: .35 }).observe(el);
      document.addEventListener('visibilitychange', away);
      el.addEventListener('animationend', (e) => { if (e.animationName === 'vt-turn') choose(el, (Number(el.dataset.open) + 1) % tabs.length); });
    }
    tabs.forEach((t, i) => t.addEventListener('click', () => pick(i)));
    side.addEventListener('keydown', (e) => {                     // on a slide these keys must not reach the deck, which also walks with them
      const at = tabs.findIndex((t) => t.tabIndex === 0), last = tabs.length - 1;
      const i = { ArrowDown: at === last ? 0 : at + 1, ArrowUp: at === 0 ? last : at - 1, Home: 0, End: last }[e.key];
      if (i === undefined) return;
      e.preventDefault(); e.stopPropagation();
      pick(i); tabs[i].focus({ preventScroll: true });
    });
  };

  // opts: frozen = no motion wanted, everything is there from the start; deck = the slides say when each thing plays
  const mount = (root, opts = {}) => {
    root.querySelectorAll('.say').forEach(sign);
    root.querySelectorAll('.vit').forEach((el) => mountTrio(el, opts.onOpen || (() => {}), WALKS && !opts.frozen && !opts.deck));
    if (opts.frozen || opts.deck) return;
    // on the site, the first drawing waits until this much of the groups is on the screen
    root.querySelectorAll('.vit').forEach((el) => { el.classList.add('is-waiting'); seen(el, .3, () => el.classList.remove('is-waiting')); });
  };

  /* ---------- the site: the title and two layers ---------- */
  const site = (data) => `
    <div class="wrap">${head()}</div>
    <div class="layer layer-say"><div class="wrap">${kicker(0)}${say(data)}</div></div>
    <div class="layer layer-trio"><div class="wrap">${kicker(1)}${trio(data.overview)}</div></div>`;

  /* ---------- the presentation: the title; the sentence; the three groups, one per key press ---------- */
  const slides = (data) => [
    { cls: 's-title', html: head() },
    { cls: 's-say', html: `${kicker(0)}${say(data)}` },
    { cls: 's-trio', steps: 3, html: `${kicker(1)}${trio(data.overview)}` },
  ];
  const step = (slide, k) => choose(slide.querySelector('.vit'), k);

  return { SEC, has: (data) => Boolean(data.overview), site, slides, mount, step };
})());
