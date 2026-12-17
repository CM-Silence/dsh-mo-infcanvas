import assert from 'node:assert/strict';
import {createNode,emptyBoard} from '../lib/graph.js';
import {specFor} from '../lib/tools.js';

export async function checkTypes({page,f,css,shot,point,drag,waitSave}) {
  const model={kind:'image',model:'Studio A',name:'Studio A',providerId:'studio',providerName:'Demo',
    inputs:{text:{max:1},image:{local:true,max:1}},canGenerate:true,negative:true,
    sizes:['768x1024','1024x1024'],quality:['low','high'],options:{
      steps:{type:'int',labelZh:'采样步数',min:1,max:60},detail:{type:'boolean',labelZh:'增强细节'},
      light:{type:'string',choices:['A','B','C'],labelZh:'光照方案'},
      shade:{type:'enum',choices:['A','B','C'],labelZh:'阴影方案'}
    }};
  const catalog={models:[model,{...model,model:'Studio B',name:'Studio B'}],presets:{},active:{}};
  const path='**/api/mo-infcanvas/catalog?workflow=*';
  await page.route(path,route=>route.fulfill({json:catalog}));
  const stage=css('.mi-stage');
  const card=role=>css('.mi-node[data-role="'+role+'"]');
  const input=(role,key)=>card(role).locator('[data-port=in][data-field="'+key+'"]');
  const param=(role,key)=>card(role).locator('[data-param="'+key+'"]');
  const out=role=>card(role).locator('[data-port=out]');
  const key=async k=>{await stage.focus();await page.keyboard.press(k)};
  const link=async (a,b)=>drag(await point(a),await point(b));
  async function scene(suffix,items) {
    const id='typed-'+suffix;
    const nodes=items.map(([role,x,y,values])=>{
      const kind=specFor({role})?.kind || (role==='generate'?'image':'text');
      const n=createNode(kind,role,{x,y},catalog);
      Object.assign(n.params||n,values);
      return n;
    });
    const resp=await page.request.put(f.origin+'/api/mo-infcanvas/board?workflow='+(await f.project(id)).id,{
      data:{board:{...emptyBoard(),nodes},revision:0},headers:{'x-mo-infcanvas':'1'}
    });
    assert.ok(resp.ok(),await resp.text());
    await page.evaluate(id=>window.renderView('zh',id),id);
    await css('.mi-node[data-id="'+nodes[0].id+'"]').waitFor();
  }
  await scene('model',[
    ['source',112,42,{prompt:'沿江而建的山城，清晨的薄雾和渡船'}],
    ['sum',185,297,{a:'16',b:'8'}],
    ['greater',185,468,{a:'3',b:'6'}],
    ['generate',885,32,{expanded:true}]
  ]);
  const image=card('generate');
  const field=k=>input('generate',k);
  const neg=image.locator('[data-input=negative] textarea');
  const pos=image.locator('[data-input=text] textarea');
  assert.ok(await neg.isEditable());
  const a=await pos.boundingBox(),b=await neg.boundingBox();
  assert.equal(a.height,b.height);
  assert.ok(b.y>a.y+a.height && b.y-a.y<125);
  assert.ok(Math.abs((await point(field('negative')))[1]-b.y)<b.height);
  await image.locator('.mi-negative .mi-prompt-open').click();
  await css('.mi-dialog-negative textarea').fill('文字、水印、过度锐化');
  await css('.mi-dialog-negative .mi-primary').click();
  assert.equal(await neg.inputValue(),'文字、水印、过度锐化');
  await link(out('source'),field('negative'));
  assert.ok(await neg.isDisabled());
  await key('Control+z');
  assert.equal(await neg.inputValue(),'文字、水印、过度锐化');
  for(const port of ['size','quality','option:light']) {
    assert.equal(await field(port).getAttribute('data-kind'),'enum');
    await link(out('source'),field(port));
    assert.equal(await css('.mi-wire,.mi-convert').count(),0);
  }
  await link(out('source'),field('text'));
  const detail=image.locator('[data-input="option:detail"] input[type=checkbox]');
  const steps=image.locator('[data-input="option:steps"] input');
  const light=image.locator('[data-input="option:light"] select');
  await steps.fill('17');
  assert.equal(await steps.getAttribute('type'),'number');
  assert.ok(await detail.evaluate(n=>n.indeterminate));
  await detail.check();
  await detail.uncheck();
  assert.deepEqual(await detail.evaluate(n=>[n.checked,n.indeterminate]),[false,false]);
  await image.locator('.mi-inherit').click();
  assert.ok(await detail.evaluate(n=>n.indeterminate));
  await detail.check();
  await light.selectOption('B');
  await link(out('sum'),field('option:steps'));
  assert.equal(await steps.inputValue(),'24');
  assert.ok(await steps.isDisabled());
  await link(field('option:detail'),out('greater'));
  assert.ok(!await detail.isChecked());
  assert.ok(await detail.isDisabled());
  await drag(await point(field('option:light')),[799,387]);
  await css('.mi-menu-add [data-category=conditions]').click();
  assert.equal(await css('.mi-add-sub [data-node-role]').count(),1);
  await css('.mi-add-sub [data-node-role=ifEnum]').click();
  assert.equal(await param('ifEnum','a').inputValue(),'B');
  assert.equal(await param('ifEnum','b').inputValue(),'B');
  assert.deepEqual(await param('ifEnum','a').locator('option').allTextContents(),['A','B','C']);
  await param('ifEnum','a').selectOption('C');
  await param('ifEnum','condition').check();
  assert.equal(await light.inputValue(),'C');
  assert.ok(Math.abs((await point(out('ifEnum')))[1]-(await point(card('ifEnum').locator('output')))[1])<2);
  assert.ok(await light.isDisabled());
  await link(out('ifEnum'),field('option:shade'));
  assert.equal(await css('.mi-wire').count(),4);
  assert.equal(await css('.mi-wire.is-broken').count(),0);
  const colors=new Set();
  for(const type of ['number','boolean','text','enum']) {
    const style=await css('.mi-wire[data-kind='+type+'] .mi-wire-main').evaluate(el=>getComputedStyle(el).stroke);
    colors.add(style);
    assert.deepEqual(await css('.mi-pin.is-connected[data-kind='+type+'] .mi-port span').evaluateAll(
      pins=>pins.map(el=>getComputedStyle(el).backgroundColor)),[style,style]);
  }
  assert.equal(colors.size,4);
  for(const port of ['option:light','option:steps','option:detail']) await field(port).click({modifiers:['Alt']});
  assert.equal(await steps.inputValue(),'17');
  assert.equal(await light.inputValue(),'B');
  assert.ok(await detail.isChecked() && await detail.isEnabled());
  const selector=card('ifEnum').locator('.mi-enum-target select');
  const target=await selector.locator('option').evaluateAll(items=>items.find(o=>
    o.textContent.includes('Studio A') && o.textContent.includes('阴影方案'))?.value);
  assert.ok(target);
  await selector.selectOption(target);
  assert.match(await card('ifEnum').locator('.mi-enum-target').getAttribute('title'),/Studio A.*阴影方案/);
  await link(out('ifEnum'),field('option:shade'));
  assert.equal(await selector.count(),0);
  const choose=async label=>{
    await image.locator('.mi-model').click();
    await css('[data-provider=studio]').click();
    await css('.mi-model-list .mi-menu-row').filter({hasText:label}).click();
  };
  await choose('Studio B');
  assert.equal(await css('.mi-wire.is-broken[data-kind=enum]').count(),1);
  assert.ok(await image.locator('.mi-generate').isDisabled());
  await choose('Studio A');
  assert.equal(await css('.mi-wire.is-broken').count(),0);
  await waitSave();
  await page.waitForSelector('.mi-toast',{state:'hidden',timeout:8000});

  await scene('inline',[
    ['source',196,65,{prompt:'沿江而建的山城，清晨的薄雾和渡船'}],
    ['sum',270,321,{a:'16',b:'8'}],
    ['generate',762,32,{expanded:true,negative:'文字、水印、过度锐化'}]
  ]);
  await link(out('source'),field('text'));
  await link(out('sum'),field('option:steps'));
  await detail.check();
  await light.selectOption('B');
  await image.locator('[data-input=size] select').selectOption('768x1024');
  await image.locator('[data-input=quality] select').selectOption('high');
  await image.locator('[data-input="option:shade"] select').selectOption('C');
  await page.mouse.click(654,725);
  await waitSave();
  await shot('typed-fields');

  const viewport=page.viewportSize();
  await page.setViewportSize({...viewport,height:viewport.height+40});

  await scene('logic',[
    ['and',130,86,{a:'true',b:'true'}],
    ['multiply',523,98,{b:'12'}],
    ['document',942,22],
    ['greaterEqual',102,425,{a:'7',b:'5'}],
    ['xor',537,425,{b:'false'}],
    ['ifText',942,390,{a:'清晨的薄雾',b:'傍晚的灯火'}]
  ]);
  const gate=card('and');
  const calc=card('multiply');
  assert.equal(await css('.mi-operation select,.mi-operation .mi-tool-footer,.mi-operation .mi-pin-label').count(),0);
  const add=gate.locator('.mi-add-operand'),remove=gate.locator('.mi-remove-operand');
  await add.click();
  assert.equal(await gate.locator('input[type=checkbox]').count(),3);
  assert.ok(await param('and','c').isChecked());
  await param('and','c').uncheck();
  assert.equal(await gate.locator('output').innerText(),'假');
  await remove.click();
  assert.equal(await gate.locator('output').innerText(),'真');
  await key('Control+z');
  assert.ok(!await param('and','c').isChecked());
  await param('and','c').check();
  await calc.locator('.mi-add-operand').click();
  await param('multiply','c').fill('2');
  for (const role of ['and','multiply','greaterEqual','xor']) {
    const box=await card(role).boundingBox();
    assert.ok(box.width<=224 && box.height===47+34*await card(role).locator('[data-param]').count(),JSON.stringify(box));
    const letters=await card(role).locator('[data-param]').evaluateAll(list=>list.map(el=>el.dataset.param));
    for(const letter of letters) {
      const p=await point(input(role,letter)), control=await point(param(role,letter));
      assert.ok(Math.abs(p[1]-control[1])<2 && p[0]<control[0],JSON.stringify([role,letter,p,control]));
    }
    const p=await point(out(role)), result=await point(card(role).locator('output'));
    assert.ok(Math.abs(result[1]-p[1])<2 && p[0]>result[0]);
    assert.ok(Math.abs(p[1]-((await point(input(role,'a')))[1]+(await point(input(role,letters.at(-1))))[1])/2)<2);
  }
  await link(input('multiply','a'),out('and'));
  const converter=css('.mi-convert');
  await converter.waitFor();
  assert.equal(await converter.locator('[data-port]').count(),2);
  assert.equal(await converter.locator('input,select,textarea,header,.mi-pin-label').count(),0);
  assert.equal(await converter.locator('.mi-conversion-mark').count(),1);
  assert.equal(await param('multiply','a').inputValue(),'1');
  await key('Control+z');
  assert.equal(await css('.mi-wire,.mi-convert').count(),0);
  await key('Control+y');
  await link(out('multiply'),input('document','text'));
  assert.equal(await converter.count(),2);
  assert.equal(await param('document','text').inputValue(),'24');
  await param('and','a').uncheck();
  assert.equal(await param('document','text').inputValue(),'0');
  await param('and','a').check();
  await link(out('greaterEqual'),input('xor','a'));
  await link(out('xor'),input('ifText','condition'));
  const result=card('ifText').locator('.mi-text-result textarea');
  assert.equal(await result.inputValue(),'清晨的薄雾');
  assert.equal(await card('ifText').locator('.mi-tool-hint,.mi-pin-label').count(),0);
  assert.ok(Math.abs((await point(out('ifText')))[1]-(await point(result))[1])<2);
  await param('xor','b').check();
  assert.equal(await result.inputValue(),'傍晚的灯火');
  await param('xor','b').uncheck();
  await link(out('greaterEqual'),add);
  assert.ok(await param('and','d').isDisabled());
  assert.equal(await gate.locator('[data-port=in]').count(),4);
  await key('Control+z');
  assert.equal(await gate.locator('[data-port=in]').count(),3);
  assert.equal(await param('and','d').count(),0);
  await link(out('greaterEqual'),input('and','c'));
  assert.ok(await remove.isDisabled() && await param('and','c').isDisabled());
  await input('and','c').click({modifiers:['Alt']});
  assert.ok(await remove.isEnabled() && await param('and','c').isChecked());
  await waitSave();
  await css('.mi-zoom .mi-wide').click();
  await page.mouse.click(698,395);
  await shot('typed-logic');
  await css('.mi-zoom .mi-wide').click();
  await key('Shift+a');
  const search=css('.mi-menu-add input');
  for(const term of ['booleanNumber','数字常量','布尔常量','枚举值']) {
    await search.fill(term);
    assert.equal(await css('.mi-menu-add [data-node-role]').count(),0);
  }
  for(const [term,role] of [['&&','and'],['||','or'],['<=','lessEqual'],['/','divide'],['NOT','not']]) {
    await search.fill(term);
    assert.deepEqual(await css('.mi-menu-add [data-node-role]').evaluateAll(items=>items.map(x=>x.dataset.nodeRole)),[role]);
  }
  await page.keyboard.press('Enter');
  await card('not').waitFor();
  assert.equal(await card('not').locator('[data-port=in]').count(),1);
  assert.equal(await card('not').locator('.mi-add-operand').count(),0);
  await waitSave();
  await page.setViewportSize(viewport);
  await page.unroute(path);
  await page.evaluate(()=>window.renderView('zh','test-1'));
  await css('.mi-welcome').waitFor();
  console.log('Typed UI passed. Inline defaults, enum scope, negative prompt, port geometry, multi-input logic and conversions.');
}
