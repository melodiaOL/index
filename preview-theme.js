function fallbackSiteImage(image) {
  if (image.hasAttribute('srcset')) {
    image.removeAttribute('srcset');
    return;
  }
  image.onerror = null;
  const preview = getComputedStyle(image).getPropertyValue('--placeholder').trim();
  const dataUrl = preview.match(/^url\("?([^"\)]+)"?\)$/);
  if (dataUrl) image.src = dataUrl[1];
}

(() => {
  const root = document.documentElement;
  const key = 'melodia-city-mode';
  const explicit = new URLSearchParams(location.search).get('theme');
  let saved;
  try { saved = localStorage.getItem(key); } catch {}
  const mode = [explicit,saved].find(value => value === 'day' || value === 'night');
  root.dataset.mode = mode || (matchMedia('(prefers-color-scheme: dark)').matches ? 'night' : 'day');

  document.addEventListener('DOMContentLoaded', () => {
    const menuButton = document.querySelector('.nav-toggle');
    if (menuButton) {
      const menu = document.getElementById(menuButton.getAttribute('aria-controls'));
      const mobile = matchMedia('(max-width: 1080px)');
      const setOpen = open => menuButton.setAttribute('aria-expanded', String(open));
      menuButton.hidden = false;
      menuButton.addEventListener('click', () => setOpen(menuButton.getAttribute('aria-expanded') === 'false'));
      menu.addEventListener('click', event => {
        if (mobile.matches && event.target.closest('a')) setOpen(false);
      });
      menuButton.closest('header').addEventListener('keydown', event => {
        if (event.key !== 'Escape' || menuButton.getAttribute('aria-expanded') !== 'true') return;
        setOpen(false);
        menuButton.focus();
      });
      mobile.addEventListener('change', () => setOpen(false));
    }
    const buttons = Array.from(document.querySelectorAll('[data-theme]'));
    function syncLinks(){
      document.querySelectorAll('a[data-preview-link]').forEach(link => {
        const href = new URL(link.href,location.href);
        href.searchParams.set('theme',root.dataset.mode);
        link.href=href.href;
      });
    }
    function paint(){
      buttons.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.theme===root.dataset.mode)));
      syncLinks();
    }
    buttons.forEach(button=>button.addEventListener('click',()=>{
      const next=button.dataset.theme;
      root.dataset.mode=next;
      try { localStorage.setItem(key,next); } catch {}
      const address=new URL(location.href);
      if(address.searchParams.has('theme')){
        address.searchParams.set('theme',next);
        try{history.replaceState(null,'',address);}catch{}
      }
      paint();
    }));
    paint();
  });
})();
