import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {boundedPath, fileHash, unrealProject} from './project-facts.mjs';

export const statePath = 'production/unreal-studio-state.json';
export const historyRoot = 'production/unreal/history';
export const evidenceRoot = 'production/unreal/evidence';
export const now = () => new Date().toISOString();
export const clone = value => structuredClone(value);
export const id = prefix => prefix + '-' + crypto.randomUUID();
export function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === 'object') return Object.fromEntries(Object.keys(value).sort().map(key => [key, canonical(value[key])]));
  return value;
}
export const digest = value => crypto.createHash('sha256').update(JSON.stringify(canonical(value))).digest('hex');
export const rootOf = start => unrealProject(start).root;
export function readJson(root, relative, limit = 256 * 1024 * 1024) {
  const file = boundedPath(root, relative), stat = fs.statSync(file);
  if (!stat.isFile() || stat.size > limit) throw Error('Expected a bounded regular JSON file: ' + relative);
  return JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
}
export function prepareParent(root, relative) {
  let file = boundedPath(root, relative);
  fs.mkdirSync(path.dirname(file), {recursive: true});
  file = boundedPath(root, relative);
  return file;
}
const jsonText=value=>JSON.stringify(value,null,2)+'\n';
function boundedText(value,limit,label){const text=jsonText(value);if(Buffer.byteLength(text)>limit)throw Error('Unreal '+label+' exceeds the supported record size; archive design needs review before adding records');return text;}
function freshText(root, relative, text) {
  const file = prepareParent(root, relative);
  const fd = fs.openSync(file, 'wx');
  try { fs.writeFileSync(fd, text); fs.fsyncSync(fd); }
  catch(error){
    // A caught write/sync failure did not publish this fresh record. Remove only
    // the path still referring to our open file, never an unrelated replacement.
    try{
      const owned=fs.fstatSync(fd,{bigint:true}),current=fs.lstatSync(file,{bigint:true});
      if(!current.isSymbolicLink()&&current.dev===owned.dev&&current.ino===owned.ino)fs.unlinkSync(file);
    }catch(cleanupError){if(cleanupError.code!=='ENOENT')throw Error('Fresh record write failed and its incomplete file could not be safely removed: '+relative,{cause:error});}
    throw error;
  }
  finally { fs.closeSync(fd); }
  return relative;
}
export function freshJson(root,relative,value){return freshText(root,relative,jsonText(value));}
export function atomicState(root,value){return replaceState(root,boundedText(value,2*1024*1024,'state'));}
function replaceState(root,text) {
  const temporary = 'production/unreal/.state-' + crypto.randomUUID() + '.tmp';
  freshText(root,temporary,text);
  // Both paths are checked again immediately before replacement. Only this
  // state cache is replaced; immutable history and evidence are never replaced.
  try{fs.renameSync(boundedPath(root, temporary), boundedPath(root, statePath));}finally{if(fs.existsSync(boundedPath(root,temporary)))fs.unlinkSync(boundedPath(root,temporary));}
}
export function artifact(root, relative) {
  const file = boundedPath(root, relative);
  if (!fs.statSync(file).isFile()) throw Error('Evidence artifact is not a regular file: ' + relative);
  return {path: relative, sha256: fileHash(file)};
}
export function verifyArtifacts(root, entries) {
  if (!Array.isArray(entries) || !entries.length) throw Error('Retained artifact identities are required');
  for (const entry of entries) {
    if (!entry || typeof entry.path !== 'string' || !/^[a-f0-9]{64}$/.test(entry.sha256)) throw Error('Invalid artifact identity');
    if (artifact(root, entry.path).sha256 !== entry.sha256) throw Error('Retained artifact changed: ' + entry.path);
  }
}
export function claim(root, relative, owner) {
  const token = id('lease');
  freshJson(root, relative, {token, owner, pid: process.pid, acquired_at: now()});
  return token;
}
export function release(root, relative, token) {
  if (readJson(root, relative).token !== token) throw Error('Lease belongs to another writer');
  fs.unlinkSync(boundedPath(root, relative));
}
export function withWrite(root, operation) {
  if (rootOf(root) !== fs.realpathSync.native(root)) throw Error('Use the actual Unreal project root');
  const relative = 'production/unreal/write.lock', token = claim(root, relative, 'Unreal state transaction');
  try { return operation(); } finally { release(root, relative, token); }
}
export function history(root) {
  const folder = boundedPath(root, historyRoot);
  const names = fs.readdirSync(folder).sort();
  if (!names.length) throw Error('Unreal history is missing; do not reset this project');
  const events = []; let previous = null, reconstructed = null;
  for (const name of names) {
    if (!/^\d{8}\.json$/.test(name)) throw Error('Unexpected file in protected Unreal history: ' + name);
    const event = readJson(root, historyRoot + '/' + name, 8 * 1024 * 1024);
    const {hash, ...body} = event;
    if (event.revision !== events.length || name !== String(event.revision).padStart(8, '0') + '.json' || event.previous !== previous || digest(body) !== hash || !Array.isArray(event.changes)) throw Error('Unreal history integrity failed at ' + name);
    reconstructed = applyChanges(reconstructed, event.changes);
    if (reconstructed?.revision !== event.revision || reconstructed?.engine !== 'Unreal') throw Error('Invalid Unreal history transition');
    events.push(event); previous = hash;
  }
  if (digest(reconstructed) !== events.at(-1).state_hash) throw Error('Unreal history state identity failed');
  events.at(-1).state = reconstructed;
  return events;
}
const unsafe = new Set(['__proto__','constructor']);
export const unsafeRecordKey = key => unsafe.has(key);
function differences(before, after, at = [], output = []) {
  if (digest(before) === digest(after)) return output;
  const objects = before && after && typeof before === 'object' && typeof after === 'object' && !Array.isArray(before) && !Array.isArray(after);
  // Older whole-object snapshots could contain unsupported own keys. A valid
  // replacement removes them at their parent without emitting unsafe paths.
  const removesLegacyKey = objects && Object.keys(before).some(unsafeRecordKey) && !Object.keys(after).some(unsafeRecordKey);
  if (!objects || removesLegacyKey) output.push({path: at, value: after});
  else for (const key of new Set([...Object.keys(before), ...Object.keys(after)])) {
    if (unsafe.has(key)) throw Error('Unsupported protected record key');
    if (!Object.hasOwn(after,key)) output.push({path: [...at,key], remove: true});
    else if (!Object.hasOwn(before,key)) output.push({path: [...at,key], value: after[key]});
    else differences(before[key], after[key], [...at,key], output);
  }
  return output;
}
function applyChanges(state, changes) {
  for (const change of changes) {
    if (!Array.isArray(change.path) || change.path.some(key=>typeof key!=='string'||unsafe.has(key))) throw Error('Invalid Unreal journal change');
    if (!change.path.length) { state=clone(change.value); continue; }
    let target=state;
    for (const key of change.path.slice(0,-1)) {
      if (!target || typeof target!=='object' || !Object.hasOwn(target,key)) throw Error('Broken Unreal journal parent');
      target=target[key];
    }
    const key=change.path.at(-1);
    if (change.remove) delete target[key]; else target[key]=clone(change.value);
  }
  return state;
}
export function load(root) {
  if (rootOf(root) !== fs.realpathSync.native(root)) throw Error('Use the actual Unreal project root');
  const events = history(root), head = events.at(-1), state = readJson(root, statePath, 2 * 1024 * 1024);
  if (digest(state) !== digest(head.state)) throw Error('Unreal state differs from protected history; use recovery-plan');
  return state;
}
export function commit(root, state, action, detail = {}, expectedRevision = state.revision) {
  let previous = null, revision = 0, before = null;
  if (expectedRevision !== -1) {
    const current = load(root); before = current;
    if (current.revision !== expectedRevision) throw Error('Unreal state changed; reread before writing');
    previous = history(root).at(-1).hash; revision = expectedRevision + 1;
  } else if (fs.existsSync(boundedPath(root, statePath)) || fs.existsSync(boundedPath(root, historyRoot))) {
    throw Error('Unreal records already exist; never initialize over history');
  }
  state.revision = revision;
  const stateText=boundedText(state,2*1024*1024,'state');
  const event = {schema_version: 1, revision, previous, recorded_at: now(), action, detail, changes:differences(before,state), state_hash:digest(state)};
  event.hash = digest(event);
  const eventText=boundedText(event,8*1024*1024,'history event');
  try{freshText(root, historyRoot + '/' + String(revision).padStart(8, '0') + '.json', eventText);}
  catch(error){
    // First initialization owned this newly created history directory. An empty
    // failed publication must not prevent retry; nonempty history is preserved.
    if(expectedRevision===-1)try{fs.rmdirSync(boundedPath(root,historyRoot));}catch(cleanupError){if(!['ENOENT','ENOTEMPTY','EEXIST'].includes(cleanupError.code))throw Error('Initial history write failed; inspect its directory before retrying',{cause:error});}
    throw error;
  }
  replaceState(root,stateText);
  return state;
}
export function transaction(root, action, detail, operation, expectedRevision) {
  return withWrite(root, () => {
    const state = load(root);
    if (expectedRevision !== undefined && state.revision !== expectedRevision) throw Error('Unreal revision conflict');
    const result = operation(state);
    commit(root, state, action, detail);
    return result ?? {ok: true, revision: state.revision};
  });
}
export function permission(options) {
  if (options.confirm !== true || typeof options.approver !== 'string' || !options.approver.trim() || typeof options.reason !== 'string' || !options.reason.trim()) throw Error('Actual user approval, approver and reason are required');
  return {approver: options.approver, reason: options.reason, recorded_at: now()};
}
export function recoverState(root, options) {
  const approval = permission(options);
  return withWrite(root, () => {
    const events = history(root), state = clone(events.at(-1).state);
    const file = boundedPath(root, statePath), backup = 'production/unreal/recovery/' + id('state') + '.json', hadState = fs.existsSync(file);
    if (hadState) {
      const destination = prepareParent(root, backup);
      fs.copyFileSync(file, destination, fs.constants.COPYFILE_EXCL);
    }
    // Restore only the latest complete, hash-checked history. Never silently
    // select an older event or discard a failed attempt/publication change.
    atomicState(root, state);
    commit(root, state, 'recover-state', {...approval, backup: hadState ? backup : null});
    return {ok: true, restored_from_revision: events.at(-1).revision, backup: hadState ? backup : null};
  });
}
