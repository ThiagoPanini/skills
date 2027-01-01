// The foot of the report. On the site it is the footer: the brand and one line, three columns and a bar with the legal line
// and the way back up. The presentation gets a closing slide, its last one, with the same facts. All of it comes from what the
// page already has: the data, the top bar and the drawings the page was given.
(() => {
  'use strict';
  const cover = document.documentElement.dataset.mode === 'cover';
  const frozen = new URLSearchParams(location.search).has('still') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const { esc, ICONS, logo } = window.PL;
  const data = JSON.parse(document.getElementById('project').textContent);
  const SKILL = '/panlabs-init-project';
  const ARROW = '<svg class="ft-out" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 9l6-6M4.2 3H9v4.8"/></svg>';
  const UP = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M6 10V2.4M2.6 5.6 6 2.2l3.4 3.4"/></svg>';

  /* ---------- the facts, the same on the footer and on the slide ---------- */
  const date = () => document.querySelector('[data-t="date"]').textContent;            // written by the kit, as the hero shows it
  // Who wrote the report, as the quote of section 01 signs it.
  const author = () => {
    const ai = data.overview && data.overview.ai;
    if (!ai) return null;
    const known = ICONS.agents[ai.agent];
    return { name: known ? known.name : (ai.agentName || ai.agent), model: ai.model, mark: known ? logo(known) : '' };
  };

  /* ---------- the closing slide of the presentation ---------- */
  const closing = () => {
    const who = author();
    const fact = (name, value) => `<div><dt>${name}</dt><dd>${value}</dd></div>`;
    const repo = data.repository
      ? fact('Repositório', `<a class="ft-a" href="${esc(data.repository)}" target="_blank" rel="noopener noreferrer">${logo(ICONS.tech.github)}<span>${esc(data.repository.replace(/^https?:\/\/(www\.)?/, ''))}</span>${ARROW}</a>`)
      : '';
    return `<div class="ft-end">
        <p class="ft-end-k">Relatório de discovery gerado por <code>${SKILL}</code></p>
        <h2 class="ft-end-name">${esc(data.name)}</h2>
        <dl class="ft-end-facts">
          ${repo}${fact('Discovery', esc(date()))}${fact('Feito com', who ? `${esc(who.name)}<span>${esc(who.model)}</span>` : SKILL)}
        </dl>
      </div>`;
  };
  (window.PL_VIEWS = window.PL_VIEWS || []).push({
    SEC: { n: '', id: 'encerramento', key: 'end', name: 'Encerramento' },               // no name in the top bar
    has: () => cover,
    site: () => '',
    slides: () => [{ cls: 's-end', html: closing() }],
    mount: () => {},
    step: () => {},
  });

  /* ---------- the footer of the site ---------- */
  const footer = () => {
    const foot = document.querySelector('.ft-foot');
    const who = author();
    const kit = JSON.parse(document.getElementById('diagram').textContent);
    const aws = Object.keys(((kit.providers || {}).aws || {}).services || {}).length > 0;       // the page gets only the services it draws
    // the sections that exist are the ones the top bar links to, with their numbers and names
    const sections = [...document.querySelectorAll('.secs a[data-sec]')].map((a) => ({
      id: a.dataset.sec,
      n: a.querySelector('i').textContent,
      name: [...a.childNodes].filter((c) => c.nodeType === 3).map((c) => c.textContent).join('').trim(),
    }));
    const deck = document.querySelector('.go');
    const col = (key, title, items) => `<nav class="ft-col ft-col-${key}" aria-labelledby="ft-h-${key}">
        <h2 class="ft-h" id="ft-h-${key}">${title}</h2><ul>${items.map((li) => `<li>${li}</li>`).join('')}</ul></nav>`;

    const report = sections.map((s) => `<a class="ft-a ft-sec" href="#${esc(s.id)}" data-to="${esc(s.id)}"><i>${esc(s.n)}</i><span>${esc(s.name)}</span></a>`);
    const project = [
      ...(data.repository ? [`<a class="ft-a" href="${esc(data.repository)}" target="_blank" rel="noopener noreferrer">${logo(ICONS.tech.github)}<span>Repositório no GitHub</span>${ARROW}</a>`] : []),
      `<a class="ft-a" href="${esc(deck.getAttribute('href'))}"><span>Ver como apresentação</span>${ARROW}</a>`,
    ];
    // the command is already in the line of the brand: here it stands only when nobody signed the report
    const made = who
      ? [`<span class="ft-who">${who.mark}<span>${esc(who.name)}</span></span>`, `<span class="ft-model">${esc(who.model)}</span>`]
      : [`<code class="ft-cmd">${SKILL}</code>`];

    foot.innerHTML = `<div class="ft-wrap">
        <div class="ft-top">
          <div class="ft-id">
            <p class="ft-line">Relatório de discovery de <b>${esc(data.name)}</b>, gerado por <code>${SKILL}</code>.</p>
            <p class="ft-stamp"><span>Discovery</span><i aria-hidden="true">·</i><span>${esc(date())}</span></p>
          </div>
          ${col('report', 'Relatório', report)}${col('project', 'Projeto', project)}${col('made', 'Feito com', made)}
        </div>
        <div class="ft-bar">
          <p class="ft-legal"><span>Ícones e logotipos pertencem aos seus donos.</span>${aws ? ' <span>Os ícones da AWS são usados como a AWS permite, em diagramas de arquitetura.</span>' : ''}</p>
          <button class="ft-up" type="button"><span>Voltar ao topo</span>${UP}</button>
        </div>
      </div>`;

    const brand = document.querySelector('.top .brand').cloneNode(true);                // the mark and the name, as the top bar has them
    brand.classList.add('ft-brand');
    foot.querySelector('.ft-id').prepend(brand);

    foot.querySelectorAll('.ft-sec').forEach((a) => a.addEventListener('click', (e) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      document.getElementById(a.dataset.to).scrollIntoView({ behavior: frozen ? 'auto' : 'smooth', block: 'start' });
    }));
    foot.querySelector('.ft-up').addEventListener('click', () => scrollTo({ top: 0, behavior: frozen ? 'auto' : 'smooth' }));
  };
  // the sections, and with them the links of the top bar, are drawn by the kit's last script
  if (!cover) addEventListener('DOMContentLoaded', footer);
})();
