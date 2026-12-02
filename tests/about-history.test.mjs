import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const about = readFileSync(new URL('../src/pages/about.astro', import.meta.url), 'utf8');

test('owner-supplied Industry Bar history is present on the About page', () => {
  for (const detail of ['October 2024', 'May 2024', 'McCurdy building', 'Myriad Brewing', 'Newburgh', 'Jamie and Jason Elliot', '3:00 a.m.', 'Ally and Zane met in 2020']) {
    assert.ok(about.includes(detail), 'Missing About detail: ' + detail);
  }
});

test('About page retains photography and gallery link', () => {
  for (const detail of ['slug="team-bar"', 'slug="pool-together"', 'slug="darts-wide"', "urlPath('gallery/')"]) {
    assert.ok(about.includes(detail), 'Missing existing About feature: ' + detail);
  }
});
