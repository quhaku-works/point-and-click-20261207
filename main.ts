import { chmodSync, cpSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repository = realpathSync(fileURLToPath(new URL('.', import.meta.url)));
const directories = ['game', 'screenshots'];
const caps = {
  text_max_bytes: 160 * 1024,
  screenshots: { max: 4, max_bytes: 256 * 1024 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
};
const includes = (parent: string, child: string) => {
  const difference = relative(parent, child);
  return !isAbsolute(difference) && difference !== '..' && !difference.startsWith(`..${sep}`);
};

function entryAt(path: string) {
  return lstatSync(path, { throwIfNoEntry: false });
}

function canonicalOutput(path: string): string {
  if (entryAt(path)) return realpathSync(path);
  return join(canonicalOutput(dirname(path)), basename(path));
}

function matchesBytes(file: string, expected: Uint8Array) {
  const stat = entryAt(file);
  return stat?.isFile() && stat.size === expected.length && readFileSync(file).equals(expected);
}

function verifyInputTree(target: string, staged: string) {
  const expected = readdirSync(staged, { withFileTypes: true });
  const existing = new Map(readdirSync(target, { withFileTypes: true }).map(entry => [entry.name, entry]));
  for (const entry of expected) {
    const path = join(target, entry.name);
    const source = join(staged, entry.name);
    const match = existing.get(entry.name);
    if (entry.isDirectory() && match?.isDirectory()) {
      verifyInputTree(path, source);
    } else if (!entry.isFile() || !match?.isFile() || !matchesBytes(path, readFileSync(source))) {
      throw new Error(`entry is missing, changed, or unverifiable at ${path}`);
    }
    existing.delete(entry.name);
  }
  const extra = existing.keys().next().value;
  if (extra !== undefined) throw new Error(`unexpected entry at ${join(target, extra)}`);
}

function checkOutputContents(output: string, staged: string, dossier: Uint8Array) {
  try {
    const target = entryAt(output);
    if (!target) return { copyInputs: true, writeDossier: true };
    if (!target.isDirectory()) throw new Error(`output path is not a directory at ${output}`);
    const entries = readdirSync(output, { withFileTypes: true });
    if (entries.length === 0) return { copyInputs: true, writeDossier: true };

    for (const entry of entries) {
      const allowed = entry.name === 'dossier.json' ? entry.isFile() : directories.includes(entry.name) && entry.isDirectory();
      if (!allowed) throw new Error(`unexpected entry at ${join(output, entry.name)}`);
    }
    for (const name of directories) {
      const path = join(output, name);
      if (!entries.some(entry => entry.name === name)) throw new Error(`missing output directory at ${path}`);
      verifyInputTree(path, join(staged, name));
    }
    const hasDossier = entries.some(entry => entry.name === 'dossier.json');
    const path = join(output, 'dossier.json');
    if (hasDossier && !matchesBytes(path, dossier)) throw new Error(`dossier does not match this build at ${path}`);
    return { copyInputs: false, writeDossier: !hasDossier };
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(`Refusing to use existing output: ${reason}. Use a fresh output directory.`);
  }
}

function makeStagingWritable(path: string) {
  const stat = lstatSync(path);
  if (stat.isDirectory()) {
    chmodSync(path, (stat.mode & 0o777) | 0o700);
    for (const name of readdirSync(path)) makeStagingWritable(join(path, name));
  } else if (stat.isFile()) {
    chmodSync(path, (stat.mode & 0o777) | 0o200);
  }
}

try {
  const output = canonicalOutput(resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output'));
  const protectedDirectories = [...directories, 'vendor', '.makefun'];
  if (includes(output, repository) || protectedDirectories.some(name => includes(join(repository, name), output))) {
    throw new Error(`Refusing to use a protected repository path for build output: ${output}`);
  }
  if (entryAt(join(output, 'main.ts')) || entryAt(join(output, 'vendor/makefun-game.ts'))) {
    throw new Error(`Refusing to clear build input files at: ${output}`);
  }

  const staged = mkdtempSync(join(tmpdir(), 'last-beam-'));
  try {
    for (const name of directories) cpSync(join(repository, name), join(staged, name), { recursive: true });
    const dossier = buildDossier(staged, caps);
    const { copyInputs, writeDossier } = checkOutputContents(output, staged, dossier);
    if (copyInputs) {
      mkdirSync(output, { recursive: true });
      for (const name of directories) {
        cpSync(join(staged, name), join(output, name), { recursive: true, force: false, errorOnExist: true });
      }
    }
    if (writeDossier) writeFileSync(join(output, 'dossier.json'), dossier, { flag: 'wx' });
  } finally {
    // Input copies inherit the source modes, including read-only directories.
    makeStagingWritable(staged);
    rmSync(staged, { recursive: true, force: true });
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
