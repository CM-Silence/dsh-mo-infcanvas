import assert from 'node:assert/strict';
import { createNode, emptyBoard, modelPatch, uid } from '../lib/graph.js';
import { controlLink } from '../lib/control.js';
import { assetInfo } from '../lib/storage.js';
import { imageModel, png } from './fixture.mjs';

// Hold two provider calls open independently. The third execution arrow
// must not dispatch until A has really produced its image, or wait for B.
async function checkAsyncChain({page,f,css,waitSave,shot}) {
  const project='control-async';
  const workflow=(await f.project(project)).id;
  const url=key=>f.origin+'/api/mo-infcanvas/'+key+'?workflow='+workflow;
  const headers={'x-mo-infcanvas':'1'};
  const catalog=await (await page.request.get(url('catalog'))).json();
  const board=emptyBoard();
  board.view={x:8,y:38,z:.9};
  board.entry.x=84;
  board.entry.y=90;
  const prompts=['清晨的港口，水面飘着薄雾','暮色里的山路，远处有一盏灯','保留港口的构图，改为水彩风格'];
  board.nodes=['A','B','C'].map((prompt,i)=>({
    ...createNode('image','generate',{x:295+362*i,y:i===1?250:90},catalog),
    ...modelPatch(catalog.models.find(m=>m.model===imageModel)),prompt:prompts[i],title:prompt+' · '+['港口草图','山路草图','港口水彩'][i]
  }));
  const [a,b,c]=board.nodes;
  board.exec=board.nodes.map((n,i)=>controlLink(uid(),(board.nodes[i-1] || board.entry).id,n.id));
  board.edges=[{id:uid(),from:a.id,to:c.id,kind:'image',port:'image'}];
  const saved=await page.request.put(url('board'),{headers,data:{board,revision:0}});
  assert.ok(saved.ok(),await saved.text());
  const files={};
  for(const name of ['A','B','C']) {
    const response=await page.request.post(url('upload')+'&kind=image',{headers,data:png});
    assert.ok(response.ok());
    files[name]=(await response.json()).asset;
  }
  await page.evaluate(s=>window.renderView('zh',s),project);
  const node=n=>css('article[data-id="'+n.id+'"]');
  await node(a).waitFor();
  const bridge=f.services.get('moAnythingMedia'),original=bridge.generate;
  const calls=[],release={},started={};
  const gates=Object.fromEntries(['A','B'].map(key=>[key,new Promise(r=>{release[key]=r;})]));
  const active=Object.fromEntries(['A','B','C'].map(key=>[key,new Promise(r=>{started[key]=r;})]));
  const waitFor=async key=>{
    let timer;
    try {
      await Promise.race([active[key],new Promise((_,reject)=>{
        timer=setTimeout(()=>reject(new Error('Timed out waiting for '+key+', active '+calls.map(c=>c.prompt))),5000);
      })]);
    } finally { clearTimeout(timer); }
  };
  bridge.generate=async(request,{cwd})=>{
    const key=board.nodes.find(n=>n.prompt===request.prompt).title[0];
    calls.push(request);
    started[key]();
    await gates[key];
    return assetInfo(cwd,'image',files[key]);
  };
  try {
    await css('.mi-entry .mi-btn').click();
    await css('.mi-dialog-run .mi-primary').waitFor();
    assert.equal(await css('.mi-dialog-run li').count(),3);
    assert.equal(calls.length,0);
    await css('.mi-dialog-run .mi-primary').click();
    await Promise.all([waitFor('A'),waitFor('B')]);
    assert.deepEqual(calls.map(c=>c.prompt).sort(),prompts.slice(0,2).sort());
    assert.equal(await css('article[data-role=generate].is-running').count(),2);
    assert.equal(await node(c).locator('.mi-generate.is-waiting').innerText(),'等待输入');
    assert.equal(await node(c).getByRole('button',{name:'等待输入'}).count(),1);
    assert.match(await css('.mi-stop').innerText(),/0\/3/);
    await page.mouse.move(20,20);await shot('control-async');
    release.A();
    await waitFor('C');
    assert.equal(calls[2].images.length,1);
    assert.ok(calls[2].images[0].endsWith(files.A));
    assert.equal(await node(b).locator('.mi-generate.is-running').count(),1);
    release.B();
    await css('.mi-stop').waitFor({state:'detached'});
    await waitSave();
    const {board:actual}=await (await page.request.get(url('board'))).json();
    assert.deepEqual(actual.nodes.map(n=>n.results[0]?.asset),[files.A,files.B,files.C]);
    assert.equal(await page.evaluate(s=>sessionStorage.getItem('mo-infcanvas:job:'+s),workflow),null);
    console.log('Async dispatch passed. A and B in flight together, C used A while B was still waiting.');
  } finally {
    release.A();release.B();
    bridge.generate=original;
  }
}


export async function checkControl({page,css,shot,waitSave,drag,point,btn,f}) {
  const viewport=page.viewportSize(),initial=f.calls.length;
  const stage=css('.mi-stage'),menu=css('.mi-menu-add'),draft=css('.mi-wire-draft');
  const library=css('.mi-dialog-examples'),form=css('.mi-dialog-saveTemplate');
  const card=role=>css('.mi-node[data-role='+role+']');
  const tile=id=>library.locator('[data-recipe="'+id+'"]');
  const toolbar=css('.mi-toolbar .mi-template-library');
  const key=async k=>{await stage.focus();await page.keyboard.press(k);};
  const open=async()=>{await toolbar.click();await tile('recipeLoop').waitFor();};
  const load=async project=>{
    await page.evaluate(id=>window.renderView('zh',id),project);
    await css('.mi-welcome').waitFor();
  };
  const run=async()=>{
    await css('.mi-entry .mi-btn').click();
    await css('.mi-toolbar .mi-stop').waitFor({state:'detached'});
    assert.equal(await css('.mi-problem').count(),0);
  };
  await page.setViewportSize({width:1480,height:900});
  await load('control-library');
  await open();
  assert.equal(await library.locator('[data-recipe]').count(),9);
  await page.mouse.move(20,20);await shot('template-library');
  await library.locator('input').fill('循环');
  assert.equal(await library.locator('[data-recipe]').count(),2);
  await tile('recipeLoop').click();
  const loop=card('forLoop');
  await loop.waitFor();
  await run();await waitSave();
  assert.deepEqual(await css('.mi-library [data-variable] small').allTextContents(),['15','15']);
  const pins=await loop.evaluate(el=>[...el.querySelectorAll('.mi-exec-out')].map(b=>{
    const text=el.querySelector('[data-arm="'+b.dataset.field+'"]').getBoundingClientRect();
    const pin=b.getBoundingClientRect();
    return Math.abs(text.y+text.height/2-pin.y-pin.height/2);
  }));
  assert.ok(pins.every(v=>v<2));
  await stage.focus();await page.mouse.move(30,40);await shot('control-loop');
  const last=loop.locator('[data-param=last]');
  await last.fill('6');await run();
  assert.deepEqual(await css('.mi-library [data-variable] small').allTextContents(),['21','21']);
  const frame=css('.mi-frame header');
  const saveGroup=async name=>{
    await frame.click({button:'right'});
    await css('.mi-menu-frame .mi-menu-row').filter({hasText:'选区存为模板'}).click();
    await form.locator('input').fill(name);
    await form.locator('button[type=submit]').click();
  };
  await saveGroup('镜头累计');
  await form.waitFor({state:'detached'});
  await last.fill('7');
  await saveGroup('镜头累计');
  await form.locator('[role=alertdialog]').waitFor();
  assert.match(await form.innerText(),/存在同名模板，是否覆盖/);
  await shot('template-duplicate');
  await btn('取消',form).click();
  assert.equal(await form.locator('input').inputValue(),'镜头累计');
  await btn('取消',form).click();
  await waitSave();
  const board=async()=>await (await page.request.get(f.origin+'/api/mo-infcanvas/board?workflow='+(await f.project('control-library')).id)).json();
  const saved=await board();
  await open();
  assert.equal(await library.locator('[data-recipe]').count(),10);
  await btn('编辑模板 · 镜头累计',library).click();
  await css('.mi-template-strip').waitFor();
  assert.equal(await last.inputValue(),'6');
  await btn('取消',css('.mi-template-strip')).click();
  await css('.mi-template-strip').waitFor({state:'detached'});
  assert.equal(await last.inputValue(),'7');
  await saveGroup('镜头累计');
  await btn('覆盖',form).click();
  await form.waitFor({state:'detached'});
  await open();
  await btn('编辑模板 · 循环累加 1 到 5',library).click();
  await css('.mi-template-strip').waitFor();
  await last.fill('8');
  await key('Control+s');
  await form.locator('input').fill('循环累加 1 到 8');
  await form.locator('button[type=submit]').click();
  await css('.mi-template-strip').waitFor({state:'detached'});
  assert.equal(await last.inputValue(),'7');
  assert.deepEqual(await board(),saved);
  await open();
  await btn('删除 · 音频剪辑与淡入淡出',library).click();
  await btn('取消',library).click();
  assert.equal(await tile('recipeAudio').count(),1);
  await btn('删除 · 音频剪辑与淡入淡出',library).click();
  await btn('删除',library).click();
  await tile('recipeLoop').waitFor();
  assert.equal(await tile('recipeAudio').count(),0);
  await page.keyboard.press('Escape');
  await page.reload();await css('.mi-stage').waitFor();
  await load('control-other');
  await open();
  assert.equal(await tile('recipeAudio').count(),0);
  assert.equal(await tile('recipeLoop').locator('strong').innerText(),'循环累加 1 到 8');
  await library.locator('button[data-recipe]').filter({hasText:'镜头累计'}).click();
  await loop.waitFor();
  assert.equal(await last.inputValue(),'7');
  await run();
  assert.deepEqual(await css('.mi-library [data-variable] small').allTextContents(),['28','28']);
  await open();await tile('recipeBranch').click();
  await card('execBranch').waitFor();
  assert.equal(await css('.mi-tabs [role=tab]').count(),2);
  await card('start').locator('[aria-label="从 Start 运行"]').click();
  assert.match(await card('document').locator('textarea').inputValue(),/清晨/);
  await card('execBranch').locator('[data-param=condition]').uncheck();
  await card('start').locator('[aria-label="从 Start 运行"]').click();
  assert.match(await card('document').locator('textarea').inputValue(),/傍晚/);
  await waitSave();await page.mouse.move(12,18);await shot('control-branch');
  await load('control-seq');await open();await tile('recipeParallel').click();
  const seq=card('sequence');
  await seq.waitFor();
  await seq.locator('.mi-add-arm').click();
  const third=seq.locator('[data-field="exec:2"]');
  await third.waitFor();assert.equal(await seq.locator('[data-exec=out]').count(),4);
  const box=await stage.boundingBox();
  await drag(await point(third),[box.x+box.width*.42,box.y+box.height*.80]);
  await menu.waitFor();assert.equal(await draft.count(),1);
  await menu.locator('input').fill('for');
  await menu.locator('[data-node-role=forLoop]').click();
  await loop.waitFor();assert.equal(await draft.count(),0);
  assert.ok(await seq.locator('.mi-remove-arm').isDisabled());
  assert.equal(await seq.locator('.mi-exec-out.is-connected').count(),4);
  await third.click({modifiers:['Alt']});await seq.locator('.mi-remove-arm').click();
  assert.equal(await seq.locator('[data-exec=out]').count(),3);
  await loop.locator('.mi-head').click();await key('Delete');
  await run();await waitSave();await page.mouse.move(30,20);await shot('control-sequence');
  assert.match((await css('.mi-library [data-variable] small').last().textContent()),/清晨[\s\S]*傍晚/);
  await page.setViewportSize({width:1840,height:1030});
  await load('control-table');await open();await tile('recipeTable').click();
  await card('forLoop').waitFor();await run();await waitSave();
  const result=await card('document').locator('textarea').inputValue();
  assert.match(result,/清晨，湖面[\s\S]*傍晚，湖面/);
  await page.mouse.move(22,20);await shot('control-table');
  await page.setViewportSize({width:1480,height:900});
  await load('control-shortcut');
  await btn('新建子工作流',css('.mi-tabs')).click();
  await css('.mi-dialog-flowSettings .mi-primary').click();
  const input=card('return').locator('[data-port=in]').first();
  const pin=await point(input),drop=[pin[0]-170,pin[1]+130];
  const shortcuts=menu.locator('.mi-create-variable');
  await drag(pin,drop);await shortcuts.first().waitFor();
  assert.deepEqual(await shortcuts.allTextContents(),['新建文本变量','新建文本局部变量']);
  const path=await draft.getAttribute('d');
  await menu.locator('input').hover();
  assert.equal(await draft.getAttribute('d'),path);
  await shot('local-wire');
  await page.keyboard.press('Escape');
  await menu.waitFor({state:'detached'});
  assert.equal(await draft.count(),0);
  for(const i of [1,0]) {
    await drag(pin,drop);await shortcuts.nth(i).click();
    await card('readVariable').waitFor();
    assert.equal(await draft.count(),0);
    assert.equal(await css('.mi-wire[data-kind=text]').count(),1);
    assert.equal(await css('.mi-library section').nth(i?2:0).locator('[data-variable]').count(),1);
    await key('Control+z');
    await card('readVariable').waitFor({state:'detached'});
  }
  await waitSave();
  await checkAsyncChain({page,f,css,waitSave,shot});
  await page.setViewportSize(viewport);
  await page.evaluate(()=>{localStorage.removeItem('mi-library');window.renderView('zh','test-1');});
  await css('.mi-welcome').waitFor();
  assert.equal(f.calls.length,initial);
  console.log('Control checks passed. Library CRUD, isolation, branch, loop, sequence, named pins, wire preview and two variable scopes.');
}
