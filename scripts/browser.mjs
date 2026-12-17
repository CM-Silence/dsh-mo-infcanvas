import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';
import { fixture, imageModel, blockedModel, assetModel, png } from './fixture.mjs';
import { checkControl } from './control-smoke.mjs';
import { checkFlows } from './flows-smoke.mjs';
import { checkTypes } from './typed-smoke.mjs';
import { checkAgreement } from './agreement-smoke.mjs';
import { checkProjects } from './projects-smoke.mjs';
import { checkCapabilities } from './capabilities-smoke.mjs';
import { checkMenu } from './menu-smoke.mjs';
import { checkTools } from './tools-smoke.mjs';
import { drawSamples, makeSamples } from './samples.mjs';

const out = process.env.MI_SHOTS || '.tmp-checks';
await mkdir(out, { recursive: true });
const client = await readFile('lib/client.js');
const testHost = await build({
  stdin: { contents: `
    import React from 'react';
    import * as dom from 'react-dom';
    import {createRoot} from 'react-dom/client';
    const root = createRoot(document.getElementById('view'));
    let slot, component, dictionaries, language = 'zh', session = 'host-1', mount = 0;
    const t = key => {
      if (!dictionaries[language][key]) throw new Error('Unknown translation ' + key);
      return dictionaries[language][key];
    };
    const ctx = {
      get: name => name==='uiWorkspace' ? {
        pickDirectory: () => window.testDirectory(),
        listDirectory: () => window.testListing()
      } : null,
      effect: fn => fn(),
      locale: { bind: () => t, register(_, value) { dictionaries = value; } },
      slots: { inject: (key, fn) => key === 'conversation.view' && fn(), register(options, render) { slot = options; component = render; } }
    };
    window.renderView = async (lang = language, title) => {
      if (title) {
        const workflow = await window.testProject(title);
        localStorage.setItem('mo-infcanvas.active',workflow);
        mount++;
      }
      language = lang;
      document.querySelector('#tab').textContent = slot.label();
      dom.flushSync(()=>root.render(React.createElement(component,{key:mount,t,...slot.inject(session)})));
    };
    window.renderSession = id => {
      session = id;
      mount++;
      return window.renderView();
    };
    window.__ModuleLoader__ = { load({id, factory}) {
      if (id !== 'dsh-mo-infcanvas') throw new Error(id);
      const plugin = factory(name => name === 'react' ? React : name === 'react-dom' ? dom : null);
      plugin.apply(ctx);
      if (slot.name !== 'conversation.view' || slot.order !== 1 || slot.locale !== 'mo-infcanvas') throw new Error('bad slot');
      window.renderView();
    } };
  `, resolveDir: process.cwd() },
  bundle: true, write: false, define: { 'process.env.NODE_ENV': '"production"' }
});
const html = `<!doctype html><html data-theme="dark"><head><meta charset="utf-8">
<style>
body{margin:0;background:#161719;color:#adb3bc;font:15px system-ui;display:flex;flex-direction:column;height:100vh}
nav{padding:0 24px;height:46px;flex:none;display:flex;gap:35px;align-items:center;border-bottom:1px solid #33363b}
#tab{line-height:45px;border-bottom:2px solid #669cff;color:#7baaff}#view{flex:1;display:flex;min-height:0}
</style></head>
<body><nav><span>对话</span><span id="tab"></span><span>上下文</span></nav>
<main data-slot="conversation.view" id="view"></main>
<script src="/host.js"></script><script src="/client.js"></script></body></html>`;

const samples = makeSamples();
const projectOnly=process.argv.includes('--projects') || !!process.env.MI_PROJECTS_ONLY;
const capabilityOnly=process.argv.includes('--capabilities');
const controlOnly=!!process.env.MI_CONTROL_ONLY;
const flowOnly=!!process.env.MI_FLOW_ONLY || controlOnly;
const f = await fixture({ samples, acknowledged:flowOnly || projectOnly || capabilityOnly, serve(req,res) {
  const assets = { '/': html, '/host.js': testHost.outputFiles[0].contents, '/client.js': client };
  if (!Object.hasOwn(assets, req.url)) return false;
  res.writeHead(200, { 'Content-Type': req.url === '/' ? 'text/html' : 'text/javascript' }).end(assets[req.url]);
  return true;
} });
let browser, page;
const errors = [];
try {
  browser = await chromium.launch({ ignoreDefaultArgs:['--hide-scrollbars'],channel: process.env.CHROME_CHANNEL || 'chrome', headless: true });
  page = await browser.newPage({ viewport: { width: 1360, height: 814 }, locale: 'zh-CN', acceptDownloads: true });
  page.on('pageerror', error => { errors.push(error.message); console.error(error.message); });
  page.setDefaultTimeout(5000);
  const shot = name => page.screenshot({ path: out + '/' + name + '.png', animations: 'disabled' });
  const css = s => page.locator(s);
  const btn = (name, scope = page) => scope.getByRole('button', { name, exact: true });
  const node = (kind, role = 'generate') => css('.mi-node[data-kind=' + kind + '][data-role=' + role + ']');
  const img = node('image'), clip = node('video'), text = node('text','source');
  const point = async el => {
    const r = await el.boundingBox();
    assert.ok(r, 'Cannot locate ' + el);
    return [r.x + r.width / 2, r.y + r.height / 2];
  };
  async function drag(start,end,button = 'left') {
    await page.mouse.move(...start); await page.mouse.down({ button });
    await page.mouse.move(...end,{ steps: 12 }); await page.mouse.up({ button });
  }
  const waitSave = () => css('.mi-save.saved').waitFor({state:'attached'});
  const disconnectText = async () => {
    const hit = css('.mi-wire[data-kind=text] .mi-wire-point');
    await page.mouse.click(...await point(hit),{ button:'right' });
    await css('.mi-menu-row.is-danger').click();
    assert.ok(await img.locator('[data-input=text] textarea').isEditable());
  };
  const promptPort = img.locator('[data-port=in][data-field=text]');
  const textOut = text.locator('[data-port=out]');
  const wireColors = new Set();
  async function checkSolid(kind) {
    const colors = await css('.mi-pin.is-connected[data-kind=' + kind + '] .mi-port span').evaluateAll(pins =>
      pins.map(pin => [getComputedStyle(pin).backgroundColor,getComputedStyle(pin).borderTopColor]));
    const stroke = await css('.mi-wire[data-kind=' + kind + '] .mi-wire-main').first().evaluate(el => getComputedStyle(el).stroke);
    assert.deepEqual(colors,[[stroke,stroke],[stroke,stroke]],kind);
    wireColors.add(stroke);
  }
  async function verifyPins() {
    const promptBox = await img.locator('[data-input=text] textarea').boundingBox();
    const [x,y] = await point(promptPort);
    assert.ok(promptBox.x > x && promptBox.x - x < 21 && y > promptBox.y && y < promptBox.y + promptBox.height);
    for (const pin of [textOut,promptPort]) {
      const [fill,outline] = await pin.locator('span').evaluate(el => {
        const {backgroundColor,borderTopColor} = getComputedStyle(el);
        return [backgroundColor,borderTopColor];
      });
      assert.equal(fill,outline);
      assert.equal(fill,await css('.mi-wire[data-kind=text] .mi-wire-main').evaluate(el => getComputedStyle(el).stroke));
    }
    assert.ok(await img.locator('[data-input=text] textarea').isDisabled());
  }
  async function choose(scope, label) {
    await scope.locator('.mi-model').click();
    const provider = ['plain','remix'].includes(label) ? 'audio-refs'
      : label.startsWith('clip-') ? 'clip' : label === 'narrator' ? 'voice' : 'photo';
    await css('.mi-menu-models [data-provider="' + provider + '"]').click();
    await css('.mi-model-list .mi-menu-row').filter({ hasText: label }).first().click();
  }
  const savedSettings = type => page.evaluate(name => window.dispatchEvent(new Event(name)),
    type === 'image' ? 'mo-image-config-saved' : 'mo-anything-media-saved');
  await page.exposeFunction('testProject',async title=>(await f.project(title)).id);
  await page.exposeFunction('testDirectory',()=>f.home);
  await page.exposeFunction('testListing',()=>({path:f.home,home:f.home,crumbs:[{name:'Home',path:f.home}],entries:[]}));
  await page.goto(f.origin);
  if(capabilityOnly) {
    await checkCapabilities({page,f,css,btn,shot,waitSave,point,drag,savedSettings});
  } else if(projectOnly) {
    await checkProjects({page,f,css,btn,shot,waitSave});
  } else {
  if(!flowOnly) await checkAgreement({page,css,btn,shot});
  else await page.evaluate(()=>window.renderView('zh','test-1'));
  await css('.mi-welcome').waitFor();
  const frames = await drawSamples(page,samples);
  if(!process.env.MI_MENU_ONLY && !controlOnly) await checkFlows({page,f,css,btn,shot,point,drag,waitSave});
  if(!flowOnly) await checkMenu({page,css,shot,waitSave});
  if(!flowOnly && !process.env.MI_MENU_ONLY) await checkTypes({page,f,css,shot,point,drag,waitSave});
  if(!flowOnly && !process.env.MI_MENU_ONLY) await checkTools({page,f,samples,css,btn,shot,drag,point,waitSave});
  if(controlOnly || !flowOnly && !process.env.MI_MENU_ONLY) await checkControl({page,f,css,btn,shot,point,drag,waitSave});
  assert.deepEqual(errors,[]);
  if(!flowOnly && !process.env.MI_TOOLS_ONLY && !process.env.MI_MENU_ONLY) await regression();
  async function regression() {
  const bridge = f.services.get('moAnythingMedia');
  const generate = bridge.generate.bind(bridge);
  bridge.generate = async (...args) => {
    try { return await generate(...args); }
    catch (error) { console.error(error.message); throw error; }
  };
  await shot('welcome');
  await css('.mi-examples-open').click();
  await css('[data-recipe=recipeImageVideo]').click();
  await img.waitFor();
  assert.equal(await css('.mi-wire[data-kind=exec]').count(),2);
  assert.equal(await css('.mi-node:not(.mi-entry)').count(), 3);
  const upstream = '山谷里的清晨，蓝色薄雾，逆光。胶片质感，保留远山的轮廓。';
  await text.locator('textarea').fill(upstream);
  await verifyPins();
  assert.equal(await img.locator('[data-input=text] textarea').inputValue(),upstream);
  await clip.locator('textarea').fill('镜头沿河面缓慢推进，水面泛起涟漪');
  await choose(img, imageModel);
  await shot('template');
  await choose(clip, 'clip-text');
  await css('.mi-wire.is-broken').waitFor();
  assert.equal(await clip.locator('[data-port=in][data-kind=image]').getAttribute('aria-disabled'),'true');
  assert.equal(await clip.locator('.mi-generate').isDisabled(), true);
  await shot('invalid');
  await choose(clip,assetModel);
  assert.equal(await css('.mi-wire.is-broken').count(),0);
  assert.equal(await css('.mi-wire').count(),4);
  await checkSolid('image');
  await checkSolid('text');
  await img.locator('.mi-preset select').selectOption('fixed');
  assert.equal(await img.locator('[data-input=text] textarea').isEditable(),false);
  assert.ok(await promptPort.isDisabled());
  assert.equal(await img.locator('[data-input=text] textarea').inputValue(),'Exact words.');
  assert.equal(await css('.mi-wire.is-broken').count(),1);
  await shot('fixed');
  await img.locator('.mi-preset select').selectOption('replace');
  await verifyPins();
  await img.locator('[data-input=text] .mi-prompt-open').click();
  assert.equal(await css('.mi-dialog-openPrompt textarea').count(),0);
  assert.equal(await css('.mi-dialog-openPrompt .mi-recipe').last().innerText(),'Before ' + upstream + ' and ' + upstream);
  await page.keyboard.press('Escape');
  await disconnectText();
  await img.locator('[data-input=text] .mi-prompt-open').click();
  await css('.mi-long-prompt').fill('胶片质感，保留远山的轮廓');
  await btn('采用').click();
  assert.equal(await img.locator('[data-input=text] textarea').inputValue(),'胶片质感，保留远山的轮廓');
  await img.locator('.mi-ai').click();
  await page.waitForFunction(() => document.querySelector('.mi-suggestion')?.value === 'Edited prompt');
  await btn('采用').click();
  assert.equal(await img.locator('[data-input=text] textarea').inputValue(),'Edited prompt');
  await drag(await point(textOut), await point(promptPort));
  await verifyPins();
  assert.equal(await img.locator('[data-input=text] textarea').inputValue(),upstream);
  await clip.locator('.mi-expand-fields').click();
  await clip.locator('[data-input="option:batch"] input').fill('2');
  await shot('parameters');
  await clip.locator('.mi-expand-fields').click();
  await clip.locator('.mi-generate').click();
  await css('.mi-dialog-run').waitFor();
  assert.equal(await css('.mi-dialog-run li').count(),2);
  await css('.mi-dialog-run .mi-primary').click();
  await clip.locator('video').waitFor({ state: 'attached' });
  assert.equal(f.calls.length,2);
  assert.equal(f.calls[0].body.prompt,'Before ' + upstream + ' and ' + upstream);
  assert.equal(f.calls.at(-1).body.batch,2);
  assert.ok(f.calls.at(-1).body.pictures[0].includes(frames.image));
  await waitSave();
  const background = () => css('.mi-stage').evaluate(el => getComputedStyle(el).backgroundImage);
  await css('.mi-stage').focus();
  await page.keyboard.press('Control+0');
  assert.match(await background(),/radial-gradient/);
  await page.keyboard.press('g');
  assert.equal(await background(),'none');
  assert.equal(await page.evaluate(()=>localStorage.getItem('dsh-mo-infcanvas.grid')),'off');
  await waitSave();
  await page.reload();
  await page.waitForFunction(() => document.querySelector('.mi-node video')?.videoWidth === 512);
  assert.equal(await background(),'none');
  await btn('更多操作',css('.mi-toolbar')).click();
  await css('.mi-menu-more .mi-menu-row').filter({hasText:'显示网格'}).click();
  assert.match(await background(),/radial-gradient/);
  await css('.mi-stage').focus();
  await page.keyboard.press('Home');
  await shot('generated');
  assert.equal(await img.locator('[data-input=text] textarea').inputValue(),upstream);
  await css('.mi-stage').focus();
  await page.keyboard.press('Control+a');
  await page.keyboard.press('Control+d');
  assert.equal(await css('.mi-node:not(.mi-entry)').count(),6);
  assert.equal(await css('.mi-wire').count(),7);
  await page.keyboard.press('Control+z');
  assert.equal(await css('.mi-node:not(.mi-entry)').count(),3);
  await page.keyboard.press('Control+y');
  await page.keyboard.press('Delete');
  assert.equal(await css('.mi-node:not(.mi-entry)').count(),3);
  await css('.mi-stage').focus();
  await page.keyboard.press('Home');
  const scale = async () => parseInt(await css('.mi-percent').innerText(),10);
  const start = await scale();
  assert.equal(start % 10,0);
  await page.keyboard.press('Control+0');
  assert.equal(await scale(),100);
  const anchor = await point(img.locator('.mi-head'));
  await page.mouse.move(481,300);
  async function wheelZoom(delta, expected) {
    await page.keyboard.down('Control');
    await page.mouse.wheel(0,delta);
    await page.keyboard.up('Control');
    await page.waitForFunction(value => document.querySelector('.mi-percent').textContent === value+'%',expected);
  }
  await wheelZoom(120,90);
  await wheelZoom(-1,100);
  await wheelZoom(-340,110);
  await wheelZoom(14,100);
  const anchorAfter = await point(img.locator('.mi-head'));
  assert.ok(anchor.every((n,i)=>Math.abs(anchorAfter[i]-n)<.05));
  await btn('缩小',css('.mi-zoom')).click();
  assert.equal(await scale(),90);
  await btn('放大',css('.mi-zoom')).click();
  assert.equal(await scale(),100);
  await css('.mi-stage').focus();
  for(let i=9;i>=1;i--){
    await page.keyboard.press('Control+-');
    assert.equal(await scale(),i*10);
    if(i<=4) assert.equal(await background(),'none');
    if(i===2) await shot('overview');
    if(i===7) await shot('zoom-70');
  }
  assert.ok(await btn('缩小',css('.mi-zoom')).isDisabled());
  await waitSave();
  for(let i=2;i<=10;i++) await page.keyboard.press('Control+=');
  assert.equal(await scale(),100);
  assert.match(await background(),/radial-gradient/);
  await page.keyboard.press('Home');
  assert.equal(await scale(),start);
  const dragStart = await point(img.locator('.mi-head'));
  await drag(dragStart,[dragStart[0]+33,dragStart[1]+38]);
  assert.ok(Math.abs((await point(img.locator('.mi-head')))[0] - dragStart[0] - 33) < 2);
  await page.keyboard.press('Control+z');
  await page.mouse.click(270,(await css('.mi-stage').boundingBox()).y+12,{ button:'right' });
  await css('.mi-menu-add').waitFor();
  await page.keyboard.press('Escape');
  await disconnectText();
  assert.equal(await img.locator('[data-input=text] textarea').inputValue(),'Edited prompt');
  await img.locator('[data-input=text] textarea').focus();
  await page.keyboard.press('Control+a');
  await page.keyboard.press('Backspace');
  assert.equal(await css('.mi-node:not(.mi-entry)').count(),3);
  await img.locator('[data-input=text] textarea').fill('静谧的蓝色山谷');
  await waitSave();
  await page.evaluate(() => window.renderView('zh','project-2'));
  await css('.mi-welcome').waitFor();
  {
  const many = structuredClone(f.images);
  many.providers[0].models.push('dall-e-3', 'seedream-4-5', ...Array.from({length:24}, (_,i) => 'model-'+i));
  for (let i=0; i<12; ++i) many.providers.push({...many.providers[1], name:'Extra '+i,id:'test'+i});
  await f.write('mo-image', many);
  const refresh = page.waitForResponse(r=>r.url().includes('/mo-infcanvas/catalog'));
  await savedSettings('image'); await refresh;
  await css('.mi-palette [data-kind=image]').click();
  assert.equal(await img.locator('.mi-preset select').inputValue(),'');
  await img.locator('.mi-model').click();
  const list=css('.mi-model-list'), search=css('.mi-menu-models .mi-search');
  const stationary=await search.boundingBox();
  assert.ok(await list.locator('[data-provider]').count() > 10);
  assert.equal(await list.locator('.mi-model-inputs').count(),0);
  async function scrollList() {
    await list.evaluate(el=>{ el.scrollTop=el.scrollHeight; });
    assert.ok(await list.evaluate(el=>el.scrollTop > 20));
    assert.deepEqual(await search.boundingBox(),stationary);
    assert.ok(await search.evaluate(el=>{
      const {x,y}=el.getBoundingClientRect();
      return !document.elementFromPoint(x+14,y-3)?.closest('.mi-menu-row');
    }));
  }
  await scrollList();
  await list.locator('[data-provider=photo]').click();
  await scrollList();
  await shot('model-provider');
  await search.locator('input').fill('dall-e-3');
  assert.equal(await list.locator('.mi-menu-row').count(),1);
  await page.keyboard.press('Escape');
  await list.locator('[data-provider=photo]').click();
  await list.locator('.mi-menu-row').first().click();
  await img.locator('.mi-expand-fields').click();
  const size = img.locator('[data-input=size]');
  const choices = ['','1024x1024','1792x1024','1024x1792'];
  for(const value of choices.slice(1)) {
    await size.locator('select').selectOption(value);
    assert.equal(await size.locator('input,datalist,option[value="@custom"]').count(),0);
    assert.deepEqual(await size.locator('option').evaluateAll(rows=>rows.map(r=>r.value)),choices);
    assert.equal(await size.locator('select').inputValue(),value);
  }
  await img.locator('.mi-params').click();
  const fixedSize = css('.mi-dialog-settings [data-input=size]');
  assert.equal(await fixedSize.locator('option').count(),4);
  assert.equal(await fixedSize.locator('input,datalist,option[value="@custom"]').count(),0);
  await page.keyboard.press('Escape');
  await choose(img,'seedream-4-5');
  assert.ok(await size.locator('option').count() >= 3);
  await size.locator('select').selectOption('@custom');
  await size.locator('input').fill('1584x1024');
  await size.locator('select').selectOption({index:1});
  assert.equal(await size.locator('input,datalist').count(),0);
  await choose(img, 'dall-e-3');
  assert.equal(await size.locator('input,datalist,option[value="@custom"]').count(),0);
  await img.locator('.mi-expand-fields').click();
  await choose(img, imageModel);
  await f.write('mo-image',f.images);
  }
  const chooser = page.waitForEvent('filechooser');
  await img.locator('.mi-plus').click();
  await (await chooser).setFiles({ name: 'Reference.png', mimeType: 'image/png', buffer: png });
  const source = node('image','source');
  await source.waitFor();
  await choose(img,blockedModel);
  await css('.mi-wire.is-broken').waitFor();
  await shot('image-disabled');
  await choose(img,imageModel);
  assert.equal(await css('.mi-wire.is-broken').count(),0);
  // A change made in Anything should change the same node and wire in place.
  const photoConfig = structuredClone(f.images);
  photoConfig.providers[0].modelOptions[imageModel] = { fields:{ image:null } };
  await f.write('mo-image',photoConfig);
  await savedSettings('image');
  await css('.mi-wire.is-broken').waitFor();
  assert.ok(await img.locator('[data-field=image][data-port=in]').isDisabled());
  await f.write('mo-image',f.images);
  await savedSettings('image');
  await css('.mi-wire:not(.is-broken)').waitFor();
  assert.equal(await css('.mi-pin.is-connected').count(),2);
  const hit = css('.mi-wire-point');
  const position = await point(hit);
  await page.mouse.click(...position, {button:'right'});
  await css('.mi-menu-row.is-danger').click();
  assert.equal(await css('.mi-wire').count(),0);
  await drag(await point(source.locator('[data-port=out]')), await point(img.locator('[data-port=in][data-kind=image]')));
  assert.equal(await css('.mi-wire').count(),1);
  await css('.mi-palette [data-kind=audio]').click();
  const sound = node('audio');
  await choose(sound,'remix');
  const audioIn = sound.locator('[data-port=in][data-kind=audio]');
  assert.ok(await audioIn.isEnabled());
  const audioConfig = structuredClone(f.av);
  audioConfig.audio.providers[1].modelOptions.remix.referenceEnabled = {audio:false};
  await f.write('mo-anything',audioConfig);
  await savedSettings('media');
  await sound.locator('[data-port=in][data-kind=audio]:disabled').waitFor();
  await f.write('mo-anything',f.av);
  await savedSettings('media');
  await sound.locator('[data-port=in][data-kind=audio]:enabled').waitFor();
  await choose(sound,'narrator');
  assert.ok(await audioIn.isDisabled());
  await sound.locator('textarea').fill('旁白测试');
  await sound.locator('.mi-generate').click();
  await page.waitForFunction(() => document.querySelector('.mi-node audio')?.duration > 0);
  await waitSave();
  await page.evaluate(() => window.renderView('zh','project-3'));
  await css('.mi-welcome').waitFor();
  await css('.mi-palette [data-kind=text]').click();
  await text.locator('textarea').fill('山谷清晨');
  const menuItem = name => css('.mi-menu-add .mi-menu-row').filter({hasText:name}).first();
  await drag(await point(textOut),[940,275]);
  await css('.mi-menu-add [data-category=processors]').click();
  await menuItem('文字拼接').click();
  const joined = node('text','join'), formatted = node('text','format');
  assert.ok(await joined.locator('input').first().isDisabled());
  await joined.locator('[data-input="part:1"] input').fill('薄雾');
  await joined.locator('[aria-label=分隔符]').fill('，');
  await btn('增加文字输入',joined).click();
  await joined.locator('[data-input="part:2"] input').fill('逆光');
  const phrase = '山谷清晨，薄雾，逆光';
  assert.equal(await joined.locator('.mi-combined').innerText(),phrase);
  await btn('自动排列').click();
  await drag(await point(joined.locator('[data-port=out]')),[1120,220]);
  await css('.mi-menu-add [data-category=processors]').click();
  await menuItem('文本模板').click();
  await btn('自动排列').click();
  await formatted.locator('[data-input="part:1"] input').fill('中景');
  await formatted.locator('textarea').fill('{2} ｜ {1}。{2}');
  assert.equal(await formatted.locator('.mi-combined').innerText(),'中景 ｜ ' + phrase + '。中景');
  await waitSave();
  await shot('text-tools');
  await css('.mi-stage').focus();
  await page.mouse.move(310,138);
  await page.keyboard.press('Shift+a');
  await css('.mi-menu-add [data-category=nodes]').click();
  await menuItem('视频生成').click();
  await btn('自动排列').click();
  await choose(clip,assetModel);
  await clip.locator('.mi-expand-fields').click();
  const batch = clip.locator('[data-input="option:batch"] input');
  const batchPort = clip.locator('[data-field="option:batch"]');
  assert.equal(await batch.isEditable(),true);
  assert.ok(Math.abs((await point(batch))[1]-(await point(batchPort))[1]) < 2);
  assert.equal(await batchPort.getAttribute('data-kind'),'number');
  await drag(await point(textOut),await point(batchPort));
  assert.ok(await batch.isEditable());
  assert.equal(await css('.mi-wire').count(),2);
  await text.locator('textarea').fill('2');
  await drag(await point(batchPort),[120,166]);
  await css('.mi-menu-add input').fill('+');
  await css('.mi-menu-add [data-node-role=sum]').click();
  await btn('自动排列').click();
  await css('.mi-node[data-role=sum] [data-param=a]').fill('2');
  assert.ok(await batch.isDisabled());
  assert.equal(await css('.mi-wire.is-broken').count(),0);
  await clip.locator('.mi-expand-fields').click();
  assert.equal(await batch.inputValue(),'2');
  assert.equal(await clip.locator('.mi-field-line').count(),1);
  await choose(clip,'clip-text');
  assert.equal(await css('.mi-wire.is-broken').count(),1);
  assert.ok(await batchPort.isDisabled());
  await choose(clip,assetModel);
  assert.ok(await batchPort.isEnabled());
  assert.equal(await css('.mi-wire.is-broken').count(),0);
  await clip.locator('.mi-params').click();
  assert.ok(await css('.mi-dialog-settings [data-input="option:batch"] input').isDisabled());
  await css('.mi-dialog-settings .mi-primary').click();
  await waitSave();
  await page.reload();
  await formatted.waitFor();
  assert.equal(await batch.inputValue(),'2');
  assert.equal(await formatted.locator('.mi-combined').innerText(),'中景 ｜ 2，薄雾，逆光。中景');
  await batchPort.click({modifiers:['Alt']});
  assert.equal(await css('.mi-wire').count(),2);
  await page.keyboard.press('Control+z');
  assert.equal(await css('.mi-wire').count(),3);
  await batchPort.click({button:'right'});
  await css('.mi-menu-pin .mi-menu-row.is-danger').click();
  assert.equal(await css('.mi-wire').count(),2);
  await choose(clip,'clip-rich');
  assert.equal(await clip.locator('.mi-field-line').count(),0);
  await clip.locator('.mi-expand-fields').click();
  await btn('自动排列').click();
  assert.equal(await clip.locator('.mi-field-line').count(),6);
  for (const name of ['fps','wide','notes','tags','style','mix']) {
    const port = clip.locator('[data-field="option:' + name + '"]');
    const control = clip.locator('[data-input="option:' + name + '"] :is(input,select)');
    assert.ok(await control.isEnabled());
    assert.ok(Math.abs((await point(control))[1] - (await point(port))[1]) < 2,name);
  }
  await clip.locator('[data-input="option:fps"] input').fill('30');
  const wide=clip.locator('[data-input="option:wide"] input[type=checkbox]');
  assert.ok(await wide.evaluate(el=>el.indeterminate));
  await wide.check();
  await wide.uncheck();
  assert.ok(!await wide.evaluate(el=>el.indeterminate));
  await clip.locator('[data-input="option:style"] input').fill('[]');
  await clip.locator('.mi-field-line.is-broken').waitFor();
  await clip.locator('[data-input="option:style"] input').fill('{"mode":2}');
  assert.equal(await clip.locator('.mi-field-line.is-broken').count(),0);
  await clip.locator('.mi-params').click();
  const settings = css('.mi-dialog-settings');
  const search = settings.locator('input[type=search]');
  await search.fill('FPS');
  assert.equal(await settings.locator('.mi-field-line').count(),1);
  await settings.locator('[data-input="option:fps"] input').fill('60');
  await search.fill('notes');
  await settings.locator('[data-input="option:notes"] input').fill('落日余晖');
  await search.fill('no-such-option');
  assert.match(await settings.innerText(),/无匹配项/);
  await search.fill('');
  await shot('search');
  await settings.locator('.mi-primary').click();
  assert.equal(await clip.locator('[data-input="option:fps"] input').inputValue(),'60');
  assert.equal(await clip.locator('[data-input="option:notes"] input').inputValue(),'落日余晖');
  await shot('rich');
  await waitSave();
  // A portable workflow round trip retains options, wires and text tools.
  const downloaded = page.waitForEvent('download');
  await btn('更多操作',css('.mi-toolbar')).click();
  await css('.mi-menu-more .mi-menu-row').filter({hasText:'导出工作流'}).click();
  const workflow = await readFile(await (await downloaded).path());
  assert.doesNotMatch(workflow.toString(),/private-test-key|apiKey|127\.0\.0\.1|baseUrl/);
  const exported = JSON.parse(workflow.toString());
  assert.equal(exported.nodes.length,5);
  assert.equal(exported.edges.length,2);
  await page.evaluate(() => window.renderView('zh','project-import'));
  await css('.mi-welcome').waitFor();
  await css('.mi-stage').focus();
  const picker = page.waitForEvent('filechooser');
  await page.keyboard.press('Control+o');
  await (await picker).setFiles({name:'workflow.json',mimeType:'application/json',buffer:workflow});
  await css('.mi-dialog-import .mi-primary').click();
  await clip.waitFor();
  assert.equal(await css('.mi-wire').count(),2);
  assert.deepEqual(await wide.evaluate(el=>[el.checked,el.indeterminate]),[false,false]);
  assert.equal(await clip.locator('[data-input="option:notes"] input').inputValue(),'落日余晖');
  assert.equal(await formatted.locator('.mi-combined').innerText(),'中景 ｜ 2，薄雾，逆光。中景');
  await css('.mi-stage').focus();
  await page.keyboard.press('Control+z');
  await css('.mi-welcome').waitFor();
  await page.keyboard.press('Control+Shift+z');
  await clip.waitFor();
  await waitSave();

  await page.evaluate(() => window.renderView('zh','project-colors'));
  await css('.mi-welcome').waitFor();
  for (const [kind,model,blocked,ext] of [
    ['audio','remix','plain','mp3'],['video','clip-motion','clip-text','mp4']
  ]) {
    await css('.mi-palette [data-kind='+kind+']').click();
    const target = node(kind);
    await choose(target,model);
    await target.locator('.mi-plus').click();
    await btn('自动排列').click();
    await node(kind,'source').locator('input[type=url]').fill('https://media.example/ref.'+ext);
    await checkSolid(kind);
    await choose(target,blocked);
    assert.equal(await css('.mi-wire.is-broken').count(),1);
    assert.ok(await target.locator('[data-port=in][data-kind='+kind+']').isDisabled());
    await choose(target,model);
    await checkSolid(kind);
  }
  assert.equal(wireColors.size,4);
  await waitSave();
  await shot('media-pins');
  // Exercise the editor's private clipboard without touching the OS clipboard.
  await css('.mi-stage').focus();
  await page.keyboard.press('Control+a');
  await page.keyboard.press('Control+c');
  await css('.mi-stage').evaluate(stage => stage.dispatchEvent(new ClipboardEvent('paste',{
    clipboardData:new DataTransfer(), bubbles:true, cancelable:true
  })));
  assert.equal(await css('.mi-node:not(.mi-entry)').count(),8);
  assert.equal(await css('.mi-wire').count(),4);
  await page.keyboard.press('Control+z');
  assert.equal(await css('.mi-node:not(.mi-entry)').count(),4);
  await waitSave();

  await page.evaluate(() => window.renderView('zh','test-1'));
  await clip.waitFor();
  const beforeResume = f.calls.length;
  let release;
  const gate = new Promise(resolve=>{ release=resolve; });
  const started = new Promise(resolve=>{
    bridge.generate = async (...args) => { resolve(); await gate; return generate(...args); };
  });
  await img.locator('.mi-generate').click();
  await Promise.race([started, page.waitForTimeout(4000).then(()=>{throw Error('Job not dispatched');})]);
  const ticket = await page.evaluate(()=>JSON.parse(sessionStorage.getItem('mo-infcanvas:job:'+localStorage.getItem('mo-infcanvas.active'))));
  assert.deepEqual(Object.keys(ticket).sort(),['jobs','revision']);
  assert.equal(ticket.jobs.length,1);
  assert.deepEqual(Object.keys(ticket.jobs[0]).sort(),['id','job']);
  await page.reload();
  await css('.mi-stop').waitFor();
  release();
  await css('.mi-stop').waitFor({state:'detached'});
  await waitSave();
  assert.equal(f.calls.length,beforeResume + 1);
  assert.equal(await page.evaluate(()=>sessionStorage.getItem('mo-infcanvas:job:'+localStorage.getItem('mo-infcanvas.active'))),null);
  assert.equal(await img.locator('[aria-label=历史结果]').innerText(),'V2 / 2');
  await img.locator('[aria-label=历史结果]').click();
  await css('.mi-dialog-history').waitFor();
  await page.keyboard.press('Escape');
  bridge.generate=generate;
  await btn('展开画布').click();
  await css('.mi-expanded').waitFor();
  await page.keyboard.press('Escape');
  await css('.mi-expanded').waitFor({state:'detached'});
  for (const lang of ['ja','es','fr','ru','pt','de','en','zh']) {
    await page.evaluate(language => window.renderView(language),lang);
    await page.waitForTimeout(85);
    assert.equal(await css('.mi-node:not(.mi-entry)').count(),3);
    assert.equal(await css('.mi-root').evaluate(el=> el.scrollWidth > el.clientWidth + 1),false);
    if (lang === 'de') await shot('de');
  }
  await page.evaluate(() => document.documentElement.dataset.theme='light');
  await page.setViewportSize({width:685,height:560});
  await css('.mi-stage').focus(); await page.keyboard.press('Home');
  await shot('light');
  await page.setViewportSize({width:375,height:630});
  await page.keyboard.press('Home');
  await shot('narrow');
  assert.equal(await css('.mi-root').evaluate(el=>el.offsetWidth),480);
  assert.equal(await css('#view').evaluate(el=>el.scrollWidth),480);
  assert.ok(await css('#view').evaluate(el=>el.offsetHeight-el.clientHeight>=8));
  const beforeScroll=await css('.mi-world').evaluate(el=>el.style.transform);
  await page.mouse.move(160,230);
  await page.keyboard.down('Shift');
  await page.mouse.wheel(0,240);
  await page.keyboard.up('Shift');
  await page.waitForFunction(()=>document.querySelector('#view').scrollLeft>60);
  assert.equal(await css('.mi-world').evaluate(el=>el.style.transform),beforeScroll);
  await page.mouse.wheel(-165,0);
  await page.waitForFunction(()=>document.querySelector('#view').scrollLeft===0);
  assert.equal(await css('.mi-world').evaluate(el=>el.style.transform),beforeScroll);
  await page.setViewportSize({width:1100,height:740});
  await page.evaluate(() => document.documentElement.dataset.theme='dark');
  const catalog = bridge.catalog;
  bridge.catalog = async () => ({ models:[],active:{},presets:{} });
  await savedSettings('image');
  await css('.mi-gate .mi-btn').waitFor();
  assert.match(await css('.mi-gate').innerText(),/配置多媒体模型/);
  bridge.catalog = catalog;
  await savedSettings('image');
  await clip.waitFor();
  assert.equal(await css('.mi-node:not(.mi-entry)').count(),3);
  f.services.delete('moAnythingMedia'); f.services.delete('moImageStatus');
  await page.reload(); await css('.mi-gate .mi-btn').waitFor();
  assert.match(await css('.mi-gate').innerText(), /dsh-mo-anything/);
  assert.equal(await css('.mi-node:not(.mi-entry)').count(),0);
  await shot('missing');
  assert.deepEqual(errors,[]);
  }
  }
  assert.deepEqual(errors,[]);
  console.log('Browser checks passed. Provider requests:',f.calls.length);
} catch (error) {
  if (page) {
    await page.screenshot({ path: out + '/failure.png' }).catch(() => {});
    console.error((await page.locator('body').innerText()).slice(0,450));
  }
  throw error;
} finally {
  await browser?.close();
  await f.close();
}
