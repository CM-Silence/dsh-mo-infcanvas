import assert from 'node:assert/strict';
import { LANGUAGES, READING_SECONDS } from '../lib/terms.js';
import { messages } from '../src/locale.js';

export async function hostAgreement(page,shot) {
  const dialog = page.locator('dialog.mi-terms[open]');
  await dialog.waitFor();
  const box = dialog.locator('input[type=checkbox]');
  assert.ok(!(await box.isChecked()));
  assert.ok(await dialog.locator('.mi-terms-accept').isDisabled());
  const seat = page.locator('[data-conversation-scroll]:has(.mi-locked) > [data-composer-seat]');
  await seat.waitFor({state:'attached'});
  assert.ok(!await seat.isVisible(), 'Native composer must be hidden before acceptance');
  await shot('host-agreement');
  await dialog.locator('.mi-terms-decline').click();
  const retry = page.locator('.mi-locked .mi-gate .mi-btn');
  await retry.waitFor();
  assert.ok(!await seat.isVisible(), 'Declining should keep the composer tucked away');
  await retry.click();
  await box.check();
  await dialog.locator('.mi-terms-accept:enabled').click({timeout:(READING_SECONDS+8)*1000});
  await dialog.waitFor({state:'detached'});
}

export async function checkAgreement({page,css,shot,btn}) {
  const dialog = css('dialog.mi-terms[open]');
  const agree = dialog.locator('.mi-terms-accept');
  const box = dialog.locator('input[type=checkbox]');
  const reopen = css('.mi-locked .mi-gate .mi-btn');
  const requests = [];
  const watch = request => {
    if (request.url().includes('/api/mo-infcanvas/')) requests.push(request.method()+' '+new URL(request.url()).pathname);
  };
  page.on('request',watch);
  await dialog.waitFor();
  assert.ok(!(await box.isChecked()));
  assert.ok(await agree.isDisabled());
  const paused = await dialog.locator('[role=timer]').innerText();
  await page.evaluate(()=>{
    Object.defineProperty(document,'hidden',{value:true,configurable:true});
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.waitForTimeout(1250);
  assert.equal(await dialog.locator('[role=timer]').innerText(),paused);
  await page.evaluate(()=>{
    delete document.hidden;
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await box.check();
  await agree.evaluate(button=>button.click());
  assert.ok(await agree.isDisabled());
  assert.equal(await css('.mi-stage,.mi-toolbar,.mi-assist').count(),0);
  await page.keyboard.press('Escape');
  await dialog.waitFor({state:'detached'});
  await reopen.waitFor();
  await page.keyboard.press('Shift+a');
  assert.equal(await css('.mi-menu,.mi-stage').count(),0);
  await reopen.click();
  await dialog.waitFor();
  assert.ok(!(await box.isChecked()));
  await dialog.locator('.mi-terms-decline').click();
  await reopen.waitFor();
  await reopen.click();
  await dialog.waitFor();
  await page.setViewportSize({width:340,height:420});
  for (const lang of [...LANGUAGES.slice(1),'zh']) {
    await page.evaluate(lang=>{
      document.documentElement.dataset.theme=lang==='fr'?'light':'dark';
      window.renderView(lang);
    },lang);
    await dialog.getByText(messages[lang].termsTitle,{exact:true}).waitFor();
    const frame = await dialog.boundingBox();
    assert.ok(frame.x>=0 && frame.y>=0 && frame.x+frame.width<=340 && frame.y+frame.height<=420,JSON.stringify(frame));
    assert.equal(await css('#tab').innerText(),'InfCanvas');
    assert.equal(await dialog.locator('article strong').count(),5);
    assert.equal(await dialog.locator('h3 > *').count(),0);
    assert.equal(await dialog.locator('article > p').count(),2);
    assert.ok(await dialog.locator('h3').evaluateAll(rows=>rows.every((row,i)=>row.innerText.startsWith((i+1)+'. '))));
    assert.ok(await dialog.evaluate(el=>[el,...el.querySelectorAll('header,article,footer')].every(
      part=>part.scrollWidth<=part.clientWidth+1 && (part.tagName==='ARTICLE' || part.scrollHeight<=part.clientHeight+1))),lang);
    assert.ok(await dialog.locator('article').evaluate(el=>el.clientHeight>=65 && el.scrollHeight>el.clientHeight),lang);
    if(lang==='fr') {
      await css('.mi-locked[data-theme=light]').waitFor();
      await shot('agreement-light');
    }
    assert.ok(await dialog.locator('strong').first().evaluate(el=>{
      const style=getComputedStyle(el);
      const [r,g,b]=style.color.match(/\d+/g).map(Number);
      const luminance=values=>values.map(c=>c/255).map(c=>c<=0.04045?c/12.92:Math.pow((c+0.055)/1.055,2.4))
        .reduce((sum,x,i)=>sum+x*[.2126,.7152,.0722][i],0);
      const fg=luminance([r,g,b]), bg=luminance(getComputedStyle(el.closest('dialog')).backgroundColor.match(/\d+/g).slice(0,3).map(Number));
      const contrast=(Math.max(fg,bg)+.05)/(Math.min(fg,bg)+.05);
      return r>g*1.35 && r>b*1.35 && Number(style.fontWeight)>=600 && contrast>=4.5;
    }));
    assert.equal(await dialog.locator('details, header small, header svg').count(),0);
    const examples = dialog.locator('section .mi-terms-example');
    assert.deepEqual(await examples.allTextContents(),[messages[lang].termsExampleCost,messages[lang].termsExampleService]);
    assert.ok(await examples.evaluateAll(rows=>rows.every(row=>{
      const detail = getComputedStyle(row.previousElementSibling);
      const example = getComputedStyle(row);
      return ['fontFamily','fontSize','fontWeight','lineHeight','color'].every(key=>detail[key]===example[key]);
    })),lang+' examples should match clause text');
    assert.equal(await dialog.locator('header').innerText(),messages[lang].termsTitle);
    assert.ok(!(await dialog.innerText()).includes('CM-Silence'));
    assert.ok((await dialog.locator('section').last().innerText()).includes('NOTICE'));
    assert.equal(await dialog.locator('input').count(),1);
    if (lang==='de') await shot('agreement-narrow');
  }
  await page.setViewportSize({width:1360,height:814});
  // Restart with an unchecked box. The timer alone must never unlock it.
  await dialog.locator('.mi-terms-decline').click();
  await reopen.click();
  await dialog.waitFor();
  const started=Date.now();
  await shot('agreement');
  await dialog.locator('[role=timer]').waitFor({state:'detached',timeout:(READING_SECONDS+5)*1000});
  assert.ok(Date.now()-started >= READING_SECONDS*1000-400);
  assert.ok(await agree.isDisabled());
  assert.ok(requests.every(req=>req==='GET /api/mo-infcanvas/agreement'),JSON.stringify(requests));
  await box.check();
  assert.ok(await agree.isEnabled());
  await box.uncheck();
  assert.ok(await agree.isDisabled());
  await box.check();
  // A failed acknowledgement must not open the editor. Retry explicitly.
  const pattern='**/api/mo-infcanvas/agreement*';
  await page.route(pattern,route=>route.fulfill({status:500,json:{code:'termsSaveError'}}),{times:1});
  await agree.click();
  await dialog.getByRole('alert').waitFor();
  assert.equal(await css('.mi-stage').count(),0);
  await agree.click();
  await css('.mi-projects').waitFor();
  assert.equal(await css('.mi-stage').count(),0);
  await page.evaluate(()=>window.renderView('zh','test-1'));
  await css('.mi-welcome').waitFor();
  page.off('request',watch);
  await page.reload();
  await css('.mi-welcome').waitFor();
  assert.equal(await dialog.count(),0);
  await btn('更多操作',css('.mi-toolbar')).click();
  await css('.mi-menu-more .mi-menu-row').filter({hasText:'查看用户协议'}).click();
  await dialog.waitFor();
  assert.equal(await dialog.locator('input,[role=timer],.mi-terms-accept').count(),0);
  await page.keyboard.press('Escape');
  await dialog.waitFor({state:'detached'});
  console.log('Agreement checks passed. All locales, visible delay, refusal, retry, reload and later review.');
}
