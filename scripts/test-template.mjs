// Isolated template fixtures only: no engine, real game, or live MCP is used.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import {initialize as initializeUnreal,nextAction as nextUnreal} from '../assets/unreal-project-template/tools/unreal/studio-core.mjs';
import {recoverState as recoverUnreal} from '../assets/unreal-project-template/tools/unreal/records.mjs';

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

test('workflow MIT notice survives both installers without replacing the game license', () => {
  const expected = fs.readFileSync(path.join(repo, 'LICENSE'));
  for (const engine of ['Unreal', 'Unity']) {
    const root = fixture(engine), gameLicense = 'SIMULATED existing user game license\n';
    put(root, 'LICENSE', gameLicense);
    success(install(root, { engine }));
    assert.deepEqual(fs.readFileSync(path.join(root, 'PikasStudio-LICENSE.txt')), expected);
    assert.equal(read(root, 'LICENSE'), gameLicense);
    const manifest = JSON.parse(read(root, engine === 'Unreal' ? 'production/pikasstudio-install-manifest.json' : 'tools/studio/install-manifest.json'));
    assert.equal(manifest.files['PikasStudio-LICENSE.txt'], digest(expected));
  }
});

test('Unity installer rejects source/project overlap before writing', () => {
  const bundle = fixture('none');
  for (const rel of ['assets/unity-project-template', 'skills', '.codex-plugin', 'scripts/install-unity-project.ps1']) {
    fs.cpSync(path.join(repo, rel), path.join(bundle, rel), { recursive: true });
  }
  const root = path.join(bundle, 'NestedGame');
  put(root, 'Packages/manifest.json', { dependencies: {} });
  put(root, 'ProjectSettings/ProjectVersion.txt', 'm_EditorVersion: fixture-only');
  fs.mkdirSync(path.join(root, 'Assets'));
  const before = snapshot(root);
  const result = install(root, { engine: 'Unity', bundle });
  assert.notEqual(result.status, 0, result.output);
  assert.match(result.output, /must not overlap/);
  assert.deepEqual(snapshot(root), before);
});

test('Unity installer rejects linked template sources before writing', () => {
  const bundle = fixture('none'), outside = fixture('none'), root = fixture('Unity');
  for (const rel of ['assets/unity-project-template', 'skills', '.codex-plugin', 'scripts/install-unity-project.ps1']) {
    fs.cpSync(path.join(repo, rel), path.join(bundle, rel), { recursive: true });
  }
  put(outside, 'keep.txt', 'SIMULATED external reference');
  const link = path.join(bundle, 'assets/unity-project-template/linked-source');
  fs.symlinkSync(outside, link, process.platform === 'win32' ? 'junction' : 'dir');
  try {
    const before = snapshot(root), result = install(root, { engine: 'Unity', bundle });
    assert.notEqual(result.status, 0, result.output);
    assert.match(result.output, /Linked template sources/);
    assert.deepEqual(snapshot(root), before);
    assert.equal(read(outside, 'keep.txt'), 'SIMULATED external reference');
  } finally { fs.unlinkSync(link); }
});

test('Unity installer rejects mixed engine identities before writing', () => {
  const root = fixture('Unity');
  put(root, 'Fixture.uproject', { FileVersion: 3 });
  const before = snapshot(root), result = install(root, { engine: 'Unity' });
  assert.notEqual(result.status, 0, result.output);
  assert.match(result.output, /Ambiguous Unity\/Unreal/);
  assert.deepEqual(snapshot(root), before);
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
  put(unity, 'production/studio-state.json', '\uFEFF' + JSON.stringify({ schema_version:3, revision:0, stage: 'alpha', milestone: 'fixture-9', current_work: { story: 'input' }, blockers: ['fixture'], evidence: [1, 2] }));
  for (const root of [unreal, unity]) fs.mkdirSync(path.join(root, 'Source/Nested'), { recursive: true });
  const beforeUnreal = snapshot(unreal), beforeUnity = snapshot(unity);
  const ue = hook(unreal, { cwd: path.join(unreal, 'Source/Nested'), hook_event_name: 'SessionStart' });
  assert.match(ue, /Unreal state.*stage=slice, candidate=fixture-7, next=verify input, blockers=none/);
  assert.ok(ue.includes(fs.realpathSync.native(unreal)));
  assert.match(hook(unity, { cwd: path.join(unity, 'Source/Nested') }), /Unity state \(unverified summary\): stage=alpha, milestone=fixture-9, current_story=input, blockers=1.*evidence=2/);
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
    assert.ok(context.includes(`${engine} project found at ${fs.realpathSync.native(child)}`));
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

test('review M01 missing Unreal state with retained history directs recovery without Markdown fallback',()=>{
 const root=fixture(),plan=JSON.parse(read(repo,'assets/unreal-project-template/production/unreal-plan.example.json'));plan.example_only=false;plan.project_name='SIMULATED retained-history fixture';initializeUnreal(root,plan);
 const journal=read(root,'production/unreal/history/00000000.json');
 put(root,'production/studio-state.md','- Current stage: WRONG-OLD-MARKDOWN\n- Next recommended action: WRONG-OLD-NEXT');
 fs.unlinkSync(path.join(root,'production/unreal-studio-state.json'));fs.mkdirSync(path.join(root,'Content/Nested'),{recursive:true});
 for(const cwd of [root,path.join(root,'Content/Nested')]){
  const before=snapshot(root),context=hook(cwd);assert.equal(nextUnreal(root).action,'recover-records');
  assert.match(context,/history path exists.*unreal-studio-state\.json is missing/);assert.match(context,/recovery-plan/);
  assert.match(context,/do not initialize, adopt, or load Markdown/);assert.doesNotMatch(context,/WRONG-OLD|manual Markdown/);assert.deepEqual(snapshot(root),before);
 }
 fs.unlinkSync(path.join(root,'production/studio-state.md'));const before=snapshot(root);assert.match(hook(root),/recovery-plan/);assert.deepEqual(snapshot(root),before);
 recoverUnreal(root,{confirm:true,approver:'SIMULATED user',reason:'SIMULATED approved exact-head restoration'});
 assert.match(hook(root),/unverified summary\): stage=concept/);assert.equal(read(root,'production/unreal/history/00000000.json'),journal);
 for(const type of ['empty directory','non-directory']){
  const other=fixture();put(other,'production/studio-state.md','- Current stage: WRONG-FALLBACK');
  if(type==='empty directory')fs.mkdirSync(path.join(other,'production/unreal/history'),{recursive:true});else put(other,'production/unreal/history','SIMULATED invalid history marker');
  const unchanged=snapshot(other);assert.match(hook(other),/history path exists/);assert.doesNotMatch(hook(other),/WRONG-FALLBACK|manual Markdown/);assert.deepEqual(snapshot(other),unchanged);
 }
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
  fs.mkdirSync(path.join(bundle,'assets/unity-project-template/tools'),{recursive:true});fs.cpSync(path.join(repo,'assets/unity-project-template/tools/studio'),path.join(bundle,'assets/unity-project-template/tools/studio'),{recursive:true});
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

function bundleFor(engine,{empty=false,broken=false}={}){const b=fixture('none');for(const dir of ['skills','.codex-plugin'])fs.mkdirSync(path.join(b,dir));fs.mkdirSync(path.join(b,'assets/'+engine.toLowerCase()+'-project-template'),{recursive:true});if(!empty)fs.cpSync(path.join(repo,'assets/'+engine.toLowerCase()+'-project-template'),path.join(b,'assets/'+engine.toLowerCase()+'-project-template'),{recursive:true});if(!empty)fs.cpSync(path.join(repo,'skills'),path.join(b,'skills'),{recursive:true});put(b,'scripts/install-'+engine.toLowerCase()+'-project.ps1',read(repo,'scripts/install-'+engine.toLowerCase()+'-project.ps1'));put(b,'.codex-plugin/plugin.json',broken?'{ BROKEN JSON':{version:JSON.parse(read(repo,'.codex-plugin/plugin.json')).version});put(b,'.codex-plugin/template-files.json',read(repo,'.codex-plugin/template-files.json'));return b;}
test('broad repair B09 malformed release metadata leaves both destinations unchanged',()=>{for(const engine of ['Unity','Unreal']){const b=bundleFor(engine,{broken:true}),root=fixture(engine),before=snapshot(root),run=install(root,{engine,bundle:b});assert.notEqual(run.status,0);const after=snapshot(root);assert.deepEqual(after,before);}});
test('broad repair B10 both installers reject empty template bundles',()=>{for(const engine of ['Unity','Unreal']){const b=bundleFor(engine,{empty:true}),root=fixture(engine),run=install(root,{engine,bundle:b});assert.notEqual(run.status,0);assert.equal(fs.existsSync(path.join(root,'AGENTS.md')),false);}});
test('broad repair B04 installer hardlink refusal preserves the external alias',()=>{for(const engine of ['Unity','Unreal']){const b=bundleFor(engine),root=fixture(engine),outside=fixture('none');success(install(root,{engine,bundle:b}));const target=path.join(root,'AGENTS.md'),external=path.join(outside,'external.md');fs.copyFileSync(target,external);fs.unlinkSync(target);fs.linkSync(external,target);assert.equal(fs.statSync(target).nlink,2);const incoming=read(b,'assets/'+engine.toLowerCase()+'-project-template/AGENTS.md')+'\nSIMULATED incoming update\n';put(b,'assets/'+engine.toLowerCase()+'-project-template/AGENTS.md',incoming);const run=install(root,{engine,bundle:b,args:engine==='Unity'?['-Mode','Update']:[]});assert.notEqual(run.status,0);assert.match(run.output,/hardlinked/i);assert.notEqual(fs.readFileSync(external,'utf8'),incoming);}});


test('version 0.24.1 C06 full inventories reject missing transitive runtime and native helpers',()=>{
 for(const engine of ['Unity','Unreal'])for(const missing of engine==='Unity'?['tools/studio/paths.mjs','tools/unity/common.ps1']:['tools/unreal/records.mjs','tools/unreal/archive.ps1']){const bundle=bundleFor(engine),root=fixture(engine);fs.unlinkSync(path.join(bundle,'assets/'+engine.toLowerCase()+'-project-template',missing));const before=snapshot(root),result=install(root,{engine,bundle});assert.notEqual(result.status,0);assert.match(result.output,/Incomplete template bundle/);assert.deepEqual(snapshot(root),before);}
});
test('review R01 installers reject unlisted source files before writes and accept refreshed inventories',()=>{
 for(const engine of ['Unity','Unreal']){
  const control=fixture(engine);success(install(control,{engine}));
  for(const section of ['template','skills']){
   const bundle=bundleFor(engine),root=fixture(engine),name='SIMULATED-unlisted.txt',key=section==='skills'?'skills':engine.toLowerCase();
   const relative=section==='skills'?'game-studio/'+name:'docs/'+name,source=section==='skills'?'skills/'+relative:'assets/'+engine.toLowerCase()+'-project-template/'+relative;
   put(bundle,source,'SIMULATED source requiring an explicit inventory refresh');
   const before=snapshot(root),args=section==='skills'?['-InstallSkills']:[];
   for(const preview of [false,true]){
    const result=install(root,{engine,bundle,args:[...args,...(preview?['-DryRun']:[])]});assert.notEqual(result.status,0,result.output);assert.match(result.output,/Stale release file inventory.*unlisted source/);assert.deepEqual(snapshot(root),before,engine+' '+section+' preview='+preview);
   }
   const inventory=JSON.parse(read(bundle,'.codex-plugin/template-files.json'));inventory[key].push(relative);put(bundle,'.codex-plugin/template-files.json',inventory);
   success(install(root,{engine,bundle,args}));const destination=section==='skills'?'.agents/skills/'+relative:relative;
   assert.equal(read(root,destination),'SIMULATED source requiring an explicit inventory refresh');
   const wrapper='scripts/SIMULATED-source-snapshot.ps1';
   put(bundle,wrapper,String.raw`param([string]$Installer,[string]$ProjectPath,[string]$Engine,[string]$NodePath,[string]$WatchRoot,[string]$Extra)
$ErrorActionPreference='Stop';$script:added=$false
function Get-ChildItem {
 [CmdletBinding()]
 param([string]$LiteralPath,[switch]$Recurse,[switch]$File,[switch]$Force,[string]$Attributes,[string]$Filter)
 Microsoft.PowerShell.Management\Get-ChildItem @PSBoundParameters
 if(-not $script:added -and $File -and [IO.Path]::GetFullPath($LiteralPath) -eq [IO.Path]::GetFullPath($WatchRoot)){
  [IO.File]::WriteAllText((Join-Path $WatchRoot $Extra),'SIMULATED late unlisted source');$script:added=$true
 }
}
$options=@{ProjectPath=$ProjectPath;Confirm=$false}
if($Engine -eq 'Unity'){$options.NodePath=$NodePath}
if($WatchRoot.EndsWith('skills')){$options.InstallSkills=$true}
& $Installer @options
`);
   const lateRoot=fixture(engine),lateRelative=section==='skills'?'game-studio/SIMULATED-late-source.txt':'docs/SIMULATED-late-source.txt',watch=path.join(bundle,section==='skills'?'skills':'assets/'+engine.toLowerCase()+'-project-template');
   const late=spawnSync('pwsh',['-NoProfile','-NonInteractive','-File',path.join(bundle,wrapper),'-Installer',path.join(bundle,'scripts/install-'+engine.toLowerCase()+'-project.ps1'),'-ProjectPath',lateRoot,'-Engine',engine,'-NodePath',process.execPath,'-WatchRoot',watch,'-Extra',lateRelative],{encoding:'utf8',windowsHide:true,timeout:120000});
   assert.ifError(late.error);assert.equal(late.status,0,late.stdout+late.stderr);assert.equal(fs.existsSync(path.join(watch,lateRelative)),true);
   const lateDestination=section==='skills'?'.agents/skills/'+lateRelative:lateRelative;
   assert.equal(fs.existsSync(path.join(lateRoot,lateDestination)),false);
   const manifest=JSON.parse(read(lateRoot,engine==='Unity'?'tools/studio/install-manifest.json':'production/pikasstudio-install-manifest.json'));assert.equal(Object.hasOwn(manifest.files,lateDestination),false);
   const unchanged=snapshot(lateRoot),retry=install(lateRoot,{engine,bundle,args:[...args,...(engine==='Unity'?['-Mode','Update']:[])]});assert.notEqual(retry.status,0);assert.match(retry.output,/Stale release file inventory/);assert.deepEqual(snapshot(lateRoot),unchanged);
  }
 }
});

test('review L01 installers preserve edits and new files after preview and during the copy phase',()=>{
 for(const engine of ['Unity','Unreal']){
  const bundle=bundleFor(engine),baseline=fixture(engine);success(install(baseline,{engine,bundle}));
  const incoming=read(bundle,'assets/'+engine.toLowerCase()+'-project-template/AGENTS.md')+'\nSIMULATED incoming update\n';
  put(bundle,'assets/'+engine.toLowerCase()+'-project-template/AGENTS.md',incoming);
  const manifest=engine==='Unity'?'tools/studio/install-manifest.json':'production/pikasstudio-install-manifest.json';
  for(const kind of ['update','add','manifest','source','during-copy']){
   const root=fixture('none');fs.cpSync(baseline,root,{recursive:true});if(kind==='add')fs.unlinkSync(path.join(root,'AGENTS.md'));
   const before=snapshot(root),late='SIMULATED late '+kind+' edit\n';
   const relative=kind==='manifest'?manifest:'AGENTS.md',mutation=kind==='source'?path.join(bundle,'assets/'+engine.toLowerCase()+'-project-template/AGENTS.md'):path.join(root,relative);
   const result=spawnSync('pwsh',['-NoProfile','-NonInteractive','-File',path.join(repo,'scripts/fixtures/installer-preview-change.ps1'),'-Installer',path.join(bundle,'scripts/install-'+engine.toLowerCase()+'-project.ps1'),'-ProjectPath',root,'-Engine',engine,'-NodePath',process.execPath,'-MutationPath',mutation,'-MutationText',late,'-Barrier',kind==='during-copy'?'copy':'preview'],{encoding:'utf8',timeout:120000});
   assert.ifError(result.error);assert.notEqual(result.status,0,engine+' '+kind+': '+result.stdout+result.stderr);assert.match(result.stdout+result.stderr,/changed after preview/);
   const expected={...before};if(kind!=='source')expected[relative]=digest(late);
   const after=snapshot(root);
   if(kind==='during-copy'){
    for(const [name,hash] of Object.entries(expected))assert.equal(after[name],hash,engine+' '+kind+' '+name);
    assert.equal(after[manifest],before[manifest]);
   }else assert.deepEqual(after,expected,engine+' '+kind);
   put(bundle,'assets/'+engine.toLowerCase()+'-project-template/AGENTS.md',incoming);
   if(kind==='update'||kind==='add'){success(install(root,{engine,bundle,args:engine==='Unity'?['-Mode','Update']:[]}));assert.equal(read(root,'AGENTS.md'),late);}
  }
 }
});

test('review S01 interrupted manifest staging preserves baselines and late manifest edits in both installers',()=>{
 for(const engine of ['Unity','Unreal'])for(const mode of ['Initialize','Update'])for(const fault of ['partial','late-edit']){
  const bundle=bundleFor(engine),root=fixture(engine),section=engine.toLowerCase(),manifest=engine==='Unity'?'tools/studio/install-manifest.json':'production/pikasstudio-install-manifest.json';
  if(mode==='Update')success(install(root,{engine,bundle,args:['-InstallSkills']}));
  const user='SIMULATED user instructions must survive an interrupted install\n';put(root,'AGENTS.md',user);
  const incoming=read(bundle,'assets/'+section+'-project-template/AGENTS.md')+'\nSIMULATED new template instructions\n';put(bundle,'assets/'+section+'-project-template/AGENTS.md',incoming);
  const role='.codex/agents/producer.toml',roleText=read(bundle,'assets/'+section+'-project-template/'+role)+'\n# SIMULATED template update\n';put(bundle,'assets/'+section+'-project-template/'+role,roleText);
  const before=fs.existsSync(path.join(root,manifest))?read(root,manifest):null,late='{"SIMULATED":"other manifest writer"}\n';
  const wrapper='scripts/SIMULATED-manifest-write.ps1';
  put(bundle,wrapper,String.raw`# SIMULATED I/O failure / late save; disposable projects only.
param([string]$Installer,[string]$ProjectPath,[string]$Engine,[string]$NodePath,[string]$ManifestPath,[string]$Mode,[string]$Fault,[string]$Late)
$ErrorActionPreference='Stop';$script:fired=$false
function Out-File {
 [CmdletBinding()]param([Parameter(ValueFromPipeline)]$InputObject,[string]$LiteralPath,[string]$Encoding,[switch]$NoClobber)
 process {
  if($LiteralPath.StartsWith($ManifestPath,[StringComparison]::OrdinalIgnoreCase)){
   $script:fired=$true
   if($Fault -eq 'partial'){[IO.File]::WriteAllText($LiteralPath,'{');throw 'SIMULATED manifest write interrupted'}
   Microsoft.PowerShell.Utility\Out-File @PSBoundParameters
   [IO.File]::WriteAllText($ManifestPath,$Late)
  }else{Microsoft.PowerShell.Utility\Out-File @PSBoundParameters}
 }
}
$options=@{ProjectPath=$ProjectPath;Confirm=$false}
if($Engine -eq 'Unity'){$options.NodePath=$NodePath;$options.Mode=$Mode}
if($Mode -eq 'Initialize'){$options.InstallSkills=$true}
& $Installer @options
if(-not $script:fired){throw 'SIMULATED manifest failure barrier was not exercised'}
`);
  const result=spawnSync('pwsh',['-NoProfile','-NonInteractive','-File',path.join(bundle,wrapper),'-Installer',path.join(bundle,'scripts/install-'+section+'-project.ps1'),'-ProjectPath',root,'-Engine',engine,'-NodePath',process.execPath,'-ManifestPath',path.join(root,manifest),'-Mode',mode,'-Fault',fault,'-Late',late],{encoding:'utf8',windowsHide:true,timeout:120000,maxBuffer:16*1024*1024});
  assert.ifError(result.error);assert.notEqual(result.status,0,result.stdout+result.stderr);assert.match(result.stdout+result.stderr,fault==='partial'?/SIMULATED manifest write interrupted/:/changed after preview/);
  const after=fs.existsSync(path.join(root,manifest))?read(root,manifest):null;assert.equal(after,fault==='partial'?before:late,engine+' '+mode+' '+fault);assert.equal(read(root,'AGENTS.md'),user);
  assert.equal(Object.keys(snapshot(root)).some(name=>name.startsWith(manifest+'.')&&name.endsWith('.tmp')),false,'caught failure must remove its staging file');
  if(fault==='partial'){
   const args=[...(engine==='Unity'?['-Mode',mode]:[]),...(mode==='Initialize'?['-InstallSkills']:[])];success(install(root,{engine,bundle,args}));
   const saved=JSON.parse(read(root,manifest));assert.equal(saved.installSkills,true);assert.equal(read(root,'AGENTS.md'),user);assert.equal(read(root,role),roleText);assert.equal(saved.files[role],digest(roleText));
   const conflicts=Object.keys(snapshot(root)).filter(name=>name.endsWith('/AGENTS.md')&&name.includes('install-conflicts/'));assert.ok(conflicts.some(name=>read(root,name)===incoming));
  }
 }
});

test('review X01 linked project folders install update and retain the selected destination after alias changes',()=>{
 for(const engine of ['Unity','Unreal'])for(const style of ['leaf','ancestor','target-ancestor']){
  const bundle=bundleFor(engine),source=fixture(engine),parent=fixture('none'),otherParent=fixture('none'),container=fixture('none'),selected=path.join(parent,'Game'),other=path.join(otherParent,'Game'),alias=path.join(container,'SelectedGame'),inner=path.join(container,'TargetParent');fs.cpSync(source,selected,{recursive:true});fs.cpSync(source,other,{recursive:true});
  if(style==='target-ancestor')fs.symlinkSync(parent,inner,'junction');fs.symlinkSync(style==='leaf'?selected:style==='ancestor'?parent:path.join(inner,'Game'),alias,'junction');const project=style==='ancestor'?path.join(alias,'Game'):alias;
  const config='# SIMULATED existing project configuration\n';put(selected,'.codex/config.toml',config);const manifest=engine==='Unity'?'tools/studio/install-manifest.json':'production/pikasstudio-install-manifest.json',updateArgs=engine==='Unity'?['-Mode','Update']:[];
  try{
   const before=snapshot(selected),otherBefore=snapshot(other);success(install(project,{engine,bundle,args:['-InstallSkills','-DryRun']}));assert.deepEqual(snapshot(selected),before);assert.deepEqual(snapshot(other),otherBefore);
   success(install(project,{engine,bundle,args:['-InstallSkills']}));assert.equal(read(selected,'.codex/config.toml'),config);const saved=JSON.parse(read(selected,manifest));assert.equal(saved.installSkills,true);for(const [file,sha]of Object.entries(saved.files))assert.equal(digest(fs.readFileSync(path.join(selected,file))),sha,file);
   const role='.codex/agents/producer.toml',newRole=read(bundle,'assets/'+engine.toLowerCase()+'-project-template/'+role)+'\n# SIMULATED linked-project update\n';put(bundle,'assets/'+engine.toLowerCase()+'-project-template/'+role,newRole);success(install(project,{engine,bundle,args:updateArgs}));assert.equal(read(selected,role),newRole);assert.equal(read(selected,'.codex/config.toml'),config);assert.equal(JSON.parse(read(selected,manifest)).installSkills,true);
   // Retarget an owned fixture junction only, after the actual plan preview.
   // No project contents are moved or deleted by this simulated other writer.
   const nextRole=newRole+'# SIMULATED update after preview\n';put(bundle,'assets/'+engine.toLowerCase()+'-project-template/'+role,nextRole);
   put(bundle,'scripts/SIMULATED-retarget.mjs',String.raw`import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import assert from 'node:assert/strict';const [alias,other]=process.argv.slice(2),parent=path.dirname(path.resolve(alias)),relative=path.relative(os.tmpdir(),path.resolve(other));assert.ok(['SelectedGame','TargetParent'].includes(path.basename(alias)));assert.equal(path.dirname(parent),os.tmpdir());assert.ok(path.basename(parent).startsWith('pikasstudio-template-test-'));assert.ok(!path.isAbsolute(relative)&&relative!=='..'&&!relative.startsWith('..'+path.sep)&&relative.split(path.sep)[0].startsWith('pikasstudio-template-test-'));assert.ok(fs.lstatSync(alias).isSymbolicLink());assert.ok(fs.statSync(other).isDirectory());fs.unlinkSync(alias);fs.symlinkSync(other,alias,'junction');assert.equal(fs.realpathSync.native(alias),fs.realpathSync.native(other));`);
   put(bundle,'scripts/SIMULATED-retarget.ps1',String.raw`param([string]$Installer,[string]$ProjectPath,[string]$AliasPath,[string]$Other,[string]$Engine,[string]$NodePath)
$ErrorActionPreference='Stop';$global:SIMULATEDAliasRetargeted=$false
function ForEach-Object {
 [CmdletBinding()]param([Parameter(ValueFromPipeline)]$InputObject,[Parameter(Position=0)][scriptblock]$Process)
 begin{$items=[Collections.Generic.List[object]]::new()}
 process{$items.Add($InputObject)}
 end{
  $items | & (Get-Command ForEach-Object -CommandType Cmdlet) -Process $Process
  if(-not $global:SIMULATEDAliasRetargeted -and $items.Count -gt 0 -and $items[0] -is [Collections.IDictionary] -and $items[0].Contains('action') -and $items[0].Contains('relative')){
   & $NodePath (Join-Path $PSScriptRoot 'SIMULATED-retarget.mjs') $AliasPath $Other
   if($LASTEXITCODE -ne 0){throw 'SIMULATED fixture retarget failed'}
   $global:SIMULATEDAliasRetargeted=$true
  }
 }
}
$options=@{ProjectPath=$ProjectPath;Confirm=$false};if($Engine -eq 'Unity'){$options.NodePath=$NodePath;$options.Mode='Update'}
& $Installer @options
if(-not $global:SIMULATEDAliasRetargeted){throw 'SIMULATED preview barrier not reached'}
`);
   const changedAlias=style==='target-ancestor'?inner:alias,target=style==='leaf'?other:otherParent;
   const result=spawnSync('pwsh',['-NoProfile','-NonInteractive','-File',path.join(bundle,'scripts/SIMULATED-retarget.ps1'),'-Installer',path.join(bundle,'scripts/install-'+engine.toLowerCase()+'-project.ps1'),'-ProjectPath',project,'-AliasPath',changedAlias,'-Other',target,'-Engine',engine,'-NodePath',process.execPath],{encoding:'utf8',windowsHide:true,timeout:120000,maxBuffer:16*1024*1024});assert.ifError(result.error);assert.equal(result.status,0,engine+' '+style+': '+result.stdout+result.stderr);assert.equal(read(selected,role),nextRole);assert.equal(read(selected,'.codex/config.toml'),config);assert.deepEqual(snapshot(other),otherBefore);assert.equal(fs.realpathSync.native(project),fs.realpathSync.native(other));
  }finally{fs.unlinkSync(alias);if(style==='target-ancestor')fs.unlinkSync(inner);}
 }
});

test('release metadata README inventory and installers agree on the current version',()=>{
 const metadata=JSON.parse(read(repo,'.codex-plugin/plugin.json')),inventory=JSON.parse(read(repo,'.codex-plugin/template-files.json'));assert.match(metadata.version,/^\d+\.\d+\.\d+$/);assert.ok(fs.statSync(path.join(repo,'FIXES-'+metadata.version+'.md')).isFile());assert.equal(inventory.version,metadata.version);assert.ok(read(repo,'README.md').includes('Version '+metadata.version+'.'));
 const checked=spawnSync(process.execPath,[path.join(repo,'scripts/update-template-inventory.mjs'),'--check'],{encoding:'utf8'});assert.equal(checked.status,0,checked.stderr);
 for(const engine of ['Unity','Unreal']){const root=fixture(engine);success(install(root,{engine}));const file=engine==='Unity'?'tools/studio/install-manifest.json':'production/pikasstudio-install-manifest.json';assert.equal(JSON.parse(read(root,file)).version,metadata.version);}
});
