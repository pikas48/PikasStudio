import fs from 'node:fs';
import path from 'node:path';

// Engine descriptors are boundaries, including projects not yet initialized.
// State-only roots retain support for older installations and template checks.
export function findProject(start = process.cwd()) {
  let current = path.resolve(start);
  for (;;) {
    let names = [];
    try { names = fs.readdirSync(current, { withFileTypes: true }); } catch {}
    const unreal = names.some(entry => entry.isFile() && entry.name.toLowerCase().endsWith('.uproject'));
    const unity = ['Assets', 'Packages/manifest.json', 'ProjectSettings/ProjectVersion.txt'].every(relative => fs.existsSync(path.join(current, relative)));
    const markdown = fs.existsSync(path.join(current, 'production/studio-state.md'));
    const json = fs.existsSync(path.join(current, 'production/studio-state.json'));
    if (unreal || unity) return { root: current, engine: unreal && unity ? 'ambiguous' : unreal ? 'Unreal' : 'Unity' };
    if (markdown || json) return { root: current, engine: markdown && json ? 'ambiguous' : markdown ? 'Unreal' : 'Unity' };
    const parent = path.dirname(current);
    if (parent === current) return null;
    current = parent;
  }
}

export function findUnityProjectRoot(start = process.cwd()) {
  const project = findProject(start);
  return project?.engine === 'Unity' && fs.existsSync(path.join(project.root, 'production/studio-state.json')) ? project.root : null;
}
