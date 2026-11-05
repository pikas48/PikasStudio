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
const stateFile = inside(cwd, 'production/studio-state.json');
const warnings = [];
if (fs.existsSync(stateFile)) {
  try {
    const state = JSON.parse(fs.readFileSync(stateFile, 'utf8').replace(/^\uFEFF/, ''));
    if (state.schema_version !== 3) warnings.push('studio-state.json has an unsupported schema version; run the documented migration');
    if (!Array.isArray(state.evidence) || !Array.isArray(state.decisions)) warnings.push('studio-state.json is missing evidence or decisions arrays');
  } catch (error) {
    warnings.push(`studio-state.json is not valid JSON: ${error.message}`);
  }
}

const text = JSON.stringify(event);
if (/\.(unity|prefab|asset|mat|controller|anim)\b/i.test(text) && !/\.meta\b/i.test(text)) {
  warnings.push('serialized Unity asset changed; verify references and associated .meta files in the Editor or Unity MCP');
}
if (warnings.length) process.stdout.write(JSON.stringify({ systemMessage: `Codex Game Studio post-change review: ${warnings.join('; ')}.` }));
