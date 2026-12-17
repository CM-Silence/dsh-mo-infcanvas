import assert from 'node:assert/strict';
import test from 'node:test';
import {curve, wireRouter} from '../src/layout.js';
import {cardInView,pointInView,viewportCells} from '../src/viewport.js';
import {createNode,MAX_ZOOM,MIN_ZOOM} from '../lib/graph.js';

test('overscan bounds contain each visible corner through fractional pans and zoom',()=>{
  const size={width:1360,height:814};
  for(const z of [MIN_ZOOM,.52,1,1.2,MAX_ZOOM]) for(const x of [-18000.5,0,48.7,2222]) {
    const view={x,y:-x,z};
    const bounds=viewportCells(view,size);
    for(const px of [0,size.width]) for(const py of [0,size.height])
      assert.ok(pointInView(bounds,{x:(px-x)/z,y:(py+x)/z}));
    const partial=createNode('text','source',{x:bounds.left-180,y:bounds.top-30});
    assert.equal(cardInView(bounds,partial),true);
    assert.equal(cardInView(bounds,{...partial,x:bounds.left-400}),false);
    assert.equal(cardInView(null,partial),true);
  }
});

test('long crossing curves keep the original midpoint and bounded geometry with offscreen endpoints',()=>{
  const box={left:-500,right:500,top:-500,bottom:500};
  for(const direction of [1,-1]) {
    const a={x:-direction*200,y:-59000},b={x:direction*200,y:59000};
    const path=curve(a,b,box);
    assert.match(path,/ 0,0 C/);
    const values=path.match(/-?[\d.]+(?:e[-+]?\d+)?/gi).map(Number);
    assert.ok(values.every(n=>Math.abs(n)<=1500));
    assert.equal(curve({...a,x:1800},{...b,x:1700},box),'');
  }
  const a={x:40,y:32},b={x:180,y:83};
  assert.equal(curve(a,b,box),curve(a,b));
});

test('offscreen sockets can route through a visible lane past an intervening card',()=>{
  const blocker=createNode('text','source',{x:0,y:10});
  const a={x:-2000,y:30},b={x:2900,y:35};
  const clip={left:-100,right:500,top:-50,bottom:0};
  const {path,x,y}=wireRouter([blocker],undefined,clip)(a,b);
  assert.equal(path,'M-100,-8 H500');
  assert.deepEqual({x,y},{x:450,y:-8});
  assert.equal(wireRouter([blocker],undefined,{...clip,top:600,bottom:900})(a,b).path,'');
});
