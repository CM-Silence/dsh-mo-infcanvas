import { createReadStream } from 'node:fs';
import { createInterface } from 'node:readline';
import { readResult, TYPES } from './graph.js';
import { createHash } from 'node:crypto';
import { appendFile, lstat, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { serial } from './disk.js';
import { assetInfo, problem } from './storage.js';
import { resultKey, versionId } from './results.js';

const manifest='resources.jsonl';
const textFolder='generated-text';
const hash=value=>createHash('sha256').update(value).digest('hex');
const identity=({scope,node,kind,result})=>hash(resultKey(scope,node,kind)+'\n'+versionId(result));
const safeId=id=>typeof id==='string' && /^[a-f0-9]{64}$/.test(id);
const folders=[['image','generated-images'],['audio','generated-audio'],['video','generated-videos']];

// Treat a re-opened project as input. An interrupted append may leave a
// partial line. Preserve it on disk and continue reading independent rows.
function manifestRow(row) {
  const {scope,node,kind,title='',id}=row;
  if(!safeId(id) || typeof scope!=='string' || !/^[\w-]{0,100}$/.test(scope) ||
      typeof node!=='string' || node.length>1800 || !node.split('/').every(part=>/^[\w-]{1,100}$/.test(part)) ||
      !TYPES.includes(kind) || typeof title!=='string' || title.length>120) return;
  const result=readResult(kind,row.result);
  if(kind!=='text') assetInfo('',kind,result.asset);
  else if(row.result.detail!==undefined) {
    if(row.result.detail!==id) return;
    result.detail=id;
  }
  if(identity({scope,node,kind,result})!==id) return;
  return {id,scope,node,title,kind,result};
}

async function readIndex(file) {
  const stream=createReadStream(file,{encoding:'utf8'});
  const lines=createInterface({input:stream,crlfDelay:Infinity});
  let incomplete=false;
  const items=new Map();
  try {
    for await(const line of lines) {
      if(!line) continue;
      try {
        const row=manifestRow(JSON.parse(line));
        if(row) items.set(row.id,row);
        else incomplete=true;
      } catch { incomplete=true; }
    }
    return {items,incomplete};
  } finally { lines.close();stream.destroy(); }
}

function* results(board) {
  for(const sheet of [board,...board.flows || []]) for(const node of sheet.nodes) {
    const scope=sheet===board?'':sheet.id;
    for(const result of node.results || []) yield {scope,node:node.id,title:node.title,kind:node.kind,result};
    for(const item of node.cache || []) for(const result of item.results) yield {
      scope,node:node.id+'/'+item.key,title:node.title,kind:item.kind,result
    };
  }
}

// A compact, append-only project timeline survives undo, node deletion and
// eviction from the board's 12-item preview cache. Text bodies stay on disk.
export function createResources() {
  const recent=new Map();
  function store(dir) {
    let state=recent.get(dir);
    if (!state) state={lock:serial(),pending:0};
    recent.delete(dir);
    recent.set(dir,state);
    for(const [key,value] of recent) {
      if(recent.size<=8) break;
      if(!value.pending) recent.delete(key);
    }
    return state;
  }
  async function access(dir,operation) {
    const state=store(dir);
    state.pending++;
    try {
      return await state.lock(async()=>{
        const file=path.join(dir,manifest);
        const stat=await lstat(file).catch(e=>{if(e.code!=='ENOENT') throw e;});
        if(stat && !stat.isFile()) throw problem('loadFailed',500);
        if(!state.items || state.size!==(stat?.size ?? 0) || state.mtime!==stat?.mtimeMs) {
          const result=stat ? await readIndex(file) : {items:new Map(),incomplete:false};
          Object.assign(state,result,{size:stat?.size ?? 0,mtime:stat?.mtimeMs,separator:!!stat?.size});
        }
        return operation(state,file);
      });
    } finally { state.pending--; }
  }
  const capture=(dir,records)=>access(dir,async(state,file)=>{
    const additions=new Map();
    for(const entry of records) {
      const id=identity(entry);
      if(state.items.has(id) || additions.has(id)) continue;
      const result={...entry.result};
      if(entry.kind==='text') {
        if(typeof result.text!=='string') continue;
        const folder=path.join(dir,textFolder);
        await mkdir(folder,{recursive:true});
        if(!(await lstat(folder)).isDirectory()) throw problem('saveFailed',500);
        const name=path.join(folder,id+'.txt');
        await writeFile(name,result.text,{flag:'wx',mode:0o600}).catch(async e=>{
          if(e.code!=='EEXIST' || !(await lstat(name)).isFile() || await readFile(name,'utf8')!==result.text) throw e;
        });
        if(result.text.length>160) {
          result.text=result.text.slice(0,160);
          result.detail=id;
        }
      } else {
        try { assetInfo(dir,entry.kind,result.asset); } catch {continue;}
      }
      additions.set(id,{...entry,id,result});
    }
    if(additions.size) {
      // Terminate a potentially torn last line before the next append.
      const data=(state.separator?'\n':'')+[...additions.values()].map(item=>JSON.stringify(item)+'\n').join('');
      await appendFile(file,data,{mode:0o600});
      state.size+=Buffer.byteLength(data);
      state.mtime=(await lstat(file)).mtimeMs;
      state.separator=false;
      for(const [id,item] of additions) state.items.set(id,item);
    }
    return [...additions.values()];
  });
  return {
    forget:dir=>recent.delete(dir),
    capture:(dir,board)=>capture(dir,results(board)),
    record:(dir,row)=>capture(dir,[row]),
    async list(dir) {return (await this.library(dir)).items;},
    async library(dir) {
      const {items,incomplete}=await access(dir,state=>({items:[...state.items.values()],incomplete:state.incomplete}));
      const known=new Set(items.map(row=>row.result.asset));
      // An earlier release could leave older files with no node association.
      // Offer them for preview and reuse without guessing a node/version.
      for(const [kind,folder] of folders) {
        const base=path.join(dir,folder);
        const info=await lstat(base).catch(e=>{if(e.code!=='ENOENT')throw e;});
        if(!info?.isDirectory()) continue;
        for(const f of await readdir(base,{withFileTypes:true})) {
          if(!f.isFile() || known.has(f.name)) continue;
          try {
            const file=assetInfo(dir,kind,f.name).path;
            const stat=await lstat(file);
            items.push({scope:'',node:'',kind,id:hash(f.name),title:f.name,
              result:{asset:f.name,time:Math.floor(stat.mtimeMs),model:''}});
          } catch { /* unrecognized or concurrently removed file */ }
        }
      }
      return {items,incomplete};
    },
    async text(dir,id) {
      if(!safeId(id)) throw problem('badReference');
      const file=path.join(dir,textFolder,id+'.txt');
      const stat=await lstat(file).catch(()=>null);
      if(!stat?.isFile() || stat.size>64000) throw problem('fileMissing',404);
      return {text:await readFile(file,'utf8')};
    }
  };
}
