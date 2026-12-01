import { stackPosition, wrapSlide } from '../lib/hero-carousel.js';

const carousel = document.querySelector<HTMLElement>('[data-hero-carousel]');

if (carousel) {
  const stage = carousel.querySelector<HTMLElement>('[data-hero-stage]');
  const cards = Array.from(carousel.querySelectorAll<HTMLButtonElement>('[data-hero-card]'));
  const count = carousel.querySelector<HTMLElement>('[data-hero-count]');
  const caption = carousel.querySelector<HTMLElement>('[data-hero-caption]');
  const previous = carousel.querySelector<HTMLButtonElement>('[data-hero-prev]');
  const next = carousel.querySelector<HTMLButtonElement>('[data-hero-next]');
  let active = 0;
  let pointerStart: { id: number; x: number; y: number } | null = null;
  let suppressClick = false;

  function show(index: number) {
    active = wrapSlide(index, cards.length);
    cards.forEach((card, i) => {
      const position = stackPosition(i, active, cards.length);
      card.dataset.position = position;
      card.tabIndex = position === 'active' || position === 'next' || position === 'prev' ? 0 : -1;
      card.setAttribute('aria-hidden', position === 'far' ? 'true' : 'false');
      card.setAttribute('aria-pressed', String(position === 'active'));
      card.setAttribute(
        'aria-label',
        position === 'active'
          ? 'Shuffle to the next photo (currently ' + (card.dataset.photoLabel || 'Industry Bar') + ')'
          : 'Show ' + (card.dataset.photoLabel || 'Industry Bar') + ' photo'
      );
    });
    if (count) count.textContent = String(active + 1).padStart(2, '0') + ' / ' + String(cards.length).padStart(2, '0');
    if (caption) caption.textContent = cards[active]?.dataset.photoLabel || '';
  }

  previous?.addEventListener('click', () => show(active - 1));
  next?.addEventListener('click', () => show(active + 1));

  stage?.addEventListener('click', event => {
    const target = event.target instanceof Element ? event.target.closest<HTMLButtonElement>('[data-hero-card]') : null;
    if (!target) return;
    if (suppressClick) {
      event.preventDefault();
      suppressClick = false;
      return;
    }
    const index = Number(target.dataset.index);
    if (Number.isInteger(index)) show(index === active ? active + 1 : index);
  });

  carousel.addEventListener('keydown', event => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      show(active + 1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      show(active - 1);
    }
  });

  stage?.addEventListener('dragstart', event => event.preventDefault());
  stage?.addEventListener('pointerdown', event => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    pointerStart = { id: event.pointerId, x: event.clientX, y: event.clientY };
  });
  window.addEventListener('pointermove', event => {
    if (!pointerStart || event.pointerId !== pointerStart.id || !stage) return;
    const dx = event.clientX - pointerStart.x;
    const dy = event.clientY - pointerStart.y;
    if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      stage.classList.add('is-dragging');
      carousel.style.setProperty('--hero-drag', Math.max(-65, Math.min(65, dx * 0.36)) + 'px');
    }
  }, { passive: true });

  function resetDrag() {
    pointerStart = null;
    stage?.classList.remove('is-dragging');
    carousel?.style.removeProperty('--hero-drag');
  }
  window.addEventListener('pointerup', event => {
    if (!pointerStart || event.pointerId !== pointerStart.id) return;
    const dx = event.clientX - pointerStart.x;
    const dy = event.clientY - pointerStart.y;
    if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.15) {
      suppressClick = true;
      window.setTimeout(() => { suppressClick = false; }, 300);
      show(active + (dx < 0 ? 1 : -1));
    }
    resetDrag();
  });
  window.addEventListener('pointercancel', resetDrag);
  show(0);
}
