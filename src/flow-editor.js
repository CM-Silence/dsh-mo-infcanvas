import { emptyBoard, uid, makeCall, readBoard, KINDS, MAX_PROMPT, SCALARS } from '../lib/graph.js';
import { enumPatch, sameBinding, textOutput } from '../lib/fields.js';
import { executes } from '../lib/tools.js';
import { isVariable, nameCopies, nameKey, reference } from '../lib/variables.js';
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
  let next=project,call;
  if(!fold) {
    start.ports.push(makePort('text',t('input')));
    end.ports.push(makePort('text',t('output')));
  } else {
    const ids=editor.selectionIds();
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
    // Keep the identity of definitions that are read outside the selection.
    const bridges=new Map();
    for(const n of group) {
      if(executes(n) && n.results?.length) call.cache.push({key:n.id,kind:n.kind,dirty:!!n.dirty,results:n.results});
      if(isCall(n)) for(const c of n.cache) call.cache.push({...c,key:n.id+'/'+c.key});
      if(!isVariable(n)) continue;
      const external=index.outgoing.get(n.id).some(e=>reference(e) && !ids.has(e.to)) ||
        !editor.scope && project.flows?.some(f=>f.nodes.some(r=>r.globalId===n.id));
      if(external) {
        const port=expose(end,outputs,n.id);
        const bridge={...n,x:call.x+358,y:call.y+bridges.size*200,conditional:false};
        bridges.set(n.id,bridge);
        outer.push(bridge);
        outside.push({id:uid(),from:call.id,out:port.id,to:bridge.id,port:'a',kind:n.kind});
      }
    }
    for(const e of board.edges) {
      const from=ids.has(e.from), to=ids.has(e.to);
      if(from && to) {inside.push(e);continue;}
      if(!from && !to || from && bridges.has(e.from)) {outside.push(e);continue;}
      if(from) {
        const port=expose(end,outputs,e.from,e.out);
        outside.push({...e,from:call.id,out:port.id});
      } else if(reference(e) && !editor.scope) {
        moved.set(e.to,{...moved.get(e.to),globalId:e.from});
      } else {
        const port=expose(start,inputs,e.from,e.out);
        if(reference(e)) {
          // Nested functions take a parent's local variable as an argument.
          const original=editor.getNode(e.from);
          const alias={...original,id:uid(),conditional:false,x:start.x+292,y:start.y+inside.length*32,
            title:freshName([...moved.values()].filter(isVariable),original.title)};
          moved.set(alias.id,alias);
          inside.push({id:uid(),from:start.id,out:port.id,to:alias.id,kind:e.kind,port:'a'},{...e,from:alias.id});
        } else inside.push({...e,from:start.id,out:port.id});
      }
    }
    // An isolated chain still exposes its final values.
    if(!end.ports.length) for(const n of group) {
      if(index.outgoing.get(n.id).length) continue;
      if(isCall(n)) for(const p of ports(n,'out',index.flows)) expose(end,outputs,n.id,p.id);
      else expose(end,outputs,n.id);
    }
    flow.nodes=[start,...moved.values(),end];
    flow.edges=inside;
    flow.frames=board.frames.filter(f=>ids.has(f.id));
    const replacement={...board,nodes:[...outer,call],edges:outside,frames:board.frames.filter(f=>!ids.has(f.id))};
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

// Export only the chosen fragments, referenced functions and values required
// by hidden variable links. Never serialize the private editor sheet handle.
export function portableSelection(editor) {
  const project=editor.project,scope=editor.scope;
  const ids=editor.selectionIds();
  const graph=editor.board;
  if(scope && graph.nodes.some(n=>boundary(n) && ids.has(n.id))) {
    const call=makeCall(scope,{x:110,y:70});
    return packageSelection(project,{nodes:[call],edges:[],frames:[]});
  }
  const fragment=editor.selection('export') || {nodes:[],edges:[],frames:[]};
  const visible=fragment.nodes.filter(n=>!boundary(n));
  const keep=new Set(visible.map(n=>n.id));
  const edges=fragment.edges.filter(e=>keep.has(e.from) && keep.has(e.to));
  const nodes=visible.map(n=>{
    if(!n.globalId) return n;
    const {globalId,...reader}=n;
    if(project.nodes.some(v=>v.id===globalId)) edges.push({id:uid(),from:globalId,to:n.id,kind:n.kind,port:'variable'});
    return reader;
  });
  return packageSelection(project,{nodes,edges,frames:fragment.frames});
}
function packageSelection(project,fragment) {
  const nodes=new Map(fragment.nodes.map(n=>[n.id,n]));
  const edges=new Map(fragment.edges.map(e=>[e.id,e]));
  const byId=new Map(project.nodes.map(n=>[n.id,n]));
  const flows=flowMap(project),required=new Map();
  const dependencies=new Set(fragment.edges.filter(reference).map(e=>e.from));
  const visitCalls=list=>{
    for(const n of list) if(isCall(n) && !required.has(n.flowId)) {
      const flow=flows.get(n.flowId);
      required.set(flow.id,flow);
      for(const n of flow.nodes) if(n.globalId) dependencies.add(n.globalId);
      visitCalls(flow.nodes);
    }
  };
  visitCalls(fragment.nodes);
  for(const id of dependencies) {
    const node=byId.get(id);
    if(!node) continue;
    nodes.set(id,node);
    visitCalls([node]);
    for(const edge of project.edges) if(edge.to===id) {
      edges.set(edge.id,edge);
      dependencies.add(edge.from);
    }
  }
  // Local and global names may coincide. A standalone export shares one namespace.
  return readBoard(nameCopies([],{...emptyBoard(),frames:fragment.frames,nodes:[...nodes.values()],edges:[...edges.values()],flows:[...required.values()]}));
}

// A pasted project is independent even if imported twice into the same tab.
export function importedFlows(project,archive,group) {
  const ids=new Map(archive.flows.map(flow=>[flow.id,uid()]));
  const globals=new Map(archive.nodes.map((n,i)=>[n.id,group.nodes[i].id]));
  const flows=[...(project.flows||[])];
  const remap=n=>isCall(n)?{...n,flowId:ids.get(n.flowId),cache:[]}:
    n.globalId?{...n,globalId:globals.get(n.globalId) || uid()}:n;
  group.nodes=group.nodes.map(remap);
  for(const flow of archive.flows) {
    flows.push({...flow,id:ids.get(flow.id),title:freshName(flows,flow.title),nodes:flow.nodes.map(remap)});
  }
  return {...project,flows};
}
