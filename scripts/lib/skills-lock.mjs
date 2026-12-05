// Third-party skills taken in as is (skill-engineering/references/external-intake.md). Two lock files record each
// one with its source, commit and folder hash:
// - skills-lock.json — skills the project pinned itself; always linked; `vectora-kit update` never writes into them;
// - .agents/vendor-skills.lock.json — official framework skills shipped with Vectora Kit (ADR 0014); linked only when
//   the project stack names one of the entry's `stack` values; updated with the framework.
// Such a skill keeps its own format, so the organization's skill schema does not apply to it; instead its folder must
// still match the recorded hash. A project pin wins over a vendor entry of the same name.
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export const LOCK_FILE = 'skills-lock.json';
export const VENDOR_LOCK_FILE = '.agents/vendor-skills.lock.json';
const SKIP_DIRS = new Set(['.git', '__pycache__', '__pypackages__']);

const readLock = (file) => (existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')).skills ?? {}) : {});

// Skills the project pinned in skills-lock.json.
export function loadProjectSkillsLock(root) {
  return readLock(join(root, LOCK_FILE));
}

// Vendor skills shipped with the framework, each marked `vendor: true`.
export function loadVendorSkillsLock(root) {
  return Object.fromEntries(Object.entries(readLock(join(root, VENDOR_LOCK_FILE))).map(([id, e]) => [id, { ...e, vendor: true }]));
}

// Every third-party skill: vendor entries, overridden by the project's own pins.
export function loadSkillsLock(root) {
  return { ...loadVendorSkillsLock(root), ...loadProjectSkillsLock(root) };
}

// Technologies the project declares in vectora-kit.yml `stack` (any layer), lower-cased.
export function stackTechs(project) {
  const stack = project?.stack ?? {};
  return new Set(Object.values(stack).flatMap((v) => (Array.isArray(v) ? v : [v])).filter(Boolean).map((t) => String(t).toLowerCase()));
}

// Vendor skills for the declared stack (a pinned project copy of the same name is linked as a project pin instead).
export function vendorSkillsForStack(root, techs) {
  const pinned = loadProjectSkillsLock(root);
  return Object.entries(loadVendorSkillsLock(root))
    .filter(([id, e]) => !pinned[id] && (e.stack ?? []).some((t) => techs.has(String(t).toLowerCase())))
    .map(([id]) => id);
}

function listFiles(dir, prefix = '') {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) out.push(...listFiles(join(dir, entry.name), rel));
    } else if (entry.name !== 'metadata.json') out.push(rel);
  }
  return out;
}

// Same algorithm as the `skills` CLI: files sorted by UTF-8 path bytes; text files with CRLF → LF;
// SHA-256 over `path NUL length NUL content` for every file.
export function skillFolderHash(dir) {
  const files = listFiles(dir).sort((a, b) => Buffer.compare(Buffer.from(a, 'utf8'), Buffer.from(b, 'utf8')));
  const h = createHash('sha256');
  for (const rel of files) {
    let content = readFileSync(join(dir, rel));
    if (!content.includes(0)) content = Buffer.from(content.toString('utf8').replace(/\r\n/g, '\n'), 'utf8');
    h.update(rel);
    h.update('\0');
    h.update(String(content.length));
    h.update('\0');
    h.update(content);
  }
  return h.digest('hex');
}

// A framework path that belongs to a locked third-party skill (the project's copy wins over the framework's).
export function isLockedSkillPath(path, lockedIds) {
  const m = /^\.agents\/skills\/([^/]+)\//.exec(path);
  return Boolean(m && lockedIds.has(m[1]));
}
