(() => {
  for (const panel of document.querySelectorAll('[data-catalog]')) {
    const filters = Array.from(panel.querySelectorAll('[data-filter]'));
    const entries = Array.from(panel.querySelectorAll('[data-entry]'));
    const search = panel.querySelector('[data-search]');
    const count = panel.querySelector('[data-count]');
    const empty = panel.querySelector('[data-empty]');
    const rail = panel.querySelector('.journal-rail');
    const unit = count.textContent.replace(/^\d+\s*/, '');
    function applyFilters() {
      let visible = 0;
      const query = search?.value.trim().toLocaleLowerCase() || '';
      for (const entry of entries) {
        const matches = filters.every(filter =>
          !filter.value || entry.dataset[filter.dataset.filter] === filter.value
        ) && (!query || entry.textContent.toLocaleLowerCase().includes(query));
        entry.hidden = !matches;
        if (matches) visible++;
      }
      count.textContent = visible + ' ' + unit;
      empty.hidden = visible !== 0;
      if (rail) rail.scrollLeft = 0;
    }
    for (const filter of filters) filter.addEventListener('change', applyFilters);
    search?.addEventListener('input', applyFilters);
    if (rail) {
      rail.addEventListener('keydown', event => {
        if (event.target !== rail || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
        event.preventDefault();
        const card = entries.find(entry => !entry.hidden);
        if (card) rail.scrollBy({
          left: (card.getBoundingClientRect().width + 14) * (event.key === 'ArrowRight' ? 1 : -1),
          behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
        });
      });
    }
  }

  const topLink = document.querySelector('.back-to-top');
  topLink?.addEventListener('click', event => {
    event.preventDefault();
    try {
      if (location.hash !== '#site-top') history.pushState(null, '', '#site-top');
    } catch {}
    document.getElementById('site-top')?.focus({preventScroll: true});
    window.scrollTo({
      top: 0,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
    });
  });

  const links = Array.from(document.querySelectorAll('#site-nav a'));
  const sections = links.map(link => ({
    link,
    section: document.getElementById(new URL(link.href).hash.slice(1))
  })).filter(item => item.section);

  let activeLink;
  function mark(link) {
    if (link === activeLink) return;
    activeLink?.removeAttribute('aria-current');
    link?.setAttribute('aria-current', 'location');
    activeLink = link;
  }

  if (!sections.length) {
    const section = location.pathname.includes('/projects/') ? '#featured-projects' : document.body.classList.contains('research-document') || location.pathname.includes('/reports/') ? '#testing' : '#digital-garden';
    mark(links.find(link => new URL(link.href).hash === section));
    return;
  }

  const header = document.querySelector('.masthead');
  let pending = false;
  function updateNavigation() {
    pending = false;
    const position = header.getBoundingClientRect().bottom + 100;
    const current = sections.filter(item => item.section.getBoundingClientRect().top <= position).at(-1);
    const atBottom = scrollY > 0 && scrollY + innerHeight >= document.documentElement.scrollHeight - 4;
    mark(atBottom ? sections.at(-1).link : current?.link);
  }
  function requestUpdate() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(updateNavigation);
  }
  addEventListener('scroll', requestUpdate, {passive: true});
  addEventListener('resize', requestUpdate, {passive: true});
  addEventListener('load', requestUpdate, {once: true});
  updateNavigation();
})();
