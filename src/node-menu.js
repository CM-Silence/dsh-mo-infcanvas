import { inputFor, SCALARS, MEDIA, modelForLink, sourceIssue, TYPES } from '../lib/graph.js';
import { EXEC, executable } from '../lib/control.js';
import { dependsOn, flowNode, sourceNode } from '../lib/flows.js';
import { canRead, variableRole } from '../lib/variables.js';
import { firstPort, roles, specFor, toolInput } from '../lib/tools.js';

// Keep the same catalogue for browsing, searching and dropping a wire.
const groups = [
  ['nodes', 'ai'], ['sources', 'image'], ['processors', 'text'],
  ['dataTools','table'], ['math','math'], ['numberCompare','numberCompare'],
  ['logic','logic'], ['conditions','branch'], ['controlFlow','sequence'], ['variables','variable'], ['subflows','subflow'], ['localMedia','resize']
];
const entries = [
  ...MEDIA.map(kind => ({key:kind+'Node', group:'nodes', kind, role:'generate', icon:kind})),
  ...TYPES.map(kind => ({key:kind+'Source', group:'sources', kind, role:'source', icon:kind})),
  ...['join','format',...roles.filter(role=>!specFor({role}).variable)].map(role => {
    const spec = specFor({role});
    return {key:role, group:spec?.group || 'processors', kind:spec?.kind || 'text', role, icon:role, symbol:spec?.symbol};
  })
];

function accepts(editor, pin) {
  if (!pin) return () => true;
  if(pin.kind===EXEC) return row=>executable(row) && !editor.edgesFor(pin).length;
  const target=editor.getNode(pin.id);
  const node=pin.side==='out' && flowNode(target) ? sourceNode(editor.graph,pin.id,pin.port) : target;
  if (!node) return () => false;
  if (pin.side === 'in') {
    const input = inputFor(node, pin.kind, editor.catalog, pin.port, editor.graph);
    if (!input || editor.edgesFor(pin).length >= input.max) return () => false;
    return ({kind, role}) => kind === pin.kind && (SCALARS.includes(kind) || role === 'source' || input.local);
  }
  return ({kind, role}) => {
    const spec = specFor({role});
    if (spec) {
      const input=toolInput(spec,pin.kind,firstPort(spec,pin.kind));
      return pin.kind==='enum' ? !!input && !!node.binding : !sourceIssue(node,input);
    }
    if (role === 'join' || role === 'format') return pin.kind === 'text';
    return role === 'generate' && !!modelForLink(editor.catalog, kind, node);
  };
}

export function variableShortcut(editor,pin) {
  if(!pin) return 'addVariable';
  if(!variableRole[pin.kind]) return;
  const target=editor.getNode(pin.id);
  if(!target || specFor(target)?.auto) return;
  if(pin.side==='in') {
    const input=inputFor(target,pin.kind,editor.catalog,pin.port,editor.graph);
    if(!input || editor.edgesFor(pin).length>=input.max) return;
  }
  return variableRole[pin.kind];
}

export function accessLabel(row,t) {
  const name=t(row.write?'writeNamed':'readNamed').replace('{name}',()=>row.name);
  return row.global?t('mainCanvas')+' · '+name:name;
}

export function nodeGroups(editor, pin) {
  const accept=accepts(editor,pin);
  const allowed = entries.filter(accept);
  const exec=pin?.kind===EXEC;
  if(exec && editor.edgesFor(pin).length) return [];
  const target=pin && !exec && editor.getNode(pin.id);
  const input=target && pin.side==='in' && inputFor(target,pin.kind,editor.catalog,pin.port,editor.graph);
  const source=target && pin.side==='out' && (flowNode(target)?sourceNode(editor.graph,pin.id,pin.port):target);
  for(const {node,key,global} of editor.variables || []) {
    if(pin && !exec && (!canRead(node,{kind:pin.kind,binding:input?.binding || source?.binding}) ||
        pin.side==='in' && (!input || editor.edgesFor(pin).length>=input.max))) continue;
    const row={group:'variables',variable:key,name:node.title,kind:node.kind,global};
    if(!pin || !exec && pin.side==='in')
      allowed.push({...row,key:'readVariable',role:'readVariable',icon:'readVariable'});
    if(!pin || exec || pin.side==='out')
      allowed.push({...row,key:'writeNamed',role:variableRole[node.kind],icon:'edit',write:true});
  }
  if(!pin || exec) for(const flow of editor.project?.flows || []) {
    if(!dependsOn(editor.graph.flows,flow.id,editor.scope))
      allowed.push({group:'subflows',key:'callFlow',flow:flow.id,role:'call',name:flow.title,kind:'flow',icon:'subflow'});
  }
  return groups.map(([key,icon]) => ({key, icon, rows:allowed.filter(row => row.group === key)}))
    .filter(group => group.rows.length);
}

const aliases = {
  execBranch:['if','else','branch','分支','判断'],sequence:['seq','sequence','parallel','同步','并行','序列'],
  forLoop:['for','for loop','循环','迭代'],
  sum:['plus','addition','加','求和'],subtract:['-','minus','减'],multiply:['*','乘','x'],divide:['/','除'],
  modulo:['mod','余数','取模'],power:['**','幂','次方'],min:['最小'],max:['最大'],
  greaterEqual:['>=','≥'],lessEqual:['<=','≤'],equal:['=','===','相等'],notEqual:['!=','!==','<>'],
  and:['&','与'],or:['|','或'],not:['!','非','取反'],xor:['⊕','异或'],nand:['与非'],nor:['或非'],xnor:['同或']
};
export function searchRows(rows, query, t) {
  const text=query.toLowerCase().trim();
  const exact=rows.filter(row=>(row.symbol || specFor(row)?.control) && [row.symbol?.toLowerCase(),row.role?.toLowerCase(),t(row.key).toLowerCase(),
    ...(aliases[row.role]||[])].includes(text));
  if(exact.length) return exact;
  const terms=text.split(/\s+/);
  return rows.filter(row => {
    const media = specFor(row)?.media;
    const content = [t(row.key), row.key, row.role, row.kind, row.group && t(row.group),
      media, media && t(media), row.kind && t(row.kind), row.symbol, row.name, ...(aliases[row.role]||[]),
      row.role?.startsWith('if') && 'if else', row.alias].join(' ').toLowerCase();
    return terms.every(term => content.includes(term));
  });
}

// Coordinates are relative to the board. The page can be scrolled horizontally
// inside a narrow DSH panel, so only the visible portion may receive a popup.
export function placeMenu({x,y}, {left,top,width,height}, preferredHeight) {
  const gap = 6;
  const w = Math.min(240, Math.max(1, width - 2 * gap));
  const maxHeight = Math.max(1, height - 2 * gap);
  const minX = left + gap, maxX = left + width - gap - w;
  const minY = top + gap, maxY = top + maxHeight + gap - preferredHeight;
  const anchor = Math.max(minX, Math.min(x, maxX));
  const compact = width < 2 * w + gap * 2 + 8;
  // Choose the side that moves the anchor least. The main panel stays put
  // across filtering and submenu changes, including at the bottom right.
  const right = Math.min(anchor, maxX - w);
  const reverse = Math.max(anchor, minX + w);
  const flip = !compact && anchor - right > reverse - anchor;
  const panelTop = Math.max(minY,Math.min(y,maxY));
  return {left:compact ? anchor : flip ? reverse : right, top:panelTop,
    width:w, maxHeight, compact, flip, panelHeight:Math.min(520,top+height-gap-panelTop)};
}
