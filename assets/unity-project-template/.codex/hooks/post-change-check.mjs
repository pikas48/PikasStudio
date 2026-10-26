import fs from 'node:fs';
import path from 'node:path';

let input = '';
process.stdin.setEncoding('utf8');
for await (const chunk of process.stdin) input += chunk;
let event = {};
try { event = JSON.parse(input || '{}'); } catch { event = {}; }

function findRoot(start) {
  let current = path.resolve(start || process.cwd());
  for (;;) {
    if (fs.existsSync(path.join(current, 'production', 'studio-state.json'))) return current;
    const parent = path.dirname(current);
    if (parent === current) return path.resolve(start || process.cwd());
    current = parent;
  }
}
const cwd = findRoot(event.cwd || process.cwd());
const stateFile = path.join(cwd, 'production', 'studio-state.json');
const warnings = [];
if (fs.existsSync(stateFile)) {
  try {
    const state = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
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
