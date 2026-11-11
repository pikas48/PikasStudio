import fs from 'node:fs';
import path from 'node:path';
import {parseUnrealDescriptor} from './unreal-json.mjs';

const need=(condition,message)=>{if(!condition)throw Error(message);};
const read=file=>JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''));
const within=(root,file)=>{const rel=path.relative(root,file);return rel!==''&&rel!=='..'&&!rel.startsWith('..'+path.sep)&&!path.isAbsolute(rel);};
const normalized=value=>value.replaceAll('\\','/');
const generated=new Set(['Intermediate','Saved','DerivedDataCache']);
const order=(a,b)=>a<b?-1:a>b?1:0;

// UBT writes its optional state dictionary as a Plugins object array and omits
// it when empty. BuildPlugins remains a conservative set of compiled plugins.
export function effectivePluginNames(raw){
  need(Array.isArray(raw.BuildPlugins)||Array.isArray(raw.Plugins)||Object.hasOwn(raw,'PluginNameToEnabledState'),'Selected engine receipt lacks effective plugin facts; update the adapter for its actual format');
  const active=new Set(),states=new Map();
  function state(name,enabled){
    need(typeof name==='string'&&name.trim()===name&&name.length>0&&typeof enabled==='boolean','Invalid effective plugin state');
    const key=name.toLowerCase();need(!states.has(key),'Duplicate effective plugin state: '+name);states.set(key,enabled);if(enabled)active.add(key);
  }
  if(Object.hasOwn(raw,'Plugins')){
    need(Array.isArray(raw.Plugins),'Invalid effective Plugins array');
    for(const entry of raw.Plugins){need(entry&&typeof entry==='object'&&!Array.isArray(entry),'Invalid effective plugin entry');state(entry.Name,entry.Enabled);}
  }
  if(Object.hasOwn(raw,'PluginNameToEnabledState')){
    const legacy=raw.PluginNameToEnabledState;need(legacy&&typeof legacy==='object'&&!Array.isArray(legacy),'Invalid effective plugin state map');
    for(const [name,enabled]of Object.entries(legacy))state(name,enabled);
  }
  if(Object.hasOwn(raw,'BuildPlugins')){
    need(Array.isArray(raw.BuildPlugins),'Invalid build-plugin list');
    for(const value of raw.BuildPlugins){need(typeof value==='string'&&value.trim().length>0,'Unsupported build-plugin entry');const name=path.win32.basename(value).replace(/\.uplugin$/i,'').toLowerCase();need(name.length>0,'Empty build-plugin name');active.add(name);}
  }
  return active;
}

// Read-only, deliberately conservative input coverage. A full installed engine
// and selected SDKs can be large. This avoids treating a version label as proof
// that global plugins, engine code/binaries or toolchain inputs are unchanged.
export function fullInputs(project,engineRoot,{boundedPath,fileHash:hashFile}) {
  const hashes=new Map(),fileHash=file=>{const physical=fs.realpathSync.native(file);if(!hashes.has(physical))hashes.set(physical,hashFile(physical));return hashes.get(physical);};
  const configPath=boundedPath(project.root,'production/unreal-inputs.local.json');
  if(!fs.existsSync(configPath))return null;
  const config=read(configPath);if(config.enabled!==true)return null;need(!config.example_only,'Replace and review the input example before enabling it');
  need(config.schema_version===1&&engineRoot,'Full input resolution needs the actual selected engine root');
  const engine=fs.realpathSync.native(engineRoot);
  need(typeof config.engine_root==='string'&&fs.realpathSync.native(config.engine_root)===engine,'Input configuration refers to a different selected engine');
  const files=new Map(),rights=[],inputs=[],admitted=new Map();
  function admit(entry,label){
    need(entry&&typeof entry.id==='string'&&/^[a-z][a-z0-9-]{0,95}$/.test(entry.id)&&typeof entry.path==='string'&&path.isAbsolute(entry.path),'External inputs need reviewed stable IDs and actual absolute paths');
    const actual=fs.realpathSync.native(entry.path);need(!admitted.has(entry.id),'Duplicate external-input ID');
    admitted.set(entry.id,{...entry,actual});inputs.push({id:entry.id,kind:label});return actual;
  }
  for(const entry of config.external_admissions||[])admit(entry,'external-project-input');
  const mode=config.toolchain_mode||'native';need(['native','prebuilt'].includes(mode),'Select native or installed prebuilt toolchain mode');
  need(Array.isArray(config.toolchain_inputs),'Record the actual selected toolchain input list');
  if(mode==='native')need(['compiler','windows-sdk'].every(role=>config.toolchain_inputs.some(entry=>entry.roles?.includes(role))),'Both compiler and Windows SDK input coverage are required');
  else{
    need(fs.existsSync(boundedPath(engine,'Engine/Build/InstalledBuild.txt')),'Prebuilt mode needs an actual installed binary engine');
    need(!project.descriptor.Modules?.length,'Native project modules require the native toolchain path');
    function nativeSource(relative){const absolute=boundedPath(project.root,relative);if(!fs.existsSync(absolute))return false;const stat=fs.lstatSync(absolute);need(!stat.isSymbolicLink(),'Linked native source is not followed');if(stat.isDirectory())return fs.readdirSync(absolute).some(name=>nativeSource(relative+'/'+name));return /\.(?:cpp|c|h|hpp|Build\.cs|Target\.cs)$/i.test(relative);}
    need(!nativeSource('Source'),'Owned native source requires compilation, not prebuilt packaging');
  }
  for(const entry of config.toolchain_inputs)admit(entry,'toolchain');
  function walk(base,relative,label,{plugin=false}={}){
    const absolute=relative?boundedPath(base,relative):base,stat=fs.lstatSync(absolute);
    need(!stat.isSymbolicLink(),'Linked inputs are not followed: '+label);
    if(stat.isDirectory()){
      for(const entry of fs.readdirSync(absolute,{withFileTypes:true}).sort((a,b)=>order(a.name,b.name))){
        if(plugin&&generated.has(entry.name))continue;
        const sub=relative?relative+'/'+entry.name:entry.name;
        // Only the plugin's own generated directories are omitted. Authored
        // Content/Saved remains an input even if it has a .uplugin marker.
        walk(base,sub,label+'/'+entry.name);
      }
    }else{
      need(stat.isFile(),'Nonregular external input: '+label);
      files.set(label,{path:label,sha256:fileHash(absolute),size:stat.size});
    }
  }
  const required=['Engine/Build','Engine/Config','Engine/Content','Engine/Shaders','Engine/Binaries'];
  for(const relative of required){need(fs.existsSync(boundedPath(engine,relative)),'Full engine input coverage is missing '+relative);walk(engine,relative,'@engine/'+relative);}
  const sourcePresent=fs.existsSync(boundedPath(engine,'Engine/Source'));if(sourcePresent)walk(engine,'Engine/Source','@engine/Engine/Source');
  for(const relative of ['Engine/Extras','Engine/Platforms','Engine/Restricted'])if(fs.existsSync(boundedPath(engine,relative)))walk(engine,relative,'@engine/'+relative);
  rights.push({id:'engine',kind:'engine',paths:['@engine/'],provider:'Review actual Epic/engine rights and notices'});
  const descriptors=new Map();
  function scanPlugins(base,relative,kind){
    const absolute=boundedPath(base,relative);if(!fs.existsSync(absolute))return;
    const stat=fs.lstatSync(absolute);need(!stat.isSymbolicLink(),'Linked plugin search directory is not followed');if(!stat.isDirectory())return;
    const entries=fs.readdirSync(absolute,{withFileTypes:true});
    const found=entries.filter(entry=>entry.isFile()&&entry.name.toLowerCase().endsWith('.uplugin'));
    if(found.length){
      need(found.length===1,'Ambiguous plugin directory: '+relative);const name=found[0].name.slice(0,-8);
      const prior=descriptors.get(name.toLowerCase());
      if(prior){need(fs.realpathSync.native(boundedPath(prior.base,prior.relative))===fs.realpathSync.native(absolute),'Ambiguous plugin name across project/engine/external roots: '+name);return;}
      const descriptor=parseUnrealDescriptor(fs.readFileSync(boundedPath(base,relative+'/'+found[0].name),'utf8'));need(descriptor&&Number.isInteger(descriptor.FileVersion),'Invalid plugin descriptor: '+name);
      const descriptorFile=boundedPath(base,relative+'/'+found[0].name),label='@plugin-registry/'+name+'.uplugin';
      files.set(label,{path:label,sha256:fileHash(descriptorFile),size:fs.statSync(descriptorFile).size});
      descriptors.set(name.toLowerCase(),{name,base,relative,kind,descriptor});return;
    }
    for(const entry of entries){need(!entry.isSymbolicLink(),'Linked plugin search input is not followed');if(entry.isDirectory())scanPlugins(base,relative+'/'+entry.name,kind);}
  }
  scanPlugins(engine,'Engine/Plugins','engine-plugin');scanPlugins(project.root,'Plugins','project-plugin');
  for(const key of ['AdditionalPluginDirectories','AdditionalRootDirectories']){
    for(const value of project.descriptor[key]||[]){
      need(typeof value==='string'&&value.trim(),'Invalid declared external input');const absolute=path.resolve(project.root,value);
      if(within(project.root,absolute))continue;
      const actual=fs.realpathSync.native(absolute),admission=[...admitted.values()].find(entry=>entry.actual===actual&&(config.external_admissions||[]).some(original=>original.id===entry.id));
      need(admission,'Declared external input has no explicit reviewed admission');
      walk(actual,'','@external/'+admission.id);
      rights.push({id:'external-'+admission.id,kind:'external',paths:['@external/'+admission.id+'/'],provider:'Review actual external package rights'});
      if(key==='AdditionalPluginDirectories'){
        // The selected root itself may be a plugin; scan from a stable parent
        // only after resolving the explicitly admitted physical boundary.
        scanPlugins(path.dirname(actual),path.basename(actual),'external-plugin');
      }
    }
  }
  for(const value of project.descriptor.AdditionalPluginDirectories||[]){const absolute=path.resolve(project.root,value);if(within(project.root,absolute))scanPlugins(project.root,normalized(path.relative(project.root,absolute)),'project-plugin');}
  const locator=config.target_receipt;need(locator&&['project','engine'].includes(locator.scope),'Full input resolution needs an actual Game target receipt');
  const raw=read(boundedPath(locator.scope==='project'?project.root:engine,locator.path));
  need(raw.TargetType==='Game'&&raw.Platform==='Win64'&&raw.Configuration==='Shipping'&&typeof raw.TargetName==='string','Input discovery must use an actual Win64 Game Shipping receipt');
  const version=read(boundedPath(engine,'Engine/Build/Build.version'));
  need(raw.Version&&['MajorVersion','MinorVersion','PatchVersion'].every(key=>raw.Version[key]===version[key]),'Input discovery target belongs to a different engine version');
  const active=effectivePluginNames(raw);
  for(const name of active){
    const plugin=descriptors.get(name);need(plugin,'Effective plugin cannot be resolved unambiguously: '+name);
    if(mode==='prebuilt'&&plugin.kind!=='engine-plugin'&&plugin.descriptor.Modules?.length)need(plugin.descriptor.Installed===true,'Owned/external native plugins require native compilation; only reviewed installed prebuilt dependencies use prebuilt mode');
    const label='@plugin/'+plugin.name;walk(plugin.base,plugin.relative,label,{plugin:true});
    rights.push({id:'plugin-'+plugin.name.toLowerCase(),kind:plugin.kind,paths:[label+'/'],provider:plugin.descriptor.CreatedBy||'Actual provider review required',descriptor:{version:plugin.descriptor.Version??null,version_name:plugin.descriptor.VersionName??null}});
  }
  for(const entry of config.toolchain_inputs){walk(admitted.get(entry.id).actual,'','@toolchain/'+entry.id);if(entry.roles?.some(role=>['runtime-library','source-library'].includes(role)))rights.push({id:'library-'+entry.id,kind:'external-library',paths:['@toolchain/'+entry.id+'/'],provider:entry.provider||'Actual external library rights review required'});}
  // Include configured native tools and launcher DLLs independently of where
  // the selected engine/SDK layout places them. No tool is executed here.
  const tools=read(boundedPath(project.root,'production/engine-tools.local.json'));
  need(fs.realpathSync.native(tools.engine_root)===engine,'Tool configuration selected another engine');
  for(const kind of ['compile','automation','package']){
    const tool=tools.tools?.[kind];need(tool&&Array.isArray(tool.prefix),'Missing selected native tool configuration');
    for(const [index,file]of [tool.executable,...tool.prefix].entries()){
      need(typeof file==='string'&&path.isAbsolute(file),'Native input paths must be actual selected files');const actual=fs.realpathSync.native(file);need(fs.statSync(actual).isFile(),'Native tool input is not a file');
      files.set('@tool/'+kind+'/'+index,{path:'@tool/'+kind+'/'+index,sha256:fileHash(actual),size:fs.statSync(actual).size});
    }
  }
  return {files:[...files.values()],rights,inputs,toolchain_mode:mode,engine_source_present:sourcePresent,target:{name:raw.TargetName,platform:raw.Platform,type:raw.TargetType,configuration:raw.Configuration},effective_plugins:[...active].sort(),note:'Conservative selected engine/SDK/plugin coverage; no process, rights review or release approval performed'};
}
