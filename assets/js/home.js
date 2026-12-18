(() => {
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const hero = document.querySelector('.hero');
  if (!preference.matches && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        observer.unobserve(entry.target);
        entry.target.classList.add('entering');
        entry.target.addEventListener('animationend', () => {
          entry.target.classList.remove('entering');
        }, {once:true});
      });
    }, {threshold:.12});
    document.querySelectorAll('[data-enter], .scene-banner, #about .about-content > .card, .thought-preview .thought-card').forEach((node,index) => {
      node.style.setProperty('--enter-delay', (index % 2) * 65 + 'ms');
      observer.observe(node);
    });
  }
  function updateProgress() {
    const range = document.documentElement.scrollHeight - innerHeight;
    const progress = range > 0 ? Math.min(1, Math.max(0, scrollY / range)) : 0;
    document.documentElement.style.setProperty('--read', progress);
    if (preference.matches) return;
    const distance = Math.min(Math.max(0, scrollY), hero.offsetHeight);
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
  if (!preference.matches) {
    addEventListener('scroll', queueProgress, {passive:true});
    addEventListener('resize', queueProgress);
    updateProgress();
  }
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
  for (const button of buttons) {
    button.addEventListener('click', () => {
      value.textContent = button.dataset.value;
      label.textContent = button.dataset.description;
      buttons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
      value.classList.remove('metric-updated');
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        requestAnimationFrame(() => value.classList.add('metric-updated'));
      }
    });
  }
}
