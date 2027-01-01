// The panel of the proposals that are still open. Each proposal says its name and its options with add(key, name, options); the
// choice is kept in the address (?key=option), so a reload or a link to a colleague shows the same thing, and it is written on
// <html> (data-key="option"), where the stylesheets and the scripts of the proposal read it. «bench=0» in the address hides the
// panel, for pictures. With no proposal open there is no panel.
window.PL_DRAFT = (() => {
  'use strict';
  const html = document.documentElement;
  const query = new URLSearchParams(location.search);
  const groups = [];
  const add = (key, name, options) => {
    const asked = query.get(key);
    html.dataset[key] = options.some(([id]) => id === asked) ? asked : options[0][0];
    groups.push({ key, name, options });
  };
  const choose = (key, id) => {
    // the page is loaded again with the choice in its address: the kit has no door for drawing itself a second time
    const now = new URLSearchParams(location.search);
    now.set(key, id);
    location.search = now.toString();
  };
  addEventListener('DOMContentLoaded', () => {
    if (query.get('bench') === '0' || !groups.length) return;
    const box = document.createElement('aside');
    box.className = 'bench'; box.setAttribute('aria-label', 'Propostas em aberto');
    box.innerHTML = `<button class="bench-h" type="button" aria-expanded="true"><b>Propostas</b><span>${groups.length} em aberto</span><i aria-hidden="true"></i></button>
      <div class="bench-b">${groups.map((g) => `<div class="bench-g"><p>${g.name}</p><div class="bench-o" data-key="${g.key}">${g.options.map(([id, label]) => `<button type="button" data-id="${id}" aria-pressed="${html.dataset[g.key] === id}">${label}</button>`).join('')}</div></div>`).join('')}</div>`;
    document.body.appendChild(box);
    box.querySelector('.bench-h').addEventListener('click', (e) => {
      const open = box.classList.toggle('is-shut') === false;
      e.currentTarget.setAttribute('aria-expanded', open);
    });
    box.addEventListener('keydown', (e) => e.stopPropagation());                 // the arrows and the space bar inside the panel do not walk the deck
    box.querySelectorAll('.bench-o button').forEach((b) => b.addEventListener('click', () => {
      const key = b.parentNode.dataset.key;
      b.parentNode.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b));
      choose(key, b.dataset.id);
    }));
  });
  return { add };
})();

