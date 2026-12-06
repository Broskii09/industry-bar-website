import { stackPosition, wrapSlide } from '../lib/hero-carousel.js';

const carousel = document.querySelector<HTMLElement>('[data-hero-carousel]');

if (carousel) {
  const stage = carousel.querySelector<HTMLElement>('[data-hero-stage]');
  const cards = Array.from(carousel.querySelectorAll<HTMLButtonElement>('[data-hero-card]'));
  const count = carousel.querySelector<HTMLElement>('[data-hero-count]');
  const caption = carousel.querySelector<HTMLElement>('[data-hero-caption]');
  const previous = carousel.querySelector<HTMLButtonElement>('[data-hero-prev]');
  const next = carousel.querySelector<HTMLButtonElement>('[data-hero-next]');
  const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
  let active = 0;
  let gesture: { id: number; x: number; y: number; axis: 'pending' | 'horizontal' | 'vertical' } | null = null;
  let suppressClickUntil = 0;
  let frame = 0;
  let offset = 0;

  function show(index: number) {
    if (!cards.length) return;
    active = wrapSlide(index, cards.length);
    const focusedCard = cards.find(card => card === document.activeElement);
    // Move focus before the old control becomes non-tabbable or aria-hidden.
    if (focusedCard && !['active','next','prev'].includes(stackPosition(cards.indexOf(focusedCard), active, cards.length))) {
      const incoming = cards[active];
      incoming.setAttribute('aria-hidden','false');
      incoming.tabIndex = 0;
      incoming.focus({preventScroll:true});
    }
    cards.forEach((card, i) => {
      const position = stackPosition(i, active, cards.length);
      card.dataset.position = position;
      card.tabIndex = position === 'active' || position === 'next' || position === 'prev' ? 0 : -1;
      card.setAttribute('aria-hidden', position === 'far' ? 'true' : 'false');
      card.setAttribute('aria-pressed', String(position === 'active'));
      card.setAttribute('aria-label', position === 'active'
        ? 'Next photo (current: ' + (card.dataset.photoLabel || 'Industry Bar') + ')'
        : 'Show photo: ' + (card.dataset.photoLabel || 'Industry Bar'));
    });
    if (count) count.textContent = String(active + 1).padStart(2, '0') + ' / ' + String(cards.length).padStart(2, '0');
    if (caption) caption.textContent = cards[active]?.dataset.photoLabel || '';
  }

  previous?.addEventListener('click', () => show(active - 1));
  next?.addEventListener('click', () => show(active + 1));
  stage?.addEventListener('click', event => {
    const target = event.target instanceof Element ? event.target.closest<HTMLButtonElement>('[data-hero-card]') : null;
    if (!target) return;
    // Suppress only the compatibility click belonging to a completed drag, not keyboard activation.
    if (event.detail > 0 && performance.now() < suppressClickUntil) {
      event.preventDefault();
      suppressClickUntil = 0;
      return;
    }
    const index = Number(target.dataset.index);
    if (Number.isInteger(index)) show(index === active ? active + 1 : index);
  });
  carousel.addEventListener('keydown', event => {
    const destination = event.key === 'ArrowRight' ? active + 1
      : event.key === 'ArrowLeft' ? active - 1
      : event.key === 'Home' ? 0
      : event.key === 'End' ? cards.length - 1 : null;
    if (destination !== null) {
      event.preventDefault();
      show(destination);
    }
  });

  function queueDrag(dx: number) {
    if (preference.matches) return;
    offset = Math.max(-65, Math.min(65, dx * .36));
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      carousel?.style.setProperty('--hero-drag', offset + 'px');
    });
  }
  function resetDrag() {
    gesture = null;
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    offset = 0;
    stage?.classList.remove('is-dragging');
    carousel?.style.removeProperty('--hero-drag');
  }

  stage?.addEventListener('dragstart', event => event.preventDefault());
  stage?.addEventListener('pointerdown', event => {
    if (!event.isPrimary || gesture || (event.pointerType === 'mouse' && event.button !== 0)) return;
    suppressClickUntil = 0;
    gesture = {id:event.pointerId,x:event.clientX,y:event.clientY,axis:'pending'};
  });
  window.addEventListener('pointermove', event => {
    if (!gesture || event.pointerId !== gesture.id || !stage) return;
    const dx = event.clientX - gesture.x;
    const dy = event.clientY - gesture.y;
    if (gesture.axis === 'pending' && Math.max(Math.abs(dx),Math.abs(dy)) >= 10) {
      if (Math.abs(dx) > Math.abs(dy)*1.2) gesture.axis = 'horizontal';
      else if (Math.abs(dy) >= Math.abs(dx)) gesture.axis = 'vertical';
    }
    if (gesture.axis === 'horizontal' && !preference.matches) {
      stage.classList.add('is-dragging');
      queueDrag(dx);
    }
  }, {passive:true});
  window.addEventListener('pointerup', event => {
    if (!gesture || event.pointerId !== gesture.id) return;
    const dx = event.clientX - gesture.x;
    const dy = event.clientY - gesture.y;
    const horizontal = gesture.axis === 'horizontal' || (gesture.axis === 'pending' && Math.abs(dx)>Math.abs(dy)*1.2);
    const advance = horizontal && Math.abs(dx)>42 && Math.abs(dx)>Math.abs(dy)*1.15;
    const moved = horizontal && Math.abs(dx)>=10 || gesture.axis==='vertical';
    resetDrag();
    if (moved) suppressClickUntil = performance.now()+350;
    if (advance) show(active + (dx<0?1:-1));
  });
  window.addEventListener('pointercancel', event => {
    if (gesture?.id === event.pointerId) resetDrag();
  });
  window.addEventListener('blur', resetDrag);
  document.addEventListener('visibilitychange', () => { if(document.hidden) resetDrag(); });
  preference.addEventListener?.('change', resetDrag);
  show(0);
}
