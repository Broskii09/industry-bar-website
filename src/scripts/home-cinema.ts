// One-time progressive reveals; no scroll handler and no animation library.
const revealTargets = [...document.querySelectorAll<HTMLElement>('[data-reveal]')];
const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
const root = document.documentElement;
if (revealTargets.length && !preference.matches && 'IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target);
    }
  }, {threshold:0,rootMargin:'0px 0px 140px 0px'});
  for (const target of revealTargets) {
    const rect = target.getBoundingClientRect();
    // Never hide content initially in view or already passed on a restored scroll position.
    if (rect.top < window.innerHeight + 140) target.classList.add('is-visible');
    else observer.observe(target);
  }
  document.addEventListener('focusin', event => {
    if (!(event.target instanceof Element)) return;
    let target = event.target.closest<HTMLElement>('[data-reveal]');
    while (target) {
      target.classList.add('is-visible');
      observer.unobserve(target);
      target = target.parentElement?.closest<HTMLElement>('[data-reveal]') ?? null;
    }
  });
  const disable = () => {
    observer.disconnect();
    root.classList.remove('cinema-reveal');
    for(const target of revealTargets)target.classList.add('is-visible');
  };
  preference.addEventListener?.('change',event=>{if(event.matches)disable();});
  // If a visitor finds the page via an in-page search or restores it from BFCache,
  // never replay previously unseen entrance effects over restored content.
  window.addEventListener('pageshow',event=>{if(event.persisted)disable();});
  root.classList.add('cinema-reveal');
}
