// One schema shared by the editor, file reader and assistant. Every tool has
// one typed output. Plain settings can be driven by text wires as well.
const text = (key, label, initial = '', multiline = false) => ({key,label,initial,multiline});
const number = (key,label,initial,min,max,step=1) => ({key,label,initial:String(initial),min,max,step});
const choice = (key,label,choices) => ({key,label,choices,initial:choices[0]});
const body = text('text','input','','area');
const index = number('row','pickRow',1,1,16000);
const tools = {
  list: {kind:'text',group:'dataTools', inputs:[{...body,label:'onePerLine'},index]},
  table: {kind:'text',group:'dataTools',inputs:[{...body,label:'csvText'},number('column','pickColumn',1,1,16000),index]},
  pickJson: {kind:'text',group:'dataTools',inputs:[{...body,label:'jsonText'},text('path','jsonPath')]},
  replaceText: {kind:'text',group:'processors',inputs:[body,text('find','findText'),text('sub','replaceWith')]},
  branch: {kind:'text',group:'dataTools',inputs:[text('a','inputA'),text('b','inputB'),choice('take','branchPick',['a','b'])]},
  math: {kind:'text',group:'dataTools',inputs:[number('a','inputA',0,-1e12,1e12,'any'),choice('op','operator',['+','−','×','÷','%','min','max']),number('b','inputB',1,-1e12,1e12,'any')]},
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
export const roles = Object.keys(tools);
export const specFor = n => n && Object.hasOwn(tools,n.role) ? tools[n.role] : undefined;
export const parameters = spec => Object.fromEntries(spec.inputs.map(f=>[f.key,f.initial]));
export const executes = node => node?.role === 'generate' || !!specFor(node)?.run;
export const activeInput = (node,port) => node.role !== 'branch' || port === node.params.take;
export const toolInput = (spec,kind,port) => spec.media === kind && port === kind
  ? {local:true, allowUrl:false, max:spec.max || 1}
  : kind === 'text' && spec.inputs.some(f=>!f.choices && f.key===port) ? {max:1} : null;
export const firstPort = (spec,kind) => kind==='text' ? spec.inputs.find(f=>!f.choices)?.key : spec.media;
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
    case 'document': return {text:p.text};
    case 'branch': return {text:p[p.take]};
    case 'math': {
      const a=Number(p.a), b=Number(p.b);
      const result={'+':a+b,'−':a-b,'×':a*b,'÷':a/b,'%':a%b,min:Math.min(a,b),max:Math.max(a,b)}[p.op];
      return Number.isFinite(result) ? {text:String(Number(result.toPrecision(15)))} : {error:'zeroDivisor'};
    }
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
  for(const f of spec.inputs) {
    const v=read(f.key,node.params[f.key]);
    if(activeInput(node,f.key) && !validValue(f,v)) invalid.push(f.key);
    values[f.key]=v;
  }
  const result=invalid.length ? {error:'badOption'} : spec.run
    ? {text:node.results[0]?.text || ''} : transform(node.role,values);
  if(result.text?.length>16000) result.error='tooLarge';
  if(result.error) result.text='';
  return {text:'',...result,values,invalid};
}
