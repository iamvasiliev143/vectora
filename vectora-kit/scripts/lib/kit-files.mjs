// Names of Vectora Kit's own files in a project (docs/framework/adr/0015-vectora-kit-file-names.md,
// docs/framework/adr/0016-framework-folders-in-vectora-kit.md).
import { existsSync } from 'node:fs';
import { join } from 'node:path';

export const CONFIG_FILE = 'vectora-kit.yml'; // project configuration, owned by the project
export const KIT_DIR = 'vectora-kit'; // owned by Vectora Kit: the framework folders, the lock and, in the source, the manifest
export const LOCK_FILE = `${KIT_DIR}/lock.json`; // what is installed, written only by the installer
export const MANIFEST_FILE = `${KIT_DIR}/manifest.json`; // what to install; exists only in the framework source
export const NEW_SUFFIX = '.vectora-new'; // the framework version of a file the project changed
export const SCRIPT_PREFIX = 'vectora:'; // npm script name when the project already uses the plain name
export const PROFILE_ENV = 'VECTORA_PROFILE';
export const MARK = 'vectora-kit'; // block markers: <!-- vectora-kit:start --> … <!-- vectora-kit:end -->, # vectora-kit:start

// Project config file: the relative path, or null when the project has none.
export function configFile(root) {
  return existsSync(join(root, CONFIG_FILE)) ? CONFIG_FILE : null;
}

// Install lock: the relative path, or null when Vectora Kit is not installed.
export function lockFile(root) {
  return existsSync(join(root, LOCK_FILE)) ? LOCK_FILE : null;
}

// Profile from the environment (VECTORA_PROFILE).
export function profileFromEnv(env = process.env) {
  return env[PROFILE_ENV] || undefined;
}

// Block markers. Markdown: <!-- vectora-kit:start … --> … <!-- vectora-kit:end -->; hash: # vectora-kit:start … # vectora-kit:end.
export const BLOCK_RE = new RegExp(String.raw`<!-- ${MARK}:start[^>]*-->[\s\S]*?<!-- ${MARK}:end -->`);
export const BLOCK_BODY_RE = new RegExp(String.raw`<!-- ${MARK}:start[^>]*-->([\s\S]*?)<!-- ${MARK}:end -->`);
export const HASH_BLOCK_RE = new RegExp(String.raw`# ${MARK}:start[^\n]*\n[\s\S]*?# ${MARK}:end`);
export const HASH_BLOCK_BODY_RE = new RegExp(String.raw`# ${MARK}:start[^\n]*\n([\s\S]*?)# ${MARK}:end`);
