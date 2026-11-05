// Release file inventory, not an authenticity signature. Run after file/version changes.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const args=process.argv.slice(2);
if(args.some(arg=>arg!=='--check')||args.length>1)throw Error('Use no arguments to refresh, or --check');
function files(relative){
 const result=[];
 function walk(folder){for(const entry of fs.readdirSync(path.join(root,relative,folder),{withFileTypes:true})){
  const name=folder?folder+'/'+entry.name:entry.name;
  if(entry.isSymbolicLink())throw Error('Linked release source: '+relative+'/'+name);
  if(entry.isDirectory())walk(name);else if(entry.isFile())result.push(name);else throw Error('Nonregular release source');
 }}walk('');return result.sort();
}
const {version}=JSON.parse(fs.readFileSync(path.join(root,'.codex-plugin/plugin.json'),'utf8'));
const value={schema_version:1,version,unity:files('assets/unity-project-template'),unreal:files('assets/unreal-project-template'),skills:files('skills')};
const file=path.join(root,'.codex-plugin/template-files.json'),text=JSON.stringify(value,null,2)+'\n';
if(args[0]==='--check'){
 if(fs.readFileSync(file,'utf8')!==text)throw Error('Release file inventory is stale; run node scripts/update-template-inventory.mjs');
 console.log('Release version and complete template/skill inventories match.');
}else{fs.writeFileSync(file,text);console.log('Updated template inventory for '+version);}
