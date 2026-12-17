import path from 'node:path';
import { constants } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { lstat, mkdir, open, readFile, rename, unlink, writeFile } from 'node:fs/promises';
import { pipeline } from 'node:stream/promises';
import { emptyBoard, readBoard } from './graph.js';

const directories = { image: 'generated-images', audio: 'generated-audio', video: 'generated-videos' };
const mime = {
  image: { png: 'image/png', webp: 'image/webp', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif' },
  audio: { wav: 'audio/wav', mp3: 'audio/mpeg', aac: 'audio/aac', flac: 'audio/flac', m4a: 'audio/mp4',
    opus: 'audio/ogg', ogg: 'audio/ogg', webm: 'audio/webm', pcm: 'audio/pcm' },
  video: { mp4: 'video/mp4', mov: 'video/quicktime', webm: 'video/webm', m4v: 'video/mp4' }
};
const names = {
  image: /^mo-\d+-[a-f0-9]{8}\.(?:png|webp|jpg|jpeg|gif)$/,
  audio: /^audio-[a-f0-9-]{36}\.[a-z0-9]+$/,
  video: /^video-[a-f0-9-]{36}\.[a-z0-9]+$/
};
const uploadName = /^ref-[a-f0-9-]{36}\.[a-z0-9]+$/;
export const BOARD_LIMIT = 8 * 1024 * 1024;
const uploads = { audio: 32 * 1024 * 1024, image: 15 * 1024 * 1024, video: 100 * 1024 * 1024 };

export function problem(code, status = 400) {
  return Object.assign(new Error(code), { code, status });
}

// Only serve known output names in this project. No user-supplied absolute path,
// custom filename, URL, or directory ever reaches a filesystem operation.
export function assetInfo(dir, kind, id) {
  if (typeof id !== 'string' || !Object.hasOwn(names, kind)) throw problem('badReference');
  const upload = uploadName.test(id) && Object.hasOwn(uploads, kind);
  const ext = id.split('.').pop();
  if (!(upload || names[kind].test(id)) || !Object.hasOwn(mime[kind], ext)) throw problem('badReference');
  return { path: path.join(dir, upload ? 'references' : directories[kind], id), type: mime[kind][ext] };
}

export async function bytesOf(req, limit) {
  if (Number(req.headers['content-length']) > limit) throw problem('tooLarge', 413);
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > limit) throw problem('tooLarge', 413);
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

function detect(bytes, kind) {
  const header = bytes.subarray(0, 12).toString('latin1');
  if (kind === 'image') {
    if (header.startsWith('\x89PNG\r\n\x1a\n')) return 'png';
    if (header.startsWith('\xff\xd8\xff')) return 'jpg';
    if (/^GIF8[79]a/.test(header)) return 'gif';
    if (header.startsWith('RIFF') && header.endsWith('WEBP')) return 'webp';
  }
  if (kind === 'audio') {
    if (header.startsWith('RIFF') && header.endsWith('WAVE')) return 'wav';
    if (header.startsWith('fLaC')) return 'flac';
    if (header.startsWith('OggS')) return 'ogg';
    if (header.startsWith('ID3') || bytes[0]===255 && (bytes[1]&0xe6)===0xe2) return 'mp3';
    if (bytes[0]===255 && (bytes[1]&0xf6)===0xf0) return 'aac';
    if (header.slice(4,8)==='ftyp') return 'm4a';
    if (header.startsWith('\x1a\x45\xdf\xa3')) return 'webm';
  }
  if (kind === 'video') {
    if (header.slice(4, 8) === 'ftyp') return header.endsWith('qt  ') ? 'mov' : 'mp4';
    if (header.startsWith('\x1a\x45\xdf\xa3')) return 'webm';
  }
  throw problem('badReference');
}

export async function upload(dir, kind, req) {
  if (!Object.hasOwn(uploads, kind)) throw problem('urlOnly');
  const limit=uploads[kind];
  if(Number(req.headers['content-length'])>limit) throw problem('tooLarge',413);
  // Keep only the signature and one input chunk in memory. A disconnected
  // request or an invalid header must never expose a partial reference.
  const folder=path.join(dir,'references');
  try { await mkdir(folder); }
  catch(e) {
    if(e.code!=='EEXIST' || !(await lstat(folder)).isDirectory()) throw problem('saveFailed',500);
  }
  const key=randomUUID();
  const temp=path.join(folder,key+'.tmp');
  const handle=await open(temp,'wx',0o600);
  try {
    const header=Buffer.alloc(12);
    let size=0,ext;
    const stream=req.iterator?.({destroyOnReturn:false}) || req;
    try {
      for await(const chunk of stream) {
        if(size+chunk.length>limit) throw problem('tooLarge',413);
        if(size<header.length) {
          header.set(chunk.subarray(0,header.length-size),size);
          if(size+chunk.length>=header.length) ext=detect(header,kind);
        }
        size+=chunk.length;
        await handle.writeFile(chunk);
      }
    } finally { await handle.close(); }
    ext ||= detect(header.subarray(0,size),kind);
    const asset='ref-'+key+'.'+ext;
    await rename(temp,assetInfo(dir,kind,asset).path);
    return {asset};
  } catch(error) {
    req.resume?.();
    await unlink(temp).catch(()=>{});
    throw error;
  }
}

export async function loadBoard(dir) {
  try {
    return JSON.parse(await readFile(path.join(dir, 'board.json'), 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') return { revision: 0, board: emptyBoard() };
    throw problem('loadFailed', 500);
  }
}

const writers = new Map();
// Checking a version and claiming a new job must be ordered against saves
// to this same project. Never hold this queue while a provider is running.
export async function atRevision(dir,operation) {
  const previous=writers.get(dir) || Promise.resolve();
  const pending=previous.catch(()=>{}).then(async()=>operation((await loadBoard(dir)).revision));
  writers.set(dir,pending);
  try { return await pending; }
  finally { if(writers.get(dir)===pending) writers.delete(dir); }
}

export async function saveBoard(dir, value, capture, committed) {
  const board = readBoard(value?.board);
  return atRevision(dir,async revision=>{
    if (value.revision !== revision) throw problem('conflict', 409);
    const updated = { revision: revision + 1, board };
    const encoded = JSON.stringify(updated);
    if (Buffer.byteLength(encoded) > BOARD_LIMIT) throw problem('tooLarge', 413);
    await mkdir(dir, { recursive: true });
    // The append-only archive can be rebuilt from hot results and media.
    // A failure there must not discard newer edits or invite a paid retry.
    let historyFailed=false;
    if(capture) {
      try { await capture(dir,board); }
      catch { historyFailed=true; }
    }
    const tmp = path.join(dir, randomUUID() + '.tmp');
    try {
      await writeFile(tmp, encoded, { flag: 'wx', mode: 0o600 });
      await rename(tmp, path.join(dir, 'board.json'));
    } catch (error) {
      await unlink(tmp).catch(() => {});
      throw error;
    }
    committed?.(dir,value.run,updated.revision);
    return {revision:updated.revision,...(historyFailed && {historyFailed})};
  });
}

export function rangeOf(header, size) {
  if (!header) return [0, size - 1];
  const match = /^bytes=(\d*)-(\d*)$/.exec(header);
  if (!match || !match[1] && !match[2]) return null;
  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
  return start <= end ? [start, end] : null;
}

export async function serveAsset(dir, kind, id, req, res) {
  const file = assetInfo(dir, kind, id);
  if(!(await lstat(file.path).catch(()=>null))?.isFile()) throw problem('fileMissing',404);
  const handle = await open(file.path, constants.O_RDONLY | (constants.O_NOFOLLOW || 0))
    .catch(() => { throw problem('fileMissing', 404); });
  try {
    const info = await handle.stat();
    if (!info.isFile() || !info.size) throw problem('fileMissing', 404);
    const range = rangeOf(req.headers.range, info.size);
    const headers = { 'Content-Type': file.type, 'Accept-Ranges': 'bytes', 'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'private, max-age=900', 'Content-Disposition': 'inline; filename="' + id + '"' };
    if (!range) return res.writeHead(416, { ...headers, 'Content-Range': 'bytes */' + info.size }).end();
    const [start, end] = range;
    if (req.headers.range) headers['Content-Range'] = 'bytes ' + start + '-' + end + '/' + info.size;
    res.writeHead(req.headers.range ? 206 : 200, { ...headers, 'Content-Length': end - start + 1 });
    if (req.method === 'HEAD') return res.end();
    await pipeline(handle.createReadStream({ start, end }), res);
  } finally { await handle.close(); }
}
