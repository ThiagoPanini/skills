// Puts the sections on the page. Each section is a view in the list window.PL_VIEWS, with: SEC (its number, id, key and name),
// has(data), site(data), slides(data), mount(root, opts) and step(slide, k). A section whose data is missing is left out.
(() => {
  'use strict';
  const html = document.documentElement;
  const cover = html.dataset.mode === 'cover';
  const query = new URLSearchParams(location.search);
  const frozen = query.has('still') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const data = JSON.parse(document.getElementById('project').textContent);
  const VIEWS = (window.PL_VIEWS || []).filter((V) => V.has(data));
  const { two, clamp } = window.PL;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // In the top bar the name of a section is a link to it. A name whose section this project does not have leaves the bar.
  $$('.secs [data-sec]').forEach((name) => {
    const V = VIEWS.find((v) => v.SEC.id === name.dataset.sec);
    if (!V) { name.remove(); return; }
    const a = Object.assign(document.createElement('a'), { href: `#${V.SEC.id}`, innerHTML: name.innerHTML });
    a.dataset.sec = V.SEC.id; name.replaceWith(a);
  });
  const links = $$('.secs a[data-sec]');

  let render;
  if (!cover) {
    /* ---------- the site: the sections go under the hero, one after the other ---------- */
    const main = $('#sections');
    render = () => {
      main.innerHTML = VIEWS.map((V) => `<section class="sec sec-${V.SEC.key}" id="${V.SEC.id}" aria-label="${V.SEC.name}">${V.site(data)}</section>`).join('');
      VIEWS.forEach((V) => V.mount(document.getElementById(V.SEC.id), { frozen }));
    };
    render();
    const mark = () => {
      html.classList.toggle('over', main.getBoundingClientRect().top <= 0);      // the top bar has only sections behind it
      const y = innerHeight * .42;
      links.forEach((a) => { const r = document.getElementById(a.dataset.sec).getBoundingClientRect(); a.classList.toggle('on', r.top <= y && r.bottom > y); });
    };
    addEventListener('scroll', mark, { passive: true }); addEventListener('resize', mark); mark();
    links.forEach((a) => a.addEventListener('click', (e) => {
      e.preventDefault(); document.getElementById(a.dataset.sec).scrollIntoView({ behavior: frozen ? 'auto' : 'smooth', block: 'start' });
    }));
  } else {
    /* ---------- the presentation: the cover, then the slides of each section ---------- */
    const scene = $('#scene');
    const box = $('#slides');
    const steps = $('#deck-steps');
    const video = $('video', scene);
    let slides = [];
    let made = [];
    let cur = -1;
    let at = 0;                                           // the step inside the slide, for slides that open things one by one
    const count = (i) => (i > 0 && made[i - 1].steps) || 1;
    const go = (to, k) => {
      const i = clamp(to, 0, slides.length - 1);
      at = clamp(k === undefined ? 0 : k, 0, count(i) - 1);
      if (i !== cur) {
        cur = i;
        slides.forEach((s, n) => { if (n === 0) s.classList.toggle('off', i !== 0); else s.classList.toggle('on', n === i); });
        $('#deck-now').textContent = two(i + 1);
        [...steps.children].forEach((el, n) => el.classList.toggle('on', n === i));
        links.forEach((a) => a.classList.toggle('on', i > 0 && slides[i].dataset.sec === a.dataset.sec));
        if (!query.has('t')) { if (i === 0) video.play().catch(() => {}); else video.pause(); }
        history.replaceState(null, '', (i ? `#${i + 1}` : location.pathname) + (i ? '' : location.search));
      }
      if (i > 0 && made[i - 1].steps) made[i - 1].V.step(slides[i], at);
    };
    const next = () => { if (at < count(cur) - 1) go(cur, at + 1); else if (cur < slides.length - 1) go(cur + 1, 0); };
    const prev = () => (at > 0 ? go(cur, at - 1) : (cur > 0 ? go(cur - 1, count(cur - 1) - 1) : null));
    render = () => {
      made = VIEWS.flatMap((V) => { const own = V.slides(data); return own.map((s, i) => ({ ...s, V, label: `${V.SEC.name}, ${i + 1} de ${own.length}` })); });
      box.innerHTML = VIEWS.map((V) => `<div class="deck-sec" data-view="${V.SEC.key}">${made.filter((s) => s.V === V)       // each section mounts only its own slides
        .map((s) => `<section class="slide ${s.cls || ''}" data-sec="${V.SEC.id}" aria-label="${s.label}">${s.html}</section>`).join('')}</div>`).join('');
      slides = [scene, ...$$('.slide', box)];
      steps.innerHTML = slides.map(() => '<i></i>').join('');
      $('#deck-all').textContent = ` / ${two(slides.length)}`;
      VIEWS.forEach((V) => V.mount($(`.deck-sec[data-view="${V.SEC.key}"]`, box), { frozen, deck: true, onOpen: (k) => { at = k; } }));
      const was = Math.max(cur, 0); cur = -1; go(was, at);
    };
    addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (['ArrowRight', 'PageDown', ' ', 'Enter'].includes(e.key)) { if (e.target.closest && e.target.closest('button, a') && (e.key === ' ' || e.key === 'Enter')) return; e.preventDefault(); next(); }
      else if (['ArrowLeft', 'PageUp', 'Backspace'].includes(e.key)) { e.preventDefault(); prev(); }
      else if (e.key === 'Home') go(0);
      else if (e.key === 'End') go(slides.length - 1);
    });
    links.forEach((a) => a.addEventListener('click', (e) => {
      e.preventDefault(); go(slides.findIndex((s, n) => n > 0 && s.dataset.sec === a.dataset.sec));
    }));
    steps.addEventListener('click', (e) => { const n = [...steps.children].indexOf(e.target); if (n >= 0) go(n); });
    cur = (Number(query.get('s') || (location.hash || '').slice(1)) || 1) - 1;
    at = Number(query.get('k') || 0);
    render();
  }
})();
