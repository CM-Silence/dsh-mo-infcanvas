import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { constants } from 'node:fs';
import { copyFile, lstat, mkdir, readdir, realpath, rmdir, unlink } from 'node:fs/promises';
import { readJson, serial, writeJson } from './disk.js';
import { emptyBoard, readBoard } from './graph.js';
import { assetInfo, problem } from './storage.js';

export const RETENTION = 30 * 24 * 60 * 60 * 1000;
const marker = 'infcanvas.project.json';
const assetDirs = { references: null, 'generated-images':'image', 'generated-audio':'audio', 'generated-videos':'video' };
const metadata = new Set([marker,'board.json','assistant.json','resources.jsonl']);
const managedDirs = [...Object.keys(assetDirs),'generated-text'];
const legacyName = /^[a-f0-9]{64}$/;
const validId = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/;
const exists = file => lstat(file).catch(error => { if (error.code !== 'ENOENT') throw error; });
const matches = (a,b) => path.relative(a,b) === '';
const contains = (parent,child) => {
  const part = path.relative(parent,child);
  return !path.isAbsolute(part) && part !== '..' && !part.startsWith('..' + path.sep);
};
function titleOf(value) {
  const title = typeof value === 'string' && value.trim();
  if (!title || title.length > 90 || /[<>:"/\\|?*\x00-\x1f]/.test(title) || /\.$/.test(title) ||
      /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(title)) throw problem('badProjectName');
  return title;
}
async function directory(source) {
  if (typeof source !== 'string' || !path.isAbsolute(source) || source.includes('\0')) throw problem('badDirectory');
  try {
    const dir = await realpath(source);
    const stat = await lstat(dir,{bigint:true});
    if (!stat.isDirectory() || stat.isSymbolicLink()) throw problem('badDirectory');
    return { dir, identity: String(stat.dev) + '/' + String(stat.ino) };
  } catch { throw problem('badDirectory'); }
}
function recognized(folder,name) {
  if(folder==='generated-text') return /^[0-9a-f]{64}\.txt$/.test(name);
  const kind=assetDirs[folder];
  return (kind?[kind]:['image','video','audio']).some(type=>{
    try {return assetInfo('',type,name).path===path.join(folder,name);}
    catch {return false;}
  });
}

// An opened project can have been edited outside the plugin. Never follow
// a substituted folder into unrelated files, or reconstruct a missing board.
async function validateLayout(dir) {
  await Promise.all([...metadata,...managedDirs].map(async name=>{
    const stat=await exists(path.join(dir,name));
    if(!stat && name!==marker && name!=='board.json') return;
    if(!stat || stat.isSymbolicLink() || !(metadata.has(name)?stat.isFile():stat.isDirectory()))
      throw problem('projectUnsafe',409);
  }));
}

async function identify(dir) {
  const data = await readJson(path.join(dir,marker));
  if (data?.format !== 'InfCanvas/1' || typeof data.id!=='string' || !validId.test(data.id)) throw problem('badDirectory');
  titleOf(data.title);
  return data;
}

// The registry owns paths and lifecycle only. A directory can be moved by
// the user, but may never be silently replaced by a new occupant at that path.
async function verify(entry) {
  const {dir,identity} = await directory(entry.dir);
  if (!matches(dir,entry.dir) || identity !== entry.identity || path.dirname(dir) === dir ||
      (await lstat(entry.dir)).isSymbolicLink()) throw problem('projectMoved',409);
  const [info] = await Promise.all([identify(dir),validateLayout(dir)]);
  if (info.id !== entry.id) throw problem('projectMoved',409);
  return info;
}

async function legacyList(root) {
  const items=[];
  for (const entry of await readdir(root,{withFileTypes:true})) {
    if (!entry.isDirectory() || !legacyName.test(entry.name)) continue;
    const file=await exists(path.join(root,entry.name,'board.json'));
    if (file?.isFile()) items.push({id:entry.name, updated:Math.floor(file.mtimeMs)});
  }
  return items.sort((a,b)=>b.updated-a.updated);
}

// Copy only known InfCanvas data. The old board and its files are never
// modified, even when the new project's recycle bin expires.
async function readLegacy(root,id) {
  if (typeof id!=='string' || !legacyName.test(id)) throw problem('badGraph');
  const source=path.join(root,id);
  if (!(await exists(source))?.isDirectory()) throw problem('loadFailed',404);
  const {board}=await readJson(path.join(source,'board.json'));
  return {board:readBoard(board),source};
}
async function copyLegacy(source,dir) {
  for (const folder of Object.keys(assetDirs)) {
    const from=path.join(source,folder);
    if (!(await exists(from))?.isDirectory()) continue;
    for (const file of await readdir(from,{withFileTypes:true})) {
      if (!file.isFile()) continue;
      if (!recognized(folder,file.name)) continue;
      await mkdir(path.join(dir,folder),{recursive:true});
      await copyFile(path.join(from,file.name),path.join(dir,folder,file.name),
        constants.COPYFILE_EXCL | constants.COPYFILE_FICLONE);
    }
  }
}

export function createProjects(root,{now=Date.now,busy=()=>false,onRemove=()=>{}}={}) {
  const file=path.join(root,'projects.json');
  const queue=serial();
  const leases=new Map();
  const read=async()=>{
    const list=await readJson(file,[]);
    if (!Array.isArray(list) || list.some(e=>!e || typeof e.id!=='string' || !validId.test(e.id) || typeof e.dir!=='string' ||
        !path.isAbsolute(e.dir) || typeof e.identity!=='string' ||
        (e.trashedAt!==undefined && (!Number.isSafeInteger(e.trashedAt) || e.trashedAt<0)))) throw problem('loadFailed',500);
    if(new Set(list.map(e=>e.id)).size!==list.length ||
        new Set(list.map(e=>path.resolve(e.dir))).size!==list.length) throw problem('loadFailed',500);
    return list;
  };
  const find=(list,id)=>{
    const entry=list.find(item=>item.id===id);
    if(!entry) throw problem('projectMissing',404);
    return entry;
  };
  const idle=entry=>{
    if(leases.has(entry.id) || busy(entry.dir)) throw problem('projectBusy',409);
  };
  async function describe(entry) {
    const {id,dir,trashedAt}=entry;
    const item={id,dir, ...(trashedAt!==undefined && {trashedAt,expires:trashedAt+RETENTION})};
    try {
      const info=await verify(entry);
      const stat=await lstat(path.join(dir,'board.json'));
      return {...item,title:info.title,updated:Math.floor(stat.mtimeMs)};
    } catch { return {...item,title:path.basename(dir),unavailable:true}; }
  }
  async function purge(entry) {
    idle(entry);
    if(entry.trashedAt===undefined || contains(entry.dir,root)) throw problem('projectMoved',409);
    await verify(entry);
    // Verify the complete inventory before removing even one file. Never
    // recurse into arbitrary user content. A late extra file blocks rmdir.
    const files=[],folders=[],extra=[];
    const unsafe=()=>{throw problem('projectUnsafe',409);};
    const rootDevice=(await lstat(entry.dir,{bigint:true})).dev;
    for(const child of await readdir(entry.dir,{withFileTypes:true})) {
      const sub=path.join(entry.dir,child.name);
      if(child.isFile()) {
        if(!metadata.has(child.name)) unsafe();
        if(child.name!==marker && child.name!=='board.json') extra.push(sub);
        continue;
      }
      if(!child.isDirectory() || !managedDirs.includes(child.name) ||
        (await lstat(sub,{bigint:true})).dev!==rootDevice || !matches(await realpath(sub),sub)) unsafe();
      for(const f of await readdir(sub,{withFileTypes:true})) {
        if(!f.isFile() || !recognized(child.name,f.name)) unsafe();
        files.push(path.join(sub,f.name));
      }
      folders.push(sub);
    }
    await verify(entry);
    for(const file of files) await unlink(file);
    for(const folder of folders) await rmdir(folder);
    for(const file of extra) await unlink(file);
    await unlink(path.join(entry.dir,'board.json'));
    await unlink(path.join(entry.dir,marker));
    await rmdir(entry.dir);
    onRemove(entry.dir);
  }
  async function sweep(list) {
    let changed=false;
    for(const entry of [...list]) {
      if(entry.trashedAt===undefined || now()-entry.trashedAt<RETENTION) continue;
      try { await purge(entry); }
      catch { continue; } // Removed drive, replaced folder or an in-flight operation. Keep it recoverable.
      list.splice(list.indexOf(entry),1);
      changed=true;
    }
    if(changed) await writeJson(file,list);
  }
  async function register(list,body) {
    const parent=await directory(body.path);
    const opening=body.action==='open';
    const title=opening ? '' : titleOf(body.title);
    const dir=opening ? parent.dir : path.join(parent.dir,title);
    if (matches(dir,path.dirname(dir)) || contains(root,dir) || contains(dir,root) ||
        list.some(e=>!matches(dir,e.dir) && (contains(dir,e.dir)||contains(e.dir,dir)))) throw problem('badDirectory');
    // Never create a second project under a moved or unregistered project.
    for(let p=path.dirname(dir);;p=path.dirname(p)) {
      if(await exists(path.join(p,marker))) throw problem('badDirectory');
      if(p===path.dirname(p)) break;
    }
    if(!opening && list.some(e=>matches(e.dir,dir))) throw problem('projectExists',409);
    let info;
    if(opening) {
      if(!(await exists(path.join(dir,marker)))?.isFile()) throw problem('badDirectory');
      await validateLayout(dir);
      info=await identify(dir);
      const board=await readJson(path.join(dir,'board.json'));
      if(!Number.isSafeInteger(board.revision) || board.revision<0) throw problem('badDirectory');
      readBoard(board.board);
    } else {
      const legacy=body.legacy!==undefined ? await readLegacy(root,body.legacy) : null;
      try { await mkdir(dir); }
      catch(e) { throw problem(e.code==='EEXIST'?'projectExists':'badDirectory'); }
      info={format:'InfCanvas/1',id:randomUUID(),title,created:now()};
      // An interrupted import can leave a partial new folder, never a
      // registered blank project or an overwritten user directory.
      if(legacy) await copyLegacy(legacy.source,dir);
      const board=legacy?.board ?? emptyBoard();
      await writeJson(path.join(dir,'board.json'),{board,revision:0});
      await writeJson(path.join(dir,marker),info);
    }
    const previous=list.find(e=>e.id===info.id);
    const collision=list.find(e=>matches(e.dir,dir) && e.id!==info.id);
    if(collision) throw problem('projectExists',409);
    if(previous) {
      idle(previous);
      if(previous.trashedAt!==undefined) throw problem('projectTrashed',409);
      if(!matches(previous.dir,dir) && await exists(previous.dir)) throw problem('projectExists',409);
    }
    const item={...await directory(dir),id:info.id};
    await writeJson(file,[item,...list.filter(e=>e!==previous)]);
    return describe(item);
  }
  return {
    sweep:()=>queue(async()=>sweep(await read())),
    list:()=>queue(async()=>{
      await mkdir(root,{recursive:true});
      const list=await read();
      await sweep(list);
      const items=await Promise.all(list.map(describe));
      items.sort((a,b)=>(b.trashedAt || b.updated || 0)-(a.trashedAt || a.updated || 0));
      return {items,legacy:await legacyList(root)};
    }),
    change:body=>queue(async()=>{
      if(!body || typeof body.action!=='string') throw problem('badGraph');
      await mkdir(root,{recursive:true});
      const list=await read();
      if(['create','open'].includes(body.action)) return register(list,body);
      const entry=find(list,body.id);
      const trashed=entry.trashedAt!==undefined;
      if(body.action==='forget') {
        // Only unlink a stale path from the list. Re-check availability
        // here in case the removable drive was reconnected in the meantime.
        idle(entry);
        if(body.trashedAt!==entry.trashedAt || body.path!==entry.dir || !(await describe(entry)).unavailable)
          throw problem('conflict',409);
        await writeJson(file,list.filter(e=>e!==entry));
        onRemove(entry.dir);
        return {id:entry.id,removed:true};
      }
      if(body.action==='purge') {
        if(!trashed || body.trashedAt!==entry.trashedAt) throw problem('conflict',409);
        await purge(entry);
        await writeJson(file,list.filter(e=>e!==entry));
        return {id:entry.id,removed:true};
      }
      if(body.action==='restore' && trashed) {
        idle(entry);
        delete entry.trashedAt;
      } else if(body.action==='trash' && !trashed) {
        idle(entry);
        await verify(entry);
        entry.trashedAt=now();
      } else if(body.action==='rename' && !trashed) {
        const data=await verify(entry);
        await writeJson(path.join(entry.dir,marker),{...data,title:titleOf(body.title)});
        return describe(entry);
      } else throw problem('conflict',409);
      await writeJson(file,list);
      return describe(entry);
    }),
    async use(id,fn) {
      const entry=await queue(async()=>{
        const e=find(await read(),id);
        if(e.trashedAt!==undefined) throw problem('projectTrashed',409);
        await verify(e);
        leases.set(id,(leases.get(id)||0)+1);
        return e;
      });
      try { return await fn(entry.dir); }
      finally {
        const remaining=leases.get(id)-1;
        if(remaining) leases.set(id,remaining); else leases.delete(id);
      }
    }
  };
}
