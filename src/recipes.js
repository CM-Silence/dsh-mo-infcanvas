import { createNode, emptyBoard, inspect, modelForLink, modelPatch, preferredModel, readBoard, uid } from '../lib/graph.js';
import { controlLink, ENTRY, mainStart } from '../lib/control.js';
import { compileWorkflow } from '../lib/workflows.js';
import { bounds, fit } from './layout.js';
import { framed } from './sections.js';

// The layouts leave room for the previews that appear after the first run.
// Model choices are resolved locally, when a template is first opened.
export function imageToVideo(catalog,t,editing) {
  const text=createNode('text','source',{x:0,y:0},catalog);
  const image=createNode('image','generate',{x:402,y:0},catalog);
  const video=createNode('video','generate',{x:804,y:0},catalog);
  const start=preferredModel(catalog,'image',m=>m.canGenerate && m.inputs.text);
  const finish=modelForLink(catalog,'video',image);
  if((!start || !finish) && !editing) throw Object.assign(new Error('noTemplate'),{code:'noTemplate'});
  Object.assign(image,modelPatch(start),{presetId:''});
  Object.assign(video,modelPatch(finish),{presetId:'',prompt:t('sampleMotion')});
  text.prompt=t('sampleDay');
  return {nodes:[text,image,video],edges:[
    {id:uid(),from:text.id,to:image.id,kind:'text',port:'text'},
    {id:uid(),from:image.id,to:video.id,kind:'image',port:'image'}
  ],exec:[controlLink(uid(),ENTRY,image.id),controlLink(uid(),image.id,video.id)]};
}

export function makeRecipe(key,t,editor,editing) {
  const nodes=[],edges=[],execution=[],routes=[],variables=[],points=[];
  function add(id,role,x,y,fields={},kind='text',variableId) {
    nodes.push({id,kind,role,variableId,fields:Object.entries(fields).map(([port,value])=>({port,value:String(value)}))});
    points.push({x,y});
  }
  const read=(id,v,x,y,kind)=>add(id,'readVariable',x,y,{},kind,v);
  const write=(id,v,x,y,fields={},kind)=>add(id,kind==='number'?'varNumber':'varText',x,y,fields,kind,v);
  const variable=(id,name,value,kind='text')=>variables.push({id,kind,title:t(name),value});
  const link=(from,to,port)=>edges.push({from,to,port});
  const arm=(from,key,to)=>routes.push({from,to,out:'exec:'+key});
  switch(key) {
    case 'recipeImageVideo': return imageToVideo(editor.catalog,t,editing);
    case 'recipeBranch':
      variable('scene','sceneText');
      add('gate','execBranch',0,84,{},'flow');
      write('morning','scene',354,0,{a:t('sampleDay')});
      write('evening','scene',354,236,{a:t('sampleNight')});
      read('result','scene',16,474);
      add('out','document',354,472);
      link('result','out','text');
      execution.push('gate');arm('gate',true,'morning');arm('gate',false,'evening');
      break;
    case 'recipeParallel':
      variable('a','inputA');variable('b','inputB');variable('both','document');
      add('pair','sequence',0,113,{},'flow');
      write('first','a',288,0,{a:t('sampleDay')});
      write('second','b',288,218,{a:t('sampleNight')});
      add('combine','join',620,38);
      write('output','both',978,304);
      link('first','combine','part:0');link('second','combine','part:1');link('combine','output','a');
      execution.push('pair','output');arm('pair',0,'first');arm('pair',1,'second');
      break;
    case 'recipeLoop':
      variable('sum','runningTotal','0','number');
      variable('result','finalTotal',undefined,'number');
      add('loop','forLoop',0,0,{first:1,last:5},'number');
      read('total','sum',24,280,'number');
      add('plus','sum',408,114,{},'number');
      write('save','sum',748,0,{},'number');
      write('finish','result',408,346,{},'number');
      link('loop','plus','a');link('total','plus','b');link('plus','save','a');link('total','finish','a');
      execution.push('loop','finish');arm('loop','body','save');
      break;
    case 'recipeTable': {
      const csv=[t('document'),t('sampleDay'),t('sampleNight')].map(s=>'"'+s.replaceAll('"','""')+'"').join('\n');
      variable('body','document','');
      add('loop','forLoop',-114,50,{first:1,last:2},'number');
      add('rows','table',286,0,{text:csv});
      add('names','replaceText',646,0,{find:t('sampleRiver'),sub:t('sampleLake')});
      read('prior','body',711,494);
      add('combine','join',1000,150);
      write('save','body',1355,385);
      read('result','body',0,529);
      add('out','document',286,445);
      link('loop','rows','row');link('rows','names','text');link('prior','combine','part:0');
      link('names','combine','part:1');link('combine','save','a');link('result','out','text');
      execution.push('loop');arm('loop','body','save');
      break;
    }
    case 'recipeDraft':
      variable('draft','document');
      add('gate','execBranch',0,0,{condition:false},'flow');
      add('source','document',0,226,{text:t('sampleDay')});
      add('rewrite','writeText',370,0,{instruction:t('instructionExample')});
      write('edited','draft',764,0);
      write('original','draft',764,319);
      read('result','draft',28,667);
      add('out','document',370,538);
      link('source','rewrite','text');link('source','original','a');link('rewrite','edited','a');link('result','out','text');
      execution.push('gate');arm('gate',true,'rewrite');routes.push({from:'rewrite',to:'edited'});arm('gate',false,'original');
      break;
    case 'recipeCompare':
      add('pair','sequence',15,0,{},'flow');
      add('original','source',0,215,{},'image');
      add('square','resize',402,0,{},'image');
      add('colors','palette',402,485);
      add('compare','compare',802,178,{take:'b'},'image');
      link('original','square');link('original','compare');link('square','compare');link('original','colors');
      execution.push('pair','compare');arm('pair',0,'square');arm('pair',1,'colors');
      break;
    case 'recipeVideo':
      add('parallel','sequence',22,98,{count:3},'flow');
      add('video','source',0,389,{},'video');
      add('spread','collage',817,319,{columns:3},'image');
      execution.push('parallel','spread');
      for(let i=0;i<3;i++) {
        add('frame'+i,'still',405,i*386,{second:i},'image');
        nodes.at(-1).title=t('still')+' · '+i+'s';
        link('video','frame'+i);link('frame'+i,'spread');arm('parallel',i,'frame'+i);
      }
      break;
    case 'recipeAudio':
      add('clip','source',0,0,{},'audio');
      add('edit','trimAudio',399,0,{volume:85,fade:0.25},'audio');
      link('clip','edit');execution.push('edit');
      break;
    default: throw new Error('badGraph');
  }
  const draft=compileWorkflow({nodes,edges,variables,execution,routes},emptyBoard(),{...editor.catalog,ai:true});
  draft.nodes.forEach((n,i)=>Object.assign(n,points[i]));
  return draft;
}

export function recipeBoard(key,t,editor,editing=false) {
  const draft=makeRecipe(key,t,editor,editing);
  const board=readBoard({...emptyBoard(),...draft});
  const graph=inspect(board,editor.catalog);
  const first=board.nodes.find(n=>n.id===board.exec.find(e=>e.from===ENTRY)?.to);
  const frame=framed(board,board.nodes.map(n=>n.id),graph,{x:0,y:0},t(key));
  if(key==='recipeImageVideo') board.entry=mainStart(64,-108);
  else {
    board.frames=[frame];
    board.entry=mainStart(frame.x-236,first?.y || 0);
  }
  return board;
}

export function fitTemplate(board,rect,catalog) {
  const graph=inspect(board,catalog);
  const objects=[...board.nodes,...board.frames];
  const area=bounds(objects,graph);
  if(board.entry && !board.exec.length) board.entry=mainStart(area.x-246,area.y);
  return {...board,view:fit([board.entry,...objects],rect,graph)};
}
