import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('public page headlines are direct rather than repeating a decorative slogan pattern',()=>{
 const pages={index:'Industry Bar',menu:'Menu',about:'Our story',gallery:'Gallery',visit:'Visit'};
 for(const [page,title] of Object.entries(pages)){
  const html=read('src/pages/'+page+'.astro');
  assert.match(html,new RegExp('<h1[^>]*>'+title+'</h1>'));
  assert.doesNotMatch(html,/No big production|Good drinks, good company|Pull up <em>a chair|More than <em>just drinks|Come <em>see us|A little competition|dream business to life|passion for creating fun/);
 }
});
test('footer derives grouped hours from authoritative site data and preserves practical links',()=>{
 const footer=read('src/components/Footer.astro');
 assert.match(footer,/of site\.hours/);
 assert.match(footer,/last\.open === open && last\.close === close/);
 assert.match(footer,/footer-hours/);
 assert.match(footer,/urlPath\('menu\/'\)/);
 assert.match(footer,/FacebookLink/);
 assert.doesNotMatch(footer,/We'll see you/);
});
test('direct navigation and full visit page are distinct actions; missing parking stays unpublished',()=>{
 const header=read('src/components/Header.astro');
 const visit=read('src/pages/visit.astro');
 assert.match(header,/href=\{directionsUrl\}/);
 assert.match(header,/'\/visit\/', 'Visit'/);
 assert.match(visit,/site\.parking &&/);
 assert.match(visit,/<iframe src=\{mapEmbed\}/);
 assert.match(visit,/href=\{maps\}/);
});
