// For ModJolt's isolated check builds only. GitHub Desktop's build copies the Copilot SDK
// into out/copilot, and that SDK contains agent plugin files, which an isolated step never
// writes. History does not use Copilot, so check builds skip that one copy. Release builds
// run the unchanged script and include Copilot.
const Module = require('module');
const path = require('path');
const resolve = Module._resolveFilename;
Module._resolveFilename = function (request, parent, ...rest) {
  if (request === './copilot' && parent && parent.filename && parent.filename.endsWith(path.join('script', 'build.ts'))) {
    return path.join(__dirname, 'copilot-skipped.cjs');
  }
  return resolve.call(this, request, parent, ...rest);
};

// The build also copies whole folders (static resources, git) that can hold names an isolated
// step never writes (a .github/workflows folder in a licence list, for one). Check builds leave
// those entries out; nothing in the app reads them.
const fs = require('fs');
const PROTECTED = ['.claude', '.cursor', '.codex', '.gemini', '.windsurf', '.clinerules', '.continue', '.vscode', '.junie', '.roo', '.kiro', '.amazonq', '.opencode', '.husky', '.githooks', '.github/instructions', '.github/prompts', '.github/workflows',
  'AGENTS.md', 'AGENT.md', 'CLAUDE.md', 'CLAUDE.local.md', 'GEMINI.md', '.cursorrules', '.windsurfrules', '.github/copilot-instructions.md', '.mcp.json', 'opencode.json', 'mcp.json', '.pre-commit-config.yaml', 'lefthook.yml', '.lefthook.yml',
  '.npmrc', '.yarnrc', '.yarnrc.yml', '.pnpmfile.js', '.pnpmfile.cjs', '.pnpmfile.mjs', 'pnpm-workspace.yaml', 'bunfig.toml', '.git'].map((s) => s.toLowerCase().split('/'));
const isProtected = (p) => {
  const segs = p.toLowerCase().split(/[\\/]/);
  return PROTECTED.some((seq) => segs.some((_, i) => seq.every((s, j) => segs[i + j] === s)));
};
const DEP_FILES = ['package.json', 'package-lock.json', 'npm-shrinkwrap.json', 'yarn.lock', 'pnpm-lock.yaml', 'bun.lock', 'bun.lockb', 'go.mod', 'go.sum', 'cargo.toml', 'cargo.lock', 'pyproject.toml', 'uv.lock'];
const cpSync = fs.cpSync;
fs.cpSync = function (src, dest, opts = {}) {
  const filter = opts.filter;
  const root = String(src);
  // static resources are copied as they are: dependency files inside them (a vendored
  // library's package.json) are left out too, since only install steps write those
  const fromStatic = /[\\/](static|gemoji)([\\/]|$)/.test(root);
  const dep = (s) => fromStatic && DEP_FILES.includes(String(s).split(/[\\/]/).pop().toLowerCase());
  return cpSync.call(this, src, dest, { ...opts, filter: (s, d) => !isProtected(String(s).slice(root.length)) && !dep(s) && (filter ? filter(s, d) : true) });
};
