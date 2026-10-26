import fs from 'node:fs';
import path from 'node:path';

const input = await new Promise((resolve) => {
  let data = '';
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', (chunk) => { data += chunk; });
  process.stdin.on('end', () => resolve(data));
});

let payload = {};
try { payload = JSON.parse(input || '{}'); } catch { payload = {}; }

function findState(start) {
  let current = path.resolve(start || process.cwd());
  for (;;) {
    const candidate = path.join(current, 'production', 'studio-state.json');
    if (fs.existsSync(candidate)) return candidate;
    const parent = path.dirname(current);
    if (parent === current) return null;
    current = parent;
  }
}

const statePath = findState(payload.cwd || process.cwd());
let additionalContext;
if (!statePath) {
  additionalContext = 'Codex Game Studio: no production/studio-state.json was found. Use $game-studio start before making broad game changes.';
} else {
  try {
    const state = JSON.parse(fs.readFileSync(statePath, 'utf8'));
    const current = state.current_work?.story || 'none';
    const blockers = Array.isArray(state.blockers) ? state.blockers.length : 0;
    const risks = Array.isArray(state.risks) ? state.risks.length : 0;
    const evidence = Array.isArray(state.evidence) ? state.evidence.length : 0;
    const builds = state.candidate_builds && typeof state.candidate_builds === 'object' ? Object.keys(state.candidate_builds).length : 0;
    additionalContext = `Codex Game Studio state: stage=${state.stage || 'unknown'}, milestone=${state.milestone || 'unknown'}, current_story=${current}, blockers=${blockers}, risks=${risks}, evidence=${evidence}, candidate_builds=${builds}. State file: ${path.relative(payload.cwd || process.cwd(), statePath)}`;
  } catch (error) {
    additionalContext = `Codex Game Studio: studio state could not be parsed (${error.message}). Run $game-studio status before editing.`;
  }
}

process.stdout.write(JSON.stringify({
  hookSpecificOutput: {
    hookEventName: payload.hook_event_name || 'SessionStart',
    additionalContext
  }
}));
