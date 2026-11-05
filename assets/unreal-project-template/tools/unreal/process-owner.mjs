import {execFileSync} from 'node:child_process';
import {validUtc} from './utc.mjs';
import {fileURLToPath} from 'node:url';
export function ownerAlive(record,{inspect}={}){
  if(!Number.isInteger(record.pid)||record.pid<1)return false;
  try{process.kill(record.pid,0);}catch(error){if(error.code==='ESRCH')return false;throw error;}
  // These actions record the already-running parent, unlike a later-spawned engine.
  const parentStarted=['signature-verification','signed-copy-seal'].includes(record.action)?record.started_at:null;
  const recorded=record.pid_recorded_at||record.acquired_at||parentStarted;
  if(recorded&&!validUtc(recorded))throw Error('Cannot verify process ownership from a damaged acquisition time');
  if(!recorded||process.platform!=='win32'&&!inspect)return true;
  const actual=inspect?inspect(record.pid):JSON.parse(execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',fileURLToPath(new URL('./process-owner.ps1',import.meta.url)),'-ProcessId',String(record.pid)],{encoding:'utf8',windowsHide:true,timeout:30000}));
  if(actual.exists===false)return false;
  if(!validUtc(actual.created_at))throw Error('Cannot verify process ownership; do not infer it from a PID alone');
  // A recycled PID after restart is not the writer that acquired this lease.
  return Date.parse(actual.created_at)<=Date.parse(recorded)+2000;
}
