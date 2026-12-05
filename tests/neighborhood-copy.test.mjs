import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');

test('homepage has the neighborhood bar identity and sports alongside pool and darts',()=>{
 const home=src('src/pages/index.astro');
 assert.match(home,/Your place<br\/><em>downtown\.<\/em>/);
 assert.match(home,/Shoot some pool, play darts, or catch the game on one of our TVs/);
 assert.match(home,/Sports on TV/);
});
test('Facebook URL and icon are shared across navigation, footer, and visit page',()=>{
 const site=JSON.parse(src('src/data/site.json'));
 assert.equal(site.facebook,'https://www.facebook.com/share/1AQEXfMAya/');
 for(const path of ['src/components/Header.astro','src/components/Footer.astro','src/pages/visit.astro']){
  const component=src(path);
  assert.match(component,/FacebookIcon/);
  assert.match(component,/site\.facebook/);
  assert.match(component,/rel="noopener noreferrer"/);
 }
});
test('visit map is lazy and accessible with an external directions fallback',()=>{
 const visit=src('src/pages/visit.astro');
 assert.match(visit,/<iframe[^>]*title="Google Maps location of Industry Bar/);
 assert.match(visit,/<iframe[^>]*loading="lazy"/);
 assert.match(visit,/referrerpolicy="no-referrer-when-downgrade"/);
 assert.match(visit,/Get directions ↗/);
 assert.doesNotMatch(src('src/scripts/site.ts'),/#load-map/);
});
test('founder history, photo, and menu controls remain intact',()=>{
 const about=src('src/pages/about.astro');
 for(const fact of ['October 2024','May 2024','Myriad Brewing','Ally and Zane met in 2020','owners-ally-zane.jpg'])assert.match(about,new RegExp(fact));
 const menu=src('src/pages/menu.astro');
 assert.match(menu,/id="menu-search"/);
 assert.match(menu,/id="menu-filters"/);
});
