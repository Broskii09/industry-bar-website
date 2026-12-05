import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const home = read('src/pages/index.astro');
const about = read('src/pages/about.astro');
const visit = read('src/pages/visit.astro');
const social = read('src/components/FacebookLink.astro');
const header = read('src/components/Header.astro');
const footer = read('src/components/Footer.astro');
const site = JSON.parse(read('src/data/site.json'));

test('home shows neighborhood bar positioning and sports on existing games section', () => {
  assert.match(home, /Your place<br\/><em>downtown\.<\/em>/);
  assert.match(home, /TVs to catch the game/);
  assert.match(home, /watch the game on one of our TVs/i);
  assert.match(home, /Pool<\/span><span>Darts<\/span><span>Sports on TV/);
});

test('Facebook URL stays centralized for header, mobile, footer, and Visit page', () => {
  assert.equal(site.facebook, 'https://www.facebook.com/share/1AQEXfMAya/');
  assert.match(social, /href=\{site\.facebook\}/);
  assert.match(header, /header-social/);
  assert.match(header, /mobile-facebook/);
  assert.match(footer, /<FacebookLink /);
  assert.match(visit, /<FacebookLink /);
});

test('Visit map has lazy iframe and independent directions link', () => {
  assert.match(visit, /<iframe src=\{mapEmbed\}/);
  assert.match(visit, /loading="lazy"/);
  assert.match(visit, /title="Google Map showing Industry Bar/);
  assert.match(visit, /class="map-directions"/);
  assert.match(visit, /href=\{maps\}/);
  assert.doesNotMatch(visit, /id="load-map"/);
});

test('owner-supplied story and portrait remain', () => {
  for (const phrase of ['Industry Bar opened in October 2024', 'In May 2024', 'Ally and Zane met in 2020', 'owners-portrait', 'ownersPortrait']) {
    assert.ok(about.includes(phrase), phrase);
  }
});
