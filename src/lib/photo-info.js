/** Build-only local image dimensions. No browser dependency or runtime fetch. */
import fs from 'node:fs';
import path from 'node:path';
const cache=new Map();
export function dimensions(bytes){
  if(bytes.length>30&&bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP'){
    for(let offset=12;offset+8<=bytes.length;){
      const type=bytes.toString('ascii',offset,offset+4),length=bytes.readUInt32LE(offset+4),p=offset+8;
      if(p+length>bytes.length)break;
      if(type==='VP8X'&&length>=10)return {width:1+bytes.readUIntLE(p+4,3),height:1+bytes.readUIntLE(p+7,3)};
      if(type==='VP8 '&&length>=10&&bytes[p+3]===0x9d&&bytes[p+4]===1&&bytes[p+5]===0x2a)return {width:bytes.readUInt16LE(p+6)&0x3fff,height:bytes.readUInt16LE(p+8)&0x3fff};
      if(type==='VP8L'&&length>=5&&bytes[p]===0x2f){const bits=bytes.readUInt32LE(p+1);return {width:(bits&0x3fff)+1,height:((bits>>>14)&0x3fff)+1};}
      offset=p+length+(length&1);
    }
  }
  if(bytes[0]===0xff&&bytes[1]===0xd8){
    for(let offset=2;offset+4<bytes.length;){
      if(bytes[offset++]!==0xff)break;
      while(bytes[offset]===0xff)offset++;
      const marker=bytes[offset++];
      if(marker===0xda||marker===0xd9)break;
      if(marker===0x01||(marker>=0xd0&&marker<=0xd7))continue;
      const length=bytes.readUInt16BE(offset);
      if(length<2||offset+length>bytes.length)break;
      if([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf].includes(marker)&&length>=7)return {width:bytes.readUInt16BE(offset+5),height:bytes.readUInt16BE(offset+3)};
      offset+=length;
    }
  }
  throw new Error('Unsupported or invalid local photo');
}
export function photoInfo(slug){
  if(typeof slug!=='string'||!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug))throw new Error('Invalid photo key');
  if(cache.has(slug))return cache.get(slug);
  const read=file=>fs.readFileSync(path.resolve('public/images',file));
  const fallback=dimensions(read(slug+'.jpg'));
  const candidates=new Map();
  for(const size of [640,1280,1920]){
    const file=slug+'-'+size+'.webp';
    if(!fs.existsSync(path.resolve('public/images',file)))continue;
    const bytes=read(file),d=dimensions(bytes);
    const candidate={file,...d,bytes:bytes.length};
    const prior=candidates.get(d.width);
    if(!prior||prior.bytes>candidate.bytes)candidates.set(d.width,candidate);
  }
  if(!candidates.size)throw new Error('Missing responsive WebP for '+slug);
  const value={...fallback,variants:[...candidates.values()].sort((a,b)=>a.width-b.width)};
  cache.set(slug,value);
  return value;
}
