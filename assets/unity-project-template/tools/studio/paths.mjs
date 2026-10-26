import fs from 'node:fs';
import path from 'node:path';

// Shared by studio commands and lightweight hooks. Check the final file as well
// as its parents; existsSync alone misses dangling links.
export function inside(root,relative){
 if(typeof relative!=='string'||!relative||path.isAbsolute(relative)||/^[a-z]:/i.test(relative))throw Error('Expected project-relative path');
 const absolute=path.resolve(root,relative),rel=path.relative(root,absolute);
 if(!rel||rel==='..'||rel.startsWith('..'+path.sep))throw Error('Path escapes project: '+relative);
 let current=path.resolve(root);
 for(const part of rel.split(path.sep)){
  current=path.join(current,part);
  let stat;try{stat=fs.lstatSync(current);}catch(error){if(!['ENOENT','ENOTDIR'].includes(error.code))throw error;}
  if(stat?.isSymbolicLink())throw Error('Linked path forbidden: '+relative);
 }
 return absolute;
}
