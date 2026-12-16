import { descendants, output } from '../lib/graph.js';
import { isVariable } from '../lib/variables.js';
import { activeInput, executes, specFor } from '../lib/tools.js';
import { portOf, toolValue } from '../lib/fields.js';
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
  return {board:{...board,nodes:board.nodes.filter(n=>!deleted.has(n.id)),edges:board.edges.filter(e=>!lost(e))},dropped};
}

function affected(board,ids) {
  const links=new Map(board.nodes.map(n=>[n.id,[]]));
  const nodes=new Map(board.nodes.map(n=>[n.id,n]));
  const index={nodes,incoming:new Map(board.nodes.map(n=>[n.id,[]])),tools:new Map(),text:new Map()};
  for(const e of board.edges) {
    links.get(e.from).push(e);
    index.incoming.get(e.to).push(e);
  }
  return descendants(links,ids,e=>{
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
    // An erased global no longer has a wire. Its readers must still lose
    // their cached results, including in a nested standalone preview.
    const changedGlobals=globals || (!board[scopeKey] && initial);
    if(changedGlobals) for(const [reader,variable] of plan.globalReads)
      if(changedGlobals.has(variable)) ids.push(reader);
    if(!ids.length) return board;
    // A direct Start → Return path has no intermediate node of its own.
    for(const e of board.edges) if(initial.has(e.from) && e.out) ids.push(e.to);
  }
  const changed=affected(plan?.board || board,ids);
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
  if(board[scopeKey] || !board.flows?.some(f=>f.nodes.some(n=>n.globalId && changed.has(n.globalId)))) return updated;
  // A subworkflow tab has an independent cache for its Start defaults.
  return {...updated,flows:board.flows.map(flow=>{
    const preview=dirtyFrom(sheet(updated,flow.id),[],changed);
    return preview.nodes===flow.nodes ? flow : {...flow,nodes:preview.nodes};
  })};
}

// Layout, names, previews and panning do not invalidate billable tasks.
const content=({x,y,title,expanded,results,dirty,cache,...n})=>JSON.stringify(n);
export function storeSheet(project,id,next,previous) {
  if(!id) {
    if(!next.flows?.length || previous.nodes===next.nodes) return next;
    const kept=new Set(next.nodes.map(n=>n.id));
    const removed=previous.nodes.filter(n=>isVariable(n) && !kept.has(n.id)).map(n=>n.id);
    return removed.length ? dirtyFrom(next,removed) : next;
  }
  const updated=replaceSheet(project,id,next);
  if(previous.edges===next.edges && previous.nodes.length===next.nodes.length &&
      next.nodes.every((n,i)=>n===previous.nodes[i] || content(n)===content(previous.nodes[i]))) return updated;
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
