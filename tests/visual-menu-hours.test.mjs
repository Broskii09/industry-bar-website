import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const home = read('src/pages/index.astro');
const menu = read('src/pages/menu.astro');
const visit = read('src/pages/visit.astro');
const site = JSON.parse(read('src/data/site.json'));
const styles = read('src/styles/global.css');

test('demo homepage shows photography without rendering fictional cocktail names', () => {
  assert.match(home, /\{demo \? <>/);
  assert.match(home, /featured-gallery/);
  assert.match(home, /featured\.map\(\(item, index\)/);
  assert.match(home, /not an available drink list/);
  assert.match(home, /<\/> : <div class="featured-grid">/);
});

test('demo menu hides item search and maintains the real Google Sheets menu path', () => {
  assert.match(menu, /\{demo \? <div class="menu-photo-preview"/);
  assert.match(menu, /: drinks\.length > 0 \? <>/);
  assert.match(menu, /drinks\.map\(item/);
  assert.match(menu, /id="menu-search"/);
  assert.match(menu, /not a list of drinks available for purchase/);
});

test('hours link uses the owner-provided Google Business Profile without hardcoded times', () => {
  assert.equal(site.googleBusinessProfile, 'https://maps.app.goo.gl/j4dMSNQJsBLusHBMA');
  assert.match(visit, /href=\{site\.googleBusinessProfile\}/);
  assert.match(visit, /View current hours on Google Maps/);
  assert.doesNotMatch(visit, /Hours coming soon/);
  assert.match(visit, /loading="lazy"/);
  assert.match(visit, /<FacebookLink/);
});

test('responsive polish retains navigation and existing structured layout', () => {
  assert.match(styles, /min-width:821px/);
  assert.match(styles, /\.header-inner\{grid-template-columns:150px minmax\(0,1fr\) 175px/);
  assert.match(styles, /\.menu-photo-preview/);
  assert.match(styles, /\.featured-gallery/);
});
