// Execution links decide when a write or task runs. Data links still supply
// its operands. A preflight pass uses unknown values for future model results
// so the confirmation dialog can list requests without sending any of them.
import { expandTargets, inspect, output, planData, planRun } from './graph.js';
import { endpoint, isCall, startOf } from './flows.js';
import { textOutput, toolValue, wireAt } from './fields.js';
import { isMedia, isSetter, UNKNOWN } from './variables.js';
import { arms, EXEC, isControl } from './control.js';
import { executes, MAX_ARMS, specFor } from './tools.js';

// Both the editor and assistant preview must skip inactive inputs and dormant writes.
export function runTargets(board,index,scope) {
  const graph=index.runtime || index,plan=index.plan;
  const ownerOf=id=>plan?.owners.get(id) || id;
  const start=startOf(board)?.id;
  const program=plan?.programs.get(start) || [];
  const detached=board.exec?.length && !board.exec.some(edge=>edge.from===start);
  if((program.length || detached) && (!scope || scope.some(n=>n.id===start))) return [start];
  let pool=scope || board.nodes;
  const actions=pool.filter(n=>program.includes(n.id) || isCall(n) && plan?.programs.get(n.id)?.length);
  if(scope && actions.length===scope.length) return actions.map(n=>n.id);
  if(plan) {
    const allowed=new Set(pool.map(n=>n.id));
    const exposed=plan.exposed;
    pool=plan.board.nodes.filter(n=>{
      const owner=ownerOf(n.id);
      if(!allowed.has(owner)) return false;
      if(owner===n.id || exposed.has(n.id)) return true;
      const call=index.nodes.get(owner);
      return isCall(call) && !index.flows.get(call.flowId).nodes.find(x=>x.role==='return').ports.length;
    });
  }
  const ids=new Set(pool.map(n=>n.id));
  // An unsequenced write is dormant. Do not enqueue a model that feeds
  // only its data input just because the setter is a graph sink.
  const sinks=new Set(pool.filter(n=>!isSetter(n) && !graph.outgoing.get(n.id).some(e=>ids.has(e.to))).map(n=>n.id));
  const live=new Set(sinks);
  for(const id of live) for(const e of graph.incoming.get(id)) {
    if(ids.has(e.from) && !graph.inactive.has(e.id)) live.add(e.from);
  }
  const scheduled=pool.filter(n=>live.has(n.id) && (executes(n) || sinks.has(n.id) && graph.pending.has(n.id))).map(n=>n.id);
  return [...new Set([...actions.map(n=>n.id),...scheduled.filter(id=>!actions.some(n=>ownerOf(id)===n.id))])];
}

export const freshRun=()=>({values:new Map(),assigned:new Map(),returned:new Map(),inputs:new Map(),pending:new Set(),indices:new Map(),done:new Set()});
function fail(code,node) {
  throw Object.assign(new Error(code),{code,node});
}

function valueAt(index,id,preview) {
  const n=index.nodes.get(id);
  if(!n) fail('badGraph',id);
  if(index.issues.has(id)) fail(index.issues.get(id),id);
  if(preview && (index.pending.has(id) || n.pendingValue)) return UNKNOWN;
  if(isMedia(n.kind)) {
    if(isSetter(n)) {
      const branch=toolValue(index,n).values.condition==='false'?'b':'a';
      const edge=wireAt(index,id,branch);
      if(!edge) fail('emptySource',id);
      return valueAt(index,edge.from,preview);
    }
    const asset=output(n) || '',url=n.url || '';
    if(!asset && !url) fail('emptySource',id);
    return {asset,url,name:(n.title || '').slice(0,120)};
  }
  return textOutput(index,id);
}

// A snapshot, not a link to a changing value. A read-modify-write such as
// "counter = counter + 1" must read the previous counter exactly once.
export function advance(session,index,step,preview=false) {
  const {plan,runtime}=index;
  const {id,type}=step;
  if(type==='assign') {
    const key=plan.writes.get(id);
    if(!plan.declarations.has(key)) fail('missingVariable',id);
    const value=valueAt(runtime,id,preview);
    return {...session,values:new Map(session.values).set(key,value),
      assigned:new Map(session.assigned).set(id,value)};
  }
  const field=type==='enter'?'inputs':'returned';
  const boundary=type==='enter'?plan.inputs.get(id):plan.calls.get(id);
  const copy=new Map(session[field]);
  for(const [key,source] of boundary) {
    // Direct generator outputs already have a stable per-call ID. Keep the
    // data edge live so the first real consumer, even across several nested
    // calls, waits on that invocation. Snapshot mutable expressions as usual.
    if(session.done.has(source) && executes(runtime.nodes.get(source))) continue;
    copy.set(endpoint(id,key),valueAt(runtime,source,preview));
  }
  return {...session,[field]:copy};
}

// Execution arrows form a tree with one continuation per node. Each fork gets
// a private copy of the variable snapshots. A join only publishes the writes
// made by its children, so IO completion order cannot change a reader's value.
export const MAX_ITERATIONS=100, MAX_STEPS=2000;
const snapshots=['values','assigned','inputs','returned','indices'];
function fork(state) {
  const copy={pending:new Set(state.pending),done:new Set(state.done)};
  for(const key of snapshots) copy[key]=new Map(state[key]);
  return copy;
}
function join(state,children) {
  const result=fork(state);
  for(const child of children) {
    for(const key of snapshots) for(const [k,v] of child[key])
      if(!state[key].has(k) || state[key].get(k)!==v) result[key].set(k,v);
    for(const id of child.done) result.done.add(id);
    for(const id of child.pending) result.pending.add(id);
  }
  return result;
}

// A loop body can contain a whole call tree. Its locals and snapshots belong
// to that invocation, whereas writes to the enclosing variables carry over.
function iteration(state,{id,value,reset}) {
  const next=fork(state);
  for(const key of reset) {
    next.done.delete(key);
    next.pending.delete(key);
    next.assigned.delete(key);
  }
  for(const field of ['values','inputs','returned']) for(const key of next[field].keys()) {
    const pos=key.lastIndexOf('/');
    if(pos>=0 && reset.has(key.slice(0,pos))) next[field].delete(key);
  }
  if(value===undefined) {
    next.indices.delete(id);
    next.done.delete(id);
  } else {
    next.indices.set(id,String(value));
    next.done.add(id);
  }
  return next;
}

function branchValue(runtime,id) {
  if(runtime.pending.has(wireAt(runtime,id,'condition')?.from)) return UNKNOWN;
  const value=toolValue(runtime,runtime.nodes.get(id)).values.condition;
  if(value!=='true' && value!=='false') fail('badOption',id);
  return value;
}
function range(runtime,id) {
  if(runtime.incoming.get(id).some(e=>runtime.pending.has(e.from))) fail('loopPending',id);
  const values=toolValue(runtime,runtime.nodes.get(id)).values;
  const [first,last,step]=[values.first,values.last,values.step].map(Number);
  if(![first,last,step].every(Number.isSafeInteger) || !step) fail('loopStepInvalid',id);
  const count=Math.max(0,Math.floor((last-first)/step)+1);
  if(count>MAX_ITERATIONS) fail('iterationLimit',id);
  return Array.from({length:count},(_,i)=>first+i*step);
}

// In a Start run every possible action is on an execution link. Retain
// both arms, every upstream input (even inactive ones), all declarations
// and whole called definitions. Unrelated experiments remain on the canvas.
export function programBoard(board,targets) {
  const start=startOf(board)?.id;
  if(targets.length!==1 || targets[0]!==start || !board.exec?.length) return board;
  const active=new Set([start]);
  for(const link of board.exec) {active.add(link.from);active.add(link.to);}
  const incoming=new Map();
  for(const edge of board.edges) {
    if(!incoming.has(edge.to)) incoming.set(edge.to,[]);
    incoming.get(edge.to).push(edge.from);
  }
  for(const id of active) for(const parent of incoming.get(id) || []) active.add(parent);
  const nodes=board.nodes.filter(node=>active.has(node.id) || node.role==='return');
  if(nodes.length===board.nodes.length) return board;
  return {...board,nodes,edges:board.edges.filter(edge=>active.has(edge.to))};
}

export function prepareRun(board,catalog,targets,live) {
  const start=startOf(board)?.id;
  const first=inspect(board,catalog,live);
  const plan=first.plan, main=plan?.programs.get(start) || [];
  for(const id of targets) if((plan?.writes.has(id) || isControl(first.nodes.get(id))) && !main.includes(id)) fail('assignmentOrder',id);
  const selected=targets.filter(id=>main.includes(id));
  const through=targets.includes(start)?main.length:Math.max(0,...selected.map(id=>main.indexOf(id)+1));
  const standalone=targets.filter(id=>plan?.programs.get(id)?.length && id!==start && !selected.includes(id));
  if(targets.includes(start) && board.exec?.length && !board.exec.some(e=>e.from===start)) fail('assignmentOrder',start);
  if(!through && !standalone.length) {
    const order=planRun(board,catalog,targets,live || freshRun());
    return {order,steps:order.map(id=>({type:'task',id})),program:false};
  }

  const order=[];
  let size=0,uncertain=false;
  const next=(id,port=EXEC)=>plan.control.get(id)?.get(port);
  const make=session=>({session,steps:[],touched:new Set(),writes:new Set(),width:0});
  const root=make(freshRun());
  function push(scope,step) {
    if(++size>MAX_STEPS) fail('executionLimit',step.id);
    scope.steps.push(step);
    scope.touched.add(step.id);
    if(step.type==='task' || step.type==='assign') order.push(step.id);
    if(step.type==='task') scope.width=Math.max(scope.width,1);
  }
  function absorb(scope,child) {
    for(const key of child.writes) scope.writes.add(key);
    for(const key of child.touched) scope.touched.add(key);
    scope.width=Math.max(scope.width,child.width);
  }
  const program=programBoard(board,targets);
  const graph=scope=>inspect(program,catalog,scope.session);
  function inputs(scope,ids,explicit) {
    const {done,pending}=scope.session;
    for(const id of ids) if(id!==explicit && !done.has(id) && (plan.writes.has(id) || plan.wired.has(id)))
      fail('assignmentOrder',plan.owners.get(id));
    const index=graph(scope);
    const jobs=planData(index.runtime,catalog,ids,done,plan.wired);
    for(const id of jobs) {
      if(plan.wired.has(id) && explicit!==id) fail('assignmentOrder',plan.owners.get(id));
      push(scope,{type:'task',id});
      done.add(id);
      pending.add(id);
    }
    if(!jobs.length) return index;
  }
  function commit(scope,type,id,index) {
    const step={type,id};
    scope.session=advance(scope.session,index || graph(scope),step,true);
    push(scope,step);
    if(type==='assign') {
      scope.writes.add(plan.writes.get(id));
      scope.session.done.add(id);
    }
  }
  function forkChains(scope,node) {
    const id=node.id,parallel=node.role==='sequence';
    const choice=parallel ? undefined : branchValue(graph(scope).runtime,id);
    // If an unrun text model determines the condition, reserve both possible
    // budgets. Playback will execute exactly one arm and cannot add a job.
    const dynamic=choice===UNKNOWN;
    const paths=parallel || dynamic ? arms(node) : ['exec:'+choice];
    const children=[],owners=new Set(),seen=new Set();
    let width=0;
    for(const port of paths) {
      const child=make(fork(scope.session));
      walk(child,next(id,port));
      if(parallel) {
        for(const key of child.writes) {
          if(owners.has(key)) fail('parallelWrite',id);
          owners.add(key);
        }
        for(const key of child.touched) {
          if(seen.has(key)) fail('parallelDependency',id);
          seen.add(key);
        }
        width+=child.width;
      }
      absorb(scope,child);
      children.push(child);
    }
    if(width>MAX_ARMS) fail('parallelLimit',id);
    scope.width=Math.max(scope.width,width);
    const branches=children.map(c=>c.steps);
    push(scope,{type:parallel?'parallel':'branch',id,branches,choice});
    const states=children.map(c=>c.session);
    if(parallel) scope.session=join(scope.session,states);
    else if(!dynamic) scope.session=states[0];
    else {
      uncertain=true;
      // A value written on only one path is not guaranteed to exist.
      const [a,b]=states;
      const before=scope.session;
      const merged=fork(before);
      for(const key of new Set(children.flatMap(c=>[...c.writes]))) {
        const value=s=>s.values.has(key)?s.values.get(key):plan.declarations.get(key)?.value;
        if(value(a)!==undefined && value(b)!==undefined)
          merged.values.set(key,value(a)===value(b)?value(a):UNKNOWN);
      }
      for(const key of a.done) if(b.done.has(key)) merged.done.add(key);
      for(const key of [...a.pending,...b.pending]) merged.pending.add(key);
      scope.session=merged;
    }
  }
  function loop(scope,id) {
    const values=range(graph(scope).runtime,id);
    push(scope,{type:'range',id,values});
    const reset=new Set();
    for(const value of values) {
      const step={type:'index',id,value,reset:new Set(reset)};
      push(scope,step);
      const child=make(iteration(scope.session,step));
      walk(child,next(id,'exec:body'));
      for(const key of child.touched) reset.add(key);
      absorb(scope,child);
      scope.steps.push(...child.steps);
      scope.session=child.session;
    }
    const leave={type:'index',id,reset:new Set()};
    push(scope,leave);
    scope.session=iteration(scope.session,leave);
  }
  function schedule(scope,id) {
    if(plan.calls.has(id)) {
      scope.touched.add(id);
      const args=graph(scope).plan.inputs.get(id);
      if(args.size) {
        inputs(scope,[...args.values()]);
        commit(scope,'enter',id);
      }
      walk(scope,next(plan.starts.get(id)));
      const outputs=[...graph(scope).plan.calls.get(id).values()];
      if(outputs.length) {
        inputs(scope,outputs);
        commit(scope,'return',id);
      }
      return;
    }
    const node=first.runtime.nodes.get(id);
    if(!node) fail('badGraph',id);
    const ready=inputs(scope,[id],id);
    if(isControl(node)) {
      if(node.role==='forLoop') loop(scope,id);
      else forkChains(scope,node);
    } else if(plan.writes.has(id)) commit(scope,'assign',id,ready);
    else if(!executes(node)) fail('badGraph',id);
  }
  function walk(scope,id,limit) {
    for(;id && (!limit || limit.has(id));id=next(id)) schedule(scope,id);
  }
  // A selected control structure is atomic: include its arms but do not
  // follow Completed beyond the selected part of the main chain.
  if(through) walk(root,next(start),new Set(main.slice(0,through)));
  for(const id of standalone) schedule(root,id);
  const remaining=targets.filter(id=>id!==start && !selected.includes(id) && !standalone.includes(id));
  if(remaining.length) inputs(root,expandTargets(graph(root),remaining));
  return {steps:root.steps,order,program:true,uncertain};
}

// A white arrow schedules work. Only a live data input waits for a pending
// provider result. Snapshots at setters and call boundaries stop the walk.
function dependencies(index,step,latest,state) {
  const runtime=index.runtime || index;
  const {id,type}=step;
  const roots=type==='enter'?index.plan.inputs.get(id).values():
    type==='return'?index.plan.calls.get(id).values():[id];
  const seen=new Set(),wait=new Set();
  function visit(key,root=false) {
    if(seen.has(key)) return;
    seen.add(key);
    if(!root && state.done.has(key)) {
      const job=latest.get(key);
      if(job) wait.add(job);
      return;
    }
    const incoming=runtime.incoming.get(key) || [];
    const condition=incoming.find(e=>e.port==='condition');
    if(condition) {
      const before=wait.size;
      visit(condition.from);
      if(wait.size>before) return; // Re-evaluate A/B after the condition resolves.
    }
    for(const edge of incoming) if(!runtime.inactive.has(edge.id)) visit(edge.from);
  }
  const boundary=type==='enter' || type==='return';
  for(const key of roots) {
    if(boundary && state.done.has(key) && executes(runtime.nodes.get(key))) continue;
    visit(key,!boundary);
  }
  return wait;
}

export async function playRun(run,hooks) {
  const {inspect:current,catalog,stopped,progress,publish,task}=hooks;
  const running=new Set(),latest=new Map();
  let failure,lastYield=Date.now();
  const failed=(error,id)=>{
    error.node ||= id;
    failure ||= error;
    hooks.failed?.(failure);
  };
  function launch(step,index) {
    const {id}=step;
    progress(id,true);
    const job=task(step,index).catch(error=>failed(error,id)).finally(()=>{
      running.delete(job);
      if(latest.get(id)===job) latest.delete(id);
      progress(id,false);
    });
    latest.set(id,job);
    running.add(job);
    return job;
  }
  function skipped(steps,ids=[]) {
    for(const step of steps) {
      if(step.type==='task' || step.type==='assign') ids.push(step.id);
      for(const branch of step.branches || []) skipped(branch,ids);
    }
    return ids;
  }
  async function play(steps,state,visible) {
    for(const step of steps) {
      if(hooks.yield && Date.now()-lastYield>=12) {
        await hooks.yield();
        lastYield=Date.now();
      }
      if(stopped() || failure) break;
      const {id,type}=step;
      try {
        if(type==='parallel') {
          const children=await Promise.all(step.branches.map(arm=>play(arm,fork(state),false)));
          if(stopped() || failure) break;
          state=join(state,children);
        } else if(type==='index') state=iteration(state,step);
        else {
          let index=current(state);
          while(latest.size && !step.job) {
            const waits=dependencies(index,step,latest,state);
            if(!waits.size) break;
            hooks.waiting?.(id,true);
            try {await Promise.all(waits);}
            finally {hooks.waiting?.(id,false);}
            if(stopped() || failure) break;
            index=current(state);
          }
          if(stopped() || failure) break;
          const runtime=index.runtime || index;
          if(type==='enter' || type==='return') state=advance(state,index,step);
          else if(type==='branch') {
            const value=branchValue(runtime,id);
            if(value===UNKNOWN || step.choice!==UNKNOWN && step.choice!==value) fail('pendingCondition',id);
            const arm=step.choice===UNKNOWN && value==='false' ? 1 : 0;
            if(step.choice===UNKNOWN) hooks.skipped?.(skipped(step.branches[1-arm]));
            state=await play(step.branches[arm],state,visible);
          } else if(type==='range') {
            const actual=range(runtime,id);
            if(actual.length!==step.values.length || actual.some((v,i)=>v!==step.values[i])) fail('loopPending',id);
          } else {
            if(!step.job) {
              const jobs=planData(runtime,catalog,[id],state.done,index.plan?.wired);
              if(jobs.some(job=>job!==id)) fail('assignmentOrder',id);
            }
            if(type==='assign') {
              progress(id,true);
              try {state=advance(state,index,step);}
              finally {progress(id,false);}
            } else {
              // Bound in-flight jobs to the host's capacity. Independent
              // iterations retain their own request inputs and launch order.
              while(running.size>=MAX_ARMS && !stopped() && !failure) await Promise.race(running);
              if(stopped() || failure) break;
              const job=launch(step,index);
              if(specFor(runtime.nodes.get(id))?.run==='local') await job;
            }
            state.done.add(id);
          }
        }
        if(visible && run.program) publish(state);
      } catch(error) {
        failed(error,id);
        break;
      }
    }
    return state;
  }
  const initial=run.program || !hooks.live ? freshRun() : fork(hooks.live);
  initial.done.clear();
  const result=await play(run.steps,initial,true);
  await Promise.all(running);
  if(failure) throw failure;
  return result;
}
