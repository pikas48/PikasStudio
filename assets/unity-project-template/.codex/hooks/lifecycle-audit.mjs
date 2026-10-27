import fs from 'node:fs';
import {inside} from '../../tools/studio/paths.mjs';
import {findUnityProjectRoot} from '../../tools/studio/project-root.mjs';

let input = '';
process.stdin.setEncoding('utf8');
for await (const chunk of process.stdin) input += chunk;
let event = {};
try { event = JSON.parse(input || '{}'); } catch { event = {}; }

const cwd = findUnityProjectRoot(event.cwd || process.cwd());
if (!cwd) process.exit(0);
const evidenceDir = inside(cwd, 'production/audit');
if (!fs.existsSync(inside(cwd, 'production/studio-state.json'))) process.exit(0);
fs.mkdirSync(evidenceDir, { recursive: true });
const record = {
  event: event.hook_event_name || 'unknown',
  session_id: event.session_id || null,
  turn_id: event.turn_id || null,
  model: event.model || null,
  agent_id: event.agent_id || null,
  agent_type: event.agent_type || null,
  recorded_at: new Date().toISOString()
};
const file = /Subagent/i.test(record.event) ? 'agent-events.jsonl' : 'session-events.jsonl';
fs.appendFileSync(inside(cwd, 'production/audit/'+file), `${JSON.stringify(record)}\n`, 'utf8');
