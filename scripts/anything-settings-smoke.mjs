import assert from 'node:assert/strict';
import {imageModel} from './fixture.mjs';

// Runs only in the isolated DSH home created by host-smoke. No upstream
// completion, generation, model discovery or credential check is required.
export async function checkAnythingSettings({page,snapshot,f}) {
  const label=name=>page.getByText(name,{exact:true});
  const locator=sel=>page.locator(sel);
  const before=JSON.parse((await f.config())[0]);
  await label('更多').last().click();
  await label('设置').first().click();
  await label('生图模型').first().click();
  await locator('[data-mo-image-provider-name]').filter({hasText:'Studio'}).first().waitFor();
  await page.getByRole('button',{name:'编辑',exact:true}).first().click();
  await label('自定义设置').first().click();
  const batch=locator('[data-mo-canvas-batch=image]');
  await batch.click();
  await page.getByText(/已匹配 2 个/).first().waitFor();
  await snapshot('host-anything-batch');
  await locator('[aria-label="模型选项 1"]').first().click();
  const panel=locator('[data-mo-canvas-settings]').first();
  if(!await panel.locator('[data-mo-canvas-mode]').isVisible()) await panel.locator('summary').click();
  const mode=panel.locator('[data-mo-canvas-mode]');
  assert.equal(await mode.inputValue(),'auto');
  assert.equal(await panel.locator('[data-mo-canvas-field=images]').inputValue(),'16');
  await panel.scrollIntoViewIfNeeded();
  await snapshot('host-anything-capabilities');
  await mode.selectOption('manual');
  await panel.locator('[data-mo-canvas-field=images]').fill('3');
  await batch.click();
  assert.equal(await mode.inputValue(),'manual');
  assert.equal(await panel.locator('[data-mo-canvas-field=images]').inputValue(),'3');
  await mode.selectOption('inherit');
  await panel.locator('[data-mo-canvas-detect]').click();
  assert.equal(await mode.inputValue(),'auto');
  const [saved]=await Promise.all([
    page.waitForResponse(res=>res.url().includes('/mo-image/config') && ['PUT','POST'].includes(res.request().method())),
    page.getByRole('button',{name:'保存',exact:true}).last().click()
  ]);
  assert.ok(saved.ok());
  await batch.waitFor({state:'hidden'});
  const after=JSON.parse((await f.config())[0]);
  assert.deepEqual(after.active,before.active);
  const entry=after.providers.find(p=>p.id==='photo').modelOptions[imageModel];
  assert.deepEqual(entry.canvasCapabilities,{mode:'auto'});
  assert.equal(f.calls.length,0);
  console.log('Real Anything model options, batch matching, manual protection and configuration persistence passed.');
  await page.keyboard.press('Escape');
}
