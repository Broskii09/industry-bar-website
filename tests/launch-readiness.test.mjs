import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildSettings} from '../src/lib/build-settings.js';
import {photoInfo,dimensions} from '../src/lib/photo-info.js';
import {IMAGE_SLUGS} from '../scripts/sync-sheets.mjs';
import {documentPolicy,secureDocument,hasNoIndex} from '../src/lib/html-policy.js';
import {createHash} from 'node:crypto';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('production indexing must be explicit and use a real HTTPS origin and menu feed',()=>{
 assert.deepEqual(buildSettings({}),{site:'http://localhost:4321',base:'/',mode:'preview',allow:false});
 assert.throws(()=>buildSettings({PUBLIC_ALLOW_INDEXING:'true'}),/Indexing requires/);
 assert.throws(()=>buildSettings({SITE_MODE:'production',PUBLIC_ALLOW_INDEXING:'true',MENU_CSV_URL:'x',SITE_URL:'http://localhost:4321'}),/Indexing requires/);
 assert.equal(buildSettings({SITE_MODE:'production',PUBLIC_ALLOW_INDEXING:'true',MENU_CSV_URL:'x',SITE_URL:'https://example.com',BASE_PATH:'/bar/'}).allow,true);
 for(const base of ['//','/../','https://example.com','/foo?x=1','/foo//bar'])assert.throws(()=>buildSettings({BASE_PATH:base}));
});
test('photo metadata uses true dimensions and verified derivative widths',()=>{
 for(const slug of IMAGE_SLUGS){
  const info=photoInfo(slug);
  assert.ok(info.width>0&&info.height>0);
  assert.ok(info.variants.length>=1);
  assert.equal(new Set(info.variants.map(v=>v.width)).size,info.variants.length);
  for(const v of info.variants)assert.deepEqual(dimensions(readFileSync(new URL('../public/images/'+v.file,import.meta.url))),{width:v.width,height:v.height});
 }
 assert.throws(()=>photoInfo('../secret'),/Invalid photo key/);
});
test('static CSP hashes inline scripts without allowing arbitrary inline JS',()=>{
 const script='console.log("test")';
 const html='<html><head><script>'+script+'</script><script src="/a.js"></script></head><body></body></html>';
 const hash=createHash('sha256').update(script).digest('base64');
 const policy=documentPolicy(html);
 assert.ok(policy.includes("'sha256-"+hash+"'"));
 assert.doesNotMatch(policy,/script-src[^;]*unsafe-inline/);
 assert.match(policy,/frame-src https:\/\/maps\.google\.com https:\/\/www\.google\.com/);
 const out=secureDocument(html);
 assert.ok(out.indexOf('Content-Security-Policy')<out.indexOf('<script>'));
 assert.equal(secureDocument(out),out);
 assert.equal(hasNoIndex('<meta name="robots" content="noindex, follow">'),true);
 assert.equal(hasNoIndex('<meta name="robots" content="index, follow">'),false);
});
test('local business schema uses approved hours, permanent business id and canonical content',()=>{
 const layout=read('src/layouts/SiteLayout.astro');
 assert.match(layout,/openingHoursSpecification: site\.hours\.map/);
 assert.match(layout,/sameAs: \[site\.facebook, site\.instagram, site\.tiktok\]/);
 assert.match(layout,/siteHome \+ '#industry-bar'/);
 assert.match(read('src/pages/404.astro'),/noIndexPage=\{true\}/);
 assert.match(read('src/pages/404.astro'),/canonicalPath=\{urlPath\('404\.html'\)\}/);
 assert.match(read('src/pages/events/[slug].astro'),/schema=\{past \? null : schema\}/);
 assert.match(read('scripts/postbuild.mjs'),/!hasNoIndex\(html\)/);
});
