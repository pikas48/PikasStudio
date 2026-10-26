import fs from 'node:fs';

let input = '';
process.stdin.setEncoding('utf8');
for await (const chunk of process.stdin) input += chunk;

let event = {};
try { event = JSON.parse(input || '{}'); } catch { event = { raw: input }; }
const text = JSON.stringify(event);
const findings = [];

if (/git\s+push\b[^\n]*--force|git\s+reset\s+--hard|git\s+clean\s+-[a-z]*f|rm\s+-rf\b|remove-item\b[^\n]*-recurse/i.test(text)) {
  findings.push('destructive shell or Git command detected; confirm the exact target and user intent before running it');
}
if (/(^|[\\/])(?:\.env(?:\.[^\\/]*)?|credentials?\.(?:json|yaml|yml)|secrets?\.(?:json|yaml|yml)|[^\\/]+\.(?:pem|p12|key))\b|(?:api[_-]?key|bearer)\s*[:=]/i.test(text)) {
  findings.push('possible credential or secret path detected; keep secrets outside the repository');
}
if (/(^|[\\/])(Library|Temp|Logs|obj|UserSettings)([\\/]|$)/i.test(text)) {
  findings.push('generated or user-local Unity folder detected; do not edit or commit it');
}

if (findings.length) {
  process.stdout.write(JSON.stringify({
    systemMessage: `Codex Game Studio safety review: ${findings.join('; ')}. The hook warns only; obtain user approval for destructive or external actions.`
  }));
}
