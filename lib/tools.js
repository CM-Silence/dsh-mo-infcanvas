import { calculate, operators, OPERANDS } from './operators.js';

// One schema shared by the editor, file reader and assistant. Every tool has
// one typed output. Scalar settings accept wires of their declared kind only.
const text = (key, label, initial = '', multiline = false) => ({key,label,initial,multiline,kind:'text'});
const number = (key,label,initial,min,max,step=1) => ({key,label,initial:String(initial),min,max,step,kind:'number'});
const choice = (key,label,choices) => ({key,label,choices,initial:choices[0]});
const body = text('text','input','','area');
const index = number('row','pickRow',1,1,16000);
const bool = (key,label,initial=false) => ({key,label,initial:String(initial),kind:'boolean',choices:['false','true']});
const numeric = (key,label,initial=0)=>number(key,label,initial,-1e12,1e12,'any');
const enumField=(key,label)=>({key,label,kind:'enum',initial:''});
const select = (kind,make)=>({kind,group:'conditions',conditional:true,inputs:[
  bool('condition','condition'),make('a','ifTrue'),make('b','ifFalse')
]});
function variable(kind,make) {
  const base={kind,group:'variables',variable:true};
  return {...select(kind,make),...base,
    direct:{...base,inputs:[make('a','value')]}};
}
const mediaVariable=kind=>variable(kind,(key,label)=>({key,label,kind,initial:'',resource:true}));
const readers=new Map(['text','number','boolean','enum','image','audio','video'].map(kind=>[kind,{kind,reader:true,inputs:[]}]));
// Cache the small set of layouts that are actually used. The ordered parameter
// keys record the number of operands, so no second count can get out of sync.
const layouts = new Map();
function operation(role,count) {
  const op=operators[role];
  count=op.unary ? 1 : Math.max(2,Math.min(OPERANDS.length,count));
  const id=role+':'+count;
  if(!layouts.has(id)) {
    const inputs=Array.from(OPERANDS.slice(0,count),(key,i)=>{
      const f=op.group==='logic' ? bool(key,'input',i>=2 && op.identity) : numeric(key,'input',i?op.identity:0);
      return {...f,letter:key.toUpperCase()};
    });
    layouts.set(id,{group:op.group,kind:op.kind,symbol:op.symbol,variadic:!op.unary,inputs});
  }
  return layouts.get(id);
}
export const MAX_ARMS=12;
const integer=(key,label,value)=>number(key,label,value,-1e12,1e12);
const control={group:'controlFlow',control:true,kind:'flow'};
const tools = {
  execBranch:{...control,inputs:[bool('condition','condition',true)]},
  sequence:{...control,inputs:[choice('count','armCount',Array.from({length:MAX_ARMS-1},(_,i)=>String(i+2)))]},
  forLoop:{...control,kind:'number',inputs:[integer('first','firstIndex',0),integer('last','lastIndex',2),integer('step','loopStep',1)]},
  ...Object.fromEntries(Object.keys(operators).map(role=>[role,operation(role,2)])),
  varText:variable('text',text),
  varNumber:variable('number',numeric),
  varBoolean:variable('boolean',bool),
  varEnum:variable('enum',enumField),
  varImage:mediaVariable('image'),
  varAudio:mediaVariable('audio'),
  varVideo:mediaVariable('video'),
  ifText:select('text',text),
  ifNumber:select('number',numeric),
  ifBoolean:select('boolean',bool),
  ifEnum:select('enum',enumField),
  toNumber:{kind:'number',auto:true,inputs:[text('text','input')]},
  textBoolean:{kind:'boolean',auto:true,inputs:[text('text','input')]},
  numberBoolean:{kind:'boolean',auto:true,inputs:[numeric('value','value')]},
  booleanNumber:{kind:'number',auto:true,inputs:[bool('value','value')]},
  numberText:{kind:'text',auto:true,inputs:[numeric('value','value')]},
  booleanText:{kind:'text',auto:true,inputs:[bool('value','value')]},
  list: {kind:'text',group:'dataTools', inputs:[{...body,label:'onePerLine'},index]},
  table: {kind:'text',group:'dataTools',inputs:[{...body,label:'csvText'},number('column','pickColumn',1,1,16000),index]},
  pickJson: {kind:'text',group:'dataTools',inputs:[{...body,label:'jsonText'},text('path','jsonPath')]},
  replaceText: {kind:'text',group:'processors',inputs:[body,text('find','findText'),text('sub','replaceWith')]},
  branch: {kind:'text',group:'dataTools',inputs:[text('a','inputA'),text('b','inputB'),choice('take','branchPick',['a','b'])]},
  document: {kind:'text',group:'processors',inputs:[{...body,label:'document',multiline:'long'}]},
  writeText: {kind:'text',group:'processors',run:'llm',inputs:[body,text('instruction','instruction','','area')]},
  resize: {kind:'image',group:'localMedia',run:'local',media:'image',inputs:[
    number('width','widthPx',1024,1,4096),number('height','heightPx',1024,1,4096),
    choice('fit','sizing',['cover','contain','stretch'])]},
  collage: {kind:'image',group:'localMedia',run:'local',media:'image',max:9,min:2,inputs:[
    number('columns','columns',2,1,9),number('tile','tilePx',512,32,2048),number('gap','gapPx',8,0,128),
    choice('fit','sizing',['cover','contain'])]},
  compare: {kind:'image',group:'localMedia',run:'local',media:'image',max:2,min:2,inputs:[choice('take','forward',['a','b'])]},
  still: {kind:'image',group:'localMedia',run:'local',media:'video',inputs:[
    number('second','second',0,0,86400,'any')]},
  palette: {kind:'text',group:'localMedia',run:'local',media:'image',inputs:[number('colors','colorCount',5,1,12)]},
  trimAudio: {kind:'audio',group:'localMedia',run:'local',media:'audio',inputs:[
    number('start','startSec',0,0,86400,'any'),number('end','endSec',0,0,86400,'any'),
    number('volume','volume',100,0,300,'any'),number('fade','fadeSec',0,0,60,'any')]}
};
export const roles = Object.keys(tools).filter(role=>!tools[role].auto);
const conversions = Object.keys(tools).filter(role=>tools[role].auto);
export function conversionRole(from,to) {
  return conversions.find(role=>tools[role].kind===to && tools[role].inputs[0].kind===from);
}
export function specFor(n) {
  if(n?.role==='readVariable') return readers.get(n.kind);
  if(!n || !Object.hasOwn(tools,n.role)) return;
  const spec=tools[n.role];
  if(spec.variable && n.conditional===false) return spec.direct;
  return spec.variadic && n.params ? operation(n.role,Object.keys(n.params).length) : spec;
}
export function resizeOperands(node,count) {
  const spec=specFor(node);
  if(!spec?.variadic || !Number.isInteger(count) || count<2 || count>OPERANDS.length) throw new RangeError('Invalid input count');
  return Object.fromEntries(operation(node.role,count).inputs.map(f=>[f.key,node.params[f.key] ?? f.initial]));
}
export const parameters = spec => Object.fromEntries(spec.inputs.map(f=>[f.key,f.initial]));
export const executes = node => node?.role === 'generate' || !!specFor(node)?.run;
export function activeInput(node,port,condition=node.params?.condition) {
  if(node.role==='branch') return port===node.params.take;
  if(specFor(node)?.conditional && (port==='a'||port==='b')) return port===(condition==='true'?'a':'b');
  return true;
}
export const wired = field=>!!field.kind;
export const toolInput = (spec,kind,port) => spec.media && spec.media === kind && port === kind
  ? {local:true, allowUrl:false, max:spec.max || 1}
  : spec.inputs.some(f=>wired(f) && f.kind===kind && f.key===port) ?
    {max:1,...(spec.variable && {local:true,allowUrl:true})} : null;
export const firstPort = (spec,kind) => spec.media && spec.media===kind ? kind :
  spec.inputs.find(f=>wired(f) && f.kind===kind)?.key;
export const multiple = node => node.role==='list' || node.role==='table';
export const expansionLimit = 32;

export function validValue(field,value) {
  if(typeof value!=='string' || value.length>16000) return false;
  if(field.choices) return field.choices.includes(value);
  if(field.min===undefined) return true;
  const n=Number(value);
  return !!value.trim() && Number.isFinite(n) && (field.step==='any'||Number.isInteger(n)) && n>=field.min && n<=field.max;
}

// CSV with quoted delimiters, escaped double quotes and embedded newlines.
// The first row supplies column names. Spreadsheet expressions are just text.
export function rowsOf(value) {
  const input=value.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
  const first=input.split('\n',1)[0].replace(/"(?:[^"]|"")*"/g,'');
  const sep=first.includes('\t') ? '\t' : first.includes(';') && !first.includes(',') ? ';' : ',';
  const rows=[];
  let row=[], cell='', quoted=false, closed=false;
  for(let i=0;i<=input.length;i++) {
    const c=input[i] ?? '\n';
    if(quoted) {
      if(c!=='"') cell+=c;
      else if(input[i+1]==='"') {cell+='"';i++;}
      else {quoted=false;closed=true;}
    } else if(c===sep || c==='\n') {
      row.push(cell);cell='';closed=false;
      if(c==='\n'){
        if(row.some(s=>s.trim())) rows.push(row);
        row=[];
      }
    } else if(!closed && !cell && c==='"') quoted=true;
    else if(closed && c.trim()) return [];
    else if(!closed) cell+=c;
  }
  return quoted ? [] : rows;
}

// Never evaluate user-supplied code, paths or regular expressions.
function extract(input,path) {
  let value=JSON.parse(input.trim().replace(/^\x60{3}(?:json)?\s*|\s*\x60{3}$/gi,''));
  const keys=path.trim().replace(/\[(\d+)\]/g,'.$1').replace(/^\$\.?|^\./,'');
  for(const key of keys ? keys.split('.') : []) {
    if(value===null || typeof value!=='object' || !Object.hasOwn(value,key)) throw Error();
    value=value[key];
  }
  return typeof value==='string' ? value : JSON.stringify(value);
}

function transform(role,p) {
  switch(role) {
    case 'numberText': return {text:String(Number(p.value))};
    case 'booleanText': return {text:p.value};
    case 'varText':
    case 'varNumber':
    case 'varBoolean':
    case 'varEnum': return {text:p.condition==='false'?p.b:p.a};
    case 'ifText':
    case 'ifNumber':
    case 'ifBoolean':
    case 'ifEnum': return {text:p.condition==='true'?p.a:p.b};
    case 'numberBoolean': return {text:String(Number(p.value)!==0)};
    case 'booleanNumber': return {text:p.value==='true'?'1':'0'};
    case 'textBoolean': {
      const value=p.text.trim().toLowerCase();
      if(['true','1','真'].includes(value)) return {text:'true'};
      if(['false','0','假'].includes(value)) return {text:'false'};
      return {error:'badOption'};
    }
    case 'toNumber': {
      const n=Number(p.text);
      return p.text.trim() && Number.isFinite(n) ? {text:String(n)} : {error:'badOption'};
    }
    case 'document': return {text:p.text};
    case 'branch': return {text:p[p.take]};
    case 'pickJson':
      try {return {text:extract(p.text,p.path)};} catch {return {error:'badJsonPath'};}
    case 'replaceText': {
      if(!p.find) return {text:p.text};
      // Bound before joining to avoid quadratic expansion.
      const parts=p.text.split(p.find);
      return p.text.length+(parts.length-1)*(p.sub.length-p.find.length)>16000
        ? {error:'tooLarge'} : {text:parts.join(p.sub)};
    }
    case 'table':
    case 'list': {
      let items, headers;
      if(role==='table') {
        const rows=rowsOf(p.text);
        headers=rows.shift() || [];
        if(headers.length<Number(p.column) || !rows.length) return {headers,error:'badTable'};
        items=rows.map(row=>row[Number(p.column)-1] ?? '');
      } else items=p.text.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
      const selected=items[Number(p.row)-1];
      return {items,headers,...(selected===undefined ? {error:'rowMissing'} : {text:selected})};
    }
    default: return {};
  }
}

export function evaluateTool(node, read) {
  const spec=specFor(node);
  const values={};
  const invalid=[];
  if(spec.reader) return {text:read('variable',''),values,invalid};
  for(const f of spec.inputs) {
    const v=read(f.key,node.params[f.key]);
    if(activeInput(node,f.key,values.condition) && !validValue(f,v)) invalid.push(f.key);
    values[f.key]=v;
  }
  const result=invalid.length ? {error:'badOption'} : spec.control
    ? {text:node.indexValue ?? ''} : spec.run
    ? {text:node.results[0]?.text || ''} : spec.symbol ? calculate(node.role,Object.values(values)) : transform(node.role,values);
  if(result.text?.length>16000) result.error='tooLarge';
  if(result.error) result.text='';
  return {text:'',...result,values,invalid};
}
