/** Pure, cyclic positioning for the six-photo hero stack. */
export function wrapSlide(index, count) {
  if (!Number.isInteger(count) || count < 1) throw new RangeError('Carousel needs at least one photo');
  return ((index % count) + count) % count;
}

export function stackPosition(index, active, count) {
  const offset = wrapSlide(index - active, count);
  if (offset === 0) return 'active';
  if (offset === 1) return 'next';
  if (offset === 2) return 'next-two';
  if (offset === count - 1) return 'prev';
  if (offset === count - 2) return 'prev-two';
  return 'far';
}
