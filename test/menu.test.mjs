import assert from 'node:assert/strict';
import test from 'node:test';
import { nodeGroups, placeMenu, searchRows } from '../src/node-menu.js';
import { createNode, MEDIA, TYPES } from '../lib/graph.js';
import { roles,specFor } from '../lib/tools.js';
import { messages } from '../src/locale.js';

const catalog = {
  models:[
    {kind:'image',model:'still',providerId:'a',inputs:{text:{max:1}}},
    {kind:'audio',model:'voice',providerId:'b',inputs:{text:{max:1},audio:{max:1,local:true}}},
    {kind:'video',model:'film',providerId:'c',inputs:{text:{max:1},image:{max:1,local:true}}},
    {kind:'video',model:'disabled',providerId:'d',inputs:{video:{local:true}},unavailable:true}
  ],presets:{image:[{id:'fixed',content:'No slot'}]}
};
const node=(kind,role='source')=>createNode(kind,role,{x:0,y:0},catalog);
function matches(n,side,kind,port=kind,count=0) {
  const editor={catalog,getNode:()=>n,edgesFor:()=>Array(count)};
  return nodeGroups(editor,{side,id:n?.id,kind,port}).flatMap(group=>group.rows.map(row=>row.key));
}

test('the menu categories expose every node once and remain searchable in all languages',()=>{
  const groups=nodeGroups({});
  assert.deepEqual(groups.map(g=>g.key),['nodes','sources','processors','dataTools','math','numberCompare','logic','conditions','controlFlow','localMedia']);
  const rows=groups.flatMap(g=>g.rows);
  assert.deepEqual(rows.map(item=>item.key).sort(),[
    ...MEDIA.map(k=>k+'Node'),...TYPES.map(k=>k+'Source'),'join','format',...roles.filter(role=>!specFor({role}).variable)
  ].sort());
  for (const dictionary of Object.values(messages)) {
    const t=key=>dictionary[key];
    for (const row of rows) {
      assert.ok(t(row.key) && t(row.group));
      assert.ok(searchRows(rows,t(row.key),t).includes(row));
    }
    assert.deepEqual(searchRows(rows,'jSoN',t).map(row=>row.key),['pickJson']);
  }
  assert.deepEqual(searchRows(rows,'  本地   视频 ',k=>messages.zh[k]).map(row=>row.key),['still']);
});

test('wire-to-menu filtering follows the active model, type, local files, occupied ports and fixed presets',()=>{
  const image=node('image');
  assert.deepEqual(matches(image,'out','image'),['videoNode','resize','collage','compare','palette']);
  image.url='https://example.org/image.png';
  assert.deepEqual(matches(image,'out','image'),['videoNode']);
  assert.deepEqual(matches(node('video'),'out','video'),['still']);
  assert.deepEqual(matches(node('audio'),'out','audio'),['audioNode','trimAudio']);
  assert.deepEqual(matches(null,'in','text'),[]);
  const text=matches(node('text'),'out','text');
  assert.ok(text.includes('join') && text.includes('replaceText') && !text.includes('compare'));
  assert.ok(!text.some(key=>key.endsWith('Source')));
  const target=node('image','generate');
  assert.deepEqual(matches(target,'in','image'),[]);
  assert.ok(matches(target,'in','text').includes('document'));
  assert.deepEqual(matches(target,'in','text','text',1),[]);
  target.presetId='fixed';
  assert.deepEqual(matches(target,'in','text'),[]);
  assert.deepEqual(matches(node('image','still'),'in','video'),['videoNode','videoSource']);
  assert.deepEqual(matches(node('image','resize'),'in','image'),['imageNode','imageSource','resize','collage','compare','still']);
});

test('menu placement stays inside the visible scrolled region at each corner and with limited height',()=>{
  const left=104,top=48;
  for (const width of [275,340,480,499,500,558,688,958,1360]) {
    for (const height of [178,360,814]) {
      for (const x of [-100,left,210,367,520,989,1900]) {
        for (const y of [-10,150,945]) {
          const result=placeMenu({x,y},{left,top,width,height},386);
          const {left:px,top:py,width:w,maxHeight,panelHeight,compact,flip}=result;
          assert.ok(px>=left+6 && py>=top+6);
          assert.ok(px+w<=left+width-6 && py+panelHeight<=top+height-6);
          assert.equal(compact,width<500);
          assert.ok(panelHeight>0 && panelHeight<=maxHeight);
          if(!compact) assert.ok(flip ? px-w>=left+6 : px+2*w<=left+width-6);
        }
      }
    }
  }
});

test('operator symbols and names resolve to one operation in every language',()=>{
  const rows=nodeGroups({}).flatMap(g=>g.rows);
  const cases={'+':'sum','-':'subtract','/':'divide','*':'multiply','>':'greater','>=':'greaterEqual',
    '<':'less','<=':'lessEqual','=':'equal','!=':'notEqual','!':'not','&&':'and','||':'or','XOR':'xor',
    'NOT':'not','**':'power','异或':'xor','与':'and','非':'not'};
  for(const language of Object.values(messages)) for(const [query,role] of Object.entries(cases)){
    const found=searchRows(rows,query,key=>language[key]);
    assert.deepEqual(found.map(n=>n.role),[role],query);
  }
});
