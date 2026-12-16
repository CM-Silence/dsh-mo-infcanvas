import test from 'node:test';
import assert from 'node:assert/strict';
import { createNode, emptyBoard, inspect, readBoard, planRun, requestFor, uid, modelPatch, connectionIssue } from '../lib/graph.js';
import { fieldList, toolValue, enumBinding } from '../lib/fields.js';
import { specFor, conversionRole, resizeOperands, roles } from '../lib/tools.js';
import { compileWorkflow } from '../lib/workflows.js';
import { Editor } from '../src/editor.js';
import { widthOf, heightOf, socketPoint } from '../src/layout.js';
import { nodeGroups } from '../src/node-menu.js';

const model={kind:'image',providerId:'studio',model:'A',name:'A',canGenerate:true,inputs:{text:{max:1}},
  sizes:['512x512','1024x1024'],quality:['standard','high'],negative:true,
  options:{a:{type:'enum',choices:['A','B','C']},b:{type:'string',choices:['A','B','C']},
    n:{type:'number',min:0,max:50},fixed:{type:'bool'},mode:{type:'int',choices:[1,2,3]}}};
const other={...model,model:'B'}, copy={...model,providerId:'test'};
const catalog={models:[model,other,copy],active:{},presets:{}};
const pin=(n,side,port,kind=n.kind)=>({id:n.id,side,port:port||kind,kind});
const wire=(a,b,port)=>({id:uid(),kind:a.kind,from:a.id,to:b.id,port});
function setup(t) {
  const editor=new Editor(uid(),{});
  editor.set({catalog,gate:''});
  t.after(()=>{clearTimeout(editor.timer);clearTimeout(editor.toastTimer)});
  const add=(role,params={},x=editor.board.nodes.length*430,y=0)=>{
    const kind=specFor({role})?.kind || (role==='generate'?'image':'text');
    const n=createNode(kind,role,{x,y},catalog);
    if(n.params) Object.assign(n.params,params);
    else n.prompt='Sunset';
    assert.ok(editor.change({...editor.board,nodes:[...editor.board.nodes,n]}));
    return n;
  };
  const link=(a,b,port,kind=a.kind,reverse=false)=>{
    const out=pin(a,'out'),input=pin(b,'in',port,kind);
    if(reverse)editor.link(input,out);else editor.link(out,input);
  };
  const value=n=>toolValue(editor.graph,editor.getNode(n.id)).text;
  const patch=(n,key,v)=>editor.patch(n.id,{params:{...editor.getNode(n.id).params,[key]:v}});
  return {editor,add,link,patch,value};
}

test('Anything field typing uses finite options, numeric and boolean specifications and negative prompt aliases',()=>{
  const fields=fieldList({...model,options:{...model.options,negative_prompt:{type:'string'},negativePrompt:{type:'text'},
    style:{type:'text',labelZh:'反向提示词'},noise:{type:'int'},seed:{type:'float'}}},{});
  const map=Object.fromEntries(fields.map(f=>[f.port,f.kind]));
  assert.deepEqual(map,{size:'enum',quality:'enum',negative:'text','option:a':'enum','option:b':'enum','option:n':'number',
    'option:fixed':'boolean','option:mode':'enum','option:negative_prompt':'text','option:negativePrompt':'text',
    'option:style':'text','option:noise':'number','option:seed':'number'});
  assert.deepEqual(fields.filter(f=>f.multiline).map(f=>f.port),['negative','option:negative_prompt','option:negativePrompt','option:style']);
  assert.ok(!fieldList(model,{presetId:'fixed'}).some(f=>f.port==='negative'));
});

test('enum identity includes media kind, provider, model and port. Switching back restores the edge',t=>{
  const {editor,add,link,patch}=setup(t);
  const a=add('generate'),b=add('generate'),text=add('source');
  const entry=editor.add('enum','ifEnum',{x:-500,y:60},pin(a,'in','option:a','enum'));
  assert.deepEqual(entry.binding,enumBinding(model,'option:a'));
  assert.equal(entry.params.b,'A');
  patch(entry,'b','C');
  link(entry,b,'option:a');
  assert.equal(editor.board.edges.length,2);
  assert.equal(requestFor(a,editor.graph).options.a,'C');
  for(const port of ['option:b','quality','size']) {
    link(entry,a,port);
    assert.equal(editor.state.toast.code,'wrongEnum');
    link(text,a,port,'enum');
    assert.equal(editor.state.toast.code,'wrongType');
  }
  assert.equal(editor.board.edges.length,2);
  const edge=editor.board.edges[1];
  for(const m of [other,copy]) {
    editor.patch(b.id,modelPatch(m));
    assert.equal(editor.graph.invalid.get(edge.id),'wrongEnum');
    assert.throws(()=>planRun(editor.board,catalog,[b.id]),{code:'wrongEnum'});
  }
  editor.patch(b.id,modelPatch(model));
  assert.equal(editor.graph.invalid.size,0);
  const board=readBoard(JSON.parse(JSON.stringify(editor.board)));
  assert.equal(requestFor(b,inspect(board,catalog)).options.a,'C');
  assert.deepEqual(requestFor(b,editor.graph).references,[]);
  const latest=inspect(board,{...catalog,models:[{...model,options:{a:{type:'enum',choices:['A']}}}]});
  assert.equal(latest.invalid.get(edge.id),'badOption');
  assert.equal(inspectionWithoutModel().issues.get(entry.id),'missingEnum');
  function inspectionWithoutModel(){return inspect(board,{...catalog,models:[]});}
});

test('numeric and boolean scalars, including zero and false, reach only model options',t=>{
  const {editor,add,link}=setup(t);
  const image=add('generate'),zero=add('subtract',{a:'4',b:'4'}),off=add('and');
  link(zero,image,'option:n'); link(off,image,'option:fixed');
  const choice=editor.add('enum','ifEnum',{x:22,y:690},pin(image,'in','option:mode','enum'));
  assert.equal(choice.params.b,'1');
  const req=requestFor(image,editor.graph);
  assert.deepEqual(req.options,{n:0,fixed:false,mode:1});
  assert.deepEqual(req.references,[]);
  assert.deepEqual(planRun(editor.board,catalog,[image.id]),[image.id]);
});

test('automatic adapters work in either direction, save and undo atomically, and never appear in a menu',t=>{
  const {editor,add,link,patch,value}=setup(t);
  const flag=add('not'),calc=add('multiply',{b:'12'}),text=add('document');
  link(flag,calc,'a','number',true);
  const adapter=editor.board.nodes.at(-1);
  assert.equal(adapter.role,'booleanNumber');
  assert.equal(value(calc),'12');
  assert.ok(widthOf(adapter)<60 && heightOf(adapter,editor.graph)<32);
  assert.equal(socketPoint(adapter,'out').x,adapter.x+widthOf(adapter));
  assert.ok(adapter.x>flag.x+widthOf(flag) && adapter.x+widthOf(adapter)<calc.x);
  editor.history();
  assert.equal(editor.board.nodes.length,3);
  assert.equal(editor.board.edges.length,0);
  editor.history(true);
  link(flag,text,'text','text');
  assert.equal(value(text),'true');
  patch(flag,'a','true');
  assert.equal(value(calc),'0');assert.equal(value(text),'false');
  const round=readBoard(JSON.parse(JSON.stringify(editor.board)));
  assert.equal(inspect(round,catalog).invalid.size,0);
  assert.ok(nodeGroups(editor).every(g=>g.rows.every(r=>!specFor(r)?.auto)));
  assert.ok(roles.every(r=>!specFor({role:r}).auto));
  assert.ok(!conversionRole('enum','text') && !conversionRole('text','enum'));
  const count=editor.board.nodes.length;
  link(calc,calc,'b');
  assert.equal(editor.state.toast.code,'cycle');
  assert.equal(editor.board.nodes.length,count);
});

test('automatic conversions validate text again after edits, and do not mutate the graph on invalid drop',t=>{
  const {editor,add,link,value}=setup(t);
  const s=add('source'),n=add('sum',{b:'1'}),b=add('not'),dst=add('document');
  link(s,n,'a','number');
  assert.equal(editor.board.edges.length,0);
  editor.patch(s.id,{prompt:'-2'});
  link(s,n,'a','number');link(n,b,'a','boolean');link(b,dst,'text','text');
  assert.equal(value(dst),'false');
  editor.patch(s.id,{prompt:'-1'});
  assert.equal(value(dst),'true');
  editor.patch(s.id,{prompt:'a cat'});
  assert.throws(()=>planRun(editor.board,catalog,[dst.id]));
  assert.ok(editor.graph.issues.size);
});

test('comparisons, boolean operations, switches and enum branches are typed and lazy',t=>{
  const {editor,add,link,patch,value}=setup(t);
  const a=add('greaterEqual',{a:'3',b:'3'});
  const gate=add('xor',{b:'false'});
  link(a,gate,'a');
  assert.equal(value(gate),'true');
  const b=add('ifNumber',{a:'8',b:'2'}),out=add('generate');
  link(gate,b,'condition'); link(b,out,'option:n');
  assert.equal(requestFor(out,editor.graph).options.n,8);
  patch(gate,'b','true');
  assert.equal(requestFor(out,editor.graph).options.n,2);
  const branch=add('ifText',{b:'safe'}),paid=add('writeText',{text:'run'}),image=add('generate');
  link(gate,branch,'condition');link(paid,branch,'a');link(branch,image,'text');
  assert.deepEqual(planRun(editor.board,catalog,[image.id]),[image.id]);
  assert.equal(requestFor(image,editor.graph).prompt,'safe');
  patch(gate,'b','false');
  assert.deepEqual(planRun(editor.board,catalog,[image.id]),[paid.id,image.id]);
  const choice=editor.add('enum','ifEnum',{x:300,y:800},pin(out,'in','quality','enum'));
  patch(choice,'a','high');link(gate,choice,'condition');
  assert.equal(requestFor(out,editor.graph).quality,'high');
  patch(gate,'b','true');
  assert.equal(requestFor(out,editor.graph).quality,'standard');
  assert.equal(editor.graph.invalid.size,0);
});

test('only current operator roles and matching input kinds can be saved',()=>{
  const n=createNode('number','sum',{x:0,y:0},catalog);
  const dst=createNode('boolean','and',{x:360,y:0},catalog);
  const board={...emptyBoard(),nodes:[n,dst],edges:[wire(n,dst,'a')]};
  assert.throws(()=>readBoard(board),{code:'badGraph'});
  assert.equal(connectionIssue(inspect(board,catalog),catalog,n.id,dst.id,'number','a'),'wrongType');
  for(const role of ['numberValue','booleanValue','enumValue','math','logic','numberCompare']) {
    assert.equal(specFor({role}),undefined);
    assert.throws(()=>readBoard({...emptyBoard(),nodes:[{...n,role}]}),{code:'badGraph'});
  }
});

test('assistant cannot bind an enum to the wrong provider or a different field',()=>{
  const src={id:'v',kind:'enum',role:'ifEnum',binding:enumBinding(model,'option:a'),fields:[{port:'b',value:'B'}]};
  const img={id:'out',kind:'image',prompt:'Test',providerId:model.providerId,model:model.model};
  const make=port=>compileWorkflow({nodes:[src,img],edges:[{from:'v',to:'out',port}]},emptyBoard(),catalog);
  assert.throws(()=>make('option:b'));
  assert.equal(make('option:a').nodes[0].params.b,'B');
  src.binding.providerId=copy.providerId;
  assert.throws(()=>make('option:a'));
});

test('assistant and manual links both insert implicit adapters. Disconnect and undo preserve shared outputs',t=>{
  const draft=compileWorkflow({nodes:[
    {id:'flag',kind:'boolean',role:'not',fields:[{port:'a',value:'false'}]},
    {id:'img',kind:'image',prompt:'Sunrise'}
  ],edges:[{from:'flag',to:'img',port:'option:n'}]},emptyBoard(),catalog);
  const adapter=draft.nodes.find(n=>specFor(n)?.auto);
  assert.equal(adapter.role,'booleanNumber');
  const {editor,add,link}=setup(t);
  editor.set({board:{...emptyBoard(),...draft}});
  assert.equal(requestFor(draft.nodes[1],editor.graph).options.n,1);
  const second=add('generate');
  link(adapter,second,'option:n');
  editor.unlink(pin(second,'in','option:n','number'));
  assert.equal(editor.board.edges.length,2);
  assert.ok(editor.getNode(adapter.id));
  editor.unlink(pin(draft.nodes[1],'in','option:n','number'));
  assert.equal(editor.board.edges.length,0);
  assert.equal(editor.getNode(adapter.id),undefined);
  editor.history();
  assert.equal(editor.board.edges.length,2);
  assert.equal(editor.graph.invalid.size,0);
});

test('every arithmetic and comparison operator accepts ordered inputs and flags a zero divisor anywhere',t=>{
  const {add,value,editor}=setup(t);
  const numbers={a:'12',b:'3',c:'2'};
  const expected={sum:'17',subtract:'7',multiply:'72',divide:'2',modulo:'0',min:'2',max:'12',
    greater:'true',greaterEqual:'true',equal:'false',notEqual:'true',less:'false',lessEqual:'false'};
  for(const [role,result] of Object.entries(expected)) assert.equal(value(add(role,numbers)),result,role);
  assert.equal(value(add('power',{a:'2',b:'3',c:'2'})),'64');
  assert.equal(value(add('less',{a:'2',b:'3',c:'1'})),'false');
  assert.equal(value(add('lessEqual',{a:'2',b:'2',c:'7'})),'true');
  assert.equal(value(add('equal',{a:'3.0',b:'3',c:'3'})),'true');
  assert.equal(value(add('notEqual',{a:'1',b:'2',c:'2'})),'false');
  for(const role of ['divide','modulo']) {
    const n=add(role,{...numbers,c:'0'});
    assert.equal(editor.graph.issues.get(n.id),'zeroDivisor');
    assert.throws(()=>planRun(editor.board,catalog,[n.id]),{code:'zeroDivisor'});
  }
  const invalid=add('power',{a:'-1',b:'0.5'});
  assert.equal(editor.graph.issues.get(invalid.id),'badOption');
});

test('boolean operations follow all three-input truth tables, including odd parity',t=>{
  const {add,value}=setup(t);
  for(let flags=0;flags<8;flags++) {
    const [a,b,c]=[1,2,4].map(i=>!!(flags&i));
    const p={a:String(a),b:String(b),c:String(c)};
    const odd=[a,b,c].filter(Boolean).length%2===1;
    for(const [role,expected] of Object.entries({and:a&&b&&c,or:a||b||c,nand:!(a&&b&&c),
      nor:!(a||b||c),xor:odd,xnor:!odd})) assert.equal(value(add(role,p)),String(expected),role+' '+flags);
    assert.equal(value(add('not',{a:p.a})),String(!a));
  }
});

test('changing operand count preserves wires and literals across undo, reload and bounds checks',t=>{
  const {editor,add,link,patch,value}=setup(t);
  const src=add('multiply',{a:'6',b:'7'}),n=add('sum',{a:'10',b:'2'});
  editor.changeOperands(n.id,1);
  patch(n,'c','8');
  assert.equal(value(n),'20');
  link(src,n,'c');
  assert.equal(value(n),'54');
  const round=readBoard(JSON.parse(JSON.stringify(editor.board)));
  assert.deepEqual(round,editor.board);
  const op=round.nodes[1], idx=inspect(round,catalog);
  const y=(port)=>socketPoint(op,'in',port,idx).y;
  assert.equal((y('a')+y('c'))/2,socketPoint(op,'out','number',idx).y);
  assert.equal(toolValue(idx,op).text,'54');
  editor.changeOperands(n.id,-1);
  assert.equal(value(n),'54','cannot remove a wired port');
  editor.unlink(pin(n,'in','c'));
  assert.equal(value(n),'20');
  editor.changeOperands(n.id,-1);
  assert.equal(value(n),'12');
  editor.history();
  assert.equal(value(n),'20');
  editor.history();
  assert.equal(value(n),'54');
  assert.equal(editor.board.edges.length,1);
  const not=add('not');
  assert.throws(()=>resizeOperands(not,2));
  for(const count of [1,27,-5,2.9]) assert.throws(()=>resizeOperands(n,count));
  const full={...n,params:resizeOperands(n,26)};
  assert.equal(specFor(full).inputs.at(-1).key,'z');
  assert.deepEqual(readBoard({...emptyBoard(),nodes:[full]}).nodes,[full]);
  for(const params of [{a:'3',b:'1',d:'3'},{...full.params,xx:'4'},{a:'1'},{a:'1',op:'+'}]) {
    assert.throws(()=>readBoard({...emptyBoard(),nodes:[{...n,params}]}),{code:'badGraph'});
  }
});

test('assistant infers the last port for literals and wires, including conversions on extra inputs',()=>{
  const spec={nodes:[
    {id:'check',kind:'boolean',role:'greater',fields:[{port:'a',value:'3'},{port:'b',value:'1'}]},
    {id:'total',kind:'number',role:'sum',fields:[{port:'a',value:'7'},{port:'c',value:'2'}]},
    {id:'target',kind:'image',model:'A',providerId:'studio',prompt:'Sunset',
      fields:[{port:'option:fixed',value:'false'},{port:'option:a',value:'B'}]}
  ],edges:[{from:'check',to:'total',port:'d'},{from:'total',to:'target',port:'option:n'}]};
  const graph=compileWorkflow(spec,emptyBoard(),catalog);
  assert.deepEqual(Object.keys(graph.nodes[1].params),['a','b','c','d']);
  assert.equal(graph.nodes[3].role,'booleanNumber');
  assert.deepEqual(requestFor(graph.nodes[2],inspect(graph,catalog)).options,{n:10,fixed:false,a:'B'});
  for(const port of ['aa','A','c','op','1']) {
    spec.edges[0].port=port;
    assert.throws(()=>compileWorkflow(spec,emptyBoard(),catalog));
  }
});

test('a drop on plus adds an operand and any conversion in one change, without leftovers on failure',t=>{
  const {editor,add,value}=setup(t);
  const n=add('sum',{a:'1',b:'3'}), bool=add('not'), txt=add('source');
  const attach=from=>editor.link(pin(from,'out'),{id:n.id,side:'in',append:true});
  const before=editor.board;
  attach(txt);
  attach(n);
  assert.equal(editor.board,before);
  attach(bool);
  assert.equal(value(n),'5');
  assert.equal(editor.board.nodes.at(-1).role,'booleanNumber');
  assert.equal(editor.board.edges.at(-1).port,'c');
  editor.history();
  assert.deepEqual(editor.board,before);
  editor.history(true);
  assert.equal(value(n),'5');
  assert.equal(readBoard(editor.board).edges.length,2);
});

test('implicit ports skip explicitly wired operands and local values in assistant drafts',()=>{
  const nodes=[
    {id:'n',kind:'number',role:'sum',fields:[{port:'a',value:'1'}]},
    {id:'m',kind:'number',role:'sum',fields:[{port:'a',value:'2'}]},
    {id:'total',kind:'number',role:'sum',fields:[{port:'a',value:'4'}]}
  ];
  const edges=[{from:'n',to:'total'},{from:'m',to:'total'},{from:'n',to:'total',port:'b'}];
  const graph=compileWorkflow({nodes,edges},emptyBoard(),catalog);
  assert.deepEqual(graph.edges.map(e=>e.port),['c','d','b']);
  assert.equal(toolValue(inspect(graph,catalog),graph.nodes[2]).text,'8');
  assert.throws(()=>compileWorkflow({nodes,edges:Array(26).fill(edges[0])},emptyBoard(),catalog));
});
