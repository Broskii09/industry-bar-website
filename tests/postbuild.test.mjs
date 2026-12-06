import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,existsSync,rmSync} from 'node:fs';
import path from 'node:path';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const post=fileURLToPath(new URL('../scripts/postbuild.mjs',import.meta.url));
function fixture(fn){
 const root=mkdtempSync(path.join(tmpdir(),'industry-postbuild-'));
 const put=(name,html)=>{const file=path.join(root,'dist',name);mkdirSync(path.dirname(file),{recursive:true});writeFileSync(file,html);};
 const get=name=>readFileSync(path.join(root,'dist',name),'utf8');
 const run=env=>spawnSync(process.execPath,[post],{cwd:root,encoding:'utf8',env:{...process.env,SITE_MODE:'preview',PUBLIC_ALLOW_INDEXING:'false',BASE_PATH:'/bar/',SITE_URL:'https://example.com',MENU_CSV_URL:'',...env}});
 try{fn({put,get,run,root});}finally{rmSync(root,{recursive:true,force:true});}
}
const html=(url,noindex=false)=>'<html><head><meta charset="utf-8">'+(noindex?'<meta name="robots" content="noindex, follow">':'')+'<link rel="canonical" href="'+url+'"><script>void 0;</script></head><body>QA</body></html>';
test('preview output fails closed on missing noindex and never emits a sitemap',()=>fixture(({put,get,run,root})=>{
 put('index.html',html('https://example.com/bar/'));
 assert.notEqual(run({}).status,0);
 put('index.html',html('https://example.com/bar/',true));
 put('sitemap.xml','old');
 const r=run({});
 assert.equal(r.status,0,r.stderr);
 assert.equal(existsSync(path.join(root,'dist/sitemap.xml')),false);
 assert.match(get('index.html'),/Content-Security-Policy/);
 assert.doesNotMatch(get('robots.txt'),/Disallow: \/|Sitemap:/);
}));
test('production sitemap contains only indexable canonical pages, not errors or expired events',()=>fixture(({put,get,run})=>{
 put('index.html',html('https://example.com/bar/'));
 put('menu/index.html',html('https://example.com/bar/menu/'));
 put('events/past/index.html',html('https://example.com/bar/events/past/',true));
 put('404.html',html('https://example.com/bar/404.html',true));
 const env={SITE_MODE:'production',PUBLIC_ALLOW_INDEXING:'true',MENU_CSV_URL:'https://docs.google.com/spreadsheets/d/e/fixture/pub?output=csv'};
 const r=run(env);assert.equal(r.status,0,r.stderr);
 const sitemap=get('sitemap.xml');
 assert.match(sitemap,/<loc>https:\/\/example.com\/bar\/<\/loc>/);
 assert.match(sitemap,/<loc>https:\/\/example.com\/bar\/menu\/<\/loc>/);
 assert.doesNotMatch(sitemap,/past|404/);
 put('menu/index.html',html('https://wrong.example/menu/'));
 assert.notEqual(run(env).status,0);
}));
