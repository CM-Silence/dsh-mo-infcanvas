// The session tool and the UI run exactly the same validation. Drafts may add
// branches and reference existing outputs, but may never write an existing node.
import {
  bindEnum, createNode, findModel, fixed, generating, inputFor, inspect, makeCall, MAX_PROMPT,
  modelPatch, preferredModel, presetOf, readBoard, sourceIssue, TYPES, KINDS, MEDIA, uid
} from './graph.js';
import { conversionRole, firstPort, resizeOperands, specFor, validValue, wired } from './tools.js';
import { isAccess, isMedia, isReader, isSetter } from './variables.js';
import { arms, controlLink, ENTRY, EXEC, execIssue, execOutput, ordered } from './control.js';
import { dependsOn, flowMap, isCall, portFor, ports, scopeKey, startOf, returnOf } from './flows.js';
import { OPERANDS } from './operators.js';
import { combining, MAX_PARTS, enumEntries, sameBinding, fieldList, fieldPatch, fieldValue, parseField, portOf } from './fields.js';

function check(value, message) {
  if (!value) throw Object.assign(new Error(message), { workflow: true });
}

export function validateAdditions(board, additions, catalog) {
  const targets = new Set(additions.nodes.map(n => n.id));
  check(additions.edges.every(e => targets.has(e.to)), 'Connect only to new nodes');
  check((additions.exec || []).every(e=>targets.has(e.to)), 'Only new steps can receive execution links');
  const combined = readBoard({ ...board, variables:[...board.variables||[],...additions.variables||[]],
    exec:[...board.exec||[],...additions.exec||[]],nodes: [...board.nodes, ...additions.nodes], edges: [...board.edges, ...additions.edges] });
  if(additions.exec?.length) {
    const reachable=new Set(ordered(combined));
    check(additions.exec.every(e=>reachable.has(e.to)),'Connect every execution route to Start');
  }
  const index = inspect(combined, catalog);
  for (const node of additions.nodes) {
    check(!index.issues.has(node.id), (node.title || node.kind) + ' · ' + index.issues.get(node.id));
    if (!generating(node)) continue;
    const fields = index.fields.get(node.id);
    for (const key of ['size','aspect','tier','quality','negative','imageMode',...Object.keys(node.options).map(k=>'option:'+k)]) {
      if (!key.startsWith('option:') && !node[key]) continue;
      check(fields.some(f => f.port === key), 'Unsupported parameter ' + key);
    }
    check(!node.prompt || (!index.fixed.has(node.id) && !index.incoming.get(node.id).some(e => portOf(e) === 'text')),
      'Choose one prompt source per generator');
    if (node.presetId) check(presetOf(catalog,node), 'Unknown preset');
  }
  return { combined, index };
}

export function compileWorkflow(args, board, catalog) {
  const { nodes: specs, edges: links = [] } = args;
  check(Array.isArray(specs) && specs.length && specs.length <= 40 && Array.isArray(links) && links.length <= 120,
    'Provide 1–40 new nodes and at most 120 links');
  const flows=flowMap(board);
  const sources = new Map(board.nodes.map(n => [n.id,n]));
  const declared=new Map((board.variables || []).map(v=>[v.id,v]));
  for(const v of board[scopeKey]?.variables || []) declared.set('@'+v.id,{...v,id:'@'+v.id});
  check(Array.isArray(args.variables ?? []) && (args.variables?.length || 0)<=40,'Provide up to 40 variables');
  const variables=(args.variables || []).map(v=>{
    check(v && typeof v.id==='string' && /^[\w-]{1,64}$/.test(v.id) && !declared.has(v.id) && KINDS.includes(v.kind) &&
      typeof v.title==='string' && v.title.trim(),'Use unique variable IDs and names');
    check(v.value===undefined || !isMedia(v.kind) && typeof v.value==='string','Use a wire for media values');
    const variable={id:uid(),title:v.title.trim(),kind:v.kind,...(v.value!==undefined && {value:v.value})};
    if(v.kind==='enum') {
      const entry=enumEntries(catalog).find(e=>sameBinding(e.binding,v.binding));
      check(entry && (v.value===undefined || parseField(entry.field,v.value)!==undefined),'Invalid enum variable');
      variable.binding=entry.binding;
    }
    declared.set(v.id,variable);
    return variable;
  });
  const nodes = specs.map(spec => {
    check(spec && typeof spec.id === 'string' && /^[\w-]{1,64}$/.test(spec.id) && !sources.has(spec.id), 'Supply unique local ids');
    const { kind, role = kind === 'text' ? 'source' : 'generate' } = spec;
    if(role==='call') {
      check(kind==='flow' && flows.has(spec.flowId),'Use a subworkflow id from mo_canvas_inspect');
      check(!dependsOn(flows,spec.flowId,board.id),'Cannot call the current subworkflow recursively');
      check(!spec.model && !spec.providerId && !spec.presetId && !spec.prompt && !spec.binding,'Use input port IDs to configure a call');
      const call=makeCall(spec.flowId,{x:0,y:0});
      sources.set(spec.id,call);
      return call;
    }
    const tool=specFor({role,kind});
    check(typeof role==='string' && (KINDS.includes(kind) || tool?.control) && (tool ? !tool.auto && kind===tool.kind : TYPES.includes(kind) &&
      (kind === 'text' ? ['source','join','format'] : ['source','generate']).includes(role)),
      'Invalid node type ' + spec.id);
    const n = createNode(kind,role,{ x:0,y:0 },catalog);
    if (spec.title !== undefined) n.title = spec.title;
    if (spec.prompt !== undefined) n.prompt = spec.prompt;
    check(typeof n.prompt === 'string' && n.prompt.length <= MAX_PROMPT, 'Invalid prompt ' + spec.id);
    if (combining(n)) {
      if (spec.parts !== undefined) {
        check(Array.isArray(spec.parts),'Use an array for '+spec.id+'.parts');
        n.parts=[...spec.parts];
      }
      if (spec.separator !== undefined) n.separator = spec.separator;
    }
    if(tool) {
      if(tool.variable) {
        check(spec.variableId,'Choose a variable ID to assign');
        check(spec.conditional===undefined || typeof spec.conditional==='boolean','Use a boolean for conditional');
        n.conditional=spec.conditional ?? (n.conditional || [ ...(Array.isArray(spec.fields)?spec.fields:[]),
          ...links.filter(e=>e?.to===spec.id)].some(f=>f?.port==='condition' || f?.port==='b'));
      }
      if(kind==='enum' && !tool.reader && !tool.variable) {
        const entry=enumEntries(catalog).find(e=>sameBinding(e.binding,spec.binding));
        check(entry,'Choose an exact model parameter for this enum');
        bindEnum(n,entry);
      }
      check(!spec.providerId && !spec.model && !spec.presetId && !spec.parts && !spec.separator,
        'Use fields for built-in tools');
      if(n.prompt) {
        check(Object.hasOwn(n.params,'text'),'This tool has no text field');
        n.params.text=n.prompt; n.prompt='';
      }
    } else if (!generating(n)) {
      check(!(spec.providerId || spec.model || spec.presetId || spec.fields?.length), 'Only generator nodes have models and options');
      check(!n.prompt || kind === 'text', 'A media source is an empty upload slot');
    }
    sources.set(spec.id,n);
    return n;
  });
  for(const [i,n] of nodes.entries()) if(isAccess(n)) {
    const spec=specs[i],variable=declared.get(spec.variableId);
    check(variable && variable.kind===n.kind,'Select a variable of the matching kind');
    if(isReader(n)) check(!spec.fields?.length && !links.some(link=>link?.to===spec.id),'Use only variableId for a read');
    n.title=variable.title;
    n.variableId=variable.id;
    if(n.kind==='enum') {
      check(!spec.binding || sameBinding(spec.binding,variable.binding),'Wrong enum target');
      n.binding=variable.binding;
      if(isSetter(n)) {
        const entry=enumEntries(catalog).find(e=>sameBinding(e.binding,variable.binding));
        check(entry,'Enum field not available');
        bindEnum(n,entry,variable.value);
      }
    }
  }
  const outputById = new Map([...sources.values()].map(node => [node.id,node]));
  // Explicit wires and literals reserve their slots first. If the assistant
  // omits input names on an operator, fill the remaining ports in order.
  const freePorts=new Map();
  function nextOperand(target) {
    if(!freePorts.has(target)) {
      const spec=specs[nodes.indexOf(target)];
      check(!spec.fields || Array.isArray(spec.fields),'Use an array of fields');
      const used=new Set([...(spec.fields || []),...links.filter(e=>e?.to===spec.id)].map(f=>f?.port));
      const keys=specFor(target).variadic ? OPERANDS : 'a';
      freePorts.set(target,Array.from(keys).filter(key=>!used.has(key)));
    }
    const port=freePorts.get(target).shift();
    check(port,'No free input on '+target.role);
    return port;
  }
  const partSlots=new Map();
  const edges = links.map((link,i) => {
    const origin=sources.get(link?.from), target=sources.get(link?.to);
    check(origin,'edges['+i+'].from must be an existing or proposed node ID');
    check(target && nodes.includes(target),'edges['+i+'].to must be a proposed node ID');
    const outputs=ports(origin,'out',flows);
    const out=link.out || (outputs.length===1 ? outputs[0].id : undefined);
    const source=outputs.length?outputs.find(p=>p.id===out):!out && !isCall(origin) && origin.role!=='return' && origin.role!=='start' && origin;
    check(source,'Select a valid subworkflow output ID with out');
    const tool=specFor(target);
    let part;
    if(combining(target)) {
      // Reserve all named slots and literal parts before inferring omitted ports.
      if(!partSlots.has(target)) {
        check(Array.isArray(target.parts) && target.parts.every(p=>typeof p==='string'),'Use a string array for '+link.to+'.parts');
        const slots=new Set(links.filter(e=>e?.to===link.to && e.port).map(e=>e.port));
        target.parts.forEach((p,j)=>{if(p) slots.add('part:'+j);});
        partSlots.set(target,slots);
      }
      const used=partSlots.get(target);
      let j=0;
      while(used.has('part:'+j)) j++;
      part=link.port || 'part:'+j;
      const pos=Number(String(part).slice(5));
      check(part==='part:'+pos && Number.isInteger(pos) && pos>=0 && pos<MAX_PARTS,'Use part:0 to part:31 on '+link.to);
      check(!target.parts[pos],'Conflicting inputs for '+link.to+'.'+part);
      while(target.parts.length<=pos) target.parts.push('');
      used.add(part);
    }
    const port = link.port || part || (tool?.symbol && nextOperand(target)) || (tool && firstPort(tool,source.kind)) ||
      (generating(target) && source.kind==='enum' && source.binding?.port) || source.kind;
    check(typeof port === 'string' && port.length <= 530, 'Invalid input port');
    return {id:uid(),from:origin.id,to:target.id,kind:source.kind,port,...(out && {out})};
  });
  for (const [i,n] of nodes.entries()) {
    if (!generating(n) && !specFor(n) && !isCall(n)) continue;
    const spec = specs[i];
    const incoming = edges.filter(e => e.to === n.id);
    const fields = spec.fields || [];
    check(Array.isArray(fields) && fields.length <= 128 && fields.every(f => f && typeof f.port === 'string'
      && typeof f.value === 'string' && f.value.length <= MAX_PROMPT), 'Use {port,value} pairs with string values');
    if(isCall(n)) {
      const assigned=new Set(incoming.map(e=>e.port));
      for(const {port,value} of fields) {
        const slot=portFor(n,'in',port,flows);
        check(slot && !MEDIA.includes(slot.kind) && !assigned.has(port),'Invalid or occupied call input '+port);
        if(slot.kind==='enum') {
          const field=enumEntries(catalog).find(e=>sameBinding(e.binding,slot.binding))?.field;
          check(field && parseField(field,value)!==undefined,'Invalid enum choice');
        } else if(slot.kind==='boolean') check(['true','false'].includes(value),'Use true or false');
        else if(slot.kind==='number') check(value.trim() && Number.isFinite(Number(value)),'Use a finite number');
        n.params[port]=value;
        assigned.add(port);
      }
      continue;
    }
    if(specFor(n)?.variadic) {
      // Additional ports appear as soon as a field or wire addresses c, d, …
      const keys=[...incoming,...fields].map(e=>e.port);
      check(keys.every(key=>key.length===1 && OPERANDS.includes(key)),'Use operand ports a to z for '+spec.id);
      n.params=resizeOperands(n,Math.max(2,...keys.map(key=>OPERANDS.indexOf(key)+1)));
    }
    const tool=specFor(n);
    if(tool) {
      const assigned=new Set(incoming.map(e=>e.port));
      if(spec.prompt) {
        check(!assigned.has('text'),'Conflicting text inputs for '+spec.id);
        assigned.add('text');
      }
      for(const entry of fields) {
        const field=tool.inputs.find(f=>f.key===entry.port);
        check(field && !field.resource && !assigned.has(entry.port) && validValue(field,entry.value),
          'Unknown, invalid or conflicting field '+spec.id+'.'+entry.port);
        assigned.add(entry.port);
        if(field.kind==='enum') {
          const target=enumEntries(catalog).find(item=>sameBinding(item.binding,n.binding));
          check(target && parseField(target.field,entry.value)!==undefined,'Invalid enum field '+spec.id+'.'+entry.port);
        }
        n.params[entry.port]=entry.value;
      }
      continue;
    }
    n.presetId = spec.presetId || '';
    const match = preferredModel(catalog, n.kind, candidate => {
      if (spec.providerId && candidate.providerId !== spec.providerId || spec.model && candidate.model !== spec.model) return false;
      const test = { ...n, ...modelPatch(candidate) };
      const options = fieldList(candidate,test);
      if (!candidate.canGenerate && !incoming.some(e => MEDIA.includes(e.kind))) return false;
      return fields.every(any => options.some(f => f.port === any.port && parseField(f,any.value) !== undefined))
        && incoming.every(e => {
          const expected = options.find(f=>f.port===e.port)?.kind || e.port;
          const input = inputFor(test,conversionRole(e.kind,expected) ? expected : e.kind,catalog,e.port);
          const producer=outputById.get(e.from);
          const src=e.out?portFor(producer,'out',e.out,flows):producer;
          return !sourceIssue(src,input) && incoming.filter(other => other.port === e.port).length <= input.max;
        });
    });
    check(match, 'No compatible model for ' + spec.id + '. Check model IDs, allowed values, reference types and prompt preset.');
    Object.assign(n,modelPatch(match));
    const options = fieldList(match,n);
    const assigned = new Set(incoming.map(e=>e.port));
    for (const entry of fields) {
      check(!assigned.has(entry.port), 'Conflicting inputs for ' + spec.id + '.' + entry.port);
      assigned.add(entry.port);
      const field = options.find(f => f.port === entry.port);
      Object.assign(n,fieldPatch(n,field,parseField(field,entry.value)));
    }
  }
  // The assistant describes endpoints, just like a direct drag. Resolve auto
  // adapters only after choosing the model and before validating the graph.
  for (const edge of [...edges]) {
    const target=outputById.get(edge.to);
    const tool=specFor(target);
    const expected=isCall(target)?portFor(target,'in',edge.port,flows)?.kind:tool ? tool.inputs.find(f=>wired(f) && f.key===edge.port)?.kind :
      combining(target) ? 'text' : fieldList(findModel(catalog,target),target).find(f=>f.port===edge.port)?.kind || edge.port;
    const role=conversionRole(edge.kind,expected);
    if(!role) continue;
    const adapter=createNode(expected,role,{x:0,y:0},catalog);
    nodes.push(adapter);
    edges.push({id:uid(),from:edge.from,to:adapter.id,kind:edge.kind,port:specFor(adapter).inputs[0].key,...(edge.out && {out:edge.out})});
    delete edge.out;
    edge.from=adapter.id;
    edge.kind=expected;
  }
  const sequence=args.execution ?? [];
  check(Array.isArray(sequence) && new Set(sequence).size===sequence.length && sequence.length<=nodes.length,'Provide a list of steps in order');
  const entry=startOf(board);
  if(sequence.length) check(!board.exec?.some(e=>e.from===entry.id),'Start already has an execution link. Use routes from an available execution output.');
  let previous=entry.id;
  const exec=sequence.map(key=>{
    const n=sources.get(key);
    check(nodes.includes(n),'Use new steps only');
    check(execOutput(n),'Invalid execution step '+key+'. Use only setters, control nodes, subworkflow calls or tasks.');
    const link=controlLink(uid(),previous,n.id);
    previous=n.id;
    return link;
  });
  const routes=args.routes ?? [];
  check(Array.isArray(routes) && routes.length+exec.length<=nodes.length,'One execution link per new action');
  const byId=new Map([...board.nodes,...nodes,entry].map(n=>[n.id,n]));
  for(const route of routes) {
    const from=route?.from===ENTRY?entry.id:sources.get(route?.from)?.id,to=sources.get(route?.to)?.id;
    check(nodes.some(n=>n.id===to),'Route targets must be new actions');
    const out=route?.out ?? EXEC;
    check(typeof out==='string' && !execIssue(byId,[...board.exec||[],...exec],from,to,out),
      'Invalid route '+route?.from+'.'+out+' to '+route?.to+'. Use a free execution output from mo_canvas_inspect.');
    exec.push(controlLink(uid(),from,to,out));
  }
  const additions={nodes,edges,...(variables.length && {variables}),...(exec.length && {exec})};
  validateAdditions(board, additions, catalog);
  return additions;
}

// Facts for the model are deliberately separate from private provider
// configuration, external URLs and the local files behind resource nodes.
export function inspectWorkflow(board, catalog, { includeText, offset = 0 } = {}) {
  const index = inspect(board, catalog);
  const entry=startOf(board);
  const connected=new Set([entry.id,...ordered(board)]);
  const free=n=>[...arms(n),EXEC].filter(port=>!(board.exec || []).some(e=>e.from===n.id && (e.out || EXEC)===port));
  const nodes = board.nodes.slice(offset,offset+60).map(n => ({
    id:n.id, kind:n.kind, role:n.role, title:n.title,
    ...(execOutput(n) && {onStartPath:connected.has(n.id),freeExecutionOutputs:free(n)}),
    ...(includeText && { prompt:n.prompt.slice(0,1200), ...(combining(n) && {
      parts:n.parts.map(s => s.slice(0,180)), separator:n.separator
    }) }),
    ...(n.flowId && {flowId:n.flowId,...(includeText && {fields:Object.entries(n.params).map(([port,v])=>({port,value:v.slice(0,500)}))})}),
    ...(isSetter(n) && {conditional:n.conditional}),
    ...(isAccess(n) && {variableId:n.variableId}),
    ...(specFor(n) && {
      ...(n.binding && {binding:n.binding}),
      ...(specFor(n).control && {executionOutputs:[...arms(n),EXEC]}),
      ...(specFor(n).variadic && {operandCount:specFor(n).inputs.length}),
      ...(specFor(n).run && {stale:!!n.dirty,resultCount:n.results.length}),
      ...(includeText && {fields:Object.entries(n.params).map(([port,v])=>({port,value:v.slice(0,500)}))})
    }),
    ...(generating(n) && { providerId:n.providerId, model:n.model, presetId:n.presetId,
      fixedPrompt:fixed(presetOf(catalog,n)), stale:!!n.dirty, resultCount:n.results.length,
      ...(includeText && { fields:(index.fields.get(n.id)||[]).flatMap(f => {
        const value = fieldValue(n,f);
        return value === '' ? [] : [{port:f.port, value:String(value).slice(0,256)}];
      }) })
    }),
    ...(n.role === 'source' && { ready:n.kind === 'text' ? !!n.prompt.trim() : !!(n.url || n.asset) }),
    ...(combining(n) && { partCount:n.parts.length }),
    issue:index.issues.get(n.id) || '',
    inputs:index.incoming.get(n.id).map(e=>({ from:e.from, ...(e.out && {out:e.out}), port:portOf(e), ...(index.inactive.has(e.id)&&{inactive:true}), issue:index.invalid.get(e.id) || '' }))
  }));
  const describe=anchor=>anchor.ports.map(({id,name,kind,binding})=>({id,name,kind,...(binding && {binding})}));
  const variables=[...board.variables || [],...(board[scopeKey]?.variables || []).map(v=>({...v,id:'@'+v.id}))];
  return {nodes,scopeId:board.id || '$main',start:{id:entry.id,free:!!free(entry).length,outputs:describe(entry)},
    ...(variables.length && {variables:variables.map(({id,kind,title,binding,value})=>
    ({id,kind,title,binding,hasDefault:value!==undefined}))}),
    ...(board.exec?.length && {execution:board.exec.map(({from,to,out})=>({from,to,...(out && {out})}))}),
    ...(board.flows?.length && {subflows:board.flows.map(f=>({
    id:f.id,title:f.title,inputs:describe(startOf(f)),outputs:describe(returnOf(f)),callable:!dependsOn(index.flows,f.id,board.id)
  }))}),total:board.nodes.length, frameCount:board.frames?.length||0, invalidLinks:index.invalid.size,
    ...(offset+nodes.length < board.nodes.length && { nextOffset:offset+nodes.length }) };
}
