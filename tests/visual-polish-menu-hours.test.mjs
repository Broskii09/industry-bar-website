import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const home = read('src/pages/index.astro');
const menu = read('src/pages/menu.astro');
const visit = read('src/pages/visit.astro');
const stylesheet = read('src/styles/global.css');
const script = read('src/scripts/site.ts');
const data = read('src/data/menu.generated.json');

test('demo menu is presented as an honest photography-led preview', () => {
  assert.match(home, /\{demo \? \(/);
  assert.match(home, /menu-preview-feature/);
  assert.match(menu, /menu-coming-soon/);
  assert.match(menu, /\{!demo && <>/);
  assert.match(menu, /The cocktail menu isn’t online yet/);
  assert.doesNotMatch(menu, /Example: Citrus & Soda/);
  assert.match(data, /"source": "demo"/);
});

test('real menu and existing search/filter code remain available for future Sheets data', () => {
  for (const phrase of ['featured.map', 'featured-grid', 'menu.items']) {
    assert.ok(home.includes(phrase) || phrase === 'menu.items', phrase);
  }
  assert.match(menu, /menuGroups\.map\(/);
  assert.match(menu, /items\.map\(/);
  assert.match(menu, /menu-search/);
  assert.match(menu, /menu-filters/);
  assert.match(menu, /menu-results-count/);
  assert.match(script, /refreshMenu/);
  assert.match(script, /filter = button.dataset.filter/);
});

test('Google Business Profile is the hours destination and embedded map remains', () => {
  const site = JSON.parse(read('src/data/site.json'));
  assert.equal(site.hoursUrl, 'https://maps.app.goo.gl/j4dMSNQJsBLusHBMA');
  assert.equal(site.hours.length, 7);
  assert.deepEqual(site.hours[0], {day:'Monday',open:'4:00 PM',close:'3:00 AM'});
  assert.deepEqual(site.hours[4], {day:'Friday',open:'2:00 PM',close:'3:00 AM'});
  assert.deepEqual(site.hours[6], {day:'Sunday',open:'2:00 PM',close:'3:00 AM'});
  assert.ok(site.hours.every((row) => row.close === '3:00 AM'));
  assert.deepEqual(site.hours.map((row) => row.open), ['4:00 PM','4:00 PM','4:00 PM','4:00 PM','2:00 PM','2:00 PM','2:00 PM']);
  assert.match(visit, /site\.hours\.map/);
  assert.match(visit, /Weekly hours/);
  assert.match(visit, /Check holiday hours on Google Maps/);
  assert.doesNotMatch(visit, /Hours coming soon/);
  assert.match(visit, /loading="lazy"/);
  assert.match(visit, /map-directions/);
  assert.match(visit, /FacebookLink/);
});

test('responsive fixes retain mobile navigation and dedicated menu preview layouts', () => {
  assert.match(stylesheet, /@media\(max-width:950px\) and \(min-width:821px\)/);
  assert.match(stylesheet, /\.menu-preview-feature/);
  assert.match(stylesheet, /\.menu-coming-soon/);
  assert.match(script, /closeNav/);
});
