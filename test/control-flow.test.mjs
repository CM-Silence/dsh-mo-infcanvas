import test from 'node:test';
import assert from 'node:assert/strict';
import { readBoard, uid } from '../lib/graph.js';
import { ENTRY, controlLink } from '../lib/control.js';
import { returnOf } from '../lib/flows.js';
import { changeInterface, makePort } from '../src/flow-editor.js';
import { p, rect, setup, t } from './workflow-fixture.mjs';

const arm=(link,source,key,target)=>link(source,target,'exec','exec','exec:'+key);
const image=asset=>({state:'done',result:{asset,model:'Studio',time:1}});
const tick=()=>new Promise(resolve=>setImmediate(resolve));

test('Branch takes one path before Completed, ignores a broken inactive path and reads the latest value',async test=>{
  const {e,add,declare,link,chain,set,start,calls}=setup(test);
  const name=declare('text','Name'),flag=declare('boolean','Flag','false');
  const yes=e.addSetter(name.id,p),no=e.addSetter(name.id,p),read=e.addReader(name.id,p);
  const gate=add('execBranch'),condition=e.addReader(flag.id,p),change=e.addSetter(flag.id,p);
  const after=add('generate','image');
  set(yes,'a','day');set(no,'a','night');set(change,'a',true);
  chain(start(),change,gate,after);arm(link,gate,'true',yes);arm(link,gate,'false',no);
  link(condition,gate,'condition');link(read,after,'text');
  assert.deepEqual(e.check(e.targets()),[change.id,yes.id,after.id]);
  await e.run(e.targets());
  assert.equal(calls[0].prompt,'day');
  set(change,'a',false);
  await e.run(e.targets());
  assert.equal(calls[1].prompt,'night');
  const broken=add('generate','image');chain(yes,broken);
  assert.deepEqual(e.check(e.targets()),[change.id,no.id,after.id]);
  set(change,'a',true);
  assert.deepEqual(e.check(e.targets()),[]);
  assert.equal(e.state.error.code,'emptyPrompt');
  assert.equal(calls.length,2);
});

test('a generated boolean reserves both possible arms but submits just the matching request',async test=>{
  const {e,add,link,chain,start,set,calls}=setup(test);
  const classifier=add('writeText','text'),gate=add('execBranch');
  set(classifier,'text','false');
  link(classifier,gate,'condition','boolean');
  const yes=add('generate','image',{prompt:'yes'}),no=add('generate','image',{prompt:'no'});
  chain(start(),classifier,gate);arm(link,gate,'true',yes);arm(link,gate,'false',no);
  const preview=e.prepare(e.targets());
  assert.equal(preview.uncertain,true);
  assert.deepEqual(preview.order,[classifier.id,yes.id,no.id]);
  assert.equal(calls.length,0);
  await e.run(e.targets());
  assert.equal(e.state.error,null);
  assert.deepEqual(calls.map(c=>c.prompt),['false','no']);
});

test('parallel arms are actually in flight together, join waits for the slowest and keeps both results',async test=>{
  const {e,add,link,chain,start}=setup(test);
  const seq=add('sequence'),a=add('generate','image',{prompt:'slow'}),b=add('generate','image',{prompt:'fast'});
  const after=add('generate','image',{prompt:'both'});
  chain(start(),seq,after);arm(link,seq,0,a);arm(link,seq,1,b);
  link(a,after,'image');link(b,after,'image');
  const calls=[],release={};
  e.api.start=async(job,data)=>{
    calls.push(data);
    if(data.prompt!=='both') await new Promise(resolve=>{release[data.prompt]=resolve;});
    return image(data.prompt+'.png');
  };
  const run=e.run(e.targets());
  await tick();
  assert.deepEqual(calls.map(c=>c.prompt),['slow','fast']);
  assert.deepEqual(e.state.progress.active,new Set([a.id,b.id]));
  assert.equal(e.ticket.get().jobs.length,2);
  release.fast();
  await tick();
  assert.equal(calls.length,2);
  assert.deepEqual([...e.state.progress.active],[a.id]);
  assert.equal(e.ticket.get().jobs[0].id,a.id);
  assert.equal(e.ticket.get().revision,e.revision);
  release.slow();
  await run;
  assert.equal(e.state.error,null);
  assert.deepEqual(calls[2].references.map(r=>r.asset),['slow.png','fast.png']);
  assert.equal(e.ticket.get(),undefined);
  assert.equal(e.saved,e.project);
  assert.deepEqual([a,b,after].map(n=>e.getNode(n.id).results[0].asset),['slow.png','fast.png','both.png']);
});

test('parallel variable snapshots merge independent assignments and reject a concurrent double write before billing',async test=>{
  const {e,add,declare,link,chain,set,start,calls}=setup(test);
  const v=declare('text','A','start'),w=declare('text','B','');
  const first=e.addSetter(v.id,p),second=e.addSetter(w.id,p),getter=e.addReader(v.id,p);
  const seq=add('sequence'),job=add('generate','image',{prompt:'billable'});
  set(first,'a','updated');link(getter,second,'a');
  chain(start(),job,seq);arm(link,seq,0,first);arm(link,seq,1,second);
  await e.run(e.targets());
  assert.equal(e.variableValue(v.id),'updated');
  assert.equal(e.variableValue(w.id),'start');
  const other=e.addSetter(v.id,p);set(other,'a','collision');chain(second,other);
  await e.run(e.targets());
  assert.equal(e.state.error.code,'parallelWrite');
  assert.equal(calls.length,1);
});

test('stopping cancels every active provider job, skips Completed and leaves no stale tickets',async test=>{
  const {e,add,link,chain,start}=setup(test);
  const seq=add('sequence'),after=add('generate','image',{prompt:'never'});
  chain(start(),seq,after);
  for(const n of [0,1]) {
    const source=add('generate','image',{prompt:String(n)});
    arm(link,seq,n,source);link(source,after,'image');
  }
  const running=new Map(),cancelled=[];
  e.api.start=job=>new Promise(resolve=>running.set(job,resolve));
  e.api.cancel=async job=>{cancelled.push(job);running.get(job)({state:'cancelled',code:'cancelled'});};
  const run=e.run(e.targets());
  await tick();e.stop();await run;
  assert.equal(running.size,2);
  assert.deepEqual(cancelled,[...running.keys()]);
  assert.equal(e.state.toast.code,'cancelled');
  assert.equal(e.ticket.get(),undefined);
  assert.equal(e.getNode(after.id).results.length,0);
});

test('reload polls all outstanding job IDs without re-submitting or following Completed',async test=>{
  const {e,add,link,chain,start,calls}=setup(test);
  const seq=add('sequence'),after=add('generate','image',{prompt:'never'});
  chain(start(),seq,after);
  const jobs=[0,1].map(i=>{
    const n=add('generate','image',{prompt:String(i)});
    arm(link,seq,i,n);
    return {id:n.id,job:'job-'+i};
  });
  await e.save();
  e.ticket.set({revision:e.revision,jobs});
  const polled=[];
  e.api.poll=async job=>{polled.push(job);return image(job+'.png');};
  assert.equal(e.resume(),true);
  await tick();
  assert.equal(e.state.toast.code,'recovered');
  assert.equal(calls.length,0);
  assert.deepEqual(polled,['job-0','job-1']);
  assert.equal(e.ticket.get(),undefined);
  for(const {id,job} of jobs) assert.equal(e.getNode(id).results[0].asset,job+'.png');
});

test('For uses inclusive wired bounds, a fresh index, repeated writes and a single Completed',async test=>{
  const {e,add,link,chain,declare,start,set,calls}=setup(test);
  const counter=declare('number','Counter','10'),get=e.addReader(counter.id,p),save=e.addSetter(counter.id,p);
  const loop=add('forLoop'),sum=add('sum'),last=add('sum');
  set(last,'a',4);link(last,loop,'last');set(loop,'step',2);
  link(get,sum,'a');link(loop,sum,'b');link(sum,save,'a');
  const inLoop=add('generate','image'),after=add('generate','image',{prompt:'done'});
  link(loop,inLoop,'text','text');link(get,inLoop,'option:n');link(get,after,'option:n');
  chain(start(),loop,after);arm(link,loop,'body',save);chain(save,inLoop);
  const order=[save.id,inLoop.id,save.id,inLoop.id,save.id,inLoop.id,after.id];
  assert.deepEqual(e.check(e.targets()),order);
  assert.equal(calls.length,0);
  await e.run(e.targets());
  assert.equal(e.state.error,null);
  assert.deepEqual(calls.map(c=>[c.prompt,c.options.n]),[['0',10],['2',12],['4',16],['done',16]]);
  assert.equal(e.getNode(inLoop.id).results.length,3);
  assert.equal(e.variableValue(counter.id),'16');
  set(loop,'first',8);set(loop,'step',-2);
  await e.run(e.targets());
  assert.deepEqual(calls.slice(-4).map(c=>c.prompt),['8','6','4','done']);
  set(loop,'step',1);
  assert.deepEqual(e.check(e.targets()),[after.id]);
  set(loop,'step',0);
  assert.deepEqual(e.check(e.targets()),[]);
  assert.equal(e.state.error.code,'loopStepInvalid');
  set(loop,'step',1);set(loop,'first',-100);
  assert.deepEqual(e.check(e.targets()),[]);
  assert.equal(e.state.error.code,'iterationLimit');
});

test('a subworkflow called in a loop rebinds inputs and resets locals on every invocation',async test=>{
  const {e,add,link,chain,declare,start,set,calls}=setup(test);
  const f=e.newFlow(rect,t),arg=makePort('number','arg'),out=makePort('number','out');
  e.changeProject(changeInterface(e.project,f.id,'increment',[arg],[out]).project);
  const v=declare('number','n','10'),read=e.addReader(v.id,p),write=e.addSetter(v.id,p);
  const sum=add('sum');
  link(read,sum,'a');link(start(),sum,'b','number',arg.id);link(sum,write,'a');
  link(read,returnOf(e.board),out.id);chain(start(),write,returnOf(e.board));
  e.switchTab();
  const loop=add('forLoop'),call=e.addCall(f.id,p),job=add('generate','image',{prompt:'frame'});
  set(loop,'first',1);set(loop,'last',3);
  chain(start(),loop);arm(link,loop,'body',call);chain(call,job);
  link(loop,call,arg.id);link(call,job,'option:n','number',out.id);
  await e.run(e.targets());
  assert.equal(e.state.error,null);
  assert.deepEqual(calls.map(c=>c.options.n),[11,12,13]);
});

test('named control pins persist in files, clipboard and subworkflows, reject cycles and invalid output names',async test=>{
  const {e,add,link,chain,start,fold,calls}=setup(test);
  const s=add('sequence'),a=add('generate','image',{prompt:'a'}),b=add('generate','image',{prompt:'b'});
  const c=add('generate','image',{prompt:'next'});
  arm(link,s,0,a);arm(link,s,1,b);chain(s,c);chain(a,s);
  assert.equal(e.state.toast.code,'cycle');
  chain(start(),s);
  assert.throws(()=>readBoard({...e.board,exec:[controlLink(uid(),ENTRY,s.id),controlLink(uid(),s.id,a.id,'exec:2')]}),{code:'badGraph'});
  e.select([s.id,a.id,b.id]);e.copy();assert.ok(e.paste());
  assert.deepEqual(e.board.exec.slice(-2).map(x=>x.out),['exec:0','exec:1']);
  const [flow]=fold(s,a,b);
  assert.deepEqual(flow.exec.filter(x=>x.out).map(x=>x.out),['exec:0','exec:1']);
  await e.run(e.targets());
  assert.equal(e.state.error,null);
  assert.deepEqual(calls.map(c=>c.prompt),['a','b','next']);
  readBoard(e.project);
});

test('serial arrows start independent jobs without waiting and only the required producer blocks the next step',async test=>{
  const {e,add,link,chain,start}=setup(test);
  const a=add('generate','image',{prompt:'A'}),b=add('generate','image',{prompt:'B'}),c=add('generate','image',{prompt:'C'});
  chain(start(),a,b,c);link(a,c,'image');
  const calls=[],release={};
  e.api.start=async(job,request)=>{
    calls.push(request);
    if(request.prompt!=='C') await new Promise(resolve=>{release[request.prompt]=resolve;});
    return image(request.prompt+'.png');
  };
  const run=e.run(e.targets());
  await tick();
  assert.deepEqual(calls.map(c=>c.prompt),['A','B']);
  assert.deepEqual([...e.state.progress.waiting],[c.id]);
  release.A();await tick();
  assert.deepEqual(calls.map(c=>c.prompt),['A','B','C']);
  assert.equal(calls[2].references[0].asset,'A.png');
  assert.ok(e.state.progress.active.has(b.id));
  assert.equal(e.state.progress.waiting.size,0);
  assert.equal(e.state.progress.complete,2);
  release.B();await run;
  assert.equal(e.state.error,null);
});

test('loop requests may finish in reverse order, the final iteration remains selected and is consumed without waiting for earlier ones',async test=>{
  const {e,add,link,chain,start}=setup(test);
  const loop=add('forLoop'),frame=add('generate','image'),after=add('generate','image',{prompt:'use last'});
  chain(start(),loop,after);arm(link,loop,'body',frame);link(loop,frame,'text','text');link(frame,after,'image');
  const calls=[],release={};
  e.api.start=async(job,request)=>{
    calls.push(request);
    if(request.prompt!=='use last') await new Promise(resolve=>{release[request.prompt]=resolve;});
    return image(request.prompt+'.png');
  };
  const run=e.run(e.targets());await tick();
  assert.deepEqual(calls.map(c=>c.prompt),['0','1','2']);
  assert.equal(e.ticket.get().jobs.length,3);
  release['2']();await tick();
  assert.equal(calls[3].references[0].asset,'2.png');
  assert.ok(e.state.progress.active.has(frame.id));
  release['1']();await tick();release['0']();await run;
  assert.deepEqual(e.getNode(frame.id).results.map(r=>r.asset),['2.png','1.png','0.png']);
  assert.equal(e.getNode(after.id).dirty,false);
  assert.equal(e.state.error,null);
});

test('a variable read through a text processor waits for its writer while an independent action runs ahead',async test=>{
  const {e,add,declare,link,chain,start,set}=setup(test);
  const v=declare('text','Script','old'),writer=add('writeText','text'),independent=add('generate','image',{prompt:'B'});
  set(writer,'text','draft');
  const transform=add('format','text',{prompt:'[{1}]'}),assign=e.addSetter(v.id,p),read=e.addReader(v.id,p);
  const after=add('generate','image');
  link(writer,transform,'part:0');link(transform,assign,'a');link(read,after,'text');
  chain(start(),writer,independent,assign,after);
  const calls=[];let ready;
  e.api.start=async(job,data)=>{
    calls.push(data.prompt);
    if(data.kind==='text') {
      await new Promise(resolve=>{ready=resolve;});
      return {state:'done',result:{text:'new',time:1,model:'chat'}};
    }
    return image('output.png');
  };
  const run=e.run(e.targets());await tick();
  assert.deepEqual(calls,['draft','B']);assert.equal(e.variableValue(v.id),'old');
  ready();await run;
  assert.deepEqual(calls,['draft','B','[new]']);
  assert.equal(e.variableValue(v.id),'[new]');
});

test('an AI condition can choose a literal on the fly while an unrelated image is still generating',async test=>{
  const {e,add,set,link,chain,start}=setup(test);
  const judge=add('writeText','text'),independent=add('generate','image',{prompt:'independent'});
  const choose=add('ifText','text'),consumer=add('generate','image');
  set(judge,'text','judge');set(choose,'a','morning');set(choose,'b','dusk');
  link(judge,choose,'condition','boolean');link(choose,consumer,'text');
  chain(start(),judge,independent,consumer);
  for(const [value,want] of [['true','morning'],['false','dusk']]) {
    const calls=[],release={};
    e.api.start=async(job,data)=>{
      calls.push(data.prompt);
      if(data.prompt!==want) await new Promise(resolve=>{release[data.prompt]=resolve;});
      if(data.kind==='text') return {state:'done',result:{text:value,model:'chat',time:1}};
      return image(data.prompt+'.png');
    };
    assert.deepEqual(e.check(e.targets()),[judge.id,independent.id,consumer.id]);
    const run=e.run(e.targets());
    await tick();
    try {
      assert.deepEqual(calls,['judge','independent']);
      assert.ok(e.state.progress.waiting.has(consumer.id));
      release.judge();await tick();
      assert.deepEqual(calls,['judge','independent',want]);
      assert.ok(e.state.progress.active.has(independent.id));
    } finally {release.judge?.();release.independent?.();await run;}
    assert.equal(e.state.error,null);
  }
});

test('a media assignment waits for the chosen image only after a pending decision resolves',async test=>{
  const {e,add,set,link,chain,start,declare}=setup(test);
  const judge=add('writeText','text'),yes=add('generate','image',{prompt:'yes'}),no=add('generate','image',{prompt:'no'});
  const variable=declare('image','Reference'),save=e.addSetter(variable.id,p),reader=e.addReader(variable.id,p);
  const use=add('generate','image',{prompt:'use'});
  e.patch(save.id,{conditional:true});set(judge,'text','judge');
  link(judge,save,'condition','boolean');link(yes,save,'a');link(no,save,'b');link(reader,use,'image');
  chain(start(),judge,yes,no,save,use);
  const calls=[],release={};
  e.api.start=async(job,data)=>{
    calls.push(data);
    if(data.prompt!=='use') await new Promise(resolve=>{release[data.prompt]=resolve;});
    if(data.kind==='text') return {state:'done',result:{text:'true',model:'chat',time:1}};
    return image(data.prompt+'.png');
  };
  assert.deepEqual(e.check(e.targets()),[judge.id,yes.id,no.id,save.id,use.id]);
  const run=e.run(e.targets());await tick();
  try {
    assert.deepEqual(calls.map(c=>c.prompt),['judge','yes','no']);
    release.judge();await tick();
    assert.equal(calls.length,3);
    release.yes();await tick();
    assert.equal(calls.at(-1).prompt,'use');
    assert.equal(calls.at(-1).references[0].asset,'yes.png');
    assert.ok(e.state.progress.active.has(no.id));
  } finally {for(const r of Object.values(release)) r();await run;}
  assert.equal(e.state.error,null);
});

test('a pending selector does not silently schedule either unplanned model input',async test=>{
  const {e,add,set,link,chain,start,calls}=setup(test);
  const judge=add('writeText','text'),alt=add('writeText','text'),choose=add('ifText','text'),target=add('generate','image');
  set(judge,'text','false');set(alt,'text','draft');set(choose,'a','literal');
  link(judge,choose,'condition','boolean');link(alt,choose,'b');link(choose,target,'text');
  chain(start(),judge,target);
  await e.run(e.targets());
  assert.equal(e.state.error.code,'pendingCondition');
  assert.equal(calls.length,0);
});

test('Completed continues while unconsumed model outputs on both parallel arms are still in flight',async test=>{
  const {e,add,chain,link,start}=setup(test);
  const seq=add('sequence'),a=add('generate','image',{prompt:'A'}),b=add('generate','image',{prompt:'B'});
  const after=add('generate','audio',{prompt:'C'});
  chain(start(),seq,after);arm(link,seq,0,a);arm(link,seq,1,b);
  const calls=[],release={};
  e.api.start=async(job,data)=>{
    calls.push(data.prompt);
    if(data.prompt!=='C') await new Promise(r=>{release[data.prompt]=r;});
    return image(data.prompt+(data.kind==='audio'?'.wav':'.png'));
  };
  const run=e.run(e.targets());await tick();
  try {
    assert.deepEqual(calls,['A','B','C']);
    assert.equal(e.state.progress.complete,1);
    assert.equal(e.state.progress.active.size,2);
    assert.equal(e.getNode(after.id).results[0].asset,'C.wav');
  } finally {for(const r of Object.values(release)) r();await run;}
  assert.equal(e.state.error,null);
});

test('independent loop requests fill the host capacity, resume as slots open and never exceed it',async test=>{
  const {e,add,chain,link,set,start}=setup(test);
  const loop=add('forLoop'),frame=add('generate','image');
  chain(start(),loop);arm(link,loop,'body',frame);link(loop,frame,'text','text');set(loop,'last',13);
  let active=0,peak=0,finish=false;
  const starts=[],pending=[];
  e.api.start=async(job,data)=>{
    peak=Math.max(peak,++active);
    starts.push(data.prompt);
    if(!finish) await new Promise(r=>pending.push(r));
    active--;
    return image(data.prompt+'.png');
  };
  const run=e.run(e.targets());await tick();
  try {
    assert.equal(active,12);
    assert.equal(e.ticket.get().jobs.length,12);
    pending.shift()();await tick();
    assert.equal(starts.length,13);
    assert.equal(active,12);
  } finally {finish=true;for(const done of pending) done();await run;}
  assert.equal(e.state.error,null);
  assert.equal(peak,12);
  assert.deepEqual(starts,Array.from({length:14},(_,i)=>String(i)));
  assert.equal(e.getNode(frame.id).results[0].asset,'13.png');
  assert.equal(e.getNode(frame.id).results.length,12);
  assert.equal(e.ticket.get(),undefined);
});

test('live progress drops the unchosen paid branch as soon as a generated decision is known',async test=>{
  const {e,add,chain,link,set,start}=setup(test);
  const judge=add('writeText','text'),gate=add('execBranch');set(judge,'text','pick');
  const yes=add('generate','image',{prompt:'yes'}),no=add('generate','image',{prompt:'no'});
  chain(start(),judge,gate);link(judge,gate,'condition','boolean');
  arm(link,gate,'true',yes);arm(link,gate,'false',no);
  const calls=[];let release;
  e.api.start=async(job,data)=>{
    calls.push(data.prompt);
    if(data.kind==='text') return {state:'done',result:{text:'false',model:'chat',time:1}};
    await new Promise(r=>{release=r;});
    return image('no.png');
  };
  const run=e.run(e.targets());await tick();
  try {
    assert.deepEqual(calls,['pick','no']);
    assert.equal(e.state.progress.total,2);
    assert.equal(e.state.progress.complete,1);
    assert.deepEqual([...e.state.progress.queued],[no.id]);
  } finally {release?.();await run;}
  assert.equal(e.state.error,null);
});

test('a global or local created at a subworkflow input gets a typed reader and a single undo step',test=>{
  const {e,add}=setup(test);
  e.newFlow(rect,t);
  const op=add('not','boolean');
  for(const global of [true,false]) {
    const pin={id:op.id,side:'in',kind:'boolean',port:'a'};
    const made=e.declare('boolean','enabled',pin,p,global);
    assert.equal(made.key.startsWith('@'),global);
    assert.equal(made.read.variableId,made.key);
    assert.equal(e.project.variables.length,global?1:0);
    assert.equal(e.board.variables.length,global?0:1);
    assert.equal(e.board.edges[0].from,made.read.id);
    readBoard(e.project);
    e.history();
    assert.equal(e.variables.length,0);
    assert.equal(e.board.edges.length,0);
  }
});

for(const side of ['return','enter']) test('a subworkflow '+side+' port forwards a pending result without blocking unrelated tasks',async test=>{
  const {e,add,link,chain,start,fold}=setup(test);
  const a=add('generate','image',{prompt:'A'}),b=add('generate','image',{prompt:'B'}),c=add('generate','image',{prompt:'C'});
  chain(start(),a,b,c);link(a,c,'image');
  fold(...(side==='return'?[a]:[b,c]));
  const calls=[];let release;
  e.api.start=async(job,data)=>{
    calls.push(data);
    if(data.prompt==='A') await new Promise(resolve=>{release=resolve;});
    return image(data.prompt+'.png');
  };
  const run=e.run(e.targets());
  await tick();
  try {
    assert.equal(e.state.error,null);
    assert.deepEqual(calls.map(c=>c.prompt),['A','B']);
  } finally {release?.();await run;}
  assert.equal(e.state.error,null);
  assert.equal(calls[2].references[0].asset,'A.png');
});

test('replaying a loop never feeds a previous run’s last image to its first iteration',async test=>{
  const {e,add,link,chain,declare,start,calls}=setup(test);
  const v=declare('image','Frame'),capture=e.addSetter(v.id,p);
  const loop=add('forLoop'),frame=add('generate','image');
  chain(start(),loop);arm(link,loop,'body',capture);
  link(loop,frame,'text','text');link(frame,capture,'a');
  for(let i=0;i<2;i++) {
    assert.deepEqual(e.check(e.targets()),Array(3).fill([frame.id,capture.id]).flat());
    await e.run(e.targets());
    assert.equal(e.state.error,null);
    assert.deepEqual(calls.slice(-3).map(c=>c.prompt),['0','1','2']);
    assert.equal(e.variableValue(v.id).asset,'generated-'+3*(i+1)+'.png');
  }
});

test('a fresh wired producer invalidates cached intermediate inputs in the preview and at dispatch',async test=>{
  const {e,add,link,chain,start,calls}=setup(test);
  const a=add('generate','image',{prompt:'A'}),b=add('generate','image',{prompt:'B'}),c=add('generate','image',{prompt:'C'});
  chain(start(),a,c);link(a,b,'image');link(b,c,'image');
  for(let i=0;i<2;i++) {
    assert.deepEqual(e.check(e.targets()),[a.id,b.id,c.id]);
    await e.run(e.targets());
    assert.equal(e.state.error,null);
    assert.deepEqual(calls.slice(-3).map(c=>c.prompt),['A','B','C']);
    assert.equal(calls.at(-2).references[0].asset,'generated-'+(i*3+1)+'.png');
    assert.equal(calls.at(-1).references[0].asset,'generated-'+(i*3+2)+'.png');
  }
});

test('folding Branch keeps unchosen terminal generators dormant',async test=>{
  const {e,add,link,chain,start,calls,fold}=setup(test);
  const gate=add('execBranch'),a=add('generate','image',{prompt:'A'}),b=add('generate','image',{prompt:'B'});
  chain(start(),gate);arm(link,gate,'true',a);arm(link,gate,'false',b);
  const [flow]=fold(gate,a,b);
  assert.equal(returnOf(flow).ports.length,0);
  await e.run(e.targets());
  assert.equal(e.state.error,null);
  assert.deepEqual(calls.map(c=>c.prompt),['A']);
});

test('reload keeps a newer completed iteration ahead of earlier pending results without resubmitting',async test=>{
  const {e,add,link,chain,start}=setup(test);
  const loop=add('forLoop'),frame=add('generate','image');
  chain(start(),loop);arm(link,loop,'body',frame);link(loop,frame,'text','text');
  const releases={};
  e.api.start=async(job,data)=>{
    if(data.prompt!=='2') await new Promise(r=>{releases[data.prompt]=r;});
    return image(data.prompt+'.png');
  };
  const run=e.run(e.targets());
  await tick();
  const ticket=structuredClone(e.ticket.get()),saved=e.saved;
  releases['0']();releases['1']();await run;
  assert.equal(ticket.jobs.length,2);
  const {e:resumed,calls}=setup(test);
  resumed.saved=saved;resumed.set({board:saved});resumed.revision=ticket.revision;
  resumed.ticket.set(ticket);
  resumed.api.poll=async job=>image(ticket.jobs.findIndex(j=>j.job===job)+'.png');
  assert.equal(resumed.resume(),true);
  await tick();
  assert.equal(calls.length,0);
  assert.equal(resumed.state.toast.code,'recovered');
  assert.deepEqual(resumed.getNode(frame.id).results.map(r=>r.asset),['2.png','1.png','0.png']);
});
