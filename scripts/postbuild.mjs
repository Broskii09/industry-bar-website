import fs from 'node:fs';
import path from 'node:path';
import { buildSettings } from '../src/lib/build-settings.js';
import { secureDocument, hasNoIndex } from '../src/lib/html-policy.js';

if (fs.existsSync('.env') && typeof process.loadEnvFile === 'function') process.loadEnvFile('.env');
const root=path.resolve('dist');
const {site,base,allow}=buildSettings();
if (!fs.existsSync(root)) throw new Error('Missing dist/ directory; run Astro build first');
const htmlFiles=[];
function walk(dir){
 for(const file of fs.readdirSync(dir,{withFileTypes:true})){
  const full=path.join(dir,file.name);
  if(file.isDirectory())walk(full);
  else if(file.name.endsWith('.html'))htmlFiles.push(full);
 }
}
walk(root);
const urls=[];
for(const file of htmlFiles){
 const html=fs.readFileSync(file,'utf8');
 if(!allow&&!hasNoIndex(html))throw new Error('Preview document missing noindex: '+path.relative(root,file));
 if(allow&&path.basename(file)==='index.html'&&!hasNoIndex(html)){
  const dir=path.dirname(path.relative(root,file)).replaceAll('\\','/');
  const expected=new URL(base+(dir==='.'?'':dir+'/'),site).href;
  const canonical=html.match(/<link\b(?=[^>]*\brel=["']canonical["'])[^>]*\bhref=["']([^"']+)["']/i)?.[1];
  if(canonical!==expected)throw new Error('Canonical mismatch: '+path.relative(root,file));
  urls.push(expected);
 }
 fs.writeFileSync(file,secureDocument(html));
}
const esc=v=>v.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const sitemap=path.join(root,'sitemap.xml');
if(allow){
 fs.writeFileSync(sitemap,'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+urls.sort().map(x=>'  <url><loc>'+esc(x)+'</loc></url>').join('\n')+'\n</urlset>\n');
}else fs.rmSync(sitemap,{force:true});
// Crawlers must be able to read HTML noindex. Preview is not a privacy boundary.
fs.writeFileSync(path.join(root,'robots.txt'),allow?'User-agent: *\nAllow: /\nSitemap: '+new URL(base+'sitemap.xml',site).href+'\n':'User-agent: *\nAllow: /\n');
fs.writeFileSync(path.join(root,'.nojekyll'),'');
console.log('Secured '+htmlFiles.length+' HTML documents; '+(allow?urls.length+' indexable sitemap URLs':'preview noindex; no sitemap advertised'));
