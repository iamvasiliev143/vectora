// True when the module is the script node was started with. Compares real paths: package managers start bins
// through symlinks (pnpm's store, npx's cache) and Windows may pass a short 8.3 path, so plain path equality
// misses and the CLI would exit silently without running.
import { realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export function isMain(moduleUrl) {
  const started = process.argv[1];
  if (!started) return false;
  try {
    return realpathSync.native(started) === realpathSync.native(fileURLToPath(moduleUrl));
  } catch {
    return false;
  }
}

// Command-line arguments without a leading `--`: npm strips the separator in `npm run x -- args`, but pnpm,
// Yarn and Bun pass it through to the script.
export function cliArgs(argv = process.argv.slice(2)) {
  return argv[0] === '--' ? argv.slice(1) : argv;
}
