import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {rootOf,readJson,now,history,permission,recoverState,claim,release,transaction} from './records.mjs';
import {boundedPath} from './project-facts.mjs';
import {need} from './contract.mjs';
import * as core from './studio-core.mjs';
import {ownerAlive} from './process-owner.mjs';

const approval=['confirm-user-approval','approver','reason'];
const allowed={
  initialize:['plan','adopt','stage',...approval],status:[],validate:[],next:['engine-root'],
  'update-plan':['plan','revision','affected-gates',...approval],'set-tasks':['file','revision'],'finish-task':['id','evidence','engine-root'],
  'plan-observation':['file','engine-root'],'record-observation':['file','engine-root','supersedes','recheck-of'],
  candidate:['id'],'gate-check':['gate','engine-root'],'ready-check':['engine-root'],
  approve:['gate','engine-root',...approval],reopen:['stage',...approval],
  'begin-launch':['engine-root',...approval],'retire-evidence':['ids',...approval],
  'recovery-plan':[],'recover-state':approval,'recover-write-lock':approval,
  'editor-lock':['action','owner','token'], 'recover-editor-lock':approval,'close-run':['id',...approval],
  'verification-inputs':['observation-plan'],'set-defects':['file','revision'],'resolve-defect':['id','evidence','engine-root'],'accept-defect':['id','workaround','expires',...approval]
};
const flags=new Set(['confirm-user-approval','adopt']);
export function main(argv) {
  const [command='help',...args]=argv;
  if(command==='help')return {commands:Object.keys(allowed),entry:'tools/unreal/studio.mjs',engine:'Unreal',note:'Unreal-only records; no Unity dependency. See docs/unreal-governance.md. Approval flags record real user authorization, not authentication. Actual engine/player/human evidence remains required.'};
  need(Object.hasOwn(allowed,command),'Unknown Unreal studio command');const options={};
  for(let i=0;i<args.length;i++){
    const key=args[i].startsWith('--')?args[i].slice(2):null;need(key&&(key==='project'||allowed[command].includes(key)),'Unknown option for '+command+': '+args[i]);need(!(key in options),'Duplicate option '+key);
    if(flags.has(key))options[key]=true;else{need(args[i+1]&&!args[i+1].startsWith('--'),'Option needs a value: '+key);options[key]=args[++i];}
  }
  const root=rootOf(options.project||process.cwd()),context={engineRoot:options['engine-root'],confirm:options['confirm-user-approval']===true,approver:options.approver,reason:options.reason,adopt:options.adopt===true,stage:options.stage};
  const csv=value=>value?value.split(',').filter(Boolean):[];
  const revision=()=>{need(typeof options.revision==='string'&&/^\d+$/.test(options.revision),'Use the current integer --revision');return Number(options.revision);};
  if(command==='initialize')return core.initialize(root,readJson(root,options.plan),context);
  if(command==='status')return core.status(root);
  if(command==='validate'){const state=core.checkedState(root);core.activeFailures(root,state);return {ok:true,revision:state.revision,note:'Record integrity only; not a passing stage or playable-game certificate'};}
  if(command==='next')return core.nextAction(root,context);
  if(command==='update-plan')return core.updatePlan(root,readJson(root,options.plan),{...context,revision:revision(),affected:options['affected-gates']?csv(options['affected-gates']):undefined});
  if(command==='set-tasks')return core.setTasks(root,readJson(root,options.file),revision());
  if(command==='finish-task')return core.finishTask(root,options.id,csv(options.evidence),context);
  if(command==='plan-observation')return core.planObservation(root,readJson(root,options.file),context);
  if(command==='record-observation')return core.recordObservation(root,options.file,{...context,supersedes:csv(options.supersedes),recheckOf:csv(options['recheck-of'])});
  if(command==='candidate')return core.selectCandidate(root,options.id);
  if(command==='gate-check')return core.gateCheck(root,options.gate||core.checkedState(root).stage,context);
  if(command==='ready-check')return core.gateCheck(root,'ship-ready',context);
  if(command==='approve')return core.approveGate(root,options.gate,context);
  if(command==='reopen')return core.reopen(root,options.stage,context);
  if(command==='begin-launch')return core.beginLaunch(root,context);
  if(command==='retire-evidence')return core.retireEvidence(root,csv(options.ids),context);
  if(command==='recovery-plan')return core.recoveryPlan(root);
  if(command==='recover-state')return recoverState(root,context);
  if(command==='close-run')return core.closeInterruptedRun(root,options.id,context);
  if(command==='verification-inputs')return core.verificationInputs(root,options['observation-plan']);
  if(command==='set-defects')return core.setDefects(root,readJson(root,options.file),revision());
  if(command==='resolve-defect')return core.resolveDefect(root,options.id,options.evidence,context);
  if(command==='accept-defect')return core.acceptDefect(root,options.id,{...context,workaround:options.workaround,expires:options.expires});
  if(command==='editor-lock'){
    if(options.action==='acquire'){need(options.owner,'Name the actual Editor writer');return {ok:true,token:claim(root,'production/unreal/editor.lock',options.owner)};}
    need(options.action==='release'&&options.token,'Release needs the current writer token');release(root,'production/unreal/editor.lock',options.token);return {ok:true};
  }
  if(['recover-write-lock','recover-editor-lock'].includes(command)){
    const approved=permission(context),relative='production/unreal/'+(command==='recover-write-lock'?'write.lock':'editor.lock'),lock=readJson(root,relative);
    need(Number.isInteger(lock.pid)&&lock.pid>0,'Inspect malformed lease manually; do not guess its owner');
    need(!ownerAlive(lock),'The original writer may still be active; verify ownership before recovery, never stop an unrelated process based on its PID');
    if(command==='recover-editor-lock')for(const attempt of Object.values(core.checkedState(root).runs))if(attempt.status==='running')need(!ownerAlive(attempt),'An actual managed engine process is still running; keep its Editor lease');
    release(root,relative,lock.token);transaction(root,command,{...approved,previous:lock,recovered_at:now()},()=>({ok:true}));return {ok:true};
  }
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  try{const result=main(process.argv.slice(2));need(result&&typeof result==='object','Command did not return a structured result');console.log(JSON.stringify(result,null,2));if(result.ok===false)process.exitCode=1;}catch(error){console.log(JSON.stringify({ok:false,errors:[error.message],shipment_ready:false},null,2));process.exitCode=1;}
}
