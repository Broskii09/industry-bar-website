/** Shared site URL/indexing validation for Astro config and postbuild. */
export function buildSettings(env=process.env){
  const mode=env.SITE_MODE||'preview';
  if(!['preview','production'].includes(mode))throw new Error('SITE_MODE must be preview or production');
  const allow=env.PUBLIC_ALLOW_INDEXING==='true';
  const raw=env.SITE_URL||'http://localhost:4321';
  let site;
  try{site=new URL(raw);}catch{throw new Error('SITE_URL must be an absolute HTTP(S) origin');}
  if(!['http:','https:'].includes(site.protocol)||site.username||site.password||site.pathname!=='/'||site.search||site.hash)throw new Error('SITE_URL must be an HTTP(S) origin without path, credentials, query or fragment');
  const base=(env.BASE_PATH||'/').replace(/\/?$/,'/');
  if(!/^\/(?:[a-zA-Z0-9_-]+\/)*$/.test(base))throw new Error('BASE_PATH must be an absolute directory path');
  if(allow&&(mode!=='production'||!env.MENU_CSV_URL||!env.SITE_URL||site.protocol!=='https:'||['localhost','127.0.0.1','[::1]'].includes(site.hostname)||site.hostname.endsWith('.localhost')))throw new Error('Indexing requires production mode, a connected menu, and an explicit HTTPS public site origin');
  return {site:site.origin,base,mode,allow};
}
