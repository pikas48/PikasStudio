import {execFileSync} from 'node:child_process';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
// Cache only by content hash, never by a mutable path or timestamp. Entries contain
// small inventories/counts, not player bytes. Each caller has already hashed files.
const cache=new Map(),here=path.dirname(fileURLToPath(import.meta.url));
export function inspectFile(kind,file,sha256){
 const key=kind+':'+sha256;if(cache.has(key))return cache.get(key);
 const shell=process.platform==='win32'?'pwsh.exe':'pwsh';
 let output;
 try{output=execFileSync(shell,['-NoProfile','-File',path.join(here,'inspect-'+kind+'.ps1'),'-Path',file],{encoding:'utf8',stdio:['ignore','pipe','pipe'],timeout:120000,maxBuffer:32*1024*1024,windowsHide:true});}
 catch(error){throw Error('Invalid '+kind+' data: '+String(error.stderr||error.message).slice(0,1200));}
 const result=JSON.parse(output);
 if(cache.size>=32)cache.delete(cache.keys().next().value);cache.set(key,result);return result;
}
