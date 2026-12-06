/**
 * Local-only preview of a private CSV snapshot. No Google, GitHub or deploy calls.
 * Run with Node 24 and npm ci already completed.
 */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {spawnSync,spawn} from 'node:child_process';
import {parseCsv,mapMenu,writePrepared} from './sync-sheets.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
export function preparePrivateMenu(csv,{includeDrafts=false}={}){
 const rows=parseCsv(csv,'Cocktails').filter(row=>String(row.id||'').trim()||String(row.name||'').trim());
 // Validate original publication flags first, then allow a temporary preview override.
 const approved=mapMenu(rows);
 const items=includeDrafts?mapMenu(rows.map(row=>({...row,published:'TRUE'}))):approved;
 return [['menu.generated.json',{source:'private-review',generatedAt:new Date().toISOString(),items}],
 ['food.generated.json',{source:'none',generatedAt:null,items:[]}],
 ['events.generated.json',{source:'none',generatedAt:null,items:[]}]];
}
function build(args){
 if(process.env.CI||process.env.GITHUB_ACTIONS)throw Error('Private menu review is local-only. Never run in public CI.');
 const input=args[0];
 if(!input||input.startsWith('--')||args.slice(1).some(a=>!['--include-drafts','--build-only'].includes(a)))throw Error('Usage: node scripts/private-menu-review.mjs <local.csv> [--include-drafts] [--build-only]');
 const packageDir=path.join(root,'node_modules','astro');
 const pkg=JSON.parse(fs.readFileSync(path.join(packageDir,'package.json'),'utf8'));
 const bin=path.resolve(packageDir,typeof pkg.bin==='string'?pkg.bin:pkg.bin.astro);
 const prepared=preparePrivateMenu(fs.readFileSync(path.resolve(input),'utf8'),{includeDrafts:args.includes('--include-drafts')});
 if(!prepared[0][1].items.length)throw Error('No reviewable cocktails. Use --include-drafts only for an explicitly authorized local review.');
 const privateDir=path.join(root,'.private-review');fs.mkdirSync(privateDir,{recursive:true,mode:0o700});
 const work=fs.mkdtempSync(path.join(privateDir,'run-'));
 const env={...process.env,SITE_MODE:'preview',PUBLIC_ALLOW_INDEXING:'false',SITE_URL:'http://127.0.0.1:4323',BASE_PATH:'/',MENU_CSV_URL:'',EVENTS_CSV_URL:'',FOOD_CSV_URL:'',ASTRO_TELEMETRY_DISABLED:'1'};
 try{
  for(const dir of ['src','public','scripts'])fs.cpSync(path.join(root,dir),path.join(work,dir),{recursive:true});
  for(const file of ['astro.config.mjs','package.json','package-lock.json','tsconfig.json'])if(fs.existsSync(path.join(root,file)))fs.copyFileSync(path.join(root,file),path.join(work,file));
  fs.symlinkSync(path.join(root,'node_modules'),path.join(work,'node_modules'),'junction');
  writePrepared(prepared,path.join(work,'src/data'));
  // Deliberately bypass npm prebuild; the isolated snapshot is already validated.
  for(const command of [[bin,'build'],[path.join(work,'scripts','postbuild.mjs')]]){
   const r=spawnSync(process.execPath,command,{cwd:work,env,stdio:'inherit'});
   if(r.status!==0)throw Error('Private build failed; no source files or deployed site changed.');
  }
  console.log('Private preview built: '+prepared[0][1].items.length+' cocktails. Output: '+path.join(work,'dist'));
  if(!args.includes('--build-only')){
   console.log('Open http://127.0.0.1:4323/menu/ — local machine only. Ctrl+C to stop.');
   const child=spawn(process.execPath,[bin,'preview','--host','127.0.0.1','--port','4323'],{cwd:work,env,stdio:'inherit'});
   child.on('error',error=>{console.error(error.message);process.exitCode=1;});
   child.on('exit',code=>{process.exitCode=code||0;});
   process.once('SIGINT',()=>child.kill('SIGINT'));
   process.once('SIGTERM',()=>child.kill('SIGTERM'));
  }
 }catch(err){fs.rmSync(work,{recursive:true,force:true});throw err;}
}
if(process.argv[1]&&pathToFileURL(path.resolve(process.argv[1])).href===import.meta.url){
 try{build(process.argv.slice(2));}catch(err){console.error(err.message);process.exitCode=1;}
}
