import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';

const origin = 'http://127.0.0.1:4321/industry-bar-website/';
const widths = [390, 768, 1024, 1440];
const pages = ['', 'menu/', 'about/', 'gallery/', 'visit/'];
const failures = [];
await mkdir('qa-screenshots', { recursive: true });
const browser = await chromium.launch({ headless: true });
try {
 for (const width of widths) {
  const context = await browser.newContext({ viewport: { width, height: 900 }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  for (const path of pages) {
   const label = path || 'home';
   try {
    const response = await page.goto(origin + path, { waitUntil: 'domcontentloaded', timeout: 30000 });
    assert.equal(response?.status(), 200, label + ' HTTP status');
    await page.waitForTimeout(250);
    const metrics = await page.evaluate(() => {
      const doc = document.documentElement;
      const body = document.body;
      const title = document.querySelector('h1');
      return { viewport: window.innerWidth, scroll: Math.max(doc.scrollWidth, body.scrollWidth), title: !!title, imageBroken: [...document.querySelectorAll('img')].filter(im => im.getAttribute('src') && im.complete && im.naturalWidth === 0).map(im => im.getAttribute('src')) };
    });
    assert.ok(metrics.title, label + ' must have h1');
    assert.ok(metrics.scroll <= metrics.viewport + 2, label + ' horizontal overflow at ' + width + ': ' + JSON.stringify(metrics));
    assert.equal(metrics.imageBroken.length, 0, label + ' broken loaded images: ' + metrics.imageBroken);
    if (path === 'visit/') {
      assert.equal(await page.locator('.hours-list-row').count(), 7);
      assert.equal(await page.locator('.hours-list-row').first().innerText().then(s => s.includes('4:00 PM') && s.includes('3:00 AM')), true);
      assert.equal(await page.locator('.hours-list-row').last().innerText().then(s => s.includes('2:00 PM') && s.includes('3:00 AM')), true);
      assert.equal(await page.locator('iframe[loading="lazy"]').count(), 1);
    }
    if (path === 'menu/') {
      assert.equal(await page.locator('.menu-coming-soon').count(), 1);
      assert.equal(await page.locator('.menu-item').count(), 0);
    }
    if (path === '' || path === 'visit/') await page.screenshot({ path: 'qa-screenshots/' + (label === 'home' ? 'home' : 'visit') + '-' + width + '.png', fullPage: true });
    console.log('PASS', width, label, 'no-overflow, h1, images');
   } catch (error) {
    failures.push(width + ' ' + label + ': ' + error.message);
    console.error('FAIL', width, label, error.message);
   }
  }
  try {
   await page.goto(origin, { waitUntil: 'domcontentloaded' });
   const prev = await page.locator('[data-hero-count]').innerText();
   await page.locator('[data-hero-next]').click();
   const next = await page.locator('[data-hero-count]').innerText();
   assert.notEqual(next, prev, 'Carousel next should advance');
   if (width <= 820) {
    const toggle = page.locator('#nav-toggle');
    await toggle.click();
    assert.equal(await toggle.getAttribute('aria-expanded'), 'true');
    assert.equal(await page.locator('#mobile-nav').isVisible(), true);
    await page.keyboard.press('Escape');
    assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
    assert.equal(await page.locator('#mobile-nav').isVisible(), false);
   }
   await page.goto(origin + 'gallery/', { waitUntil: 'domcontentloaded' });
   await page.locator('[data-gallery-src]').first().click();
   assert.equal(await page.locator('#gallery-dialog').evaluate(e => e.open), true);
   await page.locator('[data-dialog-close]').click();
   assert.equal(await page.locator('#gallery-dialog').evaluate(e => e.open), false);
   console.log('PASS', width, 'carousel, nav, gallery interactions');
  } catch (error) {
   failures.push(width + ' interactions: ' + error.message);
   console.error('FAIL', width, 'interactions', error.message);
  }
  await context.close();
 }
} finally { await browser.close(); }
if (failures.length) { console.error('\nQA FAILURES\n' + failures.join('\n')); process.exitCode = 1; }
else console.log('\nALL BROWSER QA CHECKS PASSED');
