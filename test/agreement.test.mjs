import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';
import { fixture } from '../scripts/fixture.mjs';
import { createAgreement } from '../lib/agreement.js';
import { LANGUAGES, READING_SECONDS, TERMS_VERSION } from '../lib/terms.js';
import { clauses } from '../src/agreement-strings.js';
import { messages } from '../src/locale.js';

test('every language contains the same clauses, examples and choices',()=>{
  for(const lang of LANGUAGES) {
    const t=messages[lang];
    assert.equal(t.language,lang);
    assert.equal(t.tab,'InfCanvas');
    if (lang==='zh') assert.doesNotMatch(Object.values(t).join(''),/[\u4f60\u6211\u60a8]/);
    if (lang==='en') assert.doesNotMatch(Object.values(t).join(' '),/\b(you|your|me|my|we|our|I)\b/i);
    for (const key of ['termsTitle','termsRequired','termsCheck']) assert.ok(t[key].includes(t.tab));
    for (const key of [...clauses.flat(),'termsQuestions','termsTitle','termsCheck','termsAccept','termsDecline'])
      assert.ok(t[key]?.trim(),lang+' '+key);
    assert.match(t.termsLicense,/Apache License 2\.0/);
    assert.ok(t.termsDistribution.includes('NOTICE') && t.termsDistribution.includes('dsh-mo-infcanvas'));
    assert.ok(!Object.keys(t).some(k=>k.startsWith('terms') && t[k].includes('CM-Silence')));
    assert.equal(READING_SECONDS,20);
    assert.notEqual(t.termsAccept,t.termsDecline);
  }
});

test('only explicit, current, delayed owner confirmation unlocks the API and the four tools',async t=>{
  const f=await fixture();
  t.after(f.close);
  const root=path.join(f.home,'mo-infcanvas');
  const file=path.join(root,'agreement.json');
  let id='';
  const api=(route,method='GET',body,extra={})=>fetch(f.origin+'/api/mo-infcanvas/'+route+'?workflow='+id,{
    method,headers:{'x-mo-infcanvas':'1','content-type':'application/json',...extra},body:JSON.stringify(body)
  });
  const confirm=(value,extra)=>api('agreement','POST',value,extra);
  const context={signal:new AbortController().signal};
  assert.equal((await api('agreement','GET',undefined,{'x-peer':'guest'})).status,403);
  assert.equal((await api('agreement','GET',undefined,{'x-peer':'none'})).status,401);
  assert.equal((await api('agreement','GET',undefined,{origin:'https://bad.invalid'})).status,403);
  const initial=await (await api('agreement')).json();
  const other=await (await api('agreement')).json();
  assert.equal(initial.accepted,false);
  assert.equal(initial.version,TERMS_VERSION);
  assert.notEqual(initial.ticket,other.ticket);
  const body={accepted:true,ticket:initial.ticket,version:TERMS_VERSION,language:'zh'};
  const second={...body,ticket:other.ticket,language:'en'};
  const start=performance.now();
  assert.equal((await (await confirm(body)).json()).code,'termsPending');
  assert.equal((await confirm(body,{'x-mo-infcanvas':'0'})).status,403);
  assert.equal((await confirm(body,{'x-peer':'guest'})).status,403);
  assert.equal((await confirm({...body,accepted:false})).status,409);
  assert.equal((await confirm({...body,version:'older'})).status,409);
  assert.equal((await confirm({...body,language:'bad'})).status,409);
  assert.equal((await confirm({...body,ticket:'invalid'})).status,409);
  for (const [route,method] of [['catalog','GET'],['templates','GET'],['templates','POST'],
    ['templates','PUT'],['templates','DELETE'],['board','GET'],['board','PUT'],['upload','POST'],['file','GET'],
    ['file','HEAD'],['optimize','POST'],['job','POST'],['job','GET'],['job','DELETE'],['assistant','GET'],
    ['assistant','DELETE'],['chat','GET'],['chat','POST'],['chat','DELETE'],['projects','GET'],['projects','POST'],['resources','GET']]) {
    assert.equal((await api(route,method)).status,403,method+' '+route);
  }
  for (const name of ['inspect','nodes','models','build']) {
    const response=await f.backend.assistant.tools.get('mo_canvas_'+name).execute({},context);
    assert.equal(response.ok,false);
    assert.match(response.issue,/agreement/);
  }
  assert.deepEqual([f.messages.length,f.calls.length],[0,0]);
  await assert.rejects(readFile(file),{code:'ENOENT'});
  await delay(Math.max(0,READING_SECONDS*1000+60-(performance.now()-start)));
  assert.equal((await (await confirm({...body,accepted:'true'})).json()).code,'termsMismatch');
  const values=await Promise.all([confirm(body),confirm(second)]);
  assert.deepEqual(values.map(r=>r.status),[200,200]);
  const stored=JSON.parse(await readFile(file,'utf8'));
  assert.deepEqual(Object.keys(stored).sort(),['acceptedAt','language','version']);
  assert.equal(stored.version,TERMS_VERSION);
  assert.ok(Number.isFinite(Date.parse(stored.acceptedAt)));
  assert.ok(['zh','en'].includes(stored.language));
  assert.deepEqual(await readdir(root),['agreement.json']);
  const project=await f.project('only');
  id=project.id;context.dir=project.dir;
  assert.equal((await api('board')).status,200);
  assert.ok((await f.backend.assistant.tools.get('mo_canvas_inspect').execute({},context)).total===0);
  const after=await (await api('agreement')).json();
  assert.deepEqual(after,{version:TERMS_VERSION,accepted:true});
  assert.deepEqual(createAgreement(root).begin(),after);
});

test('unreadable, old, incomplete or malformed records never grant access on restart',async t=>{
  const f=await fixture();
  t.after(f.close);
  const root=path.join(f.home,'mo-infcanvas');
  await mkdir(root,{recursive:true});
  const file=path.join(root,'agreement.json');
  const valid={version:TERMS_VERSION,language:'zh',acceptedAt:new Date().toISOString()};
  for (const record of ['{','null','true',JSON.stringify({version:TERMS_VERSION}),JSON.stringify({...valid,version:'old'}),
    JSON.stringify({...valid,acceptedAt:null}),JSON.stringify({...valid,language:'other'})]) {
    await writeFile(file,record);
    assert.equal(createAgreement(root).allowed(),false);
  }
  await writeFile(file,JSON.stringify(valid));
  assert.equal(createAgreement(root).allowed(),true);
});
