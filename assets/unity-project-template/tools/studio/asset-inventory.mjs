import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {inside,rootFrom} from './lib.mjs';
import {inventory} from './delivery-tools.mjs';

// Read-only folder snapshot. It does NOT determine the owner or grant a license.
export function assetInventory(root,folder){return{path:folder,files:inventory(inside(root,folder)).filter(file=>! /\.meta$/i.test(file.path)&&(folder.startsWith('Assets/StreamingAssets')||! /\.(cs|asmdef|asmref|rsp)$/i.test(file.path)&&file.path!=='AGENTS.md'&&!file.path.endsWith('/AGENTS.md'))).map(file=>({path:folder.replace(/\/$/,'')+'/'+file.path,sha256:file.sha256})),note:'Review provenance and licensing, then use these files in one admitted folder entry. Refresh after changing its contents.'};}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{const folder=process.argv[2];if(!folder)throw Error('Pass a project-relative asset folder');console.log(JSON.stringify(assetInventory(rootFrom(),folder),null,2));}
 catch(error){console.log(JSON.stringify({ok:false,errors:[error.message]}));process.exitCode=1;}
}
