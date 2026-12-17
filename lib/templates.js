import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { constants } from 'node:fs';
import { copyFile, lstat, mkdir, readFile, rename, rm, unlink, writeFile } from 'node:fs/promises';
import { readBoard } from './graph.js';
import { nameKey } from './variables.js';
import { executes } from './tools.js';
import { templateList } from './template-list.js';
import { assetInfo, BOARD_LIMIT, problem } from './storage.js';

// The library belongs to this DSH home. A version directory holds one immutable
// graph and its input files. Only the manifest is swapped during an edit.
const versionPattern=/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/;
function check(ok) { if(!ok) throw problem('badGraph'); }
function prepare(raw) {
  const board=readBoard(raw);
  if(!board.nodes.length) throw problem('selectNodes');
  for(const layer of [board,...board.flows || []]) for(const n of layer.nodes) {
    if(executes(n)) {n.results=[];n.dirty=true;}
    if(n.role==='call') n.cache=[];
  }
  return board;
}

// No project path is stored. Local inputs get opaque upload names, including
// references used by variables and by nested definitions. URLs stay URLs.
async function transfer(board,source,target,storing) {
  const copies=new Map();
  const created=[];
  async function copy(kind,ref) {
    if(!ref?.asset) return;
    const key=kind+'/'+ref.asset;
    if(copies.has(key)) {ref.asset=copies.get(key);return;}
    const src=assetInfo(source,kind,ref.asset).path;
    const asset=storing?'ref-'+randomUUID()+'.'+path.extname(src).slice(1):ref.asset;
    const dest=assetInfo(target,kind,asset).path;
    const info=await lstat(src).catch(()=>null);
    if(!info?.isFile() || !info.size) throw problem('fileMissing',404);
    await mkdir(path.dirname(dest),{recursive:true});
    try {
      await copyFile(src,dest,constants.COPYFILE_EXCL | constants.COPYFILE_FICLONE);
      created.push(dest);
    } catch(error) {
      // Reusing an immutable template in the same project reuses its assets.
      if(storing || error.code!=='EEXIST') throw error;
      const existing=await lstat(dest);
      if(!existing.isFile() || existing.size!==info.size) throw problem('badReference');
    }
    copies.set(key,asset);
    ref.asset=asset;
  }
  try {
    for(const layer of [board,...board.flows || []]) {
      for(const n of layer.nodes) {
        if(n.role==='source') await copy(n.kind,n);
        if(n.region) for(const key of ['source','mask','base']) {
          if(!n.region[key]) continue;
          const ref={asset:n.region[key]};
          await copy('image',ref);
          n.region[key]=ref.asset;
        }
      }
      for(const v of layer.variables) if(v.value?.asset) {
        v.value={...v.value};
        await copy(v.kind,v.value);
      }
    }
  } catch(error) {
    await Promise.all(created.map(file=>unlink(file).catch(()=>{})));
    throw error;
  }
}

function icons(board) {
  const sample=[];
  for(const node of board.nodes) {
    const icon=node.role==='source' || node.role==='generate' ? node.kind :
      node.role==='call'?'subflow':node.variableId?'variable':node.role;
    if(!sample.includes(icon)) sample.push(icon);
    if(sample.length===3) break;
  }
  return sample;
}

export function createTemplates(root) {
  const dir=path.join(root,'templates');
  const manifestFile=path.join(dir,'library.json');
  const folder=version=>{
    check(typeof version==='string' && versionPattern.test(version));
    return path.join(dir,version);
  };
  async function load() {
    try {
      const data=JSON.parse(await readFile(manifestFile,'utf8'));
      check(Array.isArray(data.items) && Number.isSafeInteger(data.revision));
      return data;
    } catch(error) {
      if(error.code==='ENOENT') return {revision:0,items:[]};
      throw problem('loadFailed',500);
    }
  }
  async function persist(data) {
    await mkdir(dir,{recursive:true});
    const temp=path.join(dir,randomUUID()+'.tmp');
    try {
      await writeFile(temp,JSON.stringify(data),{flag:'wx',mode:0o600});
      await rename(temp,manifestFile);
    } finally {await unlink(temp).catch(()=>{});}
  }
  async function request(method,project,language,body) {
    const data=await load(),items=templateList(data,language);
    if(method==='GET') return {revision:data.revision,items};
    if(body?.revision!==data.revision) throw problem('templatesChanged',409);
    const current=items.find(item=>item.id===body.id);
    if(body.id!==undefined && !current) throw problem('templatesChanged',409);
    if(method==='POST') {
      check(current?.version);
      const source=folder(current.version);
      const board=prepare(JSON.parse(await readFile(path.join(source,'workflow.json'),'utf8')));
      await transfer(board,source,project,false);
      return {board};
    }
    const removed=new Set();
    if(current) removed.add(current.id);
    let entry;
    if(method==='PUT') {
      check(typeof body.title==='string' && (body.description===undefined || typeof body.description==='string'));
      const title=body.title.trim(),description=(body.description ?? '').trim();
      check(title && title.length<=96 && description.length<=240);
      const same=items.find(item=>item.id!==current?.id && nameKey(item.title)===nameKey(title));
      if(same && body.overwrite!==same.id) throw problem('templateExists',409);
      if(same) removed.add(same.id);
      const board=prepare(body.board);
      entry={id:current?.id || same?.id || randomUUID(),version:randomUUID(),title,description,
        icons:icons(board),count:board.nodes.length,updated:Date.now()};
      const target=folder(entry.version);
      await mkdir(target,{recursive:true});
      try {
        await transfer(board,project,target,true);
        const content=JSON.stringify(board);
        if(Buffer.byteLength(content)>BOARD_LIMIT) throw problem('tooLarge',413);
        await writeFile(path.join(target,'workflow.json'),content,{flag:'wx',mode:0o600});
      } catch(error) {
        await rm(target,{recursive:true,force:true}).catch(()=>{});
        throw error;
      }
    } else check(method==='DELETE' && current);
    const next=data.items.filter(item=>!removed.has(item.id));
    // Remember removals of packaged entries through restarts and updates.
    for(const id of removed) if(id!==entry?.id && !versionPattern.test(id)) next.push({id,deleted:true});
    if(entry) next.unshift(entry);
    const revision=data.revision+1;
    try {await persist({revision,items:next});}
    catch(error) {
      if(entry) await rm(folder(entry.version),{recursive:true,force:true}).catch(()=>{});
      throw error;
    }
    for(const old of data.items) if(removed.has(old.id) && old.version && versionPattern.test(old.version))
      await rm(folder(old.version),{recursive:true,force:true}).catch(()=>{});
    return {revision,items:templateList({items:next},language)};
  }
  // Serialize materialization with edits so no version can be removed mid-copy.
  let queue=Promise.resolve();
  return (...args)=>{
    const job=queue.then(()=>request(...args));
    queue=job.catch(()=>{});
    return job;
  };
}
