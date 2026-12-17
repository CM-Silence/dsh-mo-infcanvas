import assert from 'node:assert/strict';

export async function checkMenu({page,css,shot,waitSave}) {
  const category = key => css('.mi-menu-add [data-category="'+key+'"]');
  const root = css('.mi-menu-add');
  const panel = root.locator('.mi-add-main');
  const child = root.locator('.mi-add-sub');
  const search = root.locator('input');
  const back = root.locator('.mi-add-back');
  const press = key => page.keyboard.press(key);
  const open = async (x,y) => {
    await page.mouse.click(x,y,{button:'right'});
    await root.waitFor();
    await search.waitFor();
  };
  async function inside(el) {
    const rect = await el.boundingBox();
    const {width,height} = page.viewportSize();
    assert.ok(rect.x >= 5 && rect.y >= 47+5 && rect.x+rect.width <= width-5 && rect.y+rect.height <= height-5,
      'Menu outside '+width+' × '+height+': '+JSON.stringify(rect));
    return rect;
  }
  const session = id => page.evaluate(id=>window.renderView('zh',id),id);
  await session('menu-check');
  await css('.mi-welcome').waitFor();
  await open(267,220);
  assert.deepEqual(await root.locator('[data-category]').evaluateAll(all=>all.map(x=>x.dataset.category)),
    ['nodes','sources','processors','dataTools','math','numberCompare','logic','conditions','controlFlow','localMedia']);
  assert.equal(await root.locator('[data-node-role]').count(),0);
  const origin = await search.boundingBox();
  await category('processors').hover();
  await child.waitFor();
  assert.equal(await child.locator('[data-node-role]').count(),5);
  assert.ok((await inside(child)).x > (await inside(panel)).x);
  await child.locator('[data-node-role=join]').hover();
  assert.deepEqual(await search.boundingBox(),origin);
  await press('Escape');
  await child.waitFor({state:'detached'});
  assert.ok(await category('processors').evaluate(el=>el===document.activeElement));
  await press('ArrowDown');
  await press('ArrowRight');
  await child.waitFor();
  assert.ok(await child.locator('[data-node-role=list]').evaluate(el=>el===document.activeElement));
  await press('ArrowLeft');
  assert.ok(await category('dataTools').evaluate(el=>el===document.activeElement));
  await press('Enter');
  await child.waitFor();
  await search.fill('json');
  await child.waitFor({state:'detached'});
  assert.deepEqual(await search.boundingBox(),origin);
  assert.equal(await root.locator('[data-node-role=pickJson]').count(),1);
  await search.fill('zz-nothing');
  await root.getByText('无匹配项').waitFor();
  await search.fill('');
  await category('localMedia').waitFor();
  await press('Escape');
  await root.waitFor({state:'detached'});

  await open(1305,691);
  await category('localMedia').click();
  assert.equal(await child.locator('button').count(),6);
  const left = await inside(child);
  const right = await inside(panel);
  assert.ok(left.x+left.width <= right.x+1);
  const fixed = await search.boundingBox();
  await search.fill('text');
  const list = root.locator('.mi-add-list');
  await list.evaluate(el=>{el.scrollTop=el.scrollHeight;});
  assert.deepEqual(await search.boundingBox(),fixed);
  await inside(panel);
  await press('Escape');
  await root.waitFor({state:'detached'});

  // A short, horizontally scrolled DSH panel drills down in the same space.
  await page.setViewportSize({width:365,height:380});
  await css('#view').evaluate(el=>{el.scrollLeft=el.scrollWidth;});
  assert.ok(await css('#view').evaluate(el=>el.scrollLeft>0));
  await open(309,133);
  await inside(panel);
  await category('localMedia').click();
  await back.waitFor();
  assert.equal(await child.count(),0);
  assert.equal(await root.locator('[data-node-role]').count(),6);
  await inside(panel);
  await back.click();
  await category('processors').click();
  await press('Escape');
  await category('processors').waitFor();
  await press('Escape');
  await root.waitFor({state:'detached'});
  await page.setViewportSize({width:1360,height:814});
  await css('.mi-stage').focus();
  await page.mouse.move(765,186);
  await press('Shift+a');
  await search.fill('文稿');
  await press('Enter');
  await css('.mi-node[data-role=document]').waitFor();
  await waitSave();
  await open(178,252);
  await category('canvasActions').click();
  assert.equal(await child.locator('button').count(),3);
  await category('logic').hover();
  await child.locator('[data-node-role=xor]').waitFor();
  assert.equal(await child.locator('[data-node-role]').count(),7);
  await shot('menu-ops');
  await category('dataTools').hover();
  await child.locator('[data-node-role=table]').waitFor();
  await shot('menu');
  await page.mouse.click(1123,680);
  await root.waitFor({state:'detached'});
  await css('.mi-stage').focus();
  await press('?');
  await css('.mi-dialog-shortcuts .mi-use-hint').waitFor();
  await press('Escape');
  await session('test-1');
  await css('.mi-welcome').waitFor();
  console.log('Menu checks passed. Hover, click, keyboard, search, scrolling, edge positions and compact mode.');
}
