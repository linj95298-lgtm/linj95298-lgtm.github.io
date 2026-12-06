(() => {
  'use strict';
  let saved = null;
  let explicitHome = false;

  document.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!link) return;
    if (link.classList.contains('wordmark')) explicitHome = location.hash !== '#home';
    const card = link.closest('.project-card');
    if (card && link.hash.startsWith('#project/')) {
      saved = { hash: link.hash, offset: card.getBoundingClientRect().top };
    }
  }, true);

  window.addEventListener('hashchange', event => {
    const before = new URL(event.oldURL).hash;
    const after = new URL(event.newURL).hash;
    const toHome = explicitHome;
    explicitHome = false;
    if (!before.startsWith('#project/') || !['', '#home', '#work'].includes(after) || toHome) return;
    const anchor = saved && saved.hash === before ? saved : { hash: before, offset: 100 };
    // Let the page renderer finish its own scrolling before restoring the card.
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const link = [...document.querySelectorAll('.project-card a')].find(item => item.hash === anchor.hash);
      const card = link?.closest('.project-card');
      if (card) window.scrollTo({ top: window.scrollY + card.getBoundingClientRect().top - anchor.offset, behavior: 'instant' });
    }));
  });
})();
