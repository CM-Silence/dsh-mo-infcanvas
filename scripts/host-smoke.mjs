// Exercise the packed plugins with a disposable DSH profile and a loopback provider.
// node scripts/host-smoke.mjs <dsh/lib/bin.js> <anything.tgz> <infcanvas.tgz>
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { stripVTControlCharacters as plain } from 'node:util';
import { chromium } from 'playwright-core';
import { fixture, imageModel } from './fixture.mjs';
import { drawSamples, makeSamples } from './samples.mjs';
import assert from 'node:assert/strict';
import { hostAgreement } from './agreement-smoke.mjs';

const [cli, anything, canvas] = process.argv.slice(2,5).map(p => path.resolve(p));
const mode = process.argv[5];
const missing = mode === '--missing';
const legacy = mode === '--legacy';
const upgrade = mode === '--upgrade';
const linked = mode === '--linked';
const skin = process.env.MI_SKIN === '1';
const baseline = (legacy || upgrade) && path.resolve(process.argv[6]);
assert.ok(cli && anything && canvas, 'Pass dsh/lib/bin.js followed by both local tarballs.');
await mkdir('.tmp-checks', { recursive: true });
let textCalls = 0, toolRequests = 0;
const toolResults = [];
const buildRequest = '请搭建从文本生图再到视频的工作流';
const recipe = {title:'从山谷到短片',frame:true,nodes:[
  {id:'a',kind:'text',title:'场景',prompt:'清晨的山谷'},
  {id:'b',kind:'image',model:imageModel,providerId:'photo'},
  {id:'c',kind:'video',model:'clip-image',providerId:'clip',prompt:'缓慢推进'}
],edges:[{from:'a',to:'b'},{from:'b',to:'c'}]};
const samples = makeSamples();
const f = await fixture({ samples, async serve(req,res) {
  if (req.url !== '/v1/chat/completions') return false;
  const parts = [];
  for await (const chunk of req) parts.push(chunk);
  const body = JSON.parse(Buffer.concat(parts).toString('utf8'));
  const latest = body.messages.findLast(m=>m.role==='user');
  const workflow = JSON.stringify(latest || '').includes(buildRequest);
  const names = (body.tools || []).map(t=>t.function?.name).filter(n=>n?.startsWith('mo_canvas_'));
  textCalls++;
  res.writeHead(200, { 'Content-Type':'text/event-stream', 'Cache-Control':'no-cache' });
  function send(delta, finish_reason = null) {
    res.write('data: ' + JSON.stringify({ id:'local', object:'chat.completion.chunk', model:'local-text',
      created:Math.floor(Date.now()/1000), choices:[{ index:0,delta,finish_reason }] }) + '\n\n');
  }
  if (workflow && body.messages.at(-1)?.role === 'tool') toolResults.push(body.messages.at(-1).content);
  if (workflow && names.length && toolRequests < 5) {
    const [name,args] = [['mo_canvas_inspect',{}],['mo_canvas_models',{kind:'video', model:'clip-image'}],['mo_canvas_nodes',{role:'table'}],['mo_canvas_build',{...recipe,checkOnly:true}],['mo_canvas_build',recipe]][toolRequests++];
    console.log('Tool request',name,'available',names.join(','),'canvas hint',JSON.stringify(body.messages).includes('InfCanvas assistant'));
    if (body.messages.at(-1)?.role === 'tool') console.log('Tool result',JSON.stringify(body.messages.at(-1).content).slice(0,140));
    send({role:'assistant',tool_calls:[{index:0,id:'call_'+toolRequests,type:'function',function:{name,arguments:JSON.stringify(args)}}]});
    send({},'tool_calls');
  } else {
    if (workflow) console.log('Final tool result',JSON.stringify(body.messages.at(-1).content).slice(0,240),names);
    send({role:'assistant',content:workflow ? '节点草案已备好，请检查连线后添加到画布。' : '山谷的黎明'});
    send({},'stop');
  }
  res.end('data: [DONE]\n\n');
  return true;
} });
const cwd = path.join(f.home,'project');
await mkdir(cwd);
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) =>
  /^(path|pathext|systemdrive|systemroot|windir|appdata|localappdata|userprofile|temp|tmp|home|comspec|programfiles.*|commonprogramfiles.*|pnpm_home|node_extra_ca_certs|lang)$/i.test(k)));
Object.assign(env, { DSH_HOME: f.home, INFCANVAS_TEST_KEY:'local-key', NO_PROXY:'127.0.0.1,localhost', NO_COLOR:'1' });
// Launch the Desktop CLI in the same Node mode as its shipped Windows dsh.cmd.
// Direct process handles let the fixture stop just the isolated host it started.
const desktop = path.basename(cli).toLowerCase() === 'dsh.cmd';
const resources = path.resolve(path.dirname(cli), '../../..');
const executable = desktop ? path.resolve(resources,'../DeepSeek Harness.exe') : process.execPath;
const command = desktop ? ['--expose-internals',
  path.join(resources,'app.asar/dsh/node_modules/@deepseek-ai/dsh-desktop-host/lib/cli.js')] : [cli];
if (desktop) env.ELECTRON_RUN_AS_NODE = '1';
function run(...args) {
  const child = spawn(executable,[...command,...args],{ cwd,env,windowsHide:true,stdio:['ignore','pipe','pipe'] });
  child.logs = '';
  for (const stream of [child.stdout, child.stderr]) stream.on('data',data => { child.logs += plain(data.toString()); });
  return child;
}
const redact = s => s.replace(/https?:\/\/[^\s]+/g,'[local url]').slice(-1300);
let host, browser, page;
const snapshot = async name => {
  await page.screenshot({ path: '.tmp-checks/' + name + '.png',animations:'disabled' });
};
try {
  async function install(...packages) {
    const installer = run('plugin','--profile','web','add','--offline','--ignore-scripts',...packages);
    const [code] = await once(installer,'exit');
    assert.equal(code,0,redact(installer.logs));
  }
  if (upgrade) await install(baseline);
  if (linked) await install('dsh-mo-anything@link:' + anything.replaceAll('\\','/'),
    'dsh-mo-infcanvas@link:' + canvas.replaceAll('\\','/'));
  else if (missing) await install(canvas);
  else await install(legacy ? baseline : anything,canvas);
  if (skin) await install('dsh-codex-selector@link:'+path.resolve('../dsh-codex-selector').replaceAll('\\','/'));
  console.log('Temporary DSH profile ready.');
  await writeFile(path.join(f.home,'profiles/web/cordis.patch.yml'), `- id: workspace-controller
  config:
    documentsDirectory: ${JSON.stringify(cwd)}
${missing ? '' : `- id: dsh-mo-anything
  config:
    update:
      skipCheck: true`}
- id: agent-default-model
  config:
    provider: canvas-local
    model: local-text
- id: llm-pi-ai
  config:
    providers:
      canvas-local:
        apiKeyEnv: INFCANVAS_TEST_KEY
        api: openai-completions
        baseURL: ${f.origin}/v1
        models:
          - id: local-text
            name: Local
            contextWindow: 100000
`);
  host=run('web','--no-open','--host','127.0.0.1','--port','0');
  const end = Date.now() + 90000;
  let url;
  while (!url && Date.now() < end && host.exitCode === null) {
    await new Promise(resolve => setTimeout(resolve,125));
    url = host.logs.match(/dsh web:\s*(http:\/\/127\.0\.0\.1:\d+[^\s]*)/)?.[1];
  }
  if (!url) throw Error('Web profile did not start.');
  console.log('DSH web ready.');
  browser = await chromium.launch({ ignoreDefaultArgs:['--hide-scrollbars'],channel:process.env.CHROME_CHANNEL || 'chrome', headless:true });
  page = await browser.newPage({viewport:{width:1550,height:960},locale:'zh-CN',colorScheme:'dark'});
  page.setDefaultTimeout(8500);
  page.on('pageerror',err => console.error('UI error',redact(err.message)));
  page.on('console',msg => {
    if (msg.type() === 'error' || /infcanvas|moAnything/.test(msg.text())) console.log('UI',redact(msg.text()).slice(0,340));
  });
  page.on('response',res => {
    if (res.url().includes('/mo-infcanvas') && !res.ok()) console.log('InfCanvas',new URL(res.url()).pathname,res.status());
  });
  const origin = new URL(url).origin;
  await page.route('**/*',route => {
    const u = new URL(route.request().url());
    return u.origin === origin || !/^https?:$/.test(u.protocol) ? route.continue() : route.abort();
  });
  await page.goto(url, { waitUntil:'domcontentloaded' });
  const exact = name => page.getByText(name, {exact:true}).first();
  const css = sel => page.locator(sel).first();
  await exact('新会话').waitFor();
  // A cold Web profile can paint the workspace placeholder before onboarding
  // or arrive directly at the composer. Wait for either ready surface.
  const prompt=css('[contenteditable=true]:visible, textarea:visible:enabled');
  const welcome=exact('预览版说明');
  await welcome.or(prompt).first().waitFor({ timeout: 45000 });
  if (await welcome.isVisible()) await exact('继续').click();
  await prompt.waitFor({ timeout: 30000 });
  await snapshot('host-workspace');
  await prompt.click();
  await page.keyboard.insertText('山谷的黎明');
  await page.keyboard.press('Enter');
  await exact('InfCanvas').waitFor();
  await snapshot('host-conversation');
  const chatTab = await exact('对话').boundingBox();
  const canvasTab = await exact('InfCanvas').boundingBox();
  assert.ok(canvasTab.x > chatTab.x + chatTab.width && canvasTab.x - chatTab.x - chatTab.width <= 45);
  await exact('InfCanvas').click();
  if (missing || legacy) {
    await css('.mi-gate .mi-btn').waitFor();
    const reason = await css('.mi-gate').innerText();
    assert.match(reason,missing ? /需要安装前置插件 dsh-mo-anything/ : /0\.5\.0/);
    assert.equal(await page.locator('.mi-node:not(.mi-entry)').count(),0);
    await snapshot(legacy ? 'host-legacy' : 'host-missing');
    console.log('Real DSH prerequisite notice passed.',mode);
  } else await checkCanvas();

  async function checkCanvas() {
    await hostAgreement(page,snapshot);
    await css('.mi-welcome').waitFor();
    await drawSamples(page,samples);
    await snapshot('host-welcome');
    const area = await css('.mi-stage').boundingBox();
    for (const trigger of ['palette','right','double','key']) {
      const x=area.x+165, y=area.y+115;
      if (trigger==='palette') await css('.mi-palette .mi-add').click();
      if (trigger==='right') await page.mouse.click(x,y,{button:'right'});
      if (trigger==='double') await page.mouse.dblclick(x,y);
      if (trigger==='key') { await css('.mi-stage').focus(); await page.keyboard.press('Shift+a'); }
      const menu = css('.mi-add-main');
      await menu.waitFor();
      const bounds = await menu.boundingBox();
      assert.ok(bounds.width>=200 && bounds.height>=210,trigger+' '+JSON.stringify(bounds));
      await css('.mi-menu-add [data-category=nodes]').click();
      await css('.mi-menu-add [data-node-role=generate]').waitFor();
      if (trigger==='right') await snapshot('host-add-menu');
      await page.keyboard.press('Escape');
      await page.keyboard.press('Escape');
      await menu.waitFor({state:'detached'});
    }
    // Exercise the bundled client inside DSH. Restore this temporary board to
    // empty before asking the chat assistant to inspect it.
    const makeOp=async (query,x)=>{
      await page.mouse.click(area.x+x,area.y+155,{button:'right'});
      await css('.mi-menu-add input').fill(query);
      await page.keyboard.press('Enter');
    };
    const gate=css('.mi-node[data-role=and]'),product=css('.mi-node[data-role=multiply]');
    await makeOp('&&',150);
    await gate.locator('[data-param=a]').check();
    await gate.locator('[data-param=b]').check();
    await gate.locator('.mi-add-operand').click();
    assert.ok(await gate.locator('[data-param=c]').isChecked());
    assert.equal(await gate.locator('output').innerText(),'真');
    await makeOp('*',590);
    await product.locator('[data-param=a]').fill('6');
    await product.locator('[data-param=b]').fill('4');
    const send=await gate.locator('[data-port=out]').boundingBox();
    const plus=await product.locator('.mi-add-operand').boundingBox();
    await page.mouse.move(send.x+send.width/2,send.y+send.height/2);
    await page.mouse.down();
    await page.mouse.move(plus.x+plus.width/2,plus.y+plus.height/2,{steps:14});
    await page.mouse.up();
    await css('.mi-convert .mi-conversion-mark').waitFor();
    assert.equal(await product.locator('output').innerText(),'24');
    assert.ok(await product.locator('[data-param=c]').isDisabled());
    await gate.locator('[data-param=c]').uncheck();
    assert.equal(await product.locator('output').innerText(),'0');
    await gate.locator('[data-param=c]').check();
    await snapshot('host-operators'+(skin?'-skin':''));
    await css('.mi-stage').focus();
    await page.keyboard.press('Control+a');
    await page.keyboard.press('Delete');
    await css('.mi-welcome').waitFor();
    await css('.mi-save.saved').waitFor();
    console.log('DSH inline operands, checkbox and drag-to-add conversion passed.');
    await css('.mi-toggle-input').waitFor();
    const composer = css('[data-mi-composer] [data-composer-input]');
    assert.ok(!await composer.isVisible());
    await css('.mi-toggle-input').click();
    await composer.waitFor();
    assert.ok(!await css('[data-mi-composer] [data-mo-media-seat]').isVisible());
    assert.ok(await css('[data-mi-composer] [data-slot="conversation.input.model"] button').isVisible());
    if (skin) await css('[data-mi-composer] [data-slot="conversation.input.model"] .cmes-trigger').waitFor();
    await snapshot('host-assistant');
    const picker = css('[data-mi-composer] [data-slot="conversation.input.model"] button');
    await picker.click();
    await page.waitForTimeout(160);
    await snapshot(skin ? 'host-picker-skin' : 'host-picker');
    await page.keyboard.press('Escape');
    const coating = await page.addStyleTag({content:'[data-composer-card]{background-color:rgb(48,49,60)!important;border-radius:21px!important}'});
    await page.waitForFunction(()=>document.querySelector('[data-mi-composer]')?.style.getPropertyValue('--mi-radius') === '21px');
    await composer.click();
    await page.keyboard.insertText('画布助手试用');
    await page.keyboard.press('Enter');
    await css('.mi-mini').waitFor();
    await css('.mi-mini [data-chat-flow]').waitFor();
    await css('.mi-mini').getByText('画布助手试用', {exact:false}).first().waitFor();
    await page.waitForTimeout(600);
    assert.equal(await css('.mi-mini').evaluate(el=>getComputedStyle(el).borderTopLeftRadius),'21px');
    assert.equal(await css('[data-mi-composer]').evaluate(el=>el.style.getPropertyValue('--mi-panel')),'rgb(48, 49, 60)');
    await coating.evaluate(el=>el.remove());
    await page.waitForTimeout(125);
    await snapshot(skin ? 'host-chat-skin' : 'host-chat');
    for (const width of [1010,780,492,365,270,220]) {
      const narrow = await page.addStyleTag({content:'[data-mi-view]{width:'+width+'px!important;max-width:'+width+'px!important;min-width:0!important;flex:1 1 auto!important}'});
      await page.waitForTimeout(165);
      const sizes = await css('[data-mi-workspace]').evaluate(el=>{
        const bounds = el.getBoundingClientRect();
        const within = selector => {
          const c=el.querySelector(selector);
          if (!c) return null;
          const {left,right,top,bottom}=c.getBoundingClientRect();
          return [left-bounds.left,right-bounds.left,top-bounds.top,bottom-bounds.top].map(Math.round);
        };
        const pane=el.closest('[data-mi-view]');
        return { w:bounds.width, h:bounds.height, viewport:pane.clientWidth, extent:pane.scrollWidth, rail:pane.offsetHeight-pane.clientHeight, scroll:getComputedStyle(pane).overflowX,
          zoom:within('.mi-zoom'),card:within('[data-composer-card]'),chat:within('.mi-mini'),input:within('.mi-toggle-input'),
          model:within('[data-slot="conversation.input.model"] button'),
          send:within('[data-composer-card] div:has(> div > [data-slot="conversation.input.model"]) > button[aria-busy]'),
          clip:el.querySelector('.mi-chat-scroll').scrollWidth-el.querySelector('.mi-chat-scroll').clientWidth };
      });
      assert.ok(Math.abs(sizes.viewport-width)<6,JSON.stringify(sizes));
      assert.ok(Math.abs(sizes.w-Math.max(480,width))<6,JSON.stringify(sizes));
      assert.equal(sizes.extent > sizes.viewport,width<480,JSON.stringify(sizes));
      if (width<480) {
        assert.equal(sizes.scroll,'auto');
        assert.ok(sizes.rail>=8,JSON.stringify(sizes));
      } else assert.ok(sizes.rail<4);
      await snapshot('host-chat-'+width);
      if (width===220) {
        const clipped=await css('.mi-mini').evaluate(root=>{
          const bounds=root.getBoundingClientRect();
          return [...root.querySelectorAll('[data-turn-tail] button, [data-turn-tail] [data-clock] > span')]
            .filter(el=>{
              const rect=el.getBoundingClientRect();
              return rect.width && (rect.left<bounds.left || rect.right>bounds.right);
            }).map(el=>el.ariaLabel || el.className);
        });
        assert.deepEqual(clipped,[]);
        const pane=css('[data-mi-view]');
        await pane.evaluate(el=>{el.scrollLeft=el.scrollWidth;});
        assert.ok(await pane.evaluate(el=>el.scrollLeft>200));
        const viewport=await pane.boundingBox();
        const button=await picker.boundingBox();
        assert.ok(button.x>=viewport.x && button.x+button.width<=viewport.x+viewport.width);
        await snapshot('host-scroll-right');
        await picker.click();
        await page.waitForTimeout(160);
        await snapshot(skin ? 'host-narrow-selector' : 'host-narrow-picker');
        await page.keyboard.press('Escape');
      }
      for (const item of ['zoom','card','chat','input','model','send']) {
        const [l,r,top,bottom]=sizes[item];
        assert.ok(l>=-1 && r<=sizes.w+1 && r>l && top>=0 && bottom<=sizes.h+1, item+' at '+width);
      }
      assert.ok(sizes.card[3] < sizes.zoom[2] || sizes.card[0] > sizes.zoom[1], 'zoom visible at '+width);
      assert.ok(sizes.chat[3] < sizes.card[2] && sizes.chat[3]-sizes.chat[2] >= 180);
      assert.ok(sizes.clip<=1);
      await narrow.evaluate(el=>el.remove());
      await page.waitForFunction(()=>document.querySelector('[data-mi-view]').scrollLeft===0);
    }
    const small = await page.addStyleTag({content:'[data-mi-view]{max-width:240px!important;height:350px!important;flex:none!important}'});
    await css('.mi-mini').waitFor();
    await composer.waitFor({state:'hidden'});
    assert.ok((await css('.mi-mini').boundingBox()).height>=145);
    await css('.mi-toggle-input').click();
    await composer.waitFor();
    assert.ok(!await css('.mi-mini').isVisible());
    await css('.mi-toggle-chat').click();
    await composer.waitFor({state:'hidden'});
    await small.evaluate(el=>el.remove());
    await composer.waitFor();
    await css('.mi-toggle-input').click();
    assert.ok(await css('.mi-mini').isVisible());
    await css('.mi-toggle-chat').click();
    await css('.mi-mini').waitFor({state:'hidden'});
    await css('.mi-toggle-input').click();
    await composer.click();
    await page.keyboard.insertText(buildRequest);
    await page.keyboard.press('Enter');
    await css('.mi-plan').waitFor({timeout:16000});
    await css('.mi-mini').getByText('节点草案已备好', {exact:false}).first().waitFor();
    assert.equal(toolRequests,5);
    assert.equal(toolResults.length,5);
    const [inspection,catalog,tools,checked,result] = toolResults.map(x=>JSON.parse(x));
    assert.equal(inspection.total,0);
    assert.equal(inspection.scopeId,'$main');
    assert.equal(checked.checkOnly,true);
    assert.equal(checked.preflight.modelRequests,2);
    assert.equal(result.checkOnly,false);
    assert.ok(catalog.models[0].inputs.image);
    assert.equal(tools.nodes[0].role,'table');
    assert.ok(tools.nodes[0].fields.find(x=>x.port==='row').wire);
    assert.equal(result.ok,true);
    const processRow=page.locator('.mi-mini [data-turn-process][data-turn-process-tool-calls="5"]').last();
    await processRow.waitFor({state:'attached'});
    const details=processRow;
    await details.click();
    assert.equal(await details.getAttribute('aria-expanded'),'true');
    await page.waitForTimeout(340);
    await snapshot('host-tool-steps');
    await details.click();
    assert.equal(await details.getAttribute('aria-expanded'),'false');
    assert.equal(f.calls.length,0);
    assert.equal(await page.locator('.mi-node:not(.mi-entry)').count(),0);
    await css('.mi-plan summary').click();
    await snapshot('host-draft');
    await css('.mi-plan-apply').click();
    // The previous saved badge remains visible during the draft fetch.
    await page.locator('.mi-node:not(.mi-entry)').nth(2).waitFor();
    await css('.mi-save.saved').waitFor();
    assert.equal(await page.locator('.mi-node:not(.mi-entry)').count(),3);
    assert.equal(await page.locator('.mi-wire:not([data-kind=exec])').count(),2);
    assert.equal(await page.locator('.mi-wire.is-broken').count(),0);
    assert.equal(f.calls.length,0);
    await css('.mi-stage').focus();
    await page.keyboard.press('Control+z');
    await css('.mi-welcome').waitFor();
    await css('.mi-save.saved').waitFor();
    assert.equal(await page.locator('.mi-frame').count(),0);
    await css('.mi-examples-open').click();
    await css('[data-recipe="recipeDraft"]').click();
    await css('.mi-frame header').waitFor();
    await css('[data-role=execBranch] [data-param=condition]').check();
    await css('.mi-entry .mi-btn').click();
    await css('.mi-dialog-run .mi-primary').click();
    await css('[data-role=writeText] .mi-tool-footer [aria-label="历史结果"]').waitFor();
    assert.equal(await page.locator('[data-role=document] textarea').last().inputValue(),'山谷的黎明');
    await css('.mi-save.saved').waitFor();
    await snapshot('host-branch');
    await css('.mi-stage').focus();
    for(let j=0;j<3;j++) await page.keyboard.press('Control+z');
    await css('.mi-welcome').waitFor();
    await css('.mi-examples-open').click();
    await css('[data-recipe=recipeImageVideo]').click();
    await css('.mi-node[data-kind=text] textarea').fill('清晨的远山，暖色晨光穿过层层蓝色山雾');
    await css('.mi-node[data-kind=video] textarea').fill('沿着山谷缓缓推近，薄雾流动');
    await css('.mi-node[data-kind=image] .mi-model').click();
    await css('.mi-menu-models [data-provider=photo]').click();
    await page.locator('.mi-menu-models .mi-menu-row').filter({hasText:imageModel}).first().click();
    await css('.mi-save.saved').waitFor();
    await snapshot('host-canvas');
    const preset = css('.mi-node[data-kind=image] .mi-preset select');
    assert.equal(await preset.inputValue(), '');
    assert.equal(await preset.locator('option:last-child').getAttribute('data-action'), 'edit');
    // A temporary failure must not leave an error cached on the next open.
    await page.route('**/api/mo-image/config',route=>route.fulfill({status:503,json:{error:'temporary'}}),{times:1});
    await preset.selectOption('@edit-presets');
    await css('dialog[open] [role=alert]').waitFor();
    await page.keyboard.press('Escape');
    await css('dialog[open]').waitFor({state:'hidden'});
    await preset.selectOption('@edit-presets');
    await css('dialog[open]').waitFor();
    await snapshot('host-presets');
    assert.ok(await css('dialog[open]').getByText('Fixed').count());
    await page.getByRole('button',{ name:'新增预设' }).first().click();
    await css('dialog[open] input').fill('山间薄雾');
    await css('dialog[open] textarea').fill('柔和的逆光，{prompt}');
    await page.getByRole('button',{ name:'保存', exact:true }).last().click();
    await css('dialog[open]').getByText('山间薄雾').first().waitFor();
    await page.keyboard.press('Escape');
    await preset.locator('option').filter({ hasText:'山间薄雾' }).waitFor({state:'attached'});
    await css('dialog[open]').waitFor({state:'hidden'});
    assert.equal(await preset.inputValue(), '');
    assert.ok(await css('.mi-node[data-kind=image] textarea').isDisabled());
    assert.equal(await page.locator('.mi-pin.is-connected').count(),4);
    const { shape, radius } = await css('.mi-pin.is-connected .mi-port span').evaluate(el => ({
      shape:getComputedStyle(el).cornerShape, radius:getComputedStyle(el).borderRadius
    }));
    assert.equal(radius,'50%');
    if (shape) assert.ok(['round','superellipse(1)'].includes(shape), shape);
    await css('.mi-node[data-kind=video] .mi-ai').click();
    await page.waitForFunction(() => document.querySelector('.mi-suggestion')?.value === '山谷的黎明');
    await css('.mi-dialog-ai footer button').click();
    await css('.mi-node[data-kind=video] .mi-generate').click();
    await css('.mi-dialog-run .mi-primary').click();
    await page.waitForFunction(() => document.querySelector('.mi-node video')?.videoWidth === 512);
    await css('.mi-stage').focus();
    await page.keyboard.press('Home');
    await page.mouse.move(523,187);
    await css('.mi-toast').waitFor({state:'hidden'});
    await css('.mi-save.saved').waitFor();
    await snapshot('host-generated');
    assert.equal(f.calls.length,2);
    // A model switch must change the existing connection state, including its color.
    const selectVideo = async model => {
      await css('.mi-node[data-kind=video] .mi-model').click();
      await css('.mi-menu-models [data-provider=clip]').click();
      await page.locator('.mi-menu-models .mi-menu-row').filter({hasText:model}).first().click();
    };
    await selectVideo('clip-text');
    // A horizontal SVG path has a zero-height bounding rect. Its warning
    // marker has real area, so check that as well as the rendered stroke.
    await css('.mi-wire.is-broken .mi-wire-point').waitFor();
    const broken = css('.mi-wire.is-broken .mi-wire-main');
    const { stroke, dash, length } = await broken.evaluate(el => ({
      stroke: getComputedStyle(el).stroke, dash: getComputedStyle(el).strokeDasharray, length: el.getTotalLength()
    }));
    assert.ok(length > 0 && dash !== 'none');
    const [r,g,b] = stroke.match(/\d+/g).map(Number);
    assert.ok(r > g && r > b, stroke);
    assert.ok(await css('.mi-node[data-kind=video] [data-field=image]').isDisabled());
    await css('.mi-save.saved').waitFor();
    await page.mouse.move(523,187);
    await snapshot('host-invalid');
    await selectVideo('clip-image');
    assert.equal(await page.locator('.mi-pin.is-connected').count(),4);
    assert.equal(await page.locator('.mi-wire:not([data-kind=exec])').count(),2);
    await css('.mi-stage').focus();
    await page.keyboard.press('Control+a');
    await page.keyboard.press('c');
    await css('.mi-frame-title').fill('分镜一');
    await page.keyboard.press('Enter');
    assert.equal(await css('.mi-frame header strong').textContent(),'分镜一');
    await css('.mi-frame header').waitFor();
    assert.equal(await css('.mi-frame header > span').textContent(),'3');
    await css('.mi-stage').focus();
    await page.keyboard.press('Control+z');
    await css('.mi-frame').waitFor({state:'detached'});
    // The real desktop tab must keep the cached image while its producer
    // is collapsed, then undo the whole fold without issuing another job.
    const stage = css('.mi-stage');
    await stage.focus();
    await page.keyboard.press('Escape');
    await css('.mi-node[data-kind=image] .mi-head strong').click();
    assert.equal(await page.locator('.mi-node.is-selected').count(),1);
    await stage.focus();
    await page.keyboard.press('Control+g');
    await css('.mi-dialog-flowSettings').waitFor();
    await css('.mi-dialog-flowSettings .mi-primary').click();
    await css('.mi-node[data-role=call] [data-port=out][data-kind=image]').waitFor();
    assert.equal(await page.locator('.mi-wire:not([data-kind=exec])').count(),2);
    // Even one embedded paid step must disclose its workflow and model.
    await css('.mi-toolbar .mi-actions .mi-primary').click();
    await css('.mi-dialog-run li').waitFor();
    assert.equal(await page.locator('.mi-dialog-run li').count(),1);
    assert.match(await css('.mi-dialog-run li').innerText(),/子工作流.*gpt-image-1/);
    await css('.mi-dialog-run footer button').click();
    assert.equal(f.calls.length,2);
    await css('.mi-node[data-role=call] .mi-head strong').dblclick();
    await css('.mi-node[data-role=start]').waitFor();
    if(!await page.locator('.mi-library').count()) await css('.mi-toggle-library').click();
    assert.equal(await page.locator('.mi-library section').count(),3);
    await css('.mi-library section:last-child header button').click();
    await css('.mi-menu-addVariable [data-kind=boolean]').click();
    const localVariable=css('.mi-library section:last-child [data-variable][data-kind=boolean]');
    await localVariable.waitFor();
    assert.equal(await localVariable.locator('small').innerText(),'未定义');
    await localVariable.locator('button').last().click();
    const choices=page.locator('.mi-menu-access button');
    assert.equal(await choices.count(),2);
    await choices.nth(1).click();
    await css('.mi-node[data-role=varBoolean]').waitFor();
    assert.equal(await css('.mi-node[data-role=varBoolean] .mi-meta').innerText(),'未接入 Start');
    await stage.focus();
    await page.keyboard.press('Control+z');
    await css('.mi-node[data-role=varBoolean]').waitFor({state:'detached'});
    assert.equal(await page.locator('.mi-node[data-role=varBoolean]').count(),0);
    await stage.focus();
    await page.keyboard.press('Control+z');
    await css('.mi-library section:last-child [data-variable][data-kind=boolean]').waitFor({state:'detached'});
    await snapshot('host-subflow');
    await css('.mi-tabs [role=tab]').click();
    await stage.focus();
    await page.keyboard.press('Control+z');
    await css('.mi-node[data-kind=image] img').waitFor();
    assert.equal(await page.locator('.mi-node:not(.mi-entry)').count(),3);
    assert.equal(f.calls.length,2);
    // DSH also has conversation hotkeys. Exercise the actual event hierarchy.
    await stage.focus();
    await page.keyboard.press('Control+a');
    await page.keyboard.press('Control+d');
    assert.equal(await page.locator('.mi-node:not(.mi-entry)').count(),6);
    assert.equal(await page.locator('.mi-wire:not([data-kind=exec])').count(),4);
    await page.keyboard.press('Control+z');
    assert.equal(await page.locator('.mi-node:not(.mi-entry)').count(),3);
    await page.keyboard.press('Shift+a');
    await css('.mi-menu-add').waitFor();
    await page.keyboard.press('Escape');
    await css('.mi-menu-add').waitFor({state:'detached'});
    const zoom = await css('.mi-percent').innerText();
    await page.mouse.move(570,175);
    await page.keyboard.down('Control');
    await page.mouse.wheel(0,110);
    await page.keyboard.up('Control');
    await page.waitForFunction(before => document.querySelector('.mi-percent')?.innerText === (parseInt(before,10)-10)+'%', zoom);
    await page.keyboard.down('Control');
    await page.mouse.wheel(0,-24);
    await page.keyboard.up('Control');
    await page.waitForFunction(before => document.querySelector('.mi-percent')?.innerText === before, zoom);
    await stage.focus();
    await page.keyboard.press('Home');
    await page.waitForFunction(before => document.querySelector('.mi-percent')?.innerText === before, zoom);
    await css('.mi-save.saved').waitFor();
    assert.equal(f.calls.length,2);
    await css('.mi-toggle-input').click();
    await composer.click();
    await page.keyboard.insertText('保留在同一会话的草稿');
    await css('.mi-toggle-chat').click();
    await css('.mi-mini [data-chat-flow]').waitFor();
    await page.locator('.mi-toolbar').getByRole('button',{name:'更多操作',exact:true}).click();
    await page.locator('.mi-menu-more .mi-menu-row').filter({hasText:'查看用户协议'}).click();
    const terms = css('dialog.mi-terms[open]');
    await terms.waitFor();
    assert.ok(!await composer.isVisible() && !await css('.mi-mini').isVisible());
    assert.ok(!await css('.mi-launcher').isVisible());
    await page.keyboard.press('Escape');
    await terms.waitFor({state:'detached'});
    await css('.mi-assist[data-open=false][data-chat=false] .mi-toggle-input').click();
    assert.match(await composer.innerText(),/同一会话的草稿/);
    await css('.mi-toggle-chat').click();
    await css('.mi-mini [data-chat-flow]').waitFor();
    await exact('对话').click();
    await css('.mi-stage').waitFor({state:'hidden'});
    await css('[data-composer-seat] [data-mo-media-seat]').waitFor();
    const original = css('[data-composer-input]');
    await original.waitFor();
    assert.match(await original.innerText(),/同一会话的草稿/);
    await original.click();
    await page.keyboard.press('Control+End');
    await page.keyboard.insertText('已恢复');
    assert.match(await original.innerText(),/已恢复/);
    await exact('InfCanvas').click();
    await css('.mi-node video').waitFor();
    await css('.mi-toggle-input').click();
    assert.match(await composer.innerText(),/已恢复/);
    await css('.mi-toggle-input').click();
    const expandButton=css('.mi-actions button:has(svg):nth-last-child(2)');
    await expandButton.click();
    await css('[data-mi-expanded]').waitFor();
    await page.waitForTimeout(240);
    await snapshot('host-fullscreen');
    const full=await css('.mi-root').boundingBox();
    assert.ok(full.x<2 && full.y<2 && full.width>=1535 && full.height>=950,JSON.stringify(full));
    await page.keyboard.press('Escape');
    await css('[data-mi-expanded]').waitFor({state:'detached'});
    // Closing a transcript must not detach the host's only draft writer.
    await css('.mi-toggle-input').click();
    await css('.mi-toggle-chat').click();
    await css('.mi-mini [data-chat-flow]').waitFor();
    await css('.mi-chat-title button').click();
    await css('.mi-mini').waitFor({state:'detached'});
    await composer.click();
    await page.keyboard.press('Control+End');
    await page.keyboard.insertText('收起后仍要保存');
    assert.match(await composer.innerText(),/收起后仍要保存/);
    await page.waitForFunction(() => Object.keys(localStorage).some(k => k.startsWith('dsh.conversation.') &&
      localStorage.getItem(k).includes('收起后仍要保存')), null,{ timeout: 4500 });
    await page.reload({waitUntil:'domcontentloaded'});
    await css('.mi-stage').waitFor({timeout:18000});
    await css('.mi-toggle-input').click();
    await composer.waitFor();
    assert.match(await composer.innerText(),/收起后仍要保存/);
    console.log('Real DSH tab placement, locale, owner services, prompt rewrite, generation, video decode and tab return passed.',textCalls,'local LLM calls.');
  }
} catch (error) {
  if (page && !(await page.getByText('选择工作区目录').count())) {
    await snapshot('host-failure').catch(() => {});
    console.log('Current DSH view',redact((await page.locator('body').innerText()).slice(0,550)));
  }
  if (host) console.error('Host diagnostics',redact(host.logs));
  console.error(redact(error.stack));
  process.exitCode=1;
} finally {
  await browser?.close();
  if (host?.exitCode === null) {
    const exited = once(host,'exit'); host.kill(); await exited;
  }
  await f.close();
}
