import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID,createHash} from 'node:crypto';
import {mkdtemp,writeFile,readFile,stat,mkdir,readdir,rename,rm,symlink,unlink} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {createProjects,RETENTION} from '../lib/projects.js';
import {createResources} from '../lib/resources.js';
import {emptyBoard} from '../lib/graph.js';
import {loadBoard,saveBoard,upload} from '../lib/storage.js';
import {fixture,png} from '../scripts/fixture.mjs';

async function home(t) {
  const parent=await mkdtemp(path.join(os.tmpdir(),'infcanvas-test-projects-'));
  const root=path.join(parent,'registry');
  t.after(()=>rm(parent,{recursive:true,force:true,maxRetries:3}));
  return {parent,root};
}

test('only a new child of an explicit parent is created, and the index stays free of project contents',async t=>{
  const {parent,root}=await home(t);
  const manager=createProjects(root);
  assert.deepEqual((await manager.list()).items,[]);
  const create=(title,dir=parent)=>manager.change({action:'create',title,path:dir});
  for(const title of ['','..','a/b','a\\b','c:','COM2.txt','x.', '  ']) await assert.rejects(create(title),{code:'badProjectName'});
  await assert.rejects(create('file','relative'),{code:'badDirectory'});
  await assert.rejects(create('file',root),{code:'badDirectory'});
  const [a,b]=await Promise.all([create('图像一'),create('图像二')]);
  await assert.rejects(create(a.title),{code:'projectExists'});
  await assert.rejects(create('inside',a.dir),{code:'badDirectory'});
  const board=await manager.use(a.id,loadBoard);
  assert.deepEqual(board,{board:emptyBoard(),revision:0});
  await writeFile(path.join(a.dir,'board.json'),JSON.stringify({...board,revision:8}));
  assert.equal((await manager.use(b.id,loadBoard)).revision,0);
  assert.equal((await manager.change({action:'rename',id:a.id,title:'新标题'})).dir,a.dir);
  const entries=JSON.parse(await readFile(path.join(root,'projects.json'),'utf8'));
  assert.equal(entries.length,2);
  assert.deepEqual(Object.keys(entries[0]).sort(),['dir','id','identity']);
  const reopened=createProjects(root);
  assert.equal((await reopened.list()).items.find(e=>e.id===a.id).title,'新标题');
  assert.equal((await reopened.use(a.id,loadBoard)).revision,8);
  const next=path.join(parent,'移到这里');
  await rename(a.dir,next);
  await assert.rejects(reopened.use(a.id,loadBoard));
  assert.equal((await reopened.change({action:'open',path:next})).id,a.id);
  assert.equal((await reopened.use(a.id,loadBoard)).revision,8);
  await assert.rejects(reopened.use('../../not-a-project',loadBoard),{code:'projectMissing'});
});

test('recycle, restore, 30-day expiry across restart, early purge and busy projects',async t=>{
  const {parent,root}=await home(t);
  let clock=100001,active;
  const options={now:()=>clock,busy:dir=>active===dir};
  const library=createProjects(root,options);
  const a=await library.change({action:'create',title:'A',path:parent});
  const b=await library.change({action:'create',title:'B',path:parent});
  const trash=()=>library.change({action:'trash',id:a.id});
  const purge=trashedAt=>library.change({action:'purge',id:a.id,trashedAt});
  await assert.rejects(purge(clock),{code:'conflict'});
  active=a.dir;
  await assert.rejects(trash(),{code:'projectBusy'});
  active=null;
  await library.use(a.id,async()=>assert.rejects(trash(),{code:'projectBusy'}));
  const first=await trash();
  assert.equal(first.expires,clock+30*86400000);
  await assert.rejects(library.use(a.id,loadBoard),{code:'projectTrashed'});
  clock+=RETENTION-1;
  await library.sweep();
  assert.ok((await stat(a.dir)).isDirectory());
  await library.change({action:'restore',id:a.id});
  clock+=2;
  await library.sweep();
  assert.deepEqual((await library.use(a.id,loadBoard)).board,emptyBoard());
  const second=await trash();
  await assert.rejects(purge(first.trashedAt),{code:'conflict'});
  await purge(second.trashedAt);
  await assert.rejects(stat(a.dir),{code:'ENOENT'});
  assert.ok((await stat(parent)).isDirectory());
  const sibling=path.join(parent,'keep.txt');
  await writeFile(sibling,'keep');
  await library.change({action:'trash',id:b.id});
  clock+=RETENTION;
  const next=createProjects(root,options);
  await next.sweep();
  await assert.rejects(stat(b.dir),{code:'ENOENT'});
  assert.equal(await readFile(sibling,'utf8'),'keep');
  assert.deepEqual((await next.list()).items,[]);
});

test('a replacement folder, edited marker or nested directory is never purged automatically',async t=>{
  const {parent,root}=await home(t);
  let clock=1000;
  const lib=createProjects(root,{now:()=>clock});
  for(const mode of ['swap','marker','nested']) {
    const entry=await lib.change({action:'create',title:mode,path:parent});
    await lib.change({action:'trash',id:entry.id});
    const marker=path.join(entry.dir,'infcanvas.project.json');
    if(mode==='swap') {
      const copy=await readFile(marker);
      await rename(entry.dir,entry.dir+'-backup');
      await mkdir(entry.dir);
      await writeFile(marker,copy);
    } else if(mode==='marker') await writeFile(marker,'{}');
    else await mkdir(path.join(entry.dir,'not-a-generated-folder'));
    await writeFile(path.join(entry.dir,'important.txt'),'keep');
    await assert.rejects(lib.change({action:'purge',id:entry.id,trashedAt:clock}));
    clock+=RETENTION;
    await lib.sweep();
    assert.equal(await readFile(path.join(entry.dir,'important.txt'),'utf8'),'keep');
  }
  assert.equal((await lib.list()).items.length,3);
});

test('expiry only removes managed files and never follows a substituted media folder',async t=>{
  const {parent,root}=await home(t);
  let now=5000;
  const lib=createProjects(root,{now:()=>now});
  const p=await lib.change({action:'create',title:'Outputs',path:parent});
  const ledger=createResources();
  const r={node:'a',title:'draft',scope:'',kind:'text',result:{text:'content',model:'test',time:34}};
  await ledger.record(p.dir,r);
  const image=path.join(p.dir,'generated-images');
  await mkdir(image);
  const file=path.join(image,'mo-123-aabbccdd.png');
  await writeFile(file,png);
  const unrelated=path.join(p.dir,'important.txt');
  const unknown=path.join(image,'picture.jpg');
  await writeFile(unrelated,'keep');
  await writeFile(unknown,'another');
  const trashed=await lib.change({action:'trash',id:p.id});
  now=trashed.expires;
  await lib.sweep();
  assert.equal(await readFile(unrelated,'utf8'),'keep');
  await unlink(unrelated);
  await assert.rejects(lib.change({action:'purge',id:p.id,trashedAt:trashed.trashedAt}),{code:'projectUnsafe'});
  assert.equal(await readFile(unknown,'utf8'),'another');
  assert.deepEqual(await readFile(file),png);
  await unlink(unknown);
  const elsewhere=path.join(parent,'outside');
  await mkdir(elsewhere);
  const external=path.join(elsewhere,'ref-'+randomUUID()+'.png');
  await writeFile(external,png);
  const linked=path.join(p.dir,'references');
  await symlink(elsewhere,linked,process.platform==='win32'?'junction':'dir');
  await lib.sweep();
  assert.deepEqual(await readFile(external),png);
  await lib.change({action:'restore',id:p.id});
  await assert.rejects(lib.use(p.id,loadBoard),{code:'projectUnsafe'});
  await unlink(linked);
  const again=await lib.change({action:'trash',id:p.id});
  now=again.expires;
  await lib.sweep();
  assert.equal((await lib.list()).items.length,0);
  await assert.rejects(stat(p.dir),{code:'ENOENT'});
  assert.deepEqual(await readFile(external),png);
});

test('legacy import copies recognized project assets, without altering the original folder',async t=>{
  const {parent,root}=await home(t);
  const lib=createProjects(root);
  const id=createHash('sha256').update('old session').digest('hex');
  const source=path.join(root,id);
  const media='mo-123-12345678.png',ref='ref-'+randomUUID()+'.png';
  await mkdir(path.join(source,'references'),{recursive:true});
  await mkdir(path.join(source,'generated-images'));
  for(const [folder,file] of [['references',ref],['generated-images',media],['references','not-a-reference.txt']])
    await writeFile(path.join(source,folder,file),png);
  const original=JSON.stringify({board:emptyBoard(),revision:7});
  await writeFile(path.join(source,'board.json'),original);
  const {legacy}=await lib.list();
  assert.deepEqual(legacy.map(e=>e.id),[id]);
  const project=await lib.change({action:'create',title:'Import',path:parent,legacy:id});
  assert.deepEqual(await readdir(path.join(project.dir,'references')),[ref]);
  assert.deepEqual(await readFile(path.join(project.dir,'generated-images',media)),png);
  const resources=createResources();
  assert.equal((await resources.list(project.dir))[0].result.asset,media);
  const {trashedAt}=await lib.change({action:'trash',id:project.id});
  await lib.change({action:'purge',id:project.id,trashedAt});
  assert.equal(await readFile(path.join(source,'board.json'),'utf8'),original);
  assert.deepEqual(await readFile(path.join(source,'generated-images',media)),png);
});

test('permanent version index survives resets, text truncation, repeated reads and a restart',async t=>{
  const {parent,root}=await home(t);
  const p=await createProjects(root).change({action:'create',title:'Versions',path:parent});
  const store=createResources(),scope='',node='A';
  const records=Array.from({length:28},(_,i)=>({scope,node,title:'writer',kind:'text',
    result:{rid:randomUUID(),issued:Date.now()*1000+i,time:Date.now(),text:'hello'.repeat(160),model:'test'}}));
  await Promise.all(records.map(row=>store.record(p.dir,row)));
  await store.record(p.dir,records[3]);
  await store.capture(p.dir,{nodes:[{id:'call',cache:[{key:'image/A',kind:'text',results:[records[3].result]}]}]});
  const next=createResources();
  const list=await next.list(p.dir);
  assert.equal(list.length,29);
  assert.equal(list.at(-1).node,'call/image/A');
  assert.equal(list[0].result.text.length,160);
  assert.equal((await next.text(p.dir,list[0].result.detail)).text,records[0].result.text);
  await assert.rejects(next.text(p.dir,'../board.json'),{code:'badReference'});
});

test('project chat has isolated history, model context, reset and stale request protections',async t=>{
  const f=await fixture({acknowledged:true});t.after(f.close);
  const [a,b]=await Promise.all([f.project('A'),f.project('B')]);
  const send=async(project,endpoint,method='GET',body,peer='owner')=>{
    const response=await fetch(f.origin+'/api/mo-infcanvas/'+endpoint+'?workflow='+project.id,
      {method,headers:{'Content-Type':'application/json','x-peer':peer,'x-mo-infcanvas':'1'},body:JSON.stringify(body)});
    return {...await response.json(),status:response.status};
  };
  const turn=(thread,question)=>({thread:thread.id,count:thread.turns.length,turn:randomUUID(),scope:'',selected:[],revision:0,question});
  assert.equal((await send(a,'projects','GET',undefined,'guest')).status,403);
  assert.equal((await send(a,'chat','GET',undefined,'guest')).status,403);
  assert.equal((await send({id:'not-a-project'},'board')).status,404);
  const thread=await send(a,'chat');
  const first=turn(thread,'only alpha');
  const saved=await send(a,'chat','POST',first);
  assert.equal(saved.turns.length,1);
  assert.equal((await send(a,'chat','POST',first)).turns.length,1);
  assert.equal((await send(a,'chat','POST',turn(thread,'stale'))).status,409);
  assert.equal(f.messages.length,1);
  assert.deepEqual(f.messages[0].tools.map(t=>t.name).sort(),['mo_canvas_build','mo_canvas_inspect','mo_canvas_models','mo_canvas_nodes']);
  assert.equal(f.messages[0].messages.length,1);
  const other=await send(b,'chat');
  assert.notEqual(other.id,saved.id);
  await send(b,'chat','POST',turn(other,'only beta'));
  assert.doesNotMatch(JSON.stringify(f.messages.at(-1).messages),/alpha/);
  assert.notEqual(f.messages[0].sessionId,f.messages.at(-1).sessionId);
  await send(a,'chat','POST',turn(saved,'please continue'));
  assert.deepEqual(f.messages.at(-1).messages.map(m=>m.role),['user','assistant','user']);
  assert.doesNotMatch(JSON.stringify(f.messages.at(-1).messages),/beta|hidden/);
  const cleared=await send(a,'chat','DELETE',{thread:saved.id});
  assert.equal(cleared.turns.length,0);
  assert.notEqual(cleared.id,saved.id);
  assert.equal((await send(b,'chat')).turns.length,1);
  assert.equal((await send(a,'chat','POST',turn(saved,'obsolete'))).status,409);
  assert.equal((await send(a,'chat','POST',{...turn(cleared,'new'),revision:1})).status,409);
  assert.equal(f.calls.length,0);
});

test('missing or replaced project paths never create orphan folders or delete a reconnected drive',async t=>{
  const {parent,root}=await home(t);
  const manager=createProjects(root);
  const make=extras=>manager.change({action:'create',title:'movable',path:parent,...extras});
  await assert.rejects(make({legacy:'0'.repeat(64)}),{code:'loadFailed'});
  await assert.rejects(stat(path.join(parent,'movable')),{code:'ENOENT'});
  const item=await make();
  const moved=path.join(parent,'moved');
  const forget=()=>manager.change({action:'forget',path:item.dir,id:item.id});
  await assert.rejects(forget(),{code:'conflict'});
  await rename(item.dir,moved);
  await assert.rejects(make(),{code:'projectExists'});
  await assert.rejects(stat(item.dir),{code:'ENOENT'});
  await rename(moved,item.dir);
  await assert.rejects(forget(),{code:'conflict'});
  const {trashedAt}=await manager.change({action:'trash',id:item.id});
  await rename(item.dir,moved);
  await assert.rejects(forget(),{code:'conflict'});
  await manager.change({action:'forget',path:item.dir,id:item.id,trashedAt});
  assert.equal((await manager.list()).items.length,0);
  assert.ok((await stat(path.join(moved,'board.json'))).isFile());
  assert.equal((await manager.change({action:'open',path:moved})).id,item.id);
});

test('torn resource index rows are isolated and archive errors never block board writes',async t=>{
  const {parent,root}=await home(t);
  const {dir}=await createProjects(root).change({action:'create',title:'repair',path:parent});
  const record=i=>({scope:'',node:'node',kind:'text',title:'writer',result:{time:i,text:'item '+i,model:'fake'}});
  await createResources().record(dir,record(1));
  const manifest=path.join(dir,'resources.jsonl');
  const initial=await readFile(manifest,'utf8');
  const bad={...JSON.parse(initial),title:{malformed:true}};
  await writeFile(manifest,initial+JSON.stringify(bad)+'\n{"broken":');
  const store=createResources();
  assert.equal((await store.library(dir)).incomplete,true);
  await store.record(dir,record(2));
  const library=await createResources().library(dir);
  assert.equal(library.incomplete,true);
  assert.deepEqual(library.items.map(row=>row.result.text),['item 1','item 2']);
  assert.ok((await readFile(manifest,'utf8')).includes('{"broken":'));
  const result=await saveBoard(dir,{board:emptyBoard(),revision:0},async()=>{throw new Error('read only');});
  assert.equal(result.historyFailed,true);
  assert.equal((await loadBoard(dir)).revision,1);
});

test('streamed uploads support fragmented signatures and clean up rejected or interrupted transfers',async t=>{
  const {parent,root}=await home(t);
  const {dir}=await createProjects(root).change({action:'create',path:parent,title:'upload'});
  const refs=path.join(dir,'references');
  const send=(chunks,headers={})=>upload(dir,'image',{headers,async *[Symbol.asyncIterator]() {
    for(const chunk of chunks) {
      if(chunk instanceof Error) throw chunk;
      yield chunk;
    }
  }});
  await assert.rejects(send([],{'content-length':16000000}),{code:'tooLarge'});
  await assert.rejects(send([Buffer.alloc(14)]),{code:'badReference'});
  await assert.rejects(send([png,new Error('disconnected')]),/disconnected/);
  await assert.rejects(send([png,Buffer.alloc(15*1024*1024)]),{code:'tooLarge'});
  assert.deepEqual(await readdir(refs),[]);
  const {asset}=await send([png.subarray(0,1),png.subarray(1,5),png.subarray(5,12),png.subarray(12)]);
  assert.deepEqual(await readFile(path.join(refs,asset)),png);
  assert.deepEqual(await readdir(refs),[asset]);
});
