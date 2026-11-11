// SIMULATED fixtures only. These tests do not discover or run an installed engine.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {unrealProject,inspectProject,captureSource,compareSource,packageInventory,retainReport,main} from '../assets/unreal-project-template/tools/unreal/project-facts.mjs';
import {effectivePluginNames} from '../assets/unreal-project-template/tools/unreal/full-inputs.mjs';
const repo=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),roots=[];
const put=(root,relative,value)=>{const file=path.join(root,relative);fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,typeof value==='string'||Buffer.isBuffer(value)?value:JSON.stringify(value));return file;};
function fixture({descriptor=true}={}){const root=fs.mkdtempSync(path.join(os.tmpdir(),'pikas-unreal-facts-'));roots.push(root);if(descriptor)put(root,'Fixture.uproject',{FileVersion:3,EngineAssociation:'SIMULATED-association'});return root;}
const install=(root,bundle=repo)=>spawnSync('pwsh',['-NoProfile','-NonInteractive','-File',path.join(bundle,'scripts/install-unreal-project.ps1'),'-ProjectPath',root],{encoding:'utf8',timeout:120000,windowsHide:true});
const bundle=()=>{const root=fixture({descriptor:false});for(const relative of ['assets/unreal-project-template','scripts/install-unreal-project.ps1','skills','.codex-plugin'])fs.cpSync(path.join(repo,relative),path.join(root,relative),{recursive:true});return root;};

test('actual UBT receipts support omitted empty states and serialized Plugins arrays',()=>{
 assert.deepEqual([...effectivePluginNames({BuildPlugins:['EnginePlugin','Engine/Plugins/Other/Other.uplugin']})],['engineplugin','other']);
 assert.deepEqual([...effectivePluginNames({Plugins:[{Name:'Enabled',Enabled:true},{Name:'Disabled',Enabled:false}],BuildPlugins:['CompiledOnly']})],['enabled','compiledonly']);
 assert.deepEqual([...effectivePluginNames({Plugins:[{Name:'Only',Enabled:true}]})],['only']);
 assert.deepEqual([...effectivePluginNames({BuildPlugins:[]})],[]);
 assert.deepEqual([...effectivePluginNames({BuildPlugins:['Compiled'],PluginNameToEnabledState:{Enabled:true,Disabled:false}})],['enabled','compiled']);
});
test('effective plugin facts reject malformed and ambiguous states rather than dropping them',()=>{
 for(const raw of [{},{Plugins:{}},{Plugins:[{}]},{Plugins:[{Name:'A',Enabled:'false'}]},{Plugins:[{Name:'A',Enabled:true},{Name:'a',Enabled:false}]},{Plugins:[{Name:'A',Enabled:true}],PluginNameToEnabledState:{A:false}},{BuildPlugins:'A'},{BuildPlugins:[null]},{BuildPlugins:['']},{BuildPlugins:['A'],PluginNameToEnabledState:[]}])assert.throws(()=>effectivePluginNames(raw));
});
test.after(()=>{for(const root of roots){assert.equal(path.dirname(path.resolve(root)),path.resolve(os.tmpdir()));assert.ok(path.basename(root).startsWith('pikas-unreal-facts-'));assert.equal(fs.lstatSync(root).isSymbolicLink(),false);fs.rmSync(root,{recursive:true,force:true});}});

test('real-cook regression excludes only generated project order logs from source, preserving authored inputs and payload inventory',()=>{
 const root=fixture();
 for(const relative of ['Build/Windows/Resources/Icon.ico','Build/Windows/FileOpenOrder/ManualOrder.txt','Build/Windows/FileOpenOrder/Custom.log','Content/Build/Windows/FileOpenOrder/EditorOpenOrder.log'])put(root,relative,'SIMULATED authored');
 const before=captureSource(root);
 for(const relative of ['Build/Windows/FileOpenOrder/EditorOpenOrder.log','Build/Windows/FileOpenOrder/CookerOpenOrder.log'])put(root,relative,'SIMULATED generated cook sequence');
 assert.equal(compareSource(root,before).ok,true);
 put(root,'Build/Windows/FileOpenOrder/EditorOpenOrder.log','SIMULATED reordered on second cook');assert.equal(compareSource(root,before).ok,true);
 put(root,'Build/Windows/Resources/Icon.ico','SIMULATED changed icon');assert.deepEqual(compareSource(root,before).changed,['Build/Windows/Resources/Icon.ico']);
 const protectedInputs=captureSource(root);
 for(const relative of ['Build/Windows/FileOpenOrder/ManualOrder.txt','Build/Windows/FileOpenOrder/Custom.log','Content/Build/Windows/FileOpenOrder/EditorOpenOrder.log'])put(root,relative,'SIMULATED changed authored input');
 assert.equal(compareSource(root,protectedInputs).changed.length,3);
 put(root,'Builds/Player/Build/Windows/FileOpenOrder/EditorOpenOrder.log','SIMULATED staged file');
 assert.ok(packageInventory(root,'Builds/Player').files.some(file=>file.path.endsWith('/EditorOpenOrder.log')));
});
test('Unreal inspection distinguishes a descriptor association from an explicitly provided engine version',()=>{
 const root=fixture(),engine=fixture({descriptor:false});put(engine,'Engine/Build/Build.version',{MajorVersion:5,MinorVersion:8,PatchVersion:0});
 assert.equal(inspectProject(root).selected_engine,null);assert.equal(inspectProject(root).engine_association,'SIMULATED-association');assert.equal(inspectProject(root,{engineRoot:engine}).selected_engine.version,'5.8.0');
 assert.equal(fs.existsSync(path.join(root,'production')),false);assert.equal(main(['inspect','--project',root]).type,'unreal-project-facts');
});
test('Unreal facts stop at nearest engine boundaries and reject ambiguous or malformed descriptors',()=>{
 const root=fixture(),nested=path.join(root,'Nested');fs.mkdirSync(nested);assert.equal(unrealProject(nested).root,fs.realpathSync.native(root));
 put(nested,'Packages/manifest.json',{});put(nested,'ProjectSettings/ProjectVersion.txt','SIMULATED');fs.mkdirSync(path.join(nested,'Assets'));assert.throws(()=>unrealProject(nested),/Nearest project is Unity/);
 put(nested,'Other.uproject',{FileVersion:3});assert.throws(()=>unrealProject(nested),/Ambiguous/);
 put(root,'Second.uproject',{FileVersion:3});assert.throws(()=>unrealProject(root),/exactly one/);fs.unlinkSync(path.join(root,'Second.uproject'));
 put(root,'Fixture.uproject',{});assert.throws(()=>unrealProject(root),/Invalid Unreal/);
});
test('Unreal snapshots include project content config build and prebuilt plugins while excluding generated plugin caches',()=>{
 const root=fixture();for(const relative of ['Source/Rules.cpp','Config/DefaultGame.ini','Content/Map.umap','Build/Windows/Resources.txt','Platforms/Windows/Config/Extra.ini','Shaders/Material.usf','Plugins/Owned/Owned.uplugin','Plugins/Owned/Binaries/Win64/Runtime.dll','Content/Saved/Authored.uasset','Content/Library/Marker.uplugin','Content/Library/Saved/Authored.uasset','Plugins/Owned/Content/Library/Marker.uplugin','Plugins/Owned/Content/Library/Saved/Authored.uasset'])put(root,relative,'SIMULATED '+relative);
 for(const relative of ['Saved/Logs/editor.log','Intermediate/generated.cpp','Binaries/Win64/generated.exe','Plugins/Owned/Intermediate/generated.cpp','Plugins/Owned/Saved/generated.log'])put(root,relative,'SIMULATED generated');
 const before=captureSource(root),files=before.files.map(file=>file.path);assert.ok(files.includes('Plugins/Owned/Binaries/Win64/Runtime.dll'));assert.ok(files.includes('Content/Saved/Authored.uasset'));assert.equal(files.some(file=>file.startsWith('Saved/')||file.includes('/Intermediate/')),false);
 assert.ok(files.includes('Content/Library/Saved/Authored.uasset'));assert.ok(files.includes('Plugins/Owned/Content/Library/Saved/Authored.uasset'));
 put(root,'Saved/Logs/editor.log','SIMULATED changed cache');assert.equal(compareSource(root,before).ok,true);put(root,'Content/Map.umap','SIMULATED changed map');assert.equal(compareSource(root,before).ok,false);assert.deepEqual(compareSource(root,before).changed,['Content/Map.umap']);
 put(root,'Source/Added.cpp','SIMULATED new');fs.unlinkSync(path.join(root,'Config/DefaultGame.ini'));const changed=compareSource(root,before);assert.ok(changed.added.includes('Source/Added.cpp'));assert.ok(changed.removed.includes('Config/DefaultGame.ini'));
});
test('Unreal source identity covers additional local roots and refuses unreviewed external roots',()=>{
 const root=fixture(),outside=fixture({descriptor:false});put(root,'Fixture.uproject',{FileVersion:3,AdditionalPluginDirectories:['ThirdParty'],AdditionalRootDirectories:['Modules']});put(root,'ThirdParty/Extra/Extra.uplugin','SIMULATED');put(root,'Modules/Rules.cpp','SIMULATED');
 const snapshot=captureSource(root);assert.ok(snapshot.files.some(file=>file.path==='ThirdParty/Extra/Extra.uplugin'));assert.ok(snapshot.files.some(file=>file.path==='Modules/Rules.cpp'));
 put(root,'Modules/Rules.cpp','SIMULATED new');assert.equal(compareSource(root,snapshot).ok,false);put(root,'Fixture.uproject',{FileVersion:3,AdditionalPluginDirectories:[outside]});assert.throws(()=>captureSource(root),/external inputs need/);assert.equal(fs.existsSync(path.join(root,'production')),false);
});
test('Unreal engine-stamped snapshots verify the current selected engine rather than reusing an old label',()=>{
 const root=fixture(),engine=fixture({descriptor:false});put(engine,'Engine/Build/Build.version',{MajorVersion:5,MinorVersion:8,PatchVersion:0});const snapshot=captureSource(root,{engineRoot:engine});assert.throws(()=>compareSource(root,snapshot),/Supply the selected/);assert.equal(compareSource(root,snapshot,{engineRoot:engine}).ok,true);
 put(engine,'Engine/Build/Build.version',{MajorVersion:5,MinorVersion:8,PatchVersion:1});assert.equal(compareSource(root,snapshot,{engineRoot:engine}).engine_changed,true);assert.throws(()=>compareSource(root,{...snapshot,source_hash:'0'.repeat(64)},{engineRoot:engine}),/changed retained/);
});
test('Unreal package inventories retain nested runtime files without claiming Shipping or gameplay verification',()=>{
 const root=fixture();put(root,'Builds/Candidate/Game.exe',Buffer.from('MZ SIMULATED'));put(root,'Builds/Candidate/Game/Binaries/Win64/Game-Win64-Shipping.exe',Buffer.from('MZ SIMULATED inner'));put(root,'Builds/Candidate/Game/Content/Paks/Game.utoc','SIMULATED');
 const report=packageInventory(root,'Builds/Candidate');assert.equal(report.files.length,3);assert.equal(report.shipping_configuration_verified,false);assert.equal(report.shipment_ready,false);assert.equal(fs.existsSync(path.join(root,'production')),false);
 assert.throws(()=>packageInventory(root,'Saved/StagedBuilds'),/under Builds/);assert.throws(()=>retainReport(root,'Builds/Candidate/inventory.json',report),/production\/runs/);
 retainReport(root,'production/runs/SIMULATED/inventory.json',report);const bytes=fs.readFileSync(path.join(root,'production/runs/SIMULATED/inventory.json'));assert.throws(()=>retainReport(root,'production/runs/SIMULATED/inventory.json',{}),/fresh output/);assert.deepEqual(fs.readFileSync(path.join(root,'production/runs/SIMULATED/inventory.json')),bytes);
});
test('Unreal source and output guards reject linked paths including output leaves and preserve external content',()=>{
 const root=fixture(),outside=fixture({descriptor:false});put(outside,'keep.txt','SIMULATED original');fs.symlinkSync(outside,path.join(root,'Content'),process.platform==='win32'?'junction':'dir');assert.throws(()=>captureSource(root),/Linked/);fs.unlinkSync(path.join(root,'Content'));
 fs.mkdirSync(path.join(root,'production'));fs.symlinkSync(outside,path.join(root,'production/runs'),process.platform==='win32'?'junction':'dir');assert.throws(()=>retainReport(root,'production/runs/report.json',{}),/Linked/);fs.unlinkSync(path.join(root,'production/runs'));
 fs.mkdirSync(path.join(root,'production/runs'));fs.symlinkSync(outside,path.join(root,'production/runs/report.json'),process.platform==='win32'?'junction':'dir');assert.throws(()=>retainReport(root,'production/runs/report.json',{}),/Linked/);fs.unlinkSync(path.join(root,'production/runs/report.json'));
 assert.deepEqual(fs.readdirSync(outside),['keep.txt']);assert.equal(fs.readFileSync(path.join(outside,'keep.txt'),'utf8'),'SIMULATED original');
});
test('Unreal installer refuses mixed engines multiple descriptors and invalid descriptors before writes',()=>{
 for(const kind of ['mixed','multiple','malformed','file-root']){const root=fixture();if(kind==='mixed'){fs.mkdirSync(path.join(root,'Assets'));put(root,'Packages/manifest.json',{});put(root,'ProjectSettings/ProjectVersion.txt','SIMULATED');}if(kind==='multiple')put(root,'Second.uproject',{FileVersion:3});if(kind==='malformed')put(root,'Fixture.uproject',{});
  const result=install(kind==='file-root'?path.join(root,'Fixture.uproject'):root);assert.notEqual(result.status,0);assert.match(result.stderr,/Ambiguous|exactly one|Invalid Unreal|project directory/);assert.equal(fs.existsSync(path.join(root,'production')),false);assert.equal(fs.existsSync(path.join(root,'AGENTS.md')),false);}
});
test('Unreal installer rejects source and game overlap even through a directory alias',()=>{
 const packageRoot=bundle(),project=path.join(packageRoot,'NestedGame');fs.mkdirSync(project);put(project,'Fixture.uproject',{FileVersion:3});let result=install(project,packageRoot);assert.notEqual(result.status,0);assert.match(result.stderr,/must not overlap/);assert.equal(fs.existsSync(path.join(project,'production')),false);
 const game=fixture(),nestedBundle=path.join(game,'Tools/PikasStudio');fs.mkdirSync(path.dirname(nestedBundle),{recursive:true});fs.symlinkSync(packageRoot,nestedBundle,process.platform==='win32'?'junction':'dir');try{result=install(game,nestedBundle);assert.equal(result.status,0,result.stderr); // Physical locations are actually separate, so this alias is safe.
 }finally{fs.unlinkSync(nestedBundle);}
 const aliasParent=fixture({descriptor:false});fs.symlinkSync(packageRoot,path.join(aliasParent,'Alias'),process.platform==='win32'?'junction':'dir');try{result=install(path.join(aliasParent,'Alias/NestedGame'),packageRoot);assert.notEqual(result.status,0);assert.match(result.stderr,/must not overlap/);}finally{fs.unlinkSync(path.join(aliasParent,'Alias'));}
});
test('Unreal installer rejects linked template sources without making a partial installation',()=>{
 for(const relative of ['assets/unreal-project-template/linked-docs','assets/unreal-project-template','assets','skills']){
  const packageRoot=bundle(),project=fixture(),outside=fixture({descriptor:false});put(outside,'external.md','SIMULATED must not be imported');const linked=path.join(packageRoot,relative);
  if(fs.existsSync(linked)){const saved=linked+'-original';assert.ok(!path.relative(packageRoot,linked).startsWith('..'));assert.equal(path.dirname(linked),path.dirname(saved));assert.equal(fs.lstatSync(linked).isSymbolicLink(),false);fs.renameSync(linked,saved);}
  fs.symlinkSync(outside,linked,process.platform==='win32'?'junction':'dir');
  try{const result=install(project,packageRoot);assert.notEqual(result.status,0);assert.match(result.stderr,/Linked template sources/);assert.equal(fs.existsSync(path.join(project,'production')),false);assert.deepEqual(fs.readdirSync(outside),['external.md']);}finally{fs.unlinkSync(linked);}
 }
});

test('installed Unreal facts run after a project move and reject mistaken CLI flags without writes',()=>{
 const container=fixture({descriptor:false}),game=path.join(container,'Game'),moved=path.join(container,'Renamed');fs.mkdirSync(game);put(game,'Fixture.uproject',{FileVersion:3,EngineAssociation:'SIMULATED'});put(game,'Content/Map.umap','SIMULATED map');
 const installed=install(game);assert.equal(installed.status,0,installed.stderr);
 const invoke=(root,...args)=>spawnSync(process.execPath,[path.join(root,'tools/unreal/project-facts.mjs'),...args,'--project',root],{encoding:'utf8',windowsHide:true,timeout:10000});
 let result=invoke(game,'snapshot','--out','production/runs/SIMULATED/source.json');assert.equal(result.status,0,result.stdout);const before=JSON.parse(result.stdout);assert.equal(before.engine,null);
 assert.equal(path.dirname(path.resolve(game)),path.resolve(container));assert.equal(path.dirname(path.resolve(moved)),path.resolve(container));fs.renameSync(game,moved);
 result=invoke(moved,'compare','--snapshot','production/runs/SIMULATED/source.json');assert.equal(result.status,0,result.stdout);assert.equal(JSON.parse(result.stdout).actual,before.source_hash);
 const unchanged=fs.readFileSync(path.join(moved,'production/runs/SIMULATED/source.json'),'utf8');result=invoke(moved,'snapshot','--engine-path','SIMULATED wrong flag','--out','production/runs/SIMULATED/wrong.json');assert.notEqual(result.status,0);assert.match(result.stdout,/Unknown option/);assert.equal(fs.existsSync(path.join(moved,'production/runs/SIMULATED/wrong.json')),false);assert.equal(fs.readFileSync(path.join(moved,'production/runs/SIMULATED/source.json'),'utf8'),unchanged);
});

test('Unreal fact commands reject inapplicable options rather than silently ignoring requested checks',()=>{
 const root=fixture();put(root,'Builds/Candidate/Game.exe','SIMULATED package');
 for(const args of [['inventory','--folder','Builds/Candidate','--engine-root','SIMULATED missing engine'],['snapshot','--folder','Builds/Candidate'],['inspect','--snapshot','production/runs/missing.json'],['compare','--snapshot','production/runs/missing.json','--out','production/runs/ignored.json']])assert.throws(()=>main([...args,'--project',root]),/Unknown option/);
 assert.equal(fs.existsSync(path.join(root,'production')),false);
});
