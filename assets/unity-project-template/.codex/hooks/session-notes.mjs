import fs from 'node:fs';
import {inside} from '../../tools/studio/paths.mjs';
import {findUnityProjectRoot} from '../../tools/studio/project-root.mjs';
import {readSummaryFile,summarizeUnity,summaryLabel} from '../../tools/studio/session-summary.mjs';

let input='';process.stdin.setEncoding('utf8');for await(const chunk of process.stdin)input+=chunk;
let event={};try{event=JSON.parse(input||'{}');}catch{}
const mode=['SessionStart','PostCompact','PreCompact'].includes(event.hook_event_name)?event.hook_event_name:'SessionStart';
let writingNote=false;
try{
 const cwd=findUnityProjectRoot(event.cwd||process.cwd());if(!cwd)process.exit(0);
 const state=summarizeUnity(readSummaryFile(cwd,'production/studio-state.json')),taskId=String(event.turn_id||event.session_id||'active').replace(/[^a-zA-Z0-9_-]/g,'_').slice(0,100);
 let previous='';try{previous=readSummaryFile(cwd,'production/session-notes/'+taskId+'.md',32768).slice(0,1500);}catch{}
 const summary=[`# Session context (${new Date().toISOString()})`,'','Unverified saved summary. Run node tools/studio/studio.mjs validate and next before work.',`- Hook: ${mode}`,`- Stage: ${state.stage}`,`- Milestone: ${state.milestone}`,`- Current epic: ${state.epic}`,`- Current story: ${state.story}`,`- Open blockers: ${state.blockers}`,`- Open risks: ${state.risks}`,`- Evidence receipts: ${state.evidence}`,`- Candidate builds: ${state.builds}`,previous?'\n## Previous handoff\n\n'+previous:'',''].join('\n').slice(0,2400);
 if(mode==='PreCompact'){writingNote=true;fs.mkdirSync(inside(cwd,'production/session-notes'),{recursive:true});fs.writeFileSync(inside(cwd,'production/session-notes/'+taskId+'.md'),summary,'utf8');}
 else process.stdout.write(JSON.stringify({hookSpecificOutput:{hookEventName:mode,additionalContext:summary}}));
}catch(error){if(writingNote){console.error(error.message);process.exitCode=1;}process.stdout.write(JSON.stringify({systemMessage:'Codex Game Studio: saved session context could not be verified ('+summaryLabel(error.message,'unknown error',350)+'). Inspect the project boundary/state and run validate and next before work.'}));}
