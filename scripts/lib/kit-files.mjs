// Names of Vectora Kit's own files in a project (docs/framework/adr/0015-vectora-kit-file-names.md).
// Until 3.0 they carried the old name "aios"; the old names are still read for one major version, with a warning,
// and `vectora-kit update` renames them.
import { existsSync } from 'node:fs';
import { join } from 'node:path';

export const CONFIG_FILE = 'vectora-kit.yml'; // project configuration, owned by the project
export const KIT_DIR = 'vectora-kit'; // owned by Vectora Kit: the project does not edit it
export const LOCK_FILE = `${KIT_DIR}/lock.json`; // what is installed, written only by the installer
export const MANIFEST_FILE = `${KIT_DIR}/manifest.json`; // what to install; exists only in the framework source
export const NEW_SUFFIX = '.vectora-new'; // the framework version of a file the project changed
export const SCRIPT_PREFIX = 'vectora:'; // npm script name when the project already uses the plain name
export const PROFILE_ENV = 'VECTORA_PROFILE';
export const MARK = 'vectora-kit'; // block markers: <!-- vectora-kit:start --> … <!-- vectora-kit:end -->, # vectora-kit:start

// Names before 3.0 (removed in 4.0).
export const LEGACY = {
  config: '.aios.yml',
  dir: '.aios',
  lock: '.aios/lock.json',
  newSuffix: '.aios-new',
  scriptPrefix: 'aios:',
  profileEnv: 'AI_ORG_PROFILE',
  mark: 'aios',
};

const warned = new Set();
function warnOnce(message) {
  if (warned.has(message)) return;
  warned.add(message);
  console.warn(`vectora-kit: ${message}`);
}

// Project config file: vectora-kit.yml, or the pre-3.0 .aios.yml with a warning. Returns the relative path or null.
export function configFile(root, { warn = true } = {}) {
  if (existsSync(join(root, CONFIG_FILE))) return CONFIG_FILE;
  if (existsSync(join(root, LEGACY.config))) {
    if (warn) warnOnce(`${LEGACY.config} is the pre-3.0 name of ${CONFIG_FILE}; run \`vectora-kit update\` to rename it`);
    return LEGACY.config;
  }
  return null;
}

// Install lock: vectora-kit/lock.json, or the pre-3.0 .aios/lock.json. Returns the relative path or null.
export function lockFile(root) {
  if (existsSync(join(root, LOCK_FILE))) return LOCK_FILE;
  if (existsSync(join(root, LEGACY.lock))) return LEGACY.lock;
  return null;
}

// Profile from the environment: VECTORA_PROFILE, or the pre-3.0 AI_ORG_PROFILE with a warning.
export function profileFromEnv(env = process.env) {
  if (env[PROFILE_ENV]) return env[PROFILE_ENV];
  if (env[LEGACY.profileEnv]) {
    warnOnce(`${LEGACY.profileEnv} is the pre-3.0 name of ${PROFILE_ENV}; rename it`);
    return env[LEGACY.profileEnv];
  }
  return undefined;
}

// Block markers, new or pre-3.0. Markdown: <!-- <mark>:start … --> … <!-- <mark>:end -->; hash: # <mark>:start … # <mark>:end.
const MARKS = `(?:${MARK}|${LEGACY.mark})`;
export const BLOCK_RE = new RegExp(`<!-- ${MARKS}:start[^>]*-->[\\s\\S]*?<!-- ${MARKS}:end -->`);
export const BLOCK_BODY_RE = new RegExp(`<!-- ${MARKS}:start[^>]*-->([\\s\\S]*?)<!-- ${MARKS}:end -->`);
export const HASH_BLOCK_RE = new RegExp(`# ${MARKS}:start[^\\n]*\\n[\\s\\S]*?# ${MARKS}:end`);
export const HASH_BLOCK_BODY_RE = new RegExp(`# ${MARKS}:start[^\\n]*\\n([\\s\\S]*?)# ${MARKS}:end`);
