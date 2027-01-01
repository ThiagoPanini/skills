// What every ruler reads from the page, built once for each visit and handed to all of them as `rc`. This function runs IN THE
// PAGE: the check sends it as text, so it reads nothing outside its own body.
//
// Every rectangle is { l, t, r, b, w, h } in the pixels of the window on the site, and of the 1600 x 900 stage on a slide.
// A «run» is one piece of visible text (one text node): its line rectangles, the same lines cut down to the ink (a line box is
// taller than its letters) and the size the letters are painted at, with every zoom and scale already in it.
//
// The class names are the kit's: assets/landing/overview.js, assets/landing/architecture.js, assets/landing/cost.js and
// assets/landing/foot.js. A new kind of card goes into CARDS, so that a finding can call it by the name the data gave it.
module.exports = function pageKit(ctx) {
  const deck = ctx.mode === 'deck';
  const stage = deck ? document.getElementById('stage') : null;
  const frame = stage ? stage.getBoundingClientRect() : null;
  const k = stage ? frame.width / stage.offsetWidth || 1 : 1;
  const ox = frame ? frame.left : 0;
  const oy = frame ? frame.top : 0;
  const box = (r) => ({ l: (r.left - ox) / k, t: (r.top - oy) / k, r: (r.right - ox) / k, b: (r.bottom - oy) / k, w: r.width / k, h: r.height / k });
  const styles = new Map();
  const style = (el) => { let s = styles.get(el); if (!s) styles.set(el, s = getComputedStyle(el)); return s; };

  // The slide on screen: the cover is the scene, any other one is the section that is «on». The top bar is on all of them.
  const now = deck ? Number((document.getElementById('deck-now') || {}).textContent) || 1 : 0;
  const slide = deck ? (now === 1 ? document.getElementById('scene') : document.querySelector('.slides .slide.on')) : null;
  const roots = deck ? [slide, stage.querySelector('.top')].filter(Boolean) : [document.body];
  const SKIP = 'script, style, noscript, template, .bg, .deckbar';       // the video behind the hero is wider than the frame on purpose
  const els = roots.flatMap((r) => [r, ...r.querySelectorAll('*')]).filter((el) => !el.closest(SKIP));

  // Visible to the eye: not hidden, not faded out, not the text only a screen reader gets, not folded to nothing.
  const known = new Map();
  const visible = (el) => {
    let v = known.get(el);
    if (v !== undefined) return v;
    v = el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
    for (let a = el; v && a && a !== document.body; a = a.parentElement) {
      const s = style(a);
      if (s.clipPath.startsWith('inset(50%')) v = false;
      else if (!(a instanceof SVGElement) && s.display !== 'inline' && s.display !== 'contents'
        && (s.overflowX !== 'visible' || s.overflowY !== 'visible') && (a.clientWidth <= 1 || a.clientHeight <= 1)) v = false;
    }
    known.set(el, v);
    return v;
  };

  // How many pixels of the frame one CSS pixel of this element is painted at: its zoom and every scale over it.
  const zoomOf = (el) => {
    let z = el.currentCSSZoom || 1;
    for (let a = el; a && a !== stage && a !== document.body; a = a.parentElement) {
      const m = /^matrix\(([^)]+)\)/.exec(style(a).transform);
      if (m) { const [a1, b1, c1, d1] = m[1].split(',').map(Number); z *= Math.sqrt(Math.abs(a1 * d1 - b1 * c1)) || 1; }
    }
    return z;
  };

  const runs = [];
  const range = document.createRange();
  for (const el of els) {
    if (el instanceof SVGElement) continue;                              // the kit writes no text inside a drawing
    for (const node of el.childNodes) {
      if (node.nodeType !== 3 || !node.textContent.trim() || !visible(el)) continue;
      range.selectNodeContents(node);
      const rects = [...range.getClientRects()].filter((r) => r.width >= 1.5 && r.height >= 1.5).map(box);
      if (!rects.length) continue;
      const size = parseFloat(style(el).fontSize) * zoomOf(el);
      const ink = rects.map((r) => { const trim = Math.max(0, (r.h - size * 0.74) / 2); return { l: r.l, r: r.r, t: r.t + trim, b: r.b - trim }; });
      runs.push({ el, node, rects, ink, size, text: node.textContent.replace(/\s+/g, ' ').trim() });
    }
  }

  const alpha = (c) => {
    if (c === 'transparent') return 0;
    const m = /^rgba\([^)]*,\s*([\d.]+)\)$/.exec(c) || /\/\s*([\d.]+)\s*\)$/.exec(c);
    return m ? parseFloat(m[1]) : 1;
  };
  const filled = (el) => { const s = style(el); return alpha(s.backgroundColor) > 0 || s.backgroundImage !== 'none'; };
  const framed = (el) => {
    const s = style(el);
    return ['Top', 'Right', 'Bottom', 'Left'].filter((side) => parseFloat(s[`border${side}Width`]) > 0
      && s[`border${side}Style`] !== 'none' && alpha(s[`border${side}Color`]) > 0).length >= 3;
  };
  // A box the eye sees as a box: a fill, or a border around it. One border under it is a rule, not a box.
  const paints = (el) => filled(el) || framed(el);

  const short = (s, n = 40) => { const t = String(s || '').replace(/\s+/g, ' ').trim(); return t.length > n ? `${t.slice(0, n).trim()}…` : t; };
  // The kinds of card of the kit: what matches it, where its name is written (null when it has none) and what a reader calls it.
  const CARDS = [
    ['.blk', '.blk-n', 'bloco'], ['.dv-card', 'h4', 'repositório'], ['.dv-row', '.dv-m', 'ambiente alvo'], ['.dv-box', '.dv-m', 'ambiente alvo'],
    ['.cm-tile', '.cm-name', 'item da conta'], ['.cm-g', '.cm-g-n', 'proteção'], ['.cd-guard', '.cd-gname', 'proteção'], ['.cd-row', '.cd-who b', 'item da conta'],
    ['.cd-stop', '.cd-stop-n', 'cenário'], ['.svc', 'span:not([class])', 'serviço'], ['.chip', '.chip-r', 'peça'], ['.pain', 'h4', 'dor'],
    ['.peak', 'h4', 'desafio'], ['.tech', '.row-n', 'tecnologia'], ['.vt', '.vt-t', 'grupo'], ['.dg-t', ':scope > span:not(.sr)', 'rótulo'],
    ['.hm-col', '.hm-k', 'coluna'], ['.dg-f', 'span', 'moldura'], ['.dg-lane', 'h4', 'raia'], ['.dv-frame', null, 'a moldura do ambiente alvo'],
    ['.dv', null, 'o desenho da entrega'], ['.dg', null, 'o desenho dos componentes'], ['.cm-panel', null, 'o mapa do custo'], ['.cd-panel', null, 'o simulador'],
  ];
  const card = (el) => {
    for (let a = el; a && a !== document.body; a = a.parentElement) {
      const c = CARDS.find(([sel]) => a.matches(sel));
      if (c) return { el: a, kind: c[2], name: c[1] ? short((a.querySelector(c[1]) || a).textContent) : '' };
    }
    return null;
  };
  // What a box is called: the name the data gave it, or its words, or, with none, its class.
  const thing = (el) => {
    const c = card(el);
    if (c) return c.name ? `${c.kind} «${c.name}»` : c.kind;
    const words = short(el.innerText || el.textContent);
    return words ? `«${words}»` : `${el.tagName.toLowerCase()}${el.classList.length ? `.${el.classList[0]}` : ''}`;
  };
  // What a piece of text is called: the words themselves, to be searched in project.json, and the card that holds them.
  const quote = (run) => {
    const c = card(run.el);
    const words = short(run.text);
    return `«${words}»${c && c.name && c.name !== words ? ` (${c.kind} «${c.name}»)` : ''}`;
  };

  // The part of the report an element is in, as the reader sees it.
  const NAMES = { 'visao-geral': '01 Visão geral', arquitetura: '02 Arquitetura', 'custos-e-finops': '03 Custos e FinOps' };
  const DRAWN = { logical: 'Lógica', technical: 'Técnica', brief: 'Resumo', delivery: 'Detalhe' };
  const part = (el) => {
    if (el.closest('.ft-foot')) return 'Rodapé';
    if (el.closest('.ft-end')) return 'Encerramento';
    if (el.closest('.top')) return 'Barra do topo';
    if (el.closest('.scene')) return el.closest('.hmade') ? 'Capa, «Como foi feito»' : 'Capa';
    if (el.closest('.say')) return '01.01';
    const vit = el.closest('.vit');
    if (vit) {
      const panel = el.closest('.vp'), tab = el.closest('.vt');
      const i = panel ? [...vit.querySelectorAll('.vp')].indexOf(panel) : (tab ? [...vit.querySelectorAll('.vt')].indexOf(tab) : -1);
      const name = vit.querySelectorAll('.vt-t')[i];
      return name ? `01.02 ${name.textContent}` : '01.02';
    }
    const arch = el.closest('.arch-comp, .arch-dv');
    if (arch) {
      const panel = el.closest('.dgp') || arch.querySelector('.dgp:not([hidden])');
      return `${arch.classList.contains('arch-comp') ? '02.01' : '02.02'}${panel ? ` ${DRAWN[panel.dataset.key]}` : ''}`;
    }
    if (el.closest('.cm-map')) return '03.01';
    if (el.closest('.cd-panel, .cd-source')) return '03.02';
    const layer = el.closest('.layer, .slide');
    const kicker = layer && layer.querySelector('.kicker i');
    if (kicker) return kicker.textContent;
    const sec = el.closest('.sec, .slide');
    return (sec && NAMES[sec.id || sec.dataset.sec]) || 'a página';
  };

  return { ctx, deck, now, slide, k, box, style, els, runs, visible, filled, framed, paints, short, card, thing, quote, part };
};
