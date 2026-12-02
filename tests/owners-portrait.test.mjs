import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { existsSync, statSync } from 'node:fs';

const page = readFileSync(new URL('../src/pages/about.astro', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/styles/global.css', import.meta.url), 'utf8');
const portrait = new URL('../src/assets/owners-ally-zane.jpg', import.meta.url);

test('the owners portrait uses the approved 3708 image and responsive Astro Picture', () => {
  assert.ok(existsSync(portrait));
  assert.ok(statSync(portrait).size > 50_000);
  assert.match(page, /import \{ Picture \} from 'astro:assets'/);
  assert.match(page, /src=\{ownersPortrait\}/);
  assert.match(page, /formats=\{\['webp'\]\}/);
  assert.match(page, /widths=\{\[480, 768, 1080\]\}/);
  assert.match(page, /alt="Industry Bar owners Ally and Zane standing together inside Industry Bar"/);
});

test('owners portrait sits above the existing owner story on mobile', () => {
  const photoAt = page.indexOf('<figure class="owners-portrait">');
  const bodyAt = page.indexOf('Ally and Zane met in 2020');
  assert.ok(photoAt >= 0 && bodyAt > photoAt);
  assert.match(css, /\.owners-portrait\{[^}]*aspect-ratio:1/);
  assert.match(css, /\.owners-portrait img\{object-fit:cover/);
  assert.match(css, /\.menu-end-grid,\.story-grid,\.visit-grid\{grid-template-columns:1fr;gap:50px\}/);
});

test('About page preserves previous history, hero and gallery', () => {
  for(const detail of ['October 2024','McCurdy building','Ally and Zane met in 2020','slug="team-bar"','slug="pool-together"','slug="darts-wide"', "urlPath('gallery/')"]){
    assert.ok(page.includes(detail), 'Expected existing About feature: '+detail);
  }
});
