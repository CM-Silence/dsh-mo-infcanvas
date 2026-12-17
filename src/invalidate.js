import { descendants, output } from '../lib/graph.js';
import { activeInput, executes, specFor } from '../lib/tools.js';
import { portOf, primeValues, toolValue } from '../lib/fields.js';
import { expandGraph, isCall, needsPlan, replaceSheet, scopeKey, sheet } from '../lib/flows.js';

// A conversion belongs to its link. Remove it only if it loses the input
// or its last consumer. Interface edits and direct unplugs share this rule.
export function disconnect(board,remove,ids=[]) {
  const deleted=new Set(ids);
  const lost=e=>remove(e) || deleted.has(e.from) || deleted.has(e.to);
  const autos=new Map(board.nodes.filter(n=>specFor(n)?.auto).map(n=>[n.id,{inputs:[],outputs:[]}]));
  for(const edge of board.edges) {
    autos.get(edge.from)?.outputs.push(edge);
    autos.get(edge.to)?.inputs.push(edge);
  }
  let changed;
  do {
    changed=false;
    for(const [id,{inputs,outputs}] of autos) {
      if(!deleted.has(id) && (inputs.some(lost) || outputs.length && outputs.every(lost))) {
        deleted.add(id);
        changed=true;
      }
    }
  } while(changed);
  const dropped=board.edges.filter(lost);
  const exec=(board.exec || []).filter(e=>!lost(e));
  return {board:{...board,nodes:board.nodes.filter(n=>!deleted.has(n.id)),edges:board.edges.filter(e=>!lost(e)),
    ...(exec.length!==board.exec?.length && {exec})},dropped};
}

function affected(board,ids,plan) {
  const links=new Map(board.nodes.map(n=>[n.id,[]]));
  const nodes=new Map(board.nodes.map(n=>[n.id,n]));
  const index={nodes,incoming:new Map(board.nodes.map(n=>[n.id,[]])),tools:new Map(),text:new Map()};
  for(const e of board.edges) {
    links.get(e.from).push(e);
    index.incoming.get(e.to).push(e);
  }
  if(board.edges.length && board.nodes.some(n=>specFor(n)?.conditional))
    primeValues({...index,outgoing:links},plan?.topology);
  // Writes and reads are ordered by the execution chain, not data wires.
  // Still invalidate consumers of a changed declaration or assignment.
  if(plan) {
    const readers=new Map();
    for(const [id,key] of plan.reads) {
      if(!readers.has(key)) readers.set(key,[]);
      readers.get(key).push({to:id,variable:true});
    }
    for(const [key,list] of readers) links.set('#'+key,list);
    for(const [id,key] of plan.writes) links.get(id).push({to:'#'+key,variable:true});
    for(const key of ids.slice()) if(readers.has(key)) ids.push('#'+key);
  }
  return descendants(links,ids,e=>{
    if(e.variable) return false;
    const target=nodes.get(e.to);
    return !activeInput(target,portOf(e),specFor(target)?.conditional ? toolValue(index,target).values.condition : undefined);
  });
}

export function dirtyFrom(board,ids,globals) {
  let plan;
  if(needsPlan(board)) {
    // change() validates proposed edits and reports loops before committing.
    try { plan=expandGraph(board); } catch { return board; }
    const initial=new Set(ids);
    ids=[...ids,...Array.from(plan.owners).filter(([,owner])=>initial.has(owner)).map(([id])=>id)];
    if(globals) for(const [reader,key] of plan.reads)
      if(key.startsWith('@') && (globals.has(key.slice(1)) || globals.has('#'+key.slice(1)))) ids.push(reader);
    if(!ids.length) return board;
    // A direct Start → Return path has no intermediate node of its own.
    for(const e of board.edges) if(initial.has(e.from) && e.out) ids.push(e.to);
  }
  const changed=affected(plan?.board || board,ids,plan);
  const nodes=board.nodes.map(n=>{
    if(isCall(n) && n.cache.length) {
      // Results of removed steps must not linger in saved or shared files.
      const cache=n.cache.filter(item=>plan.instances.has(n.id+'/'+item.key))
        .map(item=>changed.has(n.id+'/'+item.key)?{...item,dirty:true}:item);
      return {...n,cache};
    }
    return changed.has(n.id) && output(n) && executes(n) ? {...n,dirty:true} : n;
  });
  const updated={...board,nodes};
  if(board[scopeKey] || !board.flows?.some(f=>f.nodes.some(n=>n.variableId?.startsWith('@') &&
    (changed.has(n.variableId.slice(1)) || changed.has('#'+n.variableId.slice(1)))))) return updated;
  // A subworkflow tab has an independent cache for its Start defaults.
  return {...updated,flows:board.flows.map(flow=>{
    const preview=dirtyFrom(sheet(updated,flow.id),[],changed);
    return preview.nodes===flow.nodes ? flow : {...flow,nodes:preview.nodes};
  })};
}

// Layout, names, previews and panning do not invalidate billable tasks.
const content=({x,y,title,expanded,results,dirty,cache,...n})=>JSON.stringify(n);
export function changedContent(previous,next) {
  if(previous.edges!==next.edges || previous.exec!==next.exec || previous.variables!==next.variables ||
     previous.nodes.length!==next.nodes.length) return true;
  return next.nodes.some((n,i)=>n!==previous.nodes[i] && content(n)!==content(previous.nodes[i]));
}
export function storeSheet(project,id,next,previous) {
  if(previous.exec!==next.exec) {
    const sources=new Set([...previous.exec || [],...next.exec || []].map(e=>e.to));
    for(const n of previous.nodes) if(sources.has(n.id) && n.variableId) sources.add(n.variableId);
    next=dirtyFrom(next,[...sources]);
  }
  if(!id) return next;
  const updated=replaceSheet(project,id,next);
  if(!changedContent(previous,next)) return updated;
  return invalidateCalls(updated,id);
}
export function invalidateCalls(project,id) {
  const changed=new Set([id]);
  for(const current of changed) {
    for(const flow of project.flows) if(flow.nodes.some(n=>n.flowId===current)) changed.add(flow.id);
  }
  const mark=layer=>{
    const ids=layer.nodes.filter(n=>changed.has(n.flowId)).map(n=>n.id);
    return ids.length ? dirtyFrom(layer,ids) : layer;
  };
  const updated=mark(project);
  return {...updated,flows:updated.flows.map(f=>({...f,nodes:mark(sheet(updated,f.id)).nodes}))};
}

export function recordResult(board,plan,id,results) {
  const item=plan?.instances.get(id);
  const nodes=board.nodes.map(n=>{
    if(n.id===id) return {...n,results,dirty:false};
    if(n.id!==item?.owner) return n;
    const kind=plan.board.nodes.find(task=>task.id===id).kind;
    const entry={key:item.key,kind,results,dirty:false};
    return {...n,cache:[entry,...n.cache.filter(c=>c.key!==item.key)]};
  });
  return {...board,nodes};
}
