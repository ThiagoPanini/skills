// Ruler: the data has something the page did not draw. A FAILURE: a section, a drawing, a list or a slide that is not there, or
// that has fewer things than project.json gives it, or a slide with nothing on it. A section the data does not have is not
// there on purpose.
module.exports = {
  level: 'failure',
  order: 8,
  fix: 'confira em `project.json` os campos dessa parte e monte de novo com `scripts/landing.cjs build`.',
  inPage: (rc) => {
    const d = rc.ctx.data;
    const out = [];
    const miss = (part, thing, measure, visit) => out.push({ part, thing, measure, visit, key: `${part}|${thing}` });
    const o = d.overview;
    const arch = d.architecture || {};
    const views = ['logical', 'technical'].filter((key) => (arch.components || {})[key]);
    const names = { logical: 'Lógica', technical: 'Técnica' };
    const dv = views.length ? arch.delivery : null;
    const c = d.cost;
    const count = (sel, root) => root.querySelectorAll(sel).length;
    const blocks = (list) => (list || []).reduce((n, it) => n + (it.lanes ? blocks(it.lanes) : (it.blocks || []).length), 0);
    const want = (root, part, sel, n, thing, visit) => { const got = count(sel, root); if (got < n) miss(part, thing, `${got} de ${n} desenhados`, visit); };
    const tools = o ? (o.stack || []).reduce((n, g) => n + (g.items || []).length, 0) : 0;

    // what each place has to hold: the same on a section of the site and on its slide
    const say = (root, visit) => want(root, '01.01', '.say .qw', 1, 'as palavras da frase', visit);
    const trio = (root, visit) => {
      want(root, '01.02', '.vit .vt', 3, 'os três grupos', visit);
      want(root, '01.02 Principais dores', '.pain', (o.pains || []).length, 'as dores', visit);
      want(root, '01.02 Stack tecnológica', '.tech', tools, 'as tecnologias', visit);
      want(root, '01.02 Desafios', '.peak', (o.challenges || []).length, 'os desafios', visit);
    };
    const drawing = (root, key, visit) => want(root, `02.01 ${names[key]}`, `.dgp-${key} .blk`, blocks(arch.components[key].lanes), 'os blocos do desenho', visit);
    const delivery = (root, key, visit) => want(root, `02.02 ${key === 'brief' ? 'Resumo' : 'Detalhe'}`, `.dgp-${key} .dv-card`, dv.repositories.length, 'os repositórios', visit);
    const map = (root, visit) => want(root, '03.01', '.cm-tile', c.items.length, 'os itens da conta', visit);
    const dial = (root, visit) => want(root, '03.02', '.cd-stop', c.scenarios.length, 'os cenários', visit);

    if (!rc.deck) {
      const section = (id, part, fill) => {
        const root = document.getElementById(id);
        if (root && root.textContent.trim()) fill(root); else miss(part, 'a seção', 'não foi desenhada');
      };
      if (!document.querySelector('.scene .title') || !document.querySelector('.scene .title').textContent.trim()) miss('Capa', 'o título', 'não foi desenhado');
      if (o) section('visao-geral', '01 Visão geral', (root) => { say(root); trio(root); });
      if (views.length) section('arquitetura', '02 Arquitetura', (root) => { views.forEach((key) => drawing(root, key)); if (dv) { delivery(root, 'brief'); delivery(root, 'delivery'); } });
      if (c) section('custos-e-finops', '03 Custos e FinOps', (root) => { map(root); dial(root); });
      const foot = document.querySelector('.ft-foot');
      if (!foot || !foot.textContent.trim()) miss('Rodapé', 'o rodapé', 'não foi desenhado');
      return out;
    }

    // The presentation: on the cover, every slide the data asks for; then, on each slide, that there is something on it.
    if (rc.now === 1) {
      const at = 'apresentação';
      const slide = (sec, cls, part, fill) => {
        const el = document.querySelector(`.slides .slide.${cls}[data-sec="${sec}"]`);
        if (!el) miss(part, 'o slide', 'não foi desenhado', at); else if (fill) fill(el, at);
      };
      if (o) {
        slide('visao-geral', 's-title', '01 Visão geral');
        slide('visao-geral', 's-say', '01.01', say);
        slide('visao-geral', 's-trio', '01.02', trio);
      }
      if (views.length) {
        slide('arquitetura', 's-title', '02 Arquitetura');
        views.forEach((key) => slide('arquitetura', `s-${key}`, `02.01 ${names[key]}`, (el) => drawing(el, key, at)));
        if (dv) ['brief', 'delivery'].forEach((key) => slide('arquitetura', `s-${key}`, `02.02 ${key === 'brief' ? 'Resumo' : 'Detalhe'}`, (el) => delivery(el, key, at)));
      }
      if (c) {
        slide('custos-e-finops', 's-title', '03 Custos e FinOps');
        slide('custos-e-finops', 's-map', '03.01', map);
        slide('custos-e-finops', 's-dial', '03.02', dial);
      }
      slide('encerramento', 's-end', 'Encerramento', (el) => want(el, 'Encerramento', '.ft-end', 1, 'o fecho', at));
    }
    if (rc.slide) {
      const body = rc.runs.filter((run) => rc.slide.contains(run.el) && !run.el.closest('.kicker'));
      if (!body.length) miss(rc.part(rc.slide), 'o slide', 'está vazio');
    }
    return out;
  },
};
