import { randomUUID } from 'node:crypto';
import { readFile, writeFile, rename, unlink, lstat } from 'node:fs/promises';
import path from 'node:path';
import { problem } from './storage.js';

// Missing data and broken data are different. Never replace a corrupt index
// with an empty index in the course of a routine update.
export async function readJson(file, fallback) {
  try {
    const info = await lstat(file);
    if (!info.isFile() || info.isSymbolicLink()) throw problem('loadFailed', 500);
    return JSON.parse(await readFile(file, 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT' && fallback !== undefined) return fallback;
    throw problem('loadFailed', 500);
  }
}

export async function writeJson(file, value) {
  const tmp = path.join(path.dirname(file), randomUUID() + '.tmp');
  try {
    await writeFile(tmp, JSON.stringify(value), { flag: 'wx', mode: 0o600 });
    await rename(tmp, file);
  } catch {
    await unlink(tmp).catch(() => {});
    throw problem('saveFailed', 500);
  }
}

export function serial() {
  let last = Promise.resolve();
  return operation => {
    const pending = last.then(operation);
    last = pending.catch(() => {});
    return pending;
  };
}
