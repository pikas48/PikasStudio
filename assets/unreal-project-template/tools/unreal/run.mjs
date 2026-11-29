import fs from 'node:fs';
import path from 'node:path';
import {spawn,spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {boundedPath,packageInventory,inspectProject,fileHash,generatedCookOrderFiles} from './project-facts.mjs';
import {rootOf,readJson,freshJson,prepareParent,claim,release,id,now,transaction,artifact,permission,digest} from './records.mjs';
import {need,list,unique} from './contract.mjs';
import {checkedState,planObservation,recordObservation,closeInterruptedRun,receipt} from './studio-core.mjs';
import {automationResults,receiptLocation,targetResults,playerFolder,matchesSnapshotTool} from './engine-results.mjs';

function validateTool(root,tool) {
  need(tool&&typeof tool.executable==='string'&&path.isAbsolute(tool.executable),'Select an actual native engine/toolchain executable');
  need(!/\.(?:bat|cmd|ps1|sh)$/i.test(tool.executable),'Use a verified native executable (or selected dotnet plus its DLL); shell command strings are not accepted');
  need(fs.statSync(tool.executable).isFile(),'Engine tool executable is missing');
  list(tool.prefix,'Native launcher file arguments',{empty:true});
  for(const file of tool.prefix){need(typeof file==='string'&&path.isAbsolute(file)&&fs.statSync(file).isFile(),'Launcher prefixes must be actual selected tool files, not shell snippets');}
  const help=artifact(root,tool.help_artifact),executable=fs.realpathSync.native(tool.executable);
  const prefix=tool.prefix.map(file=>fs.realpathSync.native(file));
  return {executable,executable_sha256:fileHash(executable),prefix:prefix.map(file=>({path:file,sha256:fileHash(file)})),help};
}
function validateSourceTool(root,action,identity,snapshot) {
  if(!snapshot.inputs_complete)return;
  const selected=readJson(root,'production/engine-tools.local.json').tools[action];
  const expected=[selected.executable,...selected.prefix].map(file=>fs.realpathSync.native(file));
  const actual=[identity.executable,...identity.prefix.map(file=>file.path)];
  need(actual.length===expected.length&&actual.every((file,index)=>file===expected[index])&&matchesSnapshotTool(snapshot,action,identity),
    'Managed '+action+' tool must match the executable and launch files in the full-input snapshot');
}
function compileStamp(root,engineRoot,locator,target){
  const file=receiptLocation(root,engineRoot,locator),stat=fs.statSync(file);
  return digest({receipt:fileHash(file),mtime:stat.mtimeMs,ctime:stat.ctimeMs,products:targetResults(root,engineRoot,JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,'')),target).products});
}
function killTree(child) {
  if(!child.pid)return;
  if(process.platform==='win32')spawnSync('taskkill.exe',['/PID',String(child.pid),'/T','/F'],{windowsHide:true,stdio:'ignore',timeout:10000});
  else try{process.kill(-child.pid,'SIGKILL');}catch(error){if(error.code!=='ESRCH')throw error;}
}
async function execute(tool,args,root,folder,timeout,signal,onSpawn) {
  const stdout=folder+'/stdout.log',stderr=folder+'/stderr.log';
  let out,err,child,timer,abort,timedOut=false,cancelled=false,spawnError=null;
  try{
    out=fs.openSync(prepareParent(root,stdout),'wx');
    err=fs.openSync(prepareParent(root,stderr),'wx');
    if(signal?.aborted)return {exit_code:null,timed_out:false,cancelled:true,error:'Cancelled before launch',stdout,stderr};
    child=spawn(tool.executable,[...tool.prefix,...args],{cwd:root,shell:false,windowsHide:true,detached:process.platform!=='win32',stdio:['ignore',out,err]});
    const completion=new Promise(resolve=>{child.once('error',error=>{spawnError=error.message;resolve(null);});child.once('close',resolve);});
    if(child.pid)try{onSpawn(child.pid);}catch(error){spawnError=error.message;killTree(child);}
    abort=()=>{cancelled=true;killTree(child);};signal?.addEventListener('abort',abort,{once:true});
    timer=setTimeout(()=>{timedOut=true;killTree(child);},timeout);
    const code=await completion;
    return {exit_code:code,timed_out:timedOut,cancelled,error:spawnError,stdout,stderr};
  }catch(error){return {exit_code:null,timed_out:timedOut,cancelled,error:error.message,stdout,stderr};}
  finally{clearTimeout(timer);if(abort)signal?.removeEventListener('abort',abort);if(child&&child.exitCode===null&&child.signalCode===null)killTree(child);try{if(out!==undefined)fs.closeSync(out);}finally{if(err!==undefined)fs.closeSync(err);}}
}
export async function run(start,action,configRelative,{configuration='Development',target='editor',timeoutMs=1800000,signal,supersedes=[],recheckOf=[],retryRuns=[],taskId}={}) {
  const root=rootOf(start),state=checkedState(root),config=readJson(root,configRelative);
  need(['compile','automation','package'].includes(action),'Select compile, automation or package');
  unique([...supersedes,...recheckOf],'Failed-attempt IDs');unique(retryRuns,'Interrupted-run IDs');
  for(const previousId of [...supersedes,...recheckOf]){need(!state.retired[previousId],'A retired failure is not an active retry');const previous=receipt(root,state,previousId);need(previous.result!=='passed'&&previous.kind===(action==='package'?'build':action),'Recheck needs an actual failed matching operation');}
  for(const previousId of retryRuns)need(state.runs[previousId]?.needs_recheck,'Name an actual interrupted run needing retry');
  need(config.schema_version===1&&!config.example_only&&typeof config.engine_root==='string'&&path.isAbsolute(config.engine_root),'Actual project-PC engine configuration is required; do not run an unchanged example');
  need(config.stage_prerequisites===undefined||typeof config.stage_prerequisites==='boolean','Prerequisite staging selection must be a boolean');
  need(Number.isInteger(timeoutMs)&&timeoutMs>=50&&timeoutMs<=43200000,'Choose a bounded timeout');
  need(['Development','Shipping'].includes(configuration)&&['editor','game'].includes(target),'Unsupported target/configuration');
  if(action==='compile'&&target==='editor')need(configuration==='Development','Editor iteration uses its actual Development target');
  const engineRoot=fs.realpathSync.native(config.engine_root),engine=inspectProject(root,{engineRoot}).selected_engine;
  const inputPath=boundedPath(root,'production/unreal-inputs.local.json'),inputs=fs.existsSync(inputPath)?readJson(root,'production/unreal-inputs.local.json'):null,prebuilt=inputs?.enabled===true&&inputs.toolchain_mode==='prebuilt';
  need(!(prebuilt&&action==='compile'),'Installed prebuilt mode packages Blueprint content; native edits/compilation need the native toolchain path');
  need(engine.version===state.plan.engine_version,'Selected engine differs from approved project version');
  const identity=validateTool(root,config.tools?.[action]),tool={executable:identity.executable,prefix:identity.prefix.map(file=>file.path)};
  const runId=id('run'),folder='production/runs/'+runId;
  const targetInfo={name:action==='compile'&&target==='editor'?state.plan.target.editor_target:state.plan.target.name,platform:'Win64',configuration,type:action==='compile'&&target==='editor'?'Editor':'Game'};
  let args,checks,environment,kind,locator;
  const project=inspectProject(root).descriptor,descriptor=boundedPath(root,project),output='Builds/'+runId+'/Archive';
  if(action==='compile'){
    kind='compile';environment=targetInfo.type==='Editor'?'Editor':'GameCompile';checks=['target-receipt','run-completion'];
    args=[targetInfo.name,'Win64',configuration,'-Project='+descriptor,'-WaitMutex','-NoHotReloadFromIDE'];
  }else if(action==='automation'){
    kind='automation';environment='Editor';checks=[...state.plan.tests.map(test=>test.name),'automation-completeness','run-completion'];
    args=[descriptor,'-unattended','-nop4','-stdout','-FullStdOutLogOutput','-ExecCmds=Automation RunTest '+state.plan.tests.map(test=>test.name).join('+')+';Quit','-ReportExportPath='+boundedPath(root,folder+'/automation')];
  }else{
    kind='build';environment=configuration==='Shipping'?'ShippingPackage':'DevelopmentPackage';checks=['target-receipt','package-payload','run-completion'];
    args=['BuildCookRun','-project='+descriptor,'-noP4','-utf8output','-platform=Win64','-target='+targetInfo.name,'-clientconfig='+configuration,...(prebuilt?[]:['-build']),...(configuration==='Shipping'?['-nodebuginfo']:[]),...(config.stage_prerequisites===true?['-prereqs']:[]),'-cook','-stage','-package','-pak','-archive','-map='+state.plan.target.maps.join('+'),'-CookCultures='+state.plan.target.cultures.join('+'),'-stagingdirectory='+boundedPath(root,'Builds/'+runId+'/Stage'),'-archivedirectory='+boundedPath(root,output)];
    need(!fs.existsSync(boundedPath(root,'Builds/'+runId)),'Use a fresh package/staging location');
  }
  if(action!=='automation'){
    locator=config.receipts?.[targetInfo.name+':'+configuration];need(locator,'Record the actual selected target receipt location');receiptLocation(root,engineRoot,locator);
  }
  const lease=claim(root,'production/unreal/editor.lock','Managed Unreal '+action+' '+runId);
  try{
    const planned=planObservation(root,{kind,checks,environment,actor:'Unreal managed runner',context:{...(action==='automation'?{suite:state.plan.tests.map(test=>test.name)}:{target:targetInfo}),...(taskId!==undefined?{task_id:taskId}:{})}},{engineRoot,validateSource:snapshot=>validateSourceTool(root,action,identity,snapshot)});
    const retainedPlan=readJson(root,planned.observation_plan),started=now();
    let beforeCompile=null;
    if(action==='compile')try{beforeCompile=compileStamp(root,engineRoot,locator,targetInfo);}catch{}
    const commandPath=folder+'/command.json';freshJson(root,commandPath,{schema_version:1,action,engine,tool:identity,args,project:descriptor,timeout_ms:timeoutMs,started_at:started});
    transaction(root,'start-run',{run_id:runId},state=>{state.runs[runId]={id:runId,action,status:'running',observation_plan:planned.observation_plan,command:artifact(root,commandPath),started_at:started,pid:null};});
    const processResult=await execute(tool,args,root,folder,timeoutMs,signal,pid=>transaction(root,'run-process',{run_id:runId,pid},state=>{state.runs[runId].pid=pid;state.runs[runId].pid_recorded_at=now();}));
    const artifacts=[commandPath,processResult.stdout,processResult.stderr],actualChecks=[],details={};
    const completed=processResult.exit_code===0&&!processResult.error&&!processResult.timed_out&&!processResult.cancelled;
    actualChecks.push({id:'run-completion',result:completed?'passed':'failed',observation:JSON.stringify(processResult)});
    try{
      if(action==='package')for(const relative of generatedCookOrderFiles){
        const original=boundedPath(root,relative);
        if(fs.existsSync(original)){
          need(fs.statSync(original).isFile(),'Cook-order output must be a regular file');
          const retained=folder+'/cook-order/'+path.posix.basename(relative);
          fs.copyFileSync(original,prepareParent(root,retained),fs.constants.COPYFILE_EXCL);artifacts.push(retained);
        }
      }
      if(action==='automation'){
        const raw=folder+'/automation/index.json';artifacts.push(raw);const parsed=automationResults(readJson(root,raw),state.plan.tests.map(test=>test.name));actualChecks.push(...parsed.checks);
      }else{
        const original=receiptLocation(root,engineRoot,locator),retained=folder+'/target.target';
        fs.copyFileSync(original,prepareParent(root,retained),fs.constants.COPYFILE_EXCL);artifacts.push(retained);
        let inventory=null;
        if(action==='package'){
          const archived=packageInventory(root,output);need(archived.files.length>0,'Package output is empty');
          const facts=targetResults(root,engineRoot,readJson(root,retained),targetInfo,archived),actualRoot=playerFolder(output,facts.products,config.package_subfolder);
          inventory=packageInventory(root,actualRoot);const relative=folder+'/package.json';freshJson(root,relative,inventory);artifacts.push(relative);details.inventory=relative;details.archive_folder=output;
        }
        Object.assign(details,targetResults(root,engineRoot,readJson(root,retained),targetInfo,inventory));
        if(action==='compile'){
          const stamp=compileStamp(root,engineRoot,locator,targetInfo),toolHash=digest(identity);
          const reused=beforeCompile===stamp;
          const bound=!reused||Object.keys(state.receipts).some(key=>{
            if(state.retired[key])return false;const previous=receipt(root,state,key),proof=previous.report.details?.compile_provenance;
            return previous.kind==='compile'&&previous.result==='passed'&&previous.source_hash===retainedPlan.source_hash&&proof?.stamp===stamp&&proof.tool_hash===toolHash;
          });
          need(bound,'Unchanged pre-existing compile products have no successful managed binding to this source/tool/target; rebuild the target before certifying it');
          details.compile_provenance={stamp,tool_hash:toolHash,reused};
        }
        actualChecks.push({id:'target-receipt',result:'passed',observation:'Read actual UBT target identity and hashed runtime build products'});
        if(action==='package')actualChecks.push({id:'package-payload',result:'passed',observation:'Inventoried actual archive and matched target executable/library bytes'});
      }
    }catch(error){details.validation_error=error.message;}
    for(const check of checks)if(!actualChecks.some(item=>item.id===check))actualChecks.push({id:check,result:'blocked',observation:details.validation_error||'Requested result was not produced'});
    // Missing/unreadable reports remain failed attempts, with logs and command.
    const readable=artifacts.filter(relative=>{try{artifact(root,relative);return true;}catch{return false;}});
    const report={schema_version:1,kind,method:'automated',result:actualChecks.every(check=>check.result==='passed')?'passed':'failed',actor:retainedPlan.actor,environment,observation_plan:planned.observation_plan,started_at:started,finished_at:now(),context:retainedPlan.context,checks:actualChecks,artifacts:readable,details,process:processResult};
    const relative=folder+'/result.json';freshJson(root,relative,report);
    return {...recordObservation(root,relative,{engineRoot,managed:true,runId,retryFailures:[...supersedes,...recheckOf],retryRuns}),run_id:runId,report:relative};
  }finally{release(root,'production/unreal/editor.lock',lease);}
}
export function abandonRun(start,runId,options) {
  return closeInterruptedRun(rootOf(start),runId,options);
}
export async function main(argv) {
  const [action,...args]=argv,options={},allowed=new Set(['project','config','configuration','target','timeout-ms','supersedes','recheck-of','retry-runs','task-id']);
  for(let i=0;i<args.length;i++){const key=args[i].startsWith('--')?args[i].slice(2):null;need(key&&allowed.has(key)&&!(key in options),'Unknown/duplicate run option');need(args[i+1]&&!args[i+1].startsWith('--'),'Run option needs a value');options[key]=args[++i];}
  need(options.config,'Provide the actual project-PC --config file');
  const controller=new AbortController(),cancel=()=>controller.abort();process.once('SIGINT',cancel);process.once('SIGTERM',cancel);
  try{return await run(options.project||process.cwd(),action,options.config,{configuration:options.configuration,target:options.target,timeoutMs:options['timeout-ms']?Number(options['timeout-ms']):undefined,supersedes:options.supersedes?.split(',')||[],recheckOf:options['recheck-of']?.split(',')||[],retryRuns:options['retry-runs']?.split(',')||[],signal:controller.signal,taskId:options['task-id']});}
  finally{process.removeListener('SIGINT',cancel);process.removeListener('SIGTERM',cancel);}
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  try{const result=await main(process.argv.slice(2));console.log(JSON.stringify(result,null,2));if(result.ok===false)process.exitCode=1;}catch(error){console.log(JSON.stringify({ok:false,errors:[error.message],shipment_ready:false},null,2));process.exitCode=1;}
}
