import fs from 'node:fs';
import {inside} from './paths.mjs';

export const summaryLabel=(value,fallback='unknown',limit=150)=>typeof value==='string'?value.replace(/[\x00-\x1f\x7f]/g,' ').slice(0,limit):fallback;
export function readSummaryFile(root,relative,limit=2*1024*1024){
 let file;try{file=inside(root,relative);}catch(error){if(error.message.includes('Linked path'))throw Error('linked studio state is not loaded (including hardlinks)');throw error;}
 const stat=fs.statSync(file);if(!stat.isFile())throw Error('Session summary must be a regular file');if(stat.size>limit)throw Error('Session summary file is too large for the bounded session summary');
 return fs.readFileSync(file,'utf8').replace(/^\uFEFF/,'');
}
export function summarizeUnity(raw){
 const state=JSON.parse(raw),stages=['concept','preproduction','prototype','vertical-slice','production','alpha','beta','release-candidate','ship-ready','shipment-ready','launch','live','complete'];
 if(state?.schema_version!==3||!stages.includes(state.stage)||!Number.isSafeInteger(state.revision)||state.revision<0)throw Error('invalid Unity state summary contract');
 return {stage:state.stage,revision:state.revision,milestone:summaryLabel(state.milestone),epic:summaryLabel(state.current_work?.epic,'none'),story:summaryLabel(state.current_work?.story,'none'),blockers:Array.isArray(state.blockers)?state.blockers.length:0,risks:Array.isArray(state.risks)?state.risks.length:0,evidence:Array.isArray(state.evidence)?state.evidence.length:0,builds:state.candidate_builds&&typeof state.candidate_builds==='object'&&!Array.isArray(state.candidate_builds)?Object.keys(state.candidate_builds).length:0};
}
