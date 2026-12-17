import { executes, specFor } from './tools.js';

export const EXEC='exec';
export const ENTRY='$start';
export const mainStart=(x=86,y=26)=>({id:ENTRY,kind:'flow',role:'start',x,y,title:'',prompt:'',ports:[]});
export const isControl=n=>!!specFor(n)?.control;
export const executable=n=>!!n && (executes(n) || !!specFor(n)?.variable || n.role==='call' || isControl(n));
export const execInput=n=>executable(n) || n?.role==='return';
export const execOutput=n=>executable(n) || n?.role==='start';
export const controlLink=(id,from,to,out=EXEC)=>({id,from,to,kind:EXEC,port:EXEC,...(out!==EXEC && {out})});
export const armKey=i=>EXEC+':'+i;
export const execPort=port=>port===EXEC || port?.startsWith('exec:');

// Special outputs each own a chain. The ordinary arrow continues only after
// the chosen branch, all parallel arms or all iterations have finished.
export function arms(node) {
  switch(node?.role) {
    case 'execBranch': return ['exec:true','exec:false'];
    case 'sequence': return Array.from({length:Number(node.params.count)},(_,i)=>armKey(i));
    case 'forLoop': return ['exec:body'];
    default: return [];
  }
}

export function execIssue(nodes,edges,from,to,out=EXEC) {
  const source=nodes.get(from);
  if(!execOutput(source) || !execInput(nodes.get(to)) || out!==EXEC && !arms(source).includes(out)) return 'wrongType';
  const used=edges.find(e=>e.from===from && (e.out || EXEC)===out);
  if(used?.to===to) return 'duplicateLink';
  if(used || edges.some(e=>e.to===to)) return 'execOccupied';
  // Every input is unique, so walking upstream also catches a back edge
  // from a nested branch without walking any of its siblings.
  const parents=new Map(edges.map(e=>[e.to,e.from]));
  for(let id=from;id;id=parents.get(id)) if(id===to) return 'cycle';
  return '';
}

// The start anchor of a main canvas is persistent and cannot be copied,
// deleted or imported as an extra regular node.
export function readControl(raw,local,nodes,ids,identifier,coordinate,assert) {
  const entry=local ? null : mainStart(raw.entry?.x,raw.entry?.y);
  if(entry) {
    assert(coordinate(entry.x) && coordinate(entry.y));
    nodes.set(entry.id,entry);
  }
  const list=raw.exec ?? [];
  assert(Array.isArray(list) && list.length<=nodes.size);
  const exec=[];
  for(const e of list) {
    assert(e && identifier(e.id) && !ids.has(e.id) && e.kind===EXEC && (e.out===undefined || typeof e.out==='string') && !execIssue(nodes,exec,e.from,e.to,e.out));
    ids.add(e.id);
    exec.push(controlLink(e.id,e.from,e.to,e.out));
  }
  return {exec,...(entry && {entry})};
}

export function ordered(layer) {
  const next=new Map(),nodes=new Map(layer.nodes.map(n=>[n.id,n]));
  for(const edge of layer.exec || []) {
    if(!next.has(edge.from)) next.set(edge.from,new Map());
    next.get(edge.from).set(edge.out || EXEC,edge.to);
  }
  const first=layer.nodes.find(n=>n.role==='start') || layer.entry;
  const ids=[],seen=new Set();
  function walk(id) {
    while(id) {
      if(seen.has(id)) throw Object.assign(new Error('cycle'),{code:'cycle'});
      seen.add(id);
      ids.push(id);
      for(const port of arms(nodes.get(id))) walk(next.get(id)?.get(port));
      id=next.get(id)?.get(EXEC);
    }
  }
  walk(next.get(first?.id)?.get(EXEC));
  return ids;
}
