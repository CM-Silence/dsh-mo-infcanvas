// Editable, append-only starters. They are built by the same validated path
// as an assistant draft. No external assets, models or jobs are preselected.
import { emptyBoard } from '../lib/graph.js';
import { compileWorkflow } from '../lib/workflows.js';

export const recipes=[
  {key:'recipeTable',icons:['table','replaceText','document']},
  {key:'recipeCompare',icons:['resize','compare','palette']},
  {key:'recipeVideo',icons:['video','still','collage']},
  {key:'recipeDraft',icons:['document','writeText','branch']}
];

export function makeRecipe(key,t,editor) {
  const nodes=[],edges=[];
  function add(id,role,kind='text',fields={},title='') {
    nodes.push({id,kind,role,title,fields:Object.entries(fields).map(([port,value])=>({port,value}))});
  }
  const link=(from,to,port)=>edges.push({from,to,port});
  switch(key) {
    case 'recipeTable': {
      const csv=[t('document'),t('sampleDay'),t('sampleNight')].map(s=>'"'+s.replaceAll('"','""')+'"').join('\n');
      add('rows','table','text',{text:csv});
      add('names','replaceText','text',{find:t('sampleRiver'),sub:t('sampleLake')});
      add('out','document');
      link('rows','names');link('names','out');
      break;
    }
    case 'recipeDraft':
      add('source','document','text',{text:t('sampleDay')});
      add('rewrite','writeText','text',{instruction:t('instructionExample')});
      add('pick','branch');
      link('source','rewrite');link('source','pick','a');link('rewrite','pick','b');
      break;
    case 'recipeCompare':
      add('original','source','image');
      add('square','resize','image');
      add('pair','compare','image',{take:'b'});
      add('colors','palette');
      link('original','square');link('original','pair');link('square','pair');link('original','colors');
      break;
    case 'recipeVideo':
      add('video','source','video');
      add('spread','collage','image',{columns:'3'});
      for(const s of ['0','1','2']) {
        add('frame'+s,'still','image',{second:s},t('still')+' · '+s+'s');
        link('video','frame'+s);link('frame'+s,'spread');
      }
      break;
    default: throw new Error('badGraph');
  }
  return {...compileWorkflow({nodes,edges},emptyBoard(),editor.catalog),title:t(key),frame:true};
}
