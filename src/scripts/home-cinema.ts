// Homepage-only progressive enhancement. Other pages and the hero carousel are unchanged.
const revealTargets = [...document.querySelectorAll<HTMLElement>('[data-reveal]')];
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (revealTargets.length && !reduceMotion && 'IntersectionObserver' in window) {
  // Start enhancement only after initial paint and observer registration.
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target);
    }
  }, { threshold: 0.08, rootMargin: '0px 0px 100px 0px' });
  for (const target of revealTargets) {
    if (target.getBoundingClientRect().top < window.innerHeight + 100) target.classList.add('is-visible');
    observer.observe(target);
  }
  document.documentElement.classList.add('cinema-reveal');
}
