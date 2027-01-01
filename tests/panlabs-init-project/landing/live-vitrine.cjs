// The checks of the three groups («Contexto e tecnologia»), used by live.cjs: names stacked on the left, the chosen one fills the block on the right.
// The numbers are the reference's: columns .45 to 1, 8px between blocks, .3s to open, a height that never changes. Under the name
// of a closed group a faint line says what a click does. On the site the choice walks by itself, group after group: a thin line
// at the foot of the open one is its clock, it waits while the pointer is over the groups, and a click starts it again.
module.exports = ({ session, site, deck, walk, wait, PHONE }) => {
  // only the chosen block on the left is filled; its content is an outline on the page's black
  const fills = (t) => t.js(() => {
    const seen = (e) => { for (let p = e; p; p = p.parentElement) { const c = getComputedStyle(p).backgroundColor; if (!/, 0\)$/.test(c)) return c; } return ''; };
    const wide = !!document.querySelector('.vit-list').getClientRects().length, box = wide ? document.querySelector('.vit-stage') : document.querySelector('.vp.is-on'), off = document.querySelector('.vt:not(.is-on)'), b = getComputedStyle(box), o = getComputedStyle(off);
    return { left: getComputedStyle(document.querySelector('.vt.is-on')).backgroundColor, right: seen(box), page: 'rgb(7, 8, 10)', inside: [...new Set([...box.querySelectorAll('.vp.is-on, .vp.is-on .vp-pad, .vp.is-on .vp-pad > *')].map((e) => getComputedStyle(e).backgroundColor))].join(' '), line: `${b.borderTopWidth} ${b.borderTopColor}`, same: b.borderTopColor === o.borderTopColor && b.borderTopLeftRadius === o.borderTopLeftRadius };
  });
  const outlined = async (t, what) => { const f = await fills(t); t.ok(`${what}: the right block is an outline on black, only the chosen one is grey`, f.left === 'rgb(20, 21, 24)' && f.right === f.page && f.same && /^1px/.test(f.line) && !/rgb\(/.test(f.inside), f); };
  // the range: equal columns, plans on one line, nothing written over the peaks but the legend in the corner, clear of the lines
  const range = (t) => t.js(() => {
    const svg = document.querySelector('.vp.is-on .ridge'), r = svg.getBoundingClientRect(), v = svg.viewBox.baseVal, peaks = [...document.querySelectorAll('.vp.is-on .peak')], n = peaks.length, legend = document.querySelector('.vp.is-on .climb-h').getBoundingClientRect(), box = document.querySelector('.vit-stage').getBoundingClientRect();
    const pts = svg.querySelector('.ridge-l path').getAttribute('d').split('V')[0].slice(1).split('L').map((p) => p.split(' ').map(Number)).map(([x, y]) => [r.left + x / v.width * r.width, r.top + y / v.height * r.height]);
    const over = [...document.querySelectorAll('.vp.is-on .climb *')].filter((e) => [...e.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim()) && e.getBoundingClientRect().top < r.bottom).map((e) => e.textContent);
    return { over, legend: Math.round(Math.min(...pts.filter(([x]) => x > legend.left - 10 && x < legend.right + 10).map((p) => p[1])) - legend.bottom), top: Math.round(Math.min(...pts.map((p) => p[1])) - box.top),
      peaks: peaks.map((p, i) => ({ width: +p.getBoundingClientRect().width.toFixed(1), height: Math.round(r.bottom - Math.min(...pts.filter(([x]) => x >= r.left + i * r.width / n && x <= r.left + (i + 1) * r.width / n).map((q) => q[1]))), plan: +p.querySelector('.plan').getBoundingClientRect().top.toFixed(1) })) };
  });
  const ranged = async (t, what) => {
    const g = await range(t), p = g.peaks, lv = await t.js(() => JSON.parse(document.getElementById('project').textContent).overview.challenges.map((c) => c.level));
    t.ok(`${what}: equal columns, plans on one line`, ['width', 'plan'].every((k) => Math.max(...p.map((x) => x[k])) - Math.min(...p.map((x) => x[k])) < .5), p.map((x) => x.width));
    t.ok(`${what}: nothing is written over the peaks, only the legend in the corner, clear of the lines`, g.over.join() === 'Quanto mais alto, mais difícil' && g.legend >= 10 && g.top >= 20, [g.over, g.legend, g.top]);
    t.ok(`${what}: the harder, the taller`, p.every((a, i) => p.every((b, j) => lv[i] <= lv[j] || a.height > b.height + 20)), p.map((x, i) => `${lv[i]}:${x.height}px`));
  };
  const state = (t) => t.js(() => ({
    left: [...document.querySelectorAll('.vt')].map((v) => (v.classList.contains('is-on') && v.getAttribute('aria-selected') === 'true' ? 1 : 0)).join(''),
    right: [...document.querySelectorAll('.vp')].map((p) => { const s = getComputedStyle(p); return s.display !== 'none' && s.visibility === 'visible' && Number(s.opacity) > .99 ? 1 : 0; }).join(''),
  }));
  const thumb = async (t, n) => { await t.js((i) => { const r = document.querySelectorAll('.vt')[i].getBoundingClientRect(); scrollBy({ top: r.top - 500, behavior: 'instant' }); return 1; }, n); await wait(60); };
  const is = (s, i) => { const want = [0, 1, 2].map((k) => (k === i ? 1 : 0)).join(''); return s.left === want && s.right === want; };
  // click and read every frame until everything is still
  const record = (t, i) => t.b.evaluate(`async () => { const el = document.querySelector('.vit'), st = document.querySelector('.vit-stage'), v = [...document.querySelectorAll('.vt')], out = []; const t0 = performance.now(); v[${i}].click(); while (performance.now() - t0 < 800) { await new Promise(requestAnimationFrame); const r = el.getBoundingClientRect(); out.push([Math.round(performance.now() - t0), r.height, v[2].getBoundingClientRect().bottom - st.getBoundingClientRect().bottom, v[${i}].getBoundingClientRect().height, v[${i}].querySelector('.mark').getBoundingClientRect().width]); } return JSON.stringify(out); }`).then(JSON.parse);

  return [
    site(async (t) => {
      const g = await t.js(() => { const r = (s, i = 0) => document.querySelectorAll(s)[i].getBoundingClientRect(); const a = r('.vt'), b = r('.vt', 1), s = r('.vit-stage'); return { ratio: +(a.width / s.width).toFixed(3), across: +(s.left - a.right).toFixed(1), down: +(b.top - a.bottom).toFixed(1), closed: Math.round(b.height), open: Math.round(a.height), whole: Math.round(s.height), corner: getComputedStyle(document.querySelector('.vt')).borderRadius }; });
      t.ok('same proportions as the reference', Math.abs(g.ratio - .45) < .005 && g.across === 8 && g.down === 8, g);
      t.ok('starts on the first group', is(await state(t), 0), await state(t));
      const hints = () => t.js(() => [...document.querySelectorAll('.vt')].map((v) => { const m = v.querySelector('.vt-m'), s = getComputedStyle(m), r = m.getBoundingClientRect(), n = v.querySelector('.vt-t').getBoundingClientRect(); return { on: v.classList.contains('is-on'), seen: s.visibility === 'visible' && r.height > 8, text: m.textContent, under: r.top >= n.bottom - 1 && r.left === n.left, size: parseFloat(s.fontSize), faint: Number((s.color.match(/[\d.]+\)$/) || ['1'])[0].replace(')', '')), told: m.getAttribute('aria-hidden') }; }));
      let hs = await hints();
      t.ok('under the name of each closed group, small and faint: «Clique para ver mais»; the open one does not say it', hs.every((x) => x.text === 'Clique para ver mais' && x.told === 'true' && x.seen === !x.on && (x.on || (x.under && x.size <= 13.5 && x.faint < .5))), hs);
      await t.clean('dores'); await t.shot('0'); await outlined(t, 'dores');
      t.ok('pains: in every row the name, the line that leaves and, under it, the line that comes in', await t.js(() => { const p = [...document.querySelectorAll('.vp.is-on .pain')], r = (e) => e.getBoundingClientRect(); return p.length === 4 && p.every((e) => { const n = r(e.querySelector('h4')), a = e.querySelector('.pain-a'), b = e.querySelector('.pain-b'); return n.right <= r(a).left && r(a).bottom <= r(b).top && a.querySelector('i').textContent === '−' && b.querySelector('i').textContent === '+' && b.querySelector('span').textContent.length > 10 && getComputedStyle(a).backgroundColor !== getComputedStyle(b).backgroundColor; }); }));
      t.ok('pains: a screen reader hears which line is today and which is the project', await t.js(() => [...document.querySelectorAll('.vp.is-on .pain-l p')].map((e) => e.querySelector('b').textContent).slice(0, 2).join() === 'Hoje,Com o projeto' && document.querySelector('.pains-h').textContent === '−Hoje+Com o projeto'));
      { const r = await t.at('.pain', 1); await t.move(r.x + 200, r.y + 30); await wait(60); await wait(700); t.ok('pointing at a pain lights its row, and the others step back', JSON.stringify(await t.js(() => [...document.querySelectorAll('.vp.is-on .pain')].map((e) => Number(getComputedStyle(e).opacity) > .9))) === '[false,true,false,false]'); await t.move(5, 5); await t.settle(); }
      await t.click('.vt', 1); await wait(70); await t.shot('t70'); await wait(60); await t.shot('t170'); await t.settle();
      t.ok('a click changes both sides', is(await state(t), 1), await state(t)); await t.clean('stack'); await t.shot('1'); await outlined(t, 'stack');
      hs = await hints();
      t.ok('the hint gives its place to the words of the group that opened, and comes back under the one that closed', hs.map((x) => x.seen).join() === 'true,false,true' && await t.js(() => { const h = document.querySelector('.vt.is-on .vt-h'); return getComputedStyle(h).visibility === 'visible' && h.getBoundingClientRect().height > 20; }), hs.map((x) => x.seen));
      t.ok('held by the address, the choice does not walk: no clock is shown', await t.js(() => !document.querySelector('.vit').classList.contains('is-auto') && [...document.querySelectorAll('.vt-bar')].every((e) => !e.getClientRects().length)));
      const y0 = await t.js(() => scrollY), f = await record(t, 2);
      const spread = (k) => +(Math.max(...f.map((x) => x[k])) - Math.min(...f.map((x) => x[k]))).toFixed(2);
      t.ok('the whole never changes height, and both columns end together, at every frame', spread(1) < 1 && Math.max(...f.map((x) => Math.abs(x[2]))) < 1, `${f.length} frames, ${spread(1)}px and ${spread(2)}px`);
      t.ok('it grows from where it was, with no jump, and the page stays', f[0][3] <= g.closed + 12 && await t.js(() => scrollY) === y0, `first frame ${Math.round(f[0][3])}px`);
      // the durations come from the animations themselves, so a busy machine does not change them
      const d = await t.js(() => { const v = document.querySelectorAll('.vt'); v[1].click(); const at = (el, prop) => { const a = el.getAnimations().find((x) => x.transitionProperty === prop); return a ? a.effect.getComputedTiming().delay + a.effect.getComputedTiming().duration : null; }; const p = document.querySelectorAll('.vp'); return { block: at(v[1], 'flex-grow'), icon: at(v[1].querySelector('.mark'), 'transform'), out: at(p[2], 'opacity'), in: at(p[1], 'opacity') }; });
      t.ok('the reference\'s times: block .3s, icon .6s, old content out in .1s, new one in after it in .3s', JSON.stringify(d) === '{"block":300,"icon":600,"out":100,"in":400}', d);
      await t.settle();
      await t.js(() => { const v = document.querySelectorAll('.vt'); v[0].click(); setTimeout(() => v[1].click(), 30); setTimeout(() => v[0].click(), 60); return 1; }); await wait(100); await t.settle();
      t.ok('three quick clicks end on the last one', is(await state(t), 0), await state(t));
    }),
    site(async (t) => {
      await t.click('.vt', 2); await t.settle();
      t.ok('third group', is(await state(t), 2)); await t.clean('desafios'); await t.shot('2'); await outlined(t, 'desafios'); await ranged(t, 'desafios');
      { const r = await t.at('.peak', 1); await t.move(r.x + r.w / 2, r.y + r.h - 60); await wait(450);
        t.ok('pointing at a challenge lights its own stretch of the range and dims the others', JSON.stringify(await t.js(() => [[...document.querySelectorAll('.ridge-s path')].map((e) => +getComputedStyle(e).opacity), [...document.querySelectorAll('.peak')].map((e) => +getComputedStyle(e).opacity)])) === '[[0,1,0,0],[0.42,1,0.42,0.42]]'); await t.shot('2-hover'); await t.move(5, 5); await t.settle(); }
      await t.fast(); await t.click('.vt', 0); await t.settle(); await t.js(() => { document.querySelector('.vt.is-on').focus(); return 1; });
      const seen = [];
      for (const [k, i] of [['ArrowDown', 1], ['ArrowDown', 2], ['ArrowDown', 0], ['ArrowUp', 2], ['Home', 0], ['End', 2]]) { const y = await t.js(() => scrollY); await t.key(k); await t.settle(); const s = await state(t); seen.push(is(s, i) && await t.js((n) => document.activeElement === document.querySelectorAll('.vt')[n] && document.activeElement.tabIndex === 0, i) && await t.js(() => scrollY) === y); }
      t.ok('↓ ↓ ↓ ↑ Home End: both sides follow, focus too, the page stays', seen.every(Boolean), seen);
    }, undefined, '-keys'),
    site(async (t) => { await t.clean('first'); await t.click('.vt', 1); await t.settle(); t.ok('narrow window: two columns, both sides change', is(await state(t), 1) && await t.js(() => document.querySelector('.vit-stage').getBoundingClientRect().left > document.querySelector('.vt').getBoundingClientRect().right)); await t.clean('stack'); await t.shot('1'); await t.click('.vt', 2); await t.settle(); await t.clean('desafios'); await ranged(t, 'narrow window'); await t.shot('2'); }, { width: 1080, height: 800 }, '-1080'),
    site(async (t) => {
      await t.clean('first'); await outlined(t, 'phone');
      await thumb(t, 1); await t.click('.vt', 1); await t.settle();
      t.ok('the content opens right under the block that was touched', await t.js(() => Math.abs(document.querySelectorAll('.vp')[1].getBoundingClientRect().top - document.querySelectorAll('.vt')[1].getBoundingClientRect().bottom - 8) < 1) && is(await state(t), 1)); await t.clean('stack');
      await thumb(t, 2);
      const before = await t.at('.vt', 2); await t.click('.vt', 2); await t.settle(); const after = await t.at('.vt', 2);
      t.ok('closing the tall one above does not carry the touched block away', Math.abs(after.y - before.y) < 2, `${Math.round(before.y)} → ${Math.round(after.y)}`); await t.clean('desafios'); await t.shot('2');
    }, PHONE, '-phone'),
    deck((t) => walk(t, 3, () => document.querySelector('.slide.on .vit').dataset.open, async (k) => { await outlined(t, `slide ${k + 1}`); if (k === 2) await ranged(t, 'slide 3'); if (k === 0) t.ok('on a slide the arrows open the groups: no hint, no clock, and nothing walks alone', await t.js(() => { const v = document.querySelector('.slide.on .vit'); return !v.classList.contains('is-auto') && [...v.querySelectorAll('.vt-m, .vt-bar')].every((e) => !e.getClientRects().length); })); })),
    // the choice walks by itself: this visit looks at the clock. Everything runs five times faster, so a turn of nine seconds takes two
    () => session('vitrine-auto', 'project-landing-page.html', { width: 1440, height: 900 }, '?intro=0', async (t) => {
      const clock = () => t.js(() => { const v = document.querySelector('.vit'), bar = v.querySelector('.vt.is-on .vt-bar'), i = bar.querySelector('i'), a = i.getAnimations()[0], r = bar.getBoundingClientRect(), box = v.querySelector('.vt.is-on').getBoundingClientRect(), lead = v.querySelector('.vt.is-on .vt-h').getBoundingClientRect();
        return { open: Number(v.dataset.open), auto: v.classList.contains('is-auto'), away: v.classList.contains('is-away'), seen: r.height > 0 && r.width > 100, inBox: r.left > box.left && r.right < box.right && r.bottom < box.bottom, clear: r.top >= lead.bottom, name: a ? a.animationName : null, state: a ? a.playState : null, at: a ? Math.round(a.currentTime) : null, len: a ? a.effect.getComputedTiming().duration : null, bars: [...v.querySelectorAll('.vt-bar')].filter((e) => e.getClientRects().length).length }; });
      const until = async (test, ms) => { for (let n = 0; n < ms / 50; n++) { const c = await clock(); if (test(c)) return c; await wait(50); } return clock(); };
      let c = await clock();
      t.ok('far from the screen, the clock waits', c.auto && c.away && c.open === 0 && (c.state === 'paused' || c.at === 0), c);
      await t.move(700, 20); await t.toLayer(); await wait(60); await t.settle(); await t.fast();
      c = await until((x) => x.state === 'running', 1500);
      t.ok('on screen, the open group shows its clock: one thin line at its foot, under its words, that fills in nine seconds', c.seen && c.inBox && c.clear && c.bars === 1 && c.name === 'vt-turn' && c.state === 'running' && c.len === 9000 && !c.away, c);
      await t.shot('clock');
      const seen = [];
      for (const want of [1, 2, 0]) { const x = await until((y) => y.open === want, 4000); seen.push(x.open); }
      t.ok('when its time ends the next group opens by itself, and after the last one the first comes back', seen.join() === '1,2,0', seen);
      await wait(200);                                                // the clock is an animation too: waiting for all of them to end would wait for the next turn
      t.ok('both sides follow, and the clock goes with the open group', is(await state(t), 0) && (await clock()).bars === 1, await state(t));
      // the pointer over the groups: the clock waits
      { const r = await t.at('.vit-stage'); await t.move(r.x + r.w / 2, r.y + r.h / 2); }
      await wait(200); const held = await clock(); await wait(2600); const later = await clock();
      t.ok('while the pointer is over the groups the clock waits, and nothing changes under who is reading', held.state === 'paused' && later.state === 'paused' && later.at === held.at && later.open === held.open, [held, later]);
      await t.move(700, 20);
      c = await until((x) => x.state === 'running', 1000);
      t.ok('the pointer leaves and the clock goes on from where it was', c.state === 'running' && c.at >= held.at, c);
      // a click: the clicked group gets its whole time again
      await wait(700); const before = await clock();
      await t.click('.vt', 2); await wait(120); c = await clock();
      t.ok('a click on another group opens it and starts its time from zero', c.open === 2 && c.at < 1500 && before.at > 2500, [before.at, c.at]);
      await t.move(700, 20); await wait(900); const mid = await clock();
      await t.click('.vt', 2); await wait(80); const again = await clock();
      t.ok('a click on the open group starts its time again too', again.open === 2 && mid.at > 3000 && again.at < 1500, [mid.at, again.at]);
      await t.move(700, 20);
      const x = await until((y) => y.open === 0, 4000);
      t.ok('and from there the choice walks on', x.open === 0, x.open);
      // the keyboard in the groups: the clock waits as it does for the pointer
      await t.js(() => { document.querySelector('.vt.is-on').focus(); return 1; }); await t.key('ArrowDown'); await wait(200);
      const k1 = await clock(); await wait(2600); const k2 = await clock();
      t.ok('with the keyboard in the groups the clock waits', k1.open === 1 && k1.state === 'paused' && k2.open === 1, [k1, k2]);
    }),
    // a narrow window and a phone: one column, where a block that opened alone would push the page under the reader
    () => session('vitrine-auto-phone', 'project-landing-page.html', PHONE, '?intro=0', async (t) => {
      await t.toLayer(); await wait(60); await t.settle(); await t.fast(); await wait(2600);
      t.ok('phone: nothing walks alone and no clock is shown; the hint asks for a touch or a click', await t.js(() => { const v = document.querySelector('.vit'); return Number(v.dataset.open) === 0 && [...v.querySelectorAll('.vt-bar')].every((e) => !e.getClientRects().length) && [...v.querySelectorAll('.vt:not(.is-on) .vt-m')].every((m) => /^(Toque|Clique) para ver mais$/.test(m.textContent) && m.getBoundingClientRect().height > 8); }));
    }),
    // the first drawing waits for the eye, so this visit starts from the top of the page
    () => session('vitrine-first', 'project-landing-page.html', { width: 1440, height: 900 }, '?intro=0', async (t) => {
      t.ok('far from the screen, the lines wait', await t.js(() => document.querySelector('.vit').classList.contains('is-waiting')));
      await t.toLayer();
      const came = await t.b.evaluate(`async () => { const el = document.querySelector('.vit'), t0 = performance.now(); while (el.classList.contains('is-waiting') && performance.now() - t0 < 3000) await new Promise(requestAnimationFrame); return Math.round(performance.now() - t0); }`);
      t.ok('on screen, in each pain the line that comes in arrives after the one that leaves, row after row', came < 3000 && await t.js(() => !document.querySelector('.vit').classList.contains('is-waiting') && document.querySelectorAll('.vp.is-on .pain-b').length === [...document.querySelectorAll('.vp.is-on .pain-b')].filter((e) => e.getAnimations().some((a) => a.animationName === 'pain-in')).length), `${came}ms after the scroll`); await wait(260); await t.shot('draw'); await t.settle();
      await t.click('.vt', 2); await wait(260); await t.shot('rise'); await t.settle();
    }),
  ];
};
