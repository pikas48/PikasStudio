// Isolated template fixtures only: no engine, real game, or live MCP is used.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const prefix = path.join(os.tmpdir(), 'pikasstudio-template-test-');
const roots = [];
const digest = value => createHash('sha256').update(value).digest('hex').toUpperCase();
const read = (root, rel) => fs.readFileSync(path.join(root, rel), 'utf8').replace(/^\uFEFF/, '');
function put(root, rel, value) {
  const file = path.join(root, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, typeof value === 'string' ? value : JSON.stringify(value));
}
function fixture(engine = 'Unreal') {
  const root = fs.mkdtempSync(prefix);
  roots.push(root);
  if (engine === 'Unreal') put(root, 'Fixture.uproject', { FileVersion: 3 });
  if (engine === 'Unity') {
    fs.mkdirSync(path.join(root, 'Assets'));
    put(root, 'Packages/manifest.json', { dependencies: {} });
    put(root, 'ProjectSettings/ProjectVersion.txt', 'm_EditorVersion: fixture-only');
  }
  return root;
}
function snapshot(root) {
  const files = {};
  function walk(dir, relative = '') {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const rel = relative + entry.name;
      const file = path.join(dir, entry.name);
      if (entry.isSymbolicLink()) files[rel] = 'link:' + fs.readlinkSync(file);
      else if (entry.isDirectory()) { files[rel + '/'] = 'directory'; walk(file, rel + '/'); }
      else files[rel] = digest(fs.readFileSync(file));
    }
  }
  walk(root);
  return files;
}
function install(root, { engine = 'Unreal', bundle = repo, args = [] } = {}) {
  const command = ['-NoLogo', '-NoProfile', '-NonInteractive', '-File',
    path.join(bundle, `scripts/install-${engine.toLowerCase()}-project.ps1`), '-ProjectPath', root];
  if (engine === 'Unity') command.push('-NodePath', process.execPath);
  const result = spawnSync('pwsh', [...command, ...args], { encoding: 'utf8', timeout: 120000, maxBuffer: 16 * 1024 * 1024 });
  assert.ifError(result.error);
  return { ...result, output: result.stdout + result.stderr };
}
function success(result) { assert.equal(result.status, 0, result.output); }
function hook(root, payload = { cwd: root, hook_event_name: 'SessionStart' }) {
  const result = spawnSync(process.execPath, [path.join(repo, 'scripts/session-context.mjs')],
    { cwd: root, input: JSON.stringify(payload), encoding: 'utf8', timeout: 10000 });
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stderr);
  const output = JSON.parse(result.stdout).hookSpecificOutput;
  assert.equal(output.hookEventName, payload.hook_event_name || 'SessionStart');
  return output.additionalContext;
}
test.after(() => {
  for (const root of roots) {
    const resolved = path.resolve(root);
    assert.ok(resolved.startsWith(path.resolve(prefix)) && path.dirname(resolved) === path.resolve(os.tmpdir()));
    assert.ok(!fs.lstatSync(resolved).isSymbolicLink());
    fs.rmSync(resolved, { recursive: true, force: true });
  }
});

test('Unreal preview is inert; installation supplies complete specialist routes and correct hashes', () => {
  const root = fixture(), before = snapshot(root);
  success(install(root, { args: ['-InstallSkills', '-DryRun'] }));
  assert.deepEqual(snapshot(root), before);
  success(install(root, { args: ['-InstallSkills'] }));
  const manifest = JSON.parse(read(root, 'production/pikasstudio-install-manifest.json'));
  assert.equal(manifest.installSkills, true);
  assert.equal(manifest.version, JSON.parse(read(repo, '.codex-plugin/plugin.json')).version);
  for (const [relative, hash] of Object.entries(manifest.files)) {
    const file = path.join(root, relative);
    assert.ok(fs.statSync(file).isFile(), relative);
    assert.equal(digest(fs.readFileSync(file)), hash, relative);
  }
  const skills = fs.readdirSync(path.join(root, '.agents/skills'));
  assert.equal(skills.length, 13);
  for (const skill of skills) {
    const base = `.agents/skills/${skill}`;
    assert.match(read(root, `${base}/SKILL.md`), /\[references\/unreal\.md\]\(references\/unreal\.md\)/, skill);
    const reference = read(root, `${base}/references/unreal.md`);
    for (const match of reference.matchAll(/`((?:production|docs|design)\/[\w./-]+\.md)`/g)) {
      assert.ok(fs.statSync(path.join(root, match[1])).isFile(), `${skill}: ${match[1]}`);
    }
  }
  for (const record of ['defects', 'test-coverage', 'asset-ledger', 'performance-baselines', 'release-readiness', 'live-ops-plan']) {
    assert.ok(fs.statSync(path.join(root, `production/${record}.md`)).isFile());
  }
  assert.ok(!fs.existsSync(path.join(root, 'tools/unity')));
  assert.ok(!fs.existsSync(path.join(root, 'production/studio-state.json')));
  assert.equal(fs.readdirSync(path.join(root, '.codex/agents')).length, 21);
  for (const role of ['unreal-lead', 'unreal-blueprints', 'unreal-build', 'unreal-test', 'unreal-assets-streaming', 'producer', 'release-manager']) {
    assert.ok(manifest.files[`.codex/agents/${role}.toml`], role);
  }
  assert.equal(read(root, '.codex/config.toml'), read(repo, 'assets/unreal-project-template/.codex/config.toml'));
  assert.match(hook(root), /Unreal state \(manual Markdown\)/);
});

test('Unreal adoption and updates preserve existing Codex connections and customized roles', () => {
  const root = fixture();
  const config = '[mcp_servers.simulated_fixture]\nurl = "http://127.0.0.1:9999/mcp"\n';
  const role = 'name = "unreal_lead"\ndescription = "SIMULATED custom role"\ndeveloper_instructions = "SIMULATED existing instructions"\n';
  put(root, '.codex/config.toml', config);
  put(root, '.codex/agents/unreal-lead.toml', role);
  success(install(root));
  success(install(root));
  assert.equal(read(root, '.codex/config.toml'), config);
  assert.equal(read(root, '.codex/agents/unreal-lead.toml'), role);
  const files = Object.keys(snapshot(root));
  for (const relative of ['.codex/config.toml', '.codex/agents/unreal-lead.toml']) {
    const incoming = files.filter(file => file.startsWith('production/pikasstudio-install-conflicts/') && file.endsWith('/' + relative));
    assert.equal(incoming.length, 2, relative);
    for (const file of incoming) assert.equal(read(root, file), read(repo, 'assets/unreal-project-template/' + relative));
  }
  assert.ok(fs.statSync(path.join(root, '.codex/agents/unreal-blueprints.toml')).isFile());
});

test('Unreal updates preserve user state, back up originals, and retain installed skills', () => {
  const bundle = fixture('none'), root = fixture();
  for (const rel of ['assets/unreal-project-template', 'skills', '.codex-plugin']) {
    fs.cpSync(path.join(repo, rel), path.join(bundle, rel), { recursive: true });
  }
  put(bundle, 'scripts/install-unreal-project.ps1', read(repo, 'scripts/install-unreal-project.ps1'));
  success(install(root, { bundle, args: ['-InstallSkills'] }));
  const state = read(root, 'production/studio-state.md') + '\nSIMULATED user-owned state\n';
  put(root, 'production/studio-state.md', state);
  const originalDoc = read(root, 'docs/unreal-engine.md');
  put(bundle, 'assets/unreal-project-template/docs/unreal-engine.md', originalDoc + '\nSIMULATED incoming documentation\n');
  put(bundle, 'assets/unreal-project-template/production/studio-state.md', '# SIMULATED changed incoming state');
  success(install(root, { bundle }));
  assert.equal(read(root, 'production/studio-state.md'), state);
  assert.match(read(root, 'docs/unreal-engine.md'), /SIMULATED incoming documentation/);
  const paths = Object.keys(snapshot(root));
  const conflict = paths.find(rel => /pikasstudio-install-conflicts\/[^/]+\/production\/studio-state\.md$/.test(rel));
  assert.equal(read(root, conflict), '# SIMULATED changed incoming state');
  const backup = paths.find(rel => /pikasstudio-install-backups\/[^/]+\/docs\/unreal-engine\.md$/.test(rel));
  assert.equal(read(root, backup), originalDoc);
  assert.ok(paths.some(rel => /pikasstudio-install-backups\/[^/]+\/pikasstudio-install-manifest\.json$/.test(rel)));
  assert.equal(JSON.parse(read(root, 'production/pikasstudio-install-manifest.json')).installSkills, true);
});

test('Unreal unreadable manifest preserves existing content and retains the damaged manifest', () => {
  const root = fixture();
  put(root, 'production/pikasstudio-install-manifest.json', '{ damaged fixture');
  put(root, 'AGENTS.md', 'SIMULATED project instructions');
  success(install(root));
  assert.equal(read(root, 'AGENTS.md'), 'SIMULATED project instructions');
  const backups = Object.keys(snapshot(root)).filter(rel => /pikasstudio-install-backups\/[^/]+\/pikasstudio-install-manifest\.json$/.test(rel));
  assert.equal(backups.length, 1);
  assert.equal(read(root, backups[0]), '{ damaged fixture');
});

for (const [relative, type, skills] of [
  ['AGENTS.md', 'directory', false],
  ['docs/unreal-engine.md', 'directory', false],
  ['production/pikasstudio-install-manifest.json', 'directory', false],
  ['docs', 'file', false],
  ['.agents', 'file', true],
  ['production/pikasstudio-install-conflicts', 'file', false],
  ['production/pikasstudio-install-backups', 'file', false]
]) {
  test(`Unreal preflights ${type} collision at ${relative} without partial writes`, () => {
    const root = fixture();
    if (type === 'directory') fs.mkdirSync(path.join(root, relative), { recursive: true });
    else put(root, relative, 'SIMULATED existing file');
    const before = snapshot(root);
    for (const args of [[], ['-DryRun']]) {
      const result = install(root, { args: [...(skills ? ['-InstallSkills'] : []), ...args] });
      assert.notEqual(result.status, 0, result.output);
      assert.match(result.output, /Destination (?:parent )?must be/);
      assert.deepEqual(snapshot(root), before);
    }
  });
}

for (const relative of ['docs', 'AGENTS.md', 'production/pikasstudio-install-backups']) {
  test(`Unreal refuses linked destination ${relative} before writing`, () => {
    const root = fixture(), outside = fixture('none');
    put(outside, 'sentinel.txt', 'SIMULATED external content');
    const link = path.join(root, relative);
    fs.mkdirSync(path.dirname(link), { recursive: true });
    fs.symlinkSync(outside, link, process.platform === 'win32' ? 'junction' : 'dir');
    const before = snapshot(root), external = snapshot(outside);
    const result = install(root);
    assert.notEqual(result.status, 0, result.output);
    assert.match(result.output, /Refusing linked destination/);
    assert.deepEqual(snapshot(root), before);
    assert.deepEqual(snapshot(outside), external);
  });
}

for (const [relative, type] of [['docs', 'file'], ['AGENTS.md', 'directory']]) {
  test(`Unity also preflights ${type} collision at ${relative} without partial writes`, () => {
    const root = fixture('Unity');
    if (type === 'directory') fs.mkdirSync(path.join(root, relative));
    else put(root, relative, 'SIMULATED existing file');
    const before = snapshot(root), result = install(root, { engine: 'Unity' });
    assert.notEqual(result.status, 0, result.output);
    assert.match(result.output, /Destination (?:parent )?must be/);
    assert.deepEqual(snapshot(root), before);
  });
}

test('Unreal installer requires a project descriptor and writes nothing to an unrelated directory', () => {
  const root = fixture('none'), before = snapshot(root), result = install(root);
  assert.notEqual(result.status, 0, result.output);
  assert.match(result.output, /Not an Unreal project/);
  assert.deepEqual(snapshot(root), before);
});

test('session context resumes Unreal Markdown and Unity JSON from nested folders without writes', () => {
  const unreal = fixture(), unity = fixture('Unity');
  put(unreal, 'production/studio-state.md', '\uFEFF- Current stage: slice\n- Current milestone/candidate: fixture-7\n- Next recommended action: verify input\n- Active blockers: none\n');
  put(unity, 'production/studio-state.json', '\uFEFF' + JSON.stringify({ stage: 'alpha', milestone: 'fixture-9', current_work: { story: 'input' }, blockers: ['fixture'], evidence: [1, 2] }));
  for (const root of [unreal, unity]) fs.mkdirSync(path.join(root, 'Source/Nested'), { recursive: true });
  const beforeUnreal = snapshot(unreal), beforeUnity = snapshot(unity);
  const ue = hook(unreal, { cwd: path.join(unreal, 'Source/Nested'), hook_event_name: 'SessionStart' });
  assert.match(ue, /Unreal state.*stage=slice, candidate=fixture-7, next=verify input, blockers=none/);
  assert.ok(ue.includes(unreal));
  assert.match(hook(unity, { cwd: path.join(unity, 'Source/Nested') }), /Unity state: stage=alpha, milestone=fixture-9, current_story=input, blockers=1.*evidence=2/);
  assert.deepEqual(snapshot(unreal), beforeUnreal);
  assert.deepEqual(snapshot(unity), beforeUnity);
});

for (const [engine, parentEngine] of [['Unreal', 'Unity'], ['Unity', 'Unreal']]) {
  test(`missing ${engine} state stops at its descriptor instead of loading parent ${parentEngine} state`, () => {
    const parent = fixture(parentEngine);
    put(parent, `production/studio-state.${parentEngine === 'Unity' ? 'json' : 'md'}`, parentEngine === 'Unity' ? { stage: 'DO-NOT-LOAD-PARENT' } : '- Current stage: DO-NOT-LOAD-PARENT');
    const child = path.join(parent, 'NestedGame');
    fs.mkdirSync(child);
    if (engine === 'Unreal') put(child, 'Nested.uproject', {});
    else {
      fs.mkdirSync(path.join(child, 'Assets'));
      put(child, 'Packages/manifest.json', {});
      put(child, 'ProjectSettings/ProjectVersion.txt', 'fixture');
    }
    const context = hook(child);
    assert.ok(context.includes(`${engine} project found at ${child}`));
    assert.match(context, /is missing/);
    assert.doesNotMatch(context, /DO-NOT-LOAD-PARENT/);
  });
}

test('descriptor selects the matching state; mixed engine projects require resolution', () => {
  const root = fixture();
  put(root, 'production/studio-state.json', { stage: 'WRONG-ENGINE' });
  assert.match(hook(root), /studio-state\.md is missing/);
  fs.mkdirSync(path.join(root, 'Assets'));
  put(root, 'Packages/manifest.json', {});
  put(root, 'ProjectSettings/ProjectVersion.txt', 'fixture');
  assert.match(hook(root), /ambiguous Unity\/Unreal project identity/);
  assert.doesNotMatch(hook(root), /WRONG-ENGINE/);
});

test('session context reports malformed, oversized, and non-file state safely', () => {
  const root = fixture('Unity');
  put(root, 'production/studio-state.json', '{ damaged');
  assert.match(hook(root), /could not be read/);
  put(root, 'production/studio-state.json', 'x'.repeat(2 * 1024 * 1024 + 1));
  const large = hook(root);
  assert.match(large, /too large/);
  assert.ok(large.length < 1000);
  fs.unlinkSync(path.join(root, 'production/studio-state.json'));
  fs.mkdirSync(path.join(root, 'production/studio-state.json'));
  assert.match(hook(root), /must be a regular file/);
});

test('session context refuses linked state folders', () => {
  const root = fixture(), outside = fixture('none');
  put(outside, 'studio-state.md', '- Current stage: DO-NOT-LOAD-EXTERNAL');
  fs.symlinkSync(outside, path.join(root, 'production'), process.platform === 'win32' ? 'junction' : 'dir');
  const context = hook(root);
  assert.match(context, /linked studio state is not loaded/);
  assert.doesNotMatch(context, /DO-NOT-LOAD-EXTERNAL/);
});

test('session context prefers Unreal structured state and remains read-only', () => {
  const root = fixture();
  put(root, 'production/studio-state.md', '- Current stage: WRONG-OLD-STAGE');
  put(root, 'production/unreal-studio-state.json', { schema_version: 1, engine: 'Unreal', revision: 7, stage: 'alpha', candidate: 'fixture-candidate', tasks: [{status: 'done'}, {status: 'ready'}], defects: [{status: 'open'}] });
  const before = snapshot(root), context = hook(root);
  assert.match(context, /Unreal state \(unverified summary\): stage=alpha, revision=7, candidate=fixture-candidate, unfinished_tasks=1, unresolved_defects=1/);
  assert.match(context, /journal integrity/); assert.doesNotMatch(context, /WRONG-OLD-STAGE/);
  assert.deepEqual(snapshot(root), before);
});

test('damaged or wrong-engine Unreal structured state never falls back to Markdown', () => {
  const root = fixture(); put(root, 'production/studio-state.md', '- Current stage: WRONG-FALLBACK');
  for (const value of ['broken JSON', {schema_version: 1, engine: 'Unity', revision: 1, stage: 'alpha'}, {schema_version: 1, engine: 'Unreal', revision: -1, stage: 'complete'}]) {
    put(root, 'production/unreal-studio-state.json', value);
    const before = snapshot(root), context = hook(root);
    assert.match(context, /could not be read/); assert.match(context, /unreal-studio-state\.json/);
    assert.doesNotMatch(context, /WRONG-FALLBACK/); assert.deepEqual(snapshot(root), before);
  }
});

test('linked Unreal structured state is rejected without a Markdown fallback', () => {
  const root = fixture(), outside = fixture();
  put(outside, 'state.json', {schema_version: 1, engine: 'Unreal', revision: 1, stage: 'complete'});
  put(root, 'production/studio-state.md', '- Current stage: WRONG-FALLBACK');
  const link = path.join(root, 'production/unreal-studio-state.json');
  fs.symlinkSync(outside, link, process.platform === 'win32' ? 'junction' : 'dir');
  try { assert.match(hook(root), /linked studio state/); assert.doesNotMatch(hook(root), /WRONG-FALLBACK/); }
  finally { fs.unlinkSync(link); }
});

test('configured hook command resolves plugin paths containing spaces through the native shell', () => {
  const bundle = path.join(fixture('none'), 'plugin path with spaces');
  put(bundle, 'scripts/session-context.mjs', read(repo, 'scripts/session-context.mjs'));
  put(bundle, 'assets/unity-project-template/tools/studio/project-root.mjs', read(repo, 'assets/unity-project-template/tools/studio/project-root.mjs'));
  const root = fixture();
  put(root, 'production/studio-state.md', '- Current stage: hook-command-fixture');
  const config = JSON.parse(read(repo, 'hooks/hooks.json'));
  const command = config.hooks.SessionStart[0].hooks[0].command;
  const args = process.platform === 'win32' ? ['-NoLogo', '-NoProfile', '-NonInteractive', '-Command', command] : ['-c', command];
  const result = spawnSync(process.platform === 'win32' ? 'pwsh' : 'sh', args,
    { cwd: root, env: { ...process.env, PLUGIN_ROOT: bundle }, input: JSON.stringify({ cwd: root }), encoding: 'utf8', timeout: 10000 });
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stderr);
  assert.match(JSON.parse(result.stdout).hookSpecificOutput.additionalContext, /stage=hook-command-fixture/);
});
