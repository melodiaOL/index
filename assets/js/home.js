(() => {
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const hero = document.querySelector('.hero');
  const targets = Array.from(document.querySelectorAll([
    '.hero-copy', '.portrait-frame', '.scene-banner', '#about .about-content > .card',
    '#skills .skill-controls button', '.research-card', '.project-card',
    '.journal-card', '.thought-preview .thought-card', '.contact-card'
  ].join(',')));
  const entered = new Set();
  let observer;
  let exitObserver;

  // Start when a meaningful portion is visible; re-arm only after it has
  // cleared a small buffer outside the viewport, so entrance movement itself
  // cannot restart the animation at a scroll boundary.
  if ('IntersectionObserver' in window) {
    observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        const node = entry.target;
        if (node === hero) {
          hero.classList.toggle('is-offscreen', !entry.isIntersecting);
          continue;
        }
        if (entry.intersectionRatio >= 0.24 && !entered.has(node)) {
          entered.add(node);
          node.classList.add('entering');
        }
      }
    }, {rootMargin: '-75px 0px 0px 0px', threshold: [0, 0.24]});

    exitObserver = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) continue;
        const node = entry.target;
        entered.delete(node);
        node.classList.remove('entering');
        node.querySelectorAll('.metric-updated').forEach(metric => metric.classList.remove('metric-updated'));
      }
    }, {rootMargin: '32px 0px 32px 0px', threshold: 0});
  }

  // Stagger only cards belonging to the same row or carousel.
  for (const group of document.querySelectorAll('.skill-controls, .journal-rail, .research-rail, .thought-preview, .contact-grid, .project-grid')) {
    Array.from(group.children).forEach((node, index) => {
      node.style.setProperty('--enter-delay', Math.min(index, 3) * 70 + 'ms');
    });
  }

  function syncMotion() {
    observer?.disconnect();
    exitObserver?.disconnect();
    entered.clear();
    targets.forEach(node => node.classList.remove('entering'));
    if (!preference.matches && observer) {
      targets.forEach(node => {
        observer.observe(node);
        exitObserver.observe(node);
      });
      observer.observe(hero);
    } else {
      hero.classList.remove('is-offscreen');
    }
  }
  preference.addEventListener('change', syncMotion);
  syncMotion();

  const progressBar = document.querySelector('.read-progress');
  let lastDistance = -1;
  function updateProgress() {
    const position = Math.max(0, scrollY);
    const range = document.documentElement.scrollHeight - innerHeight;
    const distance = Math.min(position, hero.offsetHeight);
    const progress = range > 0 ? Math.min(1, position / range) : 0;
    // Scope the progress variable to the bar and avoid changing the entire
    // hero subtree on frames after the hero has left the viewport.
    progressBar?.style.setProperty('--read', progress.toFixed(4));
    if (preference.matches || distance === lastDistance) return;
    lastDistance = distance;
    hero.style.setProperty('--landscape-shift', Math.min(10, distance * .02).toFixed(2) + 'px');
    hero.style.setProperty('--city-shift', Math.min(36, distance * .083).toFixed(2) + 'px');
    hero.style.setProperty('--trace-shift', Math.min(25, distance * .056).toFixed(2) + 'px');
    hero.style.setProperty('--grid-shift', Math.min(14, distance * .034).toFixed(2) + 'px');
  }
  let queued = false;
  function queueProgress() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; updateProgress(); });
  }
  addEventListener('scroll', queueProgress, {passive:true});
  addEventListener('resize', queueProgress);
  updateProgress();
})();


(() => {
  const controls=Array.from(document.querySelectorAll('[data-skill]'));
  const details=document.getElementById('skill-details');
  const cards=controls.map(button=>document.getElementById(button.getAttribute('aria-controls')));
  let selected=null;
  let hovered=null;
  function render(){
    const active=hovered ?? selected;
    details.classList.toggle('is-open',active!==null);
    controls.forEach((button,index)=>{
      const expanded=index===active;
      cards[index].hidden=!expanded;
      button.setAttribute('aria-expanded',String(expanded));
    });
  }
  controls.forEach((button,index)=>{
    button.addEventListener('pointerenter',event=>{
      if(event.pointerType!=='mouse')return;
      hovered=index;
      render();
    });
    button.addEventListener('pointerleave',()=>{
      if(hovered!==index)return;
      hovered=null;
      render();
    });
    button.addEventListener('click',()=>{
      selected=selected===index ? null : index;
      hovered=null;
      render();
    });
    button.addEventListener('keydown',event=>{
      if(event.key==='Escape'){
        selected=null;
        hovered=null;
        render();
        return;
      }
      const next={ArrowRight:index+1,ArrowDown:index+1,ArrowLeft:index-1,ArrowUp:index-1,Home:0,End:controls.length-1};
      if(!Object.hasOwn(next,event.key))return;
      event.preventDefault();
      controls[(next[event.key]+controls.length)%controls.length].focus();
    });
  });
})();


document.querySelectorAll('[data-dialog-trigger]').forEach(trigger=>{
  const dialog=document.getElementById(trigger.getAttribute('aria-controls'));
  const close=dialog.querySelector('[data-dialog-close]');
  trigger.addEventListener('click',()=>{dialog.showModal();close.focus();});
  close.addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close();});
  dialog.addEventListener('close',()=>trigger.focus());
});

for (const card of document.querySelectorAll('.research-card')) {
  const buttons = Array.from(card.querySelectorAll('[data-bench]'));
  const value = card.querySelector('[data-benchmark-value]');
  const label = card.querySelector('[data-benchmark-label]');
  let metricFrame = 0;
  for (const button of buttons) {
    button.addEventListener('click', () => {
      value.textContent = button.dataset.value;
      label.textContent = button.dataset.description;
      buttons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
      value.classList.remove('metric-updated');
      cancelAnimationFrame(metricFrame);
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        metricFrame = requestAnimationFrame(() => {
          metricFrame = requestAnimationFrame(() => value.classList.add('metric-updated'));
        });
      }
    });
  }
}

const reportRail = document.getElementById('research-rail');
const reportNavigation = document.querySelector('.report-navigation');
if (reportRail && reportNavigation) {
  const buttons = Array.from(reportNavigation.querySelectorAll('[data-report-step]'));
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  function updateReportNavigation() {
    const maxScroll = reportRail.scrollWidth - reportRail.clientWidth;
    reportNavigation.hidden = maxScroll <= 3;
    for (const button of buttons) {
      const direction = Number(button.dataset.reportStep);
      button.disabled = direction < 0 ? reportRail.scrollLeft <= 3 : reportRail.scrollLeft >= maxScroll - 3;
    }
  }
  function scrollReports(direction) {
    const card = reportRail.querySelector('.research-card');
    if (!card) return;
    const gap = Number.parseFloat(getComputedStyle(reportRail).columnGap) || 0;
    reportRail.scrollBy({
      left: direction * (card.getBoundingClientRect().width + gap),
      behavior: motion.matches ? 'instant' : 'smooth'
    });
  }
  buttons.forEach(button => button.addEventListener('click', () => scrollReports(Number(button.dataset.reportStep))));
  reportRail.addEventListener('scroll', updateReportNavigation, {passive: true});
  reportRail.addEventListener('keydown', event => {
    if (event.target !== reportRail || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    scrollReports(event.key === 'ArrowRight' ? 1 : -1);
  });
  if ('ResizeObserver' in window) new ResizeObserver(updateReportNavigation).observe(reportRail);
  addEventListener('resize', updateReportNavigation, {passive: true});
  updateReportNavigation();
}
