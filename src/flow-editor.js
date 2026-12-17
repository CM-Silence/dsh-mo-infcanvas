import { inspect, emptyBoard, uid, makeCall, readBoard, KINDS, MAX_PROMPT, SCALARS } from '../lib/graph.js';
import { enumPatch, sameBinding, textOutput } from '../lib/fields.js';
import { executes } from '../lib/tools.js';
import { freeName, isAccess, nameKey } from '../lib/variables.js';
import { controlLink, ENTRY, isControl, ordered } from '../lib/control.js';
import { boundary, endpoint, flowError, flowMap, isCall, MAX_FLOWS, MAX_PORTS, ports,
  replaceSheet, returnOf, sheet, sourceNode, startOf } from '../lib/flows.js';
import { bounds, fit } from './layout.js';
import { dirtyFrom, disconnect, invalidateCalls } from './invalidate.js';

export function freshName(values,base) {
  const stem=base.trim().slice(0,70);
  const names=new Set(values.map(v=>nameKey(v.name ?? v.title)));
  let name=stem;
  for(let i=2;names.has(nameKey(name));i++) name=stem+' '+i;
  return name;
}
export function makePort(kind,name,entry) {
  const port={id:'p_'+uid(),name,kind,value:kind==='boolean'?'false':kind==='number'?'0':''};
  return kind==='enum'?{...port,...enumPatch(entry)}:port;
}
const terminal=(role,x,y)=>({id:uid(),kind:'flow',role,x,y,prompt:'',title:'',ports:[]});

export function createFlow(editor,title,rect,t,fold=false) {
  const project=editor.project,board=editor.board,index=editor.graph;
  if(project.flows?.length>=MAX_FLOWS) flowError('flowLimit');
  const start=terminal('start',0,0), end=terminal('return',514,0);
  const flow={...emptyBoard(),id:uid(),title:freshName(project.flows||[],title),nodes:[start,end]};
  delete flow.entry;
  let next=project,call;
  if(!fold) {
    start.ports.push(makePort('text',t('input')));
    end.ports.push(makePort('text',t('output')));
  } else {
    const ids=editor.selectionIds();
    ids.delete(ENTRY);
    for(const n of board.nodes) if(boundary(n)) ids.delete(n.id);
    const group=board.nodes.filter(n=>ids.has(n.id));
    if(!group.length) flowError('selectNodes');
    const box=bounds(group,index);
    start.x=box.x-362;start.y=box.y;
    end.x=box.x+box.width+118;end.y=box.y;
    call=makeCall(flow.id,{x:box.x,y:box.y});
    const inside=[],outside=[],outer=board.nodes.filter(n=>!ids.has(n.id));
    const moved=new Map(group.map(n=>[n.id,n]));
    const inputs=new Map(),outputs=new Map();
    const entry=origin=>index.enums.find(e=>sameBinding(e.binding,origin.binding));
    const expose=(anchor,map,from,out)=>{
      const key=endpoint(from,out || '');
      if(map.has(key)) return map.get(key);
      const origin=sourceNode(index,from,out);
      if(!origin || !KINDS.includes(origin.kind) || origin.kind==='enum' && !origin.binding) flowError('missingEnum');
      if(anchor.ports.length>=MAX_PORTS) flowError('flowLimit');
      const name=freshName(anchor.ports,origin.name || origin.title || t(origin.kind));
      const port=makePort(origin.kind,name,entry(origin));
      if(origin.kind==='enum') port.binding=origin.binding;
      // Start previews the values that were present when the group was folded.
      // The caller still overrides these defaults via its live input wires.
      if(anchor===start && SCALARS.includes(origin.kind) && !index.pending.has(from) && !index.issues.has(from)) {
        const value=textOutput(index,from,out);
        if(value?.length<=MAX_PROMPT && (value || origin.kind==='text')) port.value=value;
      }
      anchor.ports.push(port);
      map.set(key,port);
      if(anchor===start) outside.push({id:uid(),from,...(out && {out}),to:call.id,kind:origin.kind,port:port.id});
      else inside.push({id:uid(),from,...(out && {out}),to:end.id,kind:origin.kind,port:port.id});
      return port;
    };
    // Calls into a nested sheet retain references to main declarations. A
    // nested local is private, so copy it only with all its access nodes.
    const locals=new Set();
    for(const n of group) {
      if(executes(n) && n.results?.length) call.cache.push({key:n.id,kind:n.kind,dirty:!!n.dirty,results:n.results});
      if(isCall(n)) for(const c of n.cache) call.cache.push({...c,key:n.id+'/'+c.key});
      if(!isAccess(n)) continue;
      if(!editor.scope) moved.set(n.id,{...n,variableId:'@'+n.variableId});
      else if(!n.variableId.startsWith('@')) locals.add(n.variableId);
    }
    if(outer.some(n=>locals.has(n.variableId))) flowError('splitLocal');
    flow.variables=(board.variables || []).filter(v=>locals.has(v.id));
    const exec=[];
    const entered=[],left=[];
    for(const e of board.exec || []) {
      const from=ids.has(e.from),to=ids.has(e.to);
      if(from && to) flow.exec.push(e);
      else if(!from && !to) exec.push(e);
      else if(to) entered.push(e);
      else left.push(e);
    }
    if(entered.length>1 || left.length>1) flowError('splitSelection');
    let first=entered[0]?.to || left[0]?.from;
    if(first) {
      while(flow.exec.some(e=>e.to===first)) first=flow.exec.find(e=>e.to===first).from;
      let last=first;
      while(flow.exec.some(e=>e.from===last && !e.out)) last=flow.exec.find(e=>e.from===last && !e.out).to;
      if(left.length && (left[0].out || last!==left[0].from)) flowError('splitSelection');
      flow.exec.push(controlLink(uid(),start.id,first),controlLink(uid(),last,end.id));
    }
    if(entered.length) exec.push({...entered[0],to:call.id});
    if(left.length) exec.push({...left[0],from:call.id});
    for(const e of board.edges) {
      const from=ids.has(e.from),to=ids.has(e.to);
      if(from && to) inside.push(e);
      else if(!from && !to) outside.push(e);
      else if(from) {
        const port=expose(end,outputs,e.from,e.out);
        outside.push({...e,from:call.id,out:port.id});
      } else {
        const port=expose(start,inputs,e.from,e.out);
        inside.push({...e,from:start.id,out:port.id});
      }
    }
    // A branch may be skipped, and a loop can run zero times. Inventing a
    // mandatory Return for either arm would force an otherwise dormant task.
    const optional=new Set(flow.exec.filter(e=>e.out && moved.get(e.from)?.role!=='sequence').map(e=>e.to));
    for(const id of optional) {
      for(const e of flow.exec) if(e.from===id) optional.add(e.to);
      for(const e of index.outgoing.get(id) || []) if(ids.has(e.to)) optional.add(e.to);
    }
    if(!end.ports.length) for(const n of group) {
      if(index.outgoing.get(n.id).length || isControl(n) || optional.has(n.id)) continue;
      if(isCall(n)) for(const p of ports(n,'out',index.flows)) expose(end,outputs,n.id,p.id);
      else expose(end,outputs,n.id);
    }
    flow.nodes=[start,...moved.values(),end];
    flow.edges=inside;
    flow.frames=board.frames.filter(f=>ids.has(f.id));
    const replacement={...board,nodes:[...outer,call],edges:outside,exec,frames:board.frames.filter(f=>!ids.has(f.id))};
    next=replaceSheet(project,editor.scope,replacement);
  }
  next={...next,flows:[...(next.flows || []),flow]};
  let valid;
  try {valid=readBoard(next);} catch(error) {
    if(fold && error.code==='badGraph') flowError('splitSelection');
    throw error;
  }
  const view=fit(flow.nodes,rect,{...index,flows:flowMap(valid)});
  valid.flows.at(-1).view=view;
  if(fold && editor.scope) valid=invalidateCalls(valid,editor.scope);
  return {project:valid,flow:valid.flows.at(-1),call};
}

export function changeInterface(project,id,title,inputs,outputs) {
  const original=project.flows.find(f=>f.id===id);
  const stale=(anchor,list)=>new Set(anchor.ports.filter(p=>!list.some(v=>p.id===v.id && p.kind===v.kind &&
    (p.kind!=='enum' || sameBinding(p.binding,v.binding)))).map(p=>p.id));
  const removedIn=stale(startOf(original),inputs),removedOut=stale(returnOf(original),outputs);
  let removed=0;
  const affected=new Map();
  const update=(layer,definition=false)=>{
    const calls=new Set(layer.nodes.filter(n=>n.flowId===id).map(n=>n.id));
    const {board,dropped}=disconnect(layer,e=>
      calls.has(e.from) && removedOut.has(e.out) || calls.has(e.to) && removedIn.has(e.port) ||
      definition && (e.from===startOf(layer).id && removedIn.has(e.out) || e.to===returnOf(layer).id && removedOut.has(e.port)));
    removed+=dropped.length;
    if(dropped.length) affected.set(layer.id || '',dropped.map(e=>e.to));
    const nodes=board.nodes.map(n=>{
      if(definition && boundary(n)) return {...n,ports:n.role==='start'?inputs:outputs};
      if(calls.has(n.id)) return {...n,params:Object.fromEntries(Object.entries(n.params).filter(([k])=>!removedIn.has(k)))};
      return n;
    });
    return {...board,nodes,...(definition && {title})};
  };
  let next={...update(project),flows:project.flows.map(f=>update(f,f.id===id))};
  const semantic=ports=>ports.map(({name,...p})=>p).sort((a,b)=>a.id.localeCompare(b.id));
  if(JSON.stringify([semantic(startOf(original).ports),semantic(returnOf(original).ports)])!==
    JSON.stringify([semantic(inputs),semantic(outputs)])) {
    // The new graph has no path to consumers of removed outputs anymore.
    for(const [scope,targets] of affected)
      next=replaceSheet(next,scope,dirtyFrom(sheet(next,scope),targets));
    const active=sheet(next,id);
    next=replaceSheet(next,id,dirtyFrom(active,[startOf(active).id]));
    next=invalidateCalls(next,id);
  }
  return {project:readBoard(next),removed};
}

// When Start is already in use, keep the existing workflow intact. Open a
// runnable copy with its own Start and convert private declarations to locals.
export function templateFlow(project,archive,group,title,rect,catalog) {
  const host=importedFlows(project,archive,group);
  const rootVariables=project.variables || [];
  const required=new Set();
  for(const flow of host.flows.slice(project.flows?.length || 0)) for(const n of flow.nodes)
    if(n.variableId?.startsWith('@')) required.add(n.variableId.slice(1));
  const locals=host.variables.slice(rootVariables.length).filter(v=>!required.has(v.id));
  const nodes=group.nodes.map(n=>required.has(n.variableId)?{...n,variableId:'@'+n.variableId}:n);
  const area=bounds([...archive.nodes,...archive.frames],inspect(archive,catalog));
  const first=archive.exec.find(e=>e.from===ENTRY);
  const target=first && nodes[archive.nodes.findIndex(n=>n.id===first.to)];
  const start=terminal('start',area.x-340,target?.y ?? area.y);
  const end=terminal('return',area.x+area.width+96,area.y+area.height-104);
  const exec=group.exec.filter(e=>e.from!==ENTRY);
  if(target) {
    exec.push(controlLink(uid(),start.id,target.id));
    let last=target.id;
    const next=new Map(exec.filter(e=>!e.out).map(e=>[e.from,e.to]));
    while(next.has(last)) last=next.get(last);
    exec.push(controlLink(uid(),last,end.id));
  }
  const flow={...emptyBoard(),id:uid(),title:freshName(host.flows,title),variables:locals,
    nodes:[start,...nodes,end],edges:group.edges,frames:group.frames,exec};
  delete flow.entry;
  const doc=readBoard({...host,variables:host.variables.filter(v=>!locals.includes(v)),flows:[...host.flows,flow]});
  const local=sheet(doc,flow.id);
  local.view=fit([...local.nodes,...local.frames],rect,inspect(local,catalog));
  return {project:replaceSheet(doc,flow.id,local),id:flow.id};
}

// A portable selection includes the declarations and subworkflows it uses.
// Values computed during execution never enter the file.
export function portableSelection(editor) {
  const project=editor.project,scope=editor.scope;
  const ids=editor.selectionIds(),current=editor.board;
  const whole=scope && current.nodes.some(n=>boundary(n) && ids.has(n.id));
  const fragment=whole?{nodes:[makeCall(scope,{x:110,y:70})],edges:[],frames:[],exec:[]}:
    editor.selection('export') || {nodes:[],edges:[],frames:[],exec:[]};
  const required=new Map(),globals=new Set(),variables=[],locals=new Map();
  const flows=flowMap(project);
  const visit=nodes=>{
    for(const n of nodes) {
      if(n.variableId?.startsWith('@')) globals.add(n.variableId.slice(1));
      if(isCall(n) && !required.has(n.flowId)) {
        const f=flows.get(n.flowId);
        required.set(n.flowId,f);
        visit(f.nodes);
      }
    }
  };
  visit(fragment.nodes);
  for(const n of fragment.nodes) if(isAccess(n) && !scope) globals.add(n.variableId);
  for(const v of project.variables || []) if(globals.has(v.id)) variables.push(v);
  if(scope) for(const v of current.variables || []) if(fragment.nodes.some(n=>n.variableId===v.id)) {
    const copy={...v,id:uid(),title:freeName(variables,v.title)};
    variables.push(copy);locals.set(v.id,copy);
  }
  const nodes=fragment.nodes.map(n=>{
    if(!isAccess(n) || !scope) return n;
    if(n.variableId.startsWith('@')) return {...n,variableId:n.variableId.slice(1)};
    const def=locals.get(n.variableId);
    return {...n,variableId:def?.id || uid(),title:def?.title || n.title};
  });
  const exec=[...fragment.exec];
  if(whole && ordered(current).length) exec.push(controlLink(uid(),ENTRY,nodes[0].id));
  else {
    const start=startOf(current)?.id;
    const edge=current.exec?.find(e=>e.from===start);
    if(edge && ids.has(edge.to)) exec.push(controlLink(uid(),ENTRY,edge.to));
  }
  return readBoard({...emptyBoard(),...fragment,nodes,exec,variables,flows:[...required.values()]});
}

// An imported file gets independent declaration and function IDs. Ordinary
// clipboard copies intentionally keep referencing the same declaration.
export function importedFlows(project,archive,group) {
  const ids=new Map((archive.flows || []).map(flow=>[flow.id,uid()]));
  const variables=[...project.variables || []],globals=new Map();
  for(const v of archive.variables || []) {
    const id=uid();
    globals.set(v.id,id);
    variables.push({...v,id,title:freeName(variables,v.title)});
  }
  const flows=[...(project.flows||[])];
  const remap=(n,local=false)=>{
    if(isCall(n)) return {...n,flowId:ids.get(n.flowId),cache:[]};
    if(!isAccess(n) || local && !n.variableId.startsWith('@')) return n;
    const key=globals.get(n.variableId.replace(/^@/,'')) || uid();
    return {...n,variableId:local?'@'+key:key};
  };
  group.nodes=group.nodes.map(n=>remap(n));
  for(const flow of archive.flows || []) {
    flows.push({...flow,id:ids.get(flow.id),title:freshName(flows,flow.title),nodes:flow.nodes.map(n=>remap(n,true))});
  }
  const start=archive.exec?.find(e=>e.from===ENTRY);
  if(start && !project.exec.some(e=>e.from===ENTRY)) {
    const dest=group.nodes[archive.nodes.findIndex(n=>n.id===start.to)];
    if(dest) group.exec.push(controlLink(uid(),ENTRY,dest.id));
  }
  return {...project,variables,flows};
}
