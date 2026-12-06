import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const home = read('src/pages/index.astro');
const styles = read('src/styles/global.css');
const motion = read('src/scripts/home-cinema.ts');

test('immersive prototype keeps the carousel and all existing homepage destinations', () => {
  for (const text of ['<HeroCarousel />', 'Your place<br/><em>downtown.</em>', 'TVs to catch the game', 'watch the game on one of our TVs', 'Pool</span><span>Darts</span><span>Sports on TV', "urlPath('menu/')", "urlPath('visit/')", "urlPath('gallery/')", "urlPath('about/')", 'events.length > 0', 'featured.map']) {
    assert.ok(home.includes(text), 'Homepage must keep: ' + text);
  }
});

test('prototype uses varied photographic compositions, not the previous repeated split template', () => {
  for (const text of ['cinema-hero-background', 'cinema-hero-carousel-wrap', 'cinema-intro', 'cinema-drinks-photos', 'cinema-experience-bg', 'cinema-gallery-collage', 'cinema-visit-photo']) {
    assert.ok(home.includes(text), 'Missing visual composition: ' + text);
    assert.ok(styles.includes(text), 'Missing visual CSS: ' + text);
  }
});

test('menu preview stays honest and live-menu behavior is preserved', () => {
  assert.match(home, /\{demo \? \(/);
  assert.match(home, /menu-preview-feature/);
  assert.match(home, /featured\.map/);
  assert.match(home, /Menu in progress/);
  assert.doesNotMatch(home, /Example: Citrus & Soda/);
});

test('homepage reveal animation respects reduced-motion preferences and degrades without IntersectionObserver', () => {
  assert.match(home, /home-cinema\.ts/);
  assert.match(motion, /prefers-reduced-motion: reduce/);
  assert.match(motion, /IntersectionObserver/);
  assert.match(styles, /prefers-reduced-motion:reduce/);
});
