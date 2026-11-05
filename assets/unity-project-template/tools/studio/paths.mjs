import fs from 'node:fs';
import path from 'node:path';

// Shared by studio commands and lightweight hooks. Check the final file as well
// as its parents; existsSync alone misses dangling links.
export function inside(root,relative){
 if(typeof relative!=='string'||!relative||path.isAbsolute(relative)||path.win32.isAbsolute(relative)||/[:\x00-\x1f]/.test(relative))throw Error('Expected project-relative path');
 const absolute=path.resolve(root,relative),rel=path.relative(root,absolute);
 if(!rel||rel==='..'||rel.startsWith('..'+path.sep))throw Error('Path escapes project: '+relative);
 let current=path.resolve(root);
 for(const part of rel.split(path.sep)){
  current=path.join(current,part);
  let stat;try{stat=fs.lstatSync(current);}catch(error){if(!['ENOENT','ENOTDIR'].includes(error.code))throw error;}
  if(stat?.isSymbolicLink()||stat?.isFile()&&stat.nlink>1)throw Error('Linked path forbidden (including hardlinks): '+relative);
 }
 return absolute;
}

// Compare physical directories, so ancestor junctions/aliases cannot turn the
// candidate output into an apparently separate clean installation.
export function separateInstallation(candidate,installation){
 const candidateRoot=fs.realpathSync.native(candidate),installedRoot=fs.realpathSync.native(installation);
 if(!fs.statSync(candidateRoot).isDirectory()||!fs.statSync(installedRoot).isDirectory())throw Error('Candidate and installation must be directories');
 const within=(parent,child)=>{const rel=path.relative(parent,child);return !rel||!path.isAbsolute(rel)&&rel!=='..'&&!rel.startsWith('..'+path.sep);};
 if(within(candidateRoot,installedRoot)||within(installedRoot,candidateRoot))throw Error('Install separately from candidate output; the physical directories overlap');
 return {candidateRoot,installedRoot};
}
