// Small helpers and the icons, shared by every part of the kit.
window.PL = (() => {
  'use strict';
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const two = (n) => String(n).padStart(2, '0');
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const ICONS = JSON.parse(document.getElementById('icons').textContent);
  const logo = (ic) => `<svg class="lg" viewBox="${ic.vb}" aria-hidden="true"><path d="${ic.d}"/></svg>`;
  // Calls fn once, when that part of the element is on screen, or when it fills half of the screen: on a short screen
  // (a phone lying down) something tall never shows that part of itself, and what waited for it would never come.
  const seen = (el, part, fn) => {
    const enough = (e) => e.isIntersecting && (e.intersectionRatio >= part - .01 || e.intersectionRect.height >= innerHeight * .5);
    const io = new IntersectionObserver((all) => { if (all.some(enough)) { io.disconnect(); fn(); } }, { threshold: Array.from({ length: 21 }, (_, i) => i / 20) });
    io.observe(el);
  };
  // The title of a section (its number, its name and a line of text) and the small title of one of its layers.
  const head = (sec) => `<header class="shead"><p class="shead-n">${sec.n}</p><h2 class="shead-t">${sec.name}</h2><p class="shead-s">${sec.sub}</p></header>`;
  const kicker = (sec, i, name) => `<h3 class="kicker"><i>${sec.n}.${two(i + 1)}</i><b>${name}</b></h3>`;
  return { esc, two, clamp, ICONS, logo, seen, head, kicker };
})();

(() => {
  'use strict';
  const { esc, clamp, ICONS, logo } = window.PL;
  const html = document.documentElement;
  const cover = html.dataset.mode === 'cover';
  const scene = document.getElementById('scene');
  const query = new URLSearchParams(location.search);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const frozen = query.has('still');
  const $ = (sel, root = document) => root.querySelector(sel);

  /* ---------- the project's words ---------- */
  const data = JSON.parse($('#project').textContent);
  const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  const [yy, mm, dd] = data.updated.split('-');
  const texts = { name: data.name, summary: data.summary, date: `${Number(dd)} ${MONTHS[Number(mm) - 1]} ${yy}` };
  document.querySelectorAll('[data-t]').forEach((el) => {
    const text = texts[el.dataset.t];
    if (!el.classList.contains('title')) { el.textContent = text; return; }
    const line = document.createElement('span'); line.className = 'line'; line.textContent = text;
    el.appendChild(line);
  });

  /* ---------- the way to the repository: a button under the words ---------- */
  const title = $('.title');
  const copy = $('.copy');
  const line = title.firstElementChild;
  if (data.repository) {
    const gh = Object.assign(document.createElement('a'), { className: 'gh', href: data.repository, target: '_blank', rel: 'noopener noreferrer' });
    gh.innerHTML = `${logo(ICONS.tech.github)}<span>Repositório no GitHub</span>`;
    copy.appendChild(gh);
  }

  /* ---------- how this report was made: under the button, with the same words in every project ---------- */
  // The skill works the same way in all of them: three things go into it and three come out.
  const MADE = {
    in: [['O pedido', 'a definição do problema'], ['O que existe', 'códigos e documentos'], ['As respostas', 'o que só o dono sabe']],
    does: 'Lê, pesquisa, questiona e atua',
    out: [['Brief e arquitetura', 'decisões e componentes do MVP'], ['Custos e FinOps', 'quanto custa a solução'], ['Setup agêntico', 'configuração mono ou multi-repo']],
  };
  // the three lines that meet: «h» for side by side, «v» for top to bottom (a phone); «out» turns them so they part instead
  const FAN = {
    h: [['M0 16.667C55 16.667 45 50 100 50', 'M0 50H100', 'M0 83.333C55 83.333 45 50 100 50'], ['M0 50C55 50 45 16.667 100 16.667', 'M0 50H100', 'M0 50C55 50 45 83.333 100 83.333']],
    v: [['M16.667 0C16.667 55 50 45 50 100', 'M50 0V100', 'M83.333 0C83.333 55 50 45 50 100'], ['M50 0C50 55 16.667 45 16.667 100', 'M50 0V100', 'M50 0C50 55 83.333 45 83.333 100']],
  };
  const fan = (cls, out) => `<svg class="hm-w ${cls}" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${['h', 'v'].map((way) => `<g class="fan-${way}">${FAN[way][out].map((d) => `<path d="${d}"/>`).join('')}</g>`).join('')}</svg>`;
  const side = (cls, name, items) => `<div class="hm-col ${cls}"><p class="hm-k">${name}</p><ul>${items.map(([n, t]) => `<li><b>${n}</b><span>${t}</span></li>`).join('')}</ul></div>`;
  copy.insertAdjacentHTML('beforeend', `<aside class="hmade" aria-label="Como este relatório foi feito">
      <h2 class="hm-h"><span>Como este relatório foi feito</span></h2>
      <div class="hm-in">
        ${side('hm-a', 'Entra', MADE.in)}${fan('hm-w1', 0)}
        <div class="hm-core"><span class="hm-m pl-mark" aria-hidden="true"></span><code>/panlabs-init-project</code><p>${MADE.does}</p></div>
        ${fan('hm-w2', 1)}${side('hm-z', 'Sai', MADE.out)}
      </div>
    </aside>`);

  /* ---------- the title never overflows: it shrinks to the room it has ---------- */
  const fit = () => {
    title.style.setProperty('--fit', 1);
    const room = copy.clientWidth, need = line.offsetWidth * 1.03;                  // the line itself, plus a little air
    title.style.setProperty('--fit', (need > room ? clamp(room / need, .3, 1) : 1).toFixed(4));
  };

  /* ---------- the video: kept inside this file, handed to the player as a blob ---------- */
  // A browser that cannot play it shows the still image the build put in the poster.
  const video = $('.bg video');
  const store = $('#video');
  const still = query.has('t') ? Number(query.get('t')) : (calm ? 3.4 : null);
  const dips = html.dataset.loop === 'dip';             // a clip that was not made to loop fades where it starts over
  let gate = 0, gateNow = 0, playing = false;
  let ready;
  const videoReady = new Promise((done) => { ready = done; });
  const fallBack = () => { gate = 1; ready(); };         // no video: the poster stays
  video.muted = true; video.loop = true; video.playsInline = true;
  video.addEventListener('error', fallBack);
  video.addEventListener('loadeddata', () => {
    playing = true;
    if (still !== null) video.currentTime = clamp(still, 0, Math.max(0, video.duration - .1));
    gate = 1; ready();
  });
  if (video.canPlayType('video/mp4; codecs="av01.0.08M.08"') === '') fallBack();
  else {
    try {
      const bin = atob(store.textContent.trim());
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      video.src = URL.createObjectURL(new Blob([bytes], { type: 'video/mp4' }));
      if (still === null) video.play().catch(() => {});
    } catch (_) { fallBack(); }
  }
  store.textContent = '';

  /* ---------- pointer and scroll ---------- */
  let tx = .5, ty = .5, cx = .5, cy = .5;
  const fixed = query.has('mx');
  if (fixed) { tx = cx = Number(query.get('mx')); ty = cy = Number(query.get('my') || .5); }
  addEventListener('pointermove', (e) => {
    if (fixed) return;
    const r = scene.getBoundingClientRect();
    tx = clamp((e.clientX - r.left) / r.width, 0, 1); ty = clamp((e.clientY - r.top) / r.height, 0, 1);
  }, { passive: true });

  let seen = true;
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; }).observe(scene);

  const frame = () => {
    requestAnimationFrame(frame);
    if (!cover) html.classList.toggle('scrolled', scrollY > 12);   // the top bar gets more see-through once the page moves
    if (!seen || document.hidden) return;
    cx += (tx - cx) * (fixed ? 1 : .06); cy += (ty - cy) * (fixed ? 1 : .06);
    const sp = cover ? 0 : clamp(scrollY / scene.offsetHeight, 0, 1);
    const st = scene.style;
    st.setProperty('--px', ((cx - .5) * 2).toFixed(4)); st.setProperty('--py', ((cy - .5) * 2).toFixed(4));
    st.setProperty('--sp', sp.toFixed(4));

    gateNow += (gate - gateNow) * (frozen ? 1 : .05);
    let dip = 1;
    if (dips && playing && video.duration && still === null) {
      dip = clamp(Math.min(video.currentTime, video.duration - video.currentTime) / .7, 0, 1);
    }
    st.setProperty('--vf', (gateNow * dip).toFixed(3));
  };

  /* ---------- the presentation frame ---------- */
  if (cover) {
    const stage = document.getElementById('stage');
    const size = () => stage.style.setProperty('--k', Math.min(innerWidth / 1600, innerHeight / 900).toFixed(5));
    size(); addEventListener('resize', size);
    addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.key.toLowerCase() !== 'f') return;
      if (document.fullscreenElement) document.exitFullscreen(); else html.requestFullscreen().catch(() => {});
    });
  }

  /* ---------- the opening: a terminal where the project is asked for and made; then the page is entered through it ---------- */
  // The words are the same in every project, except the request, the agent, its model and the project's name. The owner calls
  // the skill himself: the line he types starts with its command. It plays by the clock, once, when the page opens at its top; a key, a click or the wheel ends it at once. In the address, «intro=0» leaves it
  // out and «boot=0.5» holds it still at that point of the talk, for a picture.
  const SKILL = 'panlabs-init-project';
  const COMMAND = { 'claude-code': 'claude', devin: 'devin', 'github-copilot': 'copilot' };      // what opens each agent
  const CHECK = '<svg viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5"/></svg>';
  const boot = $('#boot');
  const held = query.has('boot') ? clamp(Number(query.get('boot')) || 0, 0, 1) : null;
  const first = (Number(query.get('s') || (location.hash || '').slice(1)) || 1) === 1;           // the presentation opens on its cover
  const plays = held !== null || (!frozen && !calm && query.get('intro') !== '0' && (cover ? first : scrollY < 8 && !location.hash));
  let over = !plays;

  const talk = () => {
    const ai = data.overview.ai, known = ICONS.agents[ai.agent];
    const who = known ? known.name : (ai.agentName || ai.agent);
    const sign = known ? `<span class="term-i"${ai.agent === 'claude-code' ? ` style="color:${known.ink}"` : ''}>${logo(known)}</span>` : '';
    // Every piece has its moment, from 0 to 1: --t is when it comes, --u when the next one does. The stylesheet moves --at
    // from 0 to 1 in --len. The waits are in milliseconds.
    const times = [];
    let at = 0;
    const put = (h, wait, cls = '') => { at += wait; times.push(at); return `<span class="tp${cls}" data-i="${times.length - 1}">${h}</span>`; };
    const keys = (i, before) => 13 + ((i * 7919) % 17) + (/[.,:;!?]/.test(before) ? 120 : 0);      // nobody types evenly; the same text always gets the same rhythm
    const type = (text, each, start) => [...text].map((c, i, all) => put(esc(c), i ? each(i, all[i - 1]) : start)).join('');
    const stream = (text, each, start) => text.split(' ').map((w, i) => put(esc(w), i ? each : start)).join(' ');
    const row = (cls, mark, h) => `<p class="tl ${cls}"><i>${mark}</i><span>${h}</span></p>`;
    const cmd = COMMAND[ai.agent];
    const rows = (cmd ? row('tl-you', put('$', 0), type(cmd, () => 70, 70)) + row('tl-ok', put(CHECK, 320), put(`Sessão aberta com ${esc(ai.model)}`, 0)) : '')
      + row('tl-you tl-gap', put('&gt;', 420), `<b class="tl-cmd">${type(`/${SKILL}`, keys, 260)}</b>${type(` ${data.request}`, keys, 90)}`)
      + row('tl-ai tl-gap', put('<b></b>', 520), put(`<b>Skill</b> · ${SKILL}`, 0))
      + row('tl-dim', '', put('Gerando artefatos do projeto', 420) + put('<span class="spin"><i>|/-\\</i></span>', 0, ' tp-spin'))
      + row('tl-ok tl-done', put(CHECK, 2400), stream(`Informações sobre o projeto ${data.name} geradas com sucesso`, 42, 0));
    const end = at + 1300;                                                    // the last line stays a while before the way in
    const timed = rows.replace(/data-i="(\d+)"/g, (_, i) => `style="--t:${(times[i] / end).toFixed(4)};--u:${((times[Number(i) + 1] ?? end) / end).toFixed(4)}"`);
    return `<div class="boot-win term" aria-hidden="true">
        <p class="term-bar"><span class="term-tab">${sign}${esc(who)}</span></p>
        <div class="term-body" style="--len:${end}ms">${timed}</div>
      </div>
      <button class="boot-skip" type="button">Pular<kbd>Esc</kbd></button>`;
  };

  const curtain = () => { fit(); requestAnimationFrame(() => requestAnimationFrame(() => html.classList.add('is-in'))); };
  let timer = 0;
  const enter = () => {                                                       // the opening is over: the hero comes
    if (over) return;
    over = true; clearTimeout(timer);
    html.classList.remove('booting'); boot.classList.add('gone');
    setTimeout(() => boot.remove(), 700);
    curtain();
  };
  const open = () => {
    boot.innerHTML = talk(); boot.hidden = false;
    const body = $('.term-body', boot);
    if (held !== null) { boot.classList.add('held'); body.style.setProperty('--at', held); return; }
    html.classList.add('booting', 'booted');
    boot.addEventListener('click', enter);
    addEventListener('wheel', enter, { passive: true, once: true });
    addEventListener('touchmove', enter, { passive: true, once: true });
    addEventListener('keydown', (e) => {                                       // before the deck hears it: the first key only ends the opening
      if (over || e.ctrlKey || e.metaKey || e.altKey || e.key.toLowerCase() === 'f' || e.key === 'Tab' || e.key === 'Shift') return;
      e.preventDefault(); e.stopImmediatePropagation(); enter();
    }, true);
    body.addEventListener('animationend', (e) => {
      if (e.target !== body || over) return;
      boot.classList.add('zoom');                                              // the window grows past the screen: one goes in through it
      timer = setTimeout(enter, 760);
    });
    requestAnimationFrame(() => requestAnimationFrame(() => boot.classList.add('run')));
  };

  /* ---------- curtain up ---------- */
  addEventListener('resize', fit);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  Promise.race([Promise.all([document.fonts.ready, videoReady]), wait(2200)]).then(() => {
    if (frozen || calm) html.classList.add('still');
    if (plays) open(); else curtain();
  });
  requestAnimationFrame(frame);
})();
