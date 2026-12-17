import test from 'node:test';
import assert from 'node:assert/strict';
import {boxCoords,dimensions,layoutSizes,maxLayoutItems,readLayout,suggestBox,toBox,translateBox,writeLayout} from '../lib/layout-prompt.js';

test('suggested areas avoid a title when possible and still round-trip on odd image sizes',()=>{
  const title={rect:[.1,.2,.9,.4]};
  const next=suggestBox([title]);
  assert.ok(next[1]>.4);
  const size=dimensions('1025x769');
  const layout=readLayout('dawn',size);
  layout.items.push({label:'object',caption:'view',rect:[0,0,1,1]});
  const json=writeLayout(layout,size);
  assert.equal(writeLayout(readLayout(json,size),size),json);
  assert.ok(suggestBox(layout.items).every(v=>v>=0 && v<=1));
});

test('layout prompt conversion uses centered yxyx coordinates and preserves extra structured fields',()=>{
  const size=dimensions('1024x768');
  const layout=readLayout('blue hour',size);
  const rect=boxCoords([.75,.25],[.125,.875]);
  assert.deepEqual(toBox(rect,size),[-192,-384,288,256]);
  assert.deepEqual(toBox(rect,dimensions('2048x1536')),[-384,-768,576,512]);
  assert.deepEqual(toBox(translateBox(rect,1,-1),size),[-384,-128,96,512]);
  layout.items.push({rect,caption:'white title',text:'风',label:'text',meta:{palette:['white']}});
  layout.extra.composition='left';
  layout.summary.meta=['cover'];
  const json=writeLayout(layout,size);
  const parsed=JSON.parse(json);
  assert.deepEqual(parsed.items[0],{palette:['white'],label:'text',caption:'white title',text:'风',bbox:[-192,-384,288,256]});
  assert.deepEqual(parsed.summary,{meta:['cover'],canvas:'single',caption:'blue hour'});
  assert.equal(parsed.bbox_format,'yxyx');
  assert.equal(parsed.bbox_coord_space,'abs_centralized');
  assert.deepEqual(JSON.parse(writeLayout(readLayout(json,size),size)),parsed);
  assert.equal(readLayout(json,dimensions('320x256')),undefined);
});

test('layout UI rejects malformed prompts, invalid areas and disallowed model sizes without losing their contents',()=>{
  const size=dimensions('1024x1024');
  for(const bad of ['{}','{','{"summary":{"caption":"a"}}','{"items":[],"summary":null}']) assert.equal(readLayout(bad,size),undefined);
  assert.equal(dimensions('auto'),undefined);
  assert.deepEqual(layoutSizes({sizes:['auto','512x512','768x512']},'640x384'),['512x512','768x512']);
  assert.equal(layoutSizes({customSize:true},'640x384')[0],'640x384');
  const example=readLayout('forest',size);
  assert.equal(writeLayout(example,size),undefined);
  const item={rect:[0,0,.5,.5],caption:'',label:'text'};
  example.items.push(item);
  assert.equal(writeLayout(example,size),undefined);
  item.caption='title';
  assert.equal(writeLayout(example,size),undefined);
  item.text='sunrise';
  assert.ok(writeLayout(example,size));
  for(const rect of [[0,0,0,1],[1,1,0,0],[0,0,.00001,.00001],[-1,0,1,1]]) {
    assert.equal(writeLayout({...example,items:[{...item,rect}]},size),undefined);
  }
  assert.equal(writeLayout({...example,items:Array(maxLayoutItems+1).fill(item)},size),undefined);
});
