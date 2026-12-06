import {createHash} from 'node:crypto';
export function documentPolicy(html){
  const hashes=new Set();
  for(const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)){
    if(!/\bsrc\s*=/i.test(match[1])&&match[2])hashes.add("'sha256-"+createHash('sha256').update(match[2].replace(/\r\n?/g,'\n')).digest('base64')+"'");
  }
  return ["default-src 'self'","base-uri 'none'","object-src 'none'","form-action 'none'",
    "script-src 'self'"+(hashes.size?' '+[...hashes].join(' '):''),
    "style-src 'self' 'unsafe-inline'","img-src 'self' data:","font-src 'self'",
    "connect-src 'self'","frame-src https://maps.google.com https://www.google.com"].join('; ');
}
export const hasNoIndex=html=>/<meta\b(?=[^>]*\bname=["']robots["'])(?=[^>]*\bcontent=["'][^"']*\bnoindex\b)[^>]*>/i.test(html);
export function secureDocument(html){
  const clean=html.replace(/<meta\b(?=[^>]*\bhttp-equiv=["']Content-Security-Policy["'])[^>]*>/gi,'');
  const policy=documentPolicy(clean);
  if(!/<head(?:\s[^>]*)?>/i.test(clean))throw new Error('Generated document has no head');
  return clean.replace(/<head(?:\s[^>]*)?>/i,head=>head+'<meta http-equiv="Content-Security-Policy" content="'+policy+'">');
}
