import test from 'node:test';
import assert from 'node:assert/strict';
import { stackPosition, wrapSlide } from '../src/lib/hero-carousel.js';

test('carousel wraps forward and backward without losing slides', () => {
  assert.equal(wrapSlide(6, 6), 0);
  assert.equal(wrapSlide(-1, 6), 5);
  assert.equal(wrapSlide(14, 6), 2);
});

test('carousel assigns distinct foreground and depth positions', () => {
  assert.deepEqual(
    Array.from({ length: 6 }, (_, i) => stackPosition(i, 0, 6)),
    ['active', 'next', 'next-two', 'far', 'prev-two', 'prev']
  );
});

test('carousel reshuffles photo roles cyclically', () => {
  assert.equal(stackPosition(1, 1, 6), 'active');
  assert.equal(stackPosition(0, 1, 6), 'prev');
  assert.equal(stackPosition(5, 0, 6), 'prev');
  assert.equal(stackPosition(0, 5, 6), 'next');
  assert.equal(stackPosition(5, 5, 6), 'active');
});
