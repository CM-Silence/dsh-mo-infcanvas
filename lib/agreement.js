import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { mkdir, rename, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { problem } from './storage.js';
import { LANGUAGES, READING_SECONDS, TERMS_VERSION } from './terms.js';

// DSH grants access only to the owner. Acknowledgement follows this owner's
// DSH data directory across sessions and restarts, never a URL or workflow.
function saved(file) {
  try {
    const value = JSON.parse(readFileSync(file, 'utf8'));
    return value?.version === TERMS_VERSION && LANGUAGES.includes(value.language)
      && typeof value.acceptedAt === 'string' && Number.isFinite(Date.parse(value.acceptedAt));
  } catch {
    return false;
  }
}

export function createAgreement(root) {
  const file = path.join(root,'agreement.json');
  let accepted = saved(file);
  let pending;
  const readings = new Map();
  const status = () => ({version:TERMS_VERSION,accepted});

  function begin() {
    if (accepted) return status();
    // Separate windows can read at the same time. Only in-memory challenges
    // are issued. No identifier, access log or refusal is written to disk.
    if (readings.size >= 64) readings.delete(readings.keys().next().value);
    const ticket = randomUUID();
    readings.set(ticket,performance.now()+READING_SECONDS*1000);
    return {...status(),ticket};
  }

  async function persist(language) {
    const record = {version:TERMS_VERSION,acceptedAt:new Date().toISOString(),language};
    const temp = path.join(root,randomUUID()+'.tmp');
    try {
      await mkdir(root,{recursive:true});
      await writeFile(temp,JSON.stringify(record)+'\n',{flag:'wx',mode:0o600});
      await rename(temp,file);
      accepted = true;
      readings.clear();
    } catch {
      await unlink(temp).catch(()=>{});
      throw problem('termsSaveError',500);
    }
  }

  async function accept(body) {
    if (body?.version !== TERMS_VERSION || body.accepted !== true || !LANGUAGES.includes(body.language))
      throw problem('termsMismatch',409);
    if (accepted) return status();
    const deadline = readings.get(body.ticket);
    if (deadline === undefined) throw problem('termsExpired',409);
    if (performance.now() < deadline) throw problem('termsPending',409);
    // Concurrent windows share one atomic write. Failed writes leave the
    // plugin locked and the ticket available for an explicit retry.
    pending ??= persist(body.language).finally(()=>{pending=undefined;});
    await pending;
    return status();
  }

  return {begin,accept,allowed:()=>accepted};
}
