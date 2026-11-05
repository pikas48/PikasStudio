import fs from 'node:fs';
import path from 'node:path';

function windowsName(name){
 if(!name||name.length>255||name==='.'||name==='..'||/[. ]$|[<>:"/\\|?*\x00-\x1f]/.test(name)||/^(?:CON|PRN|AUX|NUL|COM[1-9\u00b9\u00b2\u00b3]|LPT[1-9\u00b9\u00b2\u00b3])(?:\.|$)/i.test(name))throw Error('Unsupported Windows payload name: '+JSON.stringify(name));
}

// Complete Windows player inventory, independent of shell hidden-file defaults.
export function payloadFiles(folder,hashFile){
 const root=fs.lstatSync(folder);if(root.isSymbolicLink()||!root.isDirectory())throw Error('Linked/nonregular payload root is not allowed');
 const files=[];
 function walk(dir){for(const name of fs.readdirSync(dir).sort()){
  windowsName(name);
  const file=path.join(dir,name),stat=fs.lstatSync(file);
  if(stat.isSymbolicLink()||stat.isFile()&&stat.nlink>1)throw Error('Linked payload is not allowed');
  if(stat.isDirectory())walk(file);else{if(!stat.isFile())throw Error('Payload must contain regular files');files.push({path:path.relative(folder,file).replaceAll('\\','/'),sha256:hashFile(file),size:stat.size});}
 }}walk(folder);
 const names=files.map(file=>file.path.toLowerCase());if(new Set(names).size!==names.length)throw Error('Windows case-colliding payload paths');
 return files;
}
