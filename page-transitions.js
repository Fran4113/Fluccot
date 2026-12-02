/* Celdas solares para cambiar de página; pulsos breves en los demás controles. */
(() => {
  'use strict';
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const screen = document.createElement('div');
  screen.className = 'solar-transition'; screen.setAttribute('aria-hidden','true');
  for (let i = 0; i < 40; i++) {
    const cell = document.createElement('i'); cell.className = 'transition-cell';
    cell.style.setProperty('--tile-delay', `${(i % 8 + Math.floor(i / 8)) * 8}ms`);
    screen.appendChild(cell);
  }
  const caption = document.createElement('div'); caption.className = 'transition-caption';
  caption.innerHTML = '<i></i><span>La luz se transforma</span>';
  screen.appendChild(caption); document.body.appendChild(screen);
  let busy = false, navigationTimer;
  const clean = () => { busy = false; clearTimeout(navigationTimer); screen.classList.remove('is-entering','is-leaving'); };
  try {
    const incoming = JSON.parse(sessionStorage.getItem('photon-transition') || 'null');
    sessionStorage.removeItem('photon-transition');
    if (incoming && incoming.path === location.pathname && Date.now() - incoming.at < 10000 && !motion.matches) {
      screen.dataset.direction = incoming.direction;
      caption.lastElementChild.textContent = incoming.direction === 'home' ? 'De vuelta a Photon Labs' : 'Enciende tu curiosidad';
      screen.classList.add('is-entering'); setTimeout(clean,430);
    }
  } catch { /* La navegación funciona también sin almacenamiento. */ }
  document.addEventListener('click', event => {
    if (!(event.target instanceof Element)) return;
    const control = event.target.closest('button,a,summary');
    if (control && !control.disabled && !motion.matches) {
      control.classList.remove('solar-feedback'); void control.offsetWidth; control.classList.add('solar-feedback');
      setTimeout(() => control.classList.remove('solar-feedback'),380);
    }
    const link = event.target.closest('a[href]');
    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || link.hasAttribute('download') || (link.target && link.target !== '_self')) return;
    const destination = new URL(link.href,location.href);
    if (destination.origin !== location.origin || !['http:','https:','file:'].includes(destination.protocol)) return;
    const normalize = pathname => pathname.replace(/index\.html$/, '');
    if (normalize(destination.pathname) === normalize(location.pathname)) {
      if (destination.hash && !motion.matches) {
        let target; try { target = document.getElementById(decodeURIComponent(destination.hash.slice(1))); } catch {}
        if (target) setTimeout(() => { target.classList.add('anchor-arrival'); setTimeout(() => target.classList.remove('anchor-arrival'),650); },300);
      }
      return;
    }
    if (!/\/(?:index|simulador|photon-3d)\.html$/.test(destination.pathname) && !destination.pathname.endsWith('/')) return;
    if (busy) { event.preventDefault(); return; }
    if (motion.matches) return;
    event.preventDefault(); busy = true;
    const direction = destination.pathname.endsWith('simulador.html') ? 'lab' : 'home';
    screen.dataset.direction = direction;
    caption.lastElementChild.textContent = direction === 'home' ? 'De vuelta a Photon Labs' : 'Enciende tu curiosidad';
    screen.classList.remove('is-entering'); screen.classList.add('is-leaving');
    navigationTimer = setTimeout(() => {
      try { sessionStorage.setItem('photon-transition',JSON.stringify({path:destination.pathname,at:Date.now(),direction})); } catch {}
      location.assign(destination.href); setTimeout(clean,1800);
    },460);
  });
  window.addEventListener('pageshow', event => { if (event.persisted) clean(); });
  motion.addEventListener('change', () => { if (motion.matches && !busy) clean(); });
})();
