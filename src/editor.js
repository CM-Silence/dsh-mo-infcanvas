import {
  bindEnum, createNode, connectionIssue, conversionFor, emptyBoard, fixed, generating, inspect, initialPreset, inputFor, MAX_NODES,
  modelForLink, makeCall, modelPatch, output, presetOf, readBoard, requestFor, uid
} from '../lib/graph.js';
import { activeInput, executes, firstPort, MAX_ARMS, multiple, resizeOperands, specFor } from '../lib/tools.js';
import { canRead, isAccess, isSetter, nameKey, variableList } from '../lib/variables.js';
import { armKey, controlLink, ENTRY, EXEC, execIssue, mainStart } from '../lib/control.js';
import { freshRun, prepareRun, playRun, programBoard, runTargets } from '../lib/execution.js';
import { initialVariable, placeAccess, retarget, updateDeclaration } from './bindings.js';
import { OPERANDS } from '../lib/operators.js';
import { MAX_FRAMES } from '../lib/frames.js';
import { boundary, dependsOn, expandGraph, flowMap, flowNode, isCall, needsPlan, portFor, replaceSheet, sheet, sourceNode } from '../lib/flows.js';
import { createFlow, importedFlows, portableSelection, templateFlow } from './flow-editor.js';
import { changedContent, dirtyFrom, disconnect, invalidateCalls, recordResult, storeSheet } from './invalidate.js';
import { runLocal } from './media.js';
import { accommodate, append, duplicateFragment, expandRows, framed, members, resizeFrame, tidyBoard } from './sections.js';
import { combining, enumEntries, sameBinding, fieldValue, partKey, portOf, textOutput, toolValue } from '../lib/fields.js';
import { VersionIndex, fullResult } from './versions.js';
import { configurationFor, versionId } from '../lib/results.js';
import { canvasApi } from './api.js';
import { jobTicket, waitForResult } from './jobs.js';
import { validateAdditions } from '../lib/workflows.js';
import { arrange, bounds, conversionSpot, fit, freeSpot, vacantSpot } from './layout.js';

const blankCatalog = { models: [], presets: {}, active: {} };
const applyNodes = (board, fn) => ({ ...board, nodes: board.nodes.map(fn) });
export class Editor {
  constructor(workflow, api = canvasApi(workflow)) {
    this.api = api;
    this.workflow = workflow;
    this.ticket = jobTicket(workflow);
    this.archive = new VersionIndex();
    this.listeners = new Set();
    this.sessions=new Map();
    this.past = [];
    this.future = [];
    this.state = {
      board: emptyBoard(), scope:'', tabs:[], catalog: blankCatalog, gate: 'loading', selected: [], wire: null, frame:null, selectedFrames:[],
      saving: '', progress: null, toast: null, error: null
    };
    this.saved = this.state.board;
    this.revision = 0;
    this.ready = false;
    this.clipboard = null;
    this.sequence = 0;
  }
  subscribe = fn => { this.listeners.add(fn); return () => this.listeners.delete(fn); };
  snapshot = () => this.state;
  set(patch) {
    this.state = { ...this.state, ...patch };
    for (const fn of this.listeners) fn();
  }
  notify(code, extra = {}) {
    clearTimeout(this.toastTimer);
    this.set({ toast: { code, ...extra } });
    this.toastTimer = setTimeout(() => this.set({ toast: null }), extra.error ? 6200 : 2800);
  }
  get locked() { return !!this.state.gate || !!this.state.progress; }
  get project() { return this.state.board; }
  get scope() { return this.state.scope; }
  get board() { return sheet(this.project,this.scope); }
  get live() { return this.sessions.get(this.scope); }
  get declarations() {
    const board=this.board,root=this.scope && this.project;
    const local=board.variables,global=root?.variables;
    if(!this.varCache || this.varCache.local!==local || this.varCache.global!==global) {
      const list=variableList(board,root);
      this.varCache={local,global,list,byId:new Map(list.map(v=>[v.key,v]))};
    }
    return this.varCache;
  }
  get variables() { return this.declarations.list; }
  variable(key) { return this.declarations.byId.get(key)?.node; }
  variableOf(node) { return this.variable(node.variableId); }
  variableValue(key) {
    if(this.graph.plan?.values.has(key)) return this.graph.plan.values.get(key);
    return this.variable(key)?.value;
  }
  accessCount(key) {
    if(this.scope && !key.startsWith('@')) return this.board.nodes.filter(n=>n.variableId===key).length;
    const id=key.replace(/^@/,'');
    return this.project.nodes.filter(n=>n.variableId===id).length+
      (this.project.flows || []).reduce((n,f)=>n+f.nodes.filter(v=>v.variableId==='@'+id).length,0);
  }
  declare(kind,title,pin,position,global=false,initial) {
    if(this.locked) return;
    const external=global && !!this.scope;
    try {
      const variable={...initialVariable(this,kind,title,pin,external),...initial};
      const host=external?this.project:this.board;
      let next={...host,variables:[...host.variables || [],variable]};
      let read;
      if(pin) {
        // A global declared from a subworkflow still needs its reader on
        // the active sheet. The declaration and the new wire undo together.
        const access=placeAccess(this,external?this.board:next,variable,(external?'@':'')+variable.id,
          position,pin.side==='in'?pin:null,false);
        next=external?invalidateCalls(replaceSheet(next,this.scope,access.board),this.scope):access.board;
        read=access.node;
      }
      if(external?this.changeProject(next):this.change(next)) {
        if(read) this.select([read.id]);
        return {variable,key:(external?'@':'')+variable.id,read};
      }
    } catch(error) {this.notify(error.code || 'badGraph',{error:true});}
  }
  editVariable(key,patch) {
    if(this.locked) return;
    const existing=this.variable(key);
    if(!existing) return;
    const external=key.startsWith('@'), host=external?this.project:this.board;
    let variable;
    if(patch) {
      variable={...patch,title:patch.title.trim(),id:existing.id};
      if(!variable.title || host.variables.some(v=>v!==existing && nameKey(v.title)===nameKey(variable.title)))
        return this.notify('duplicateVariable',{error:true});
      if(!canRead(existing,variable) && this.accessCount(key)) return this.notify('variableInUse',{error:true});
    }
    try {
      const next=readBoard(updateDeclaration(host,key,variable));
      return external ? this.changeProject(next) : this.change(next);
    } catch(error) {this.notify(error.code || 'badGraph',{error:true});}
  }
  switchTab(scope='',close) {
    if(this.locked || scope && !this.project.flows?.some(f=>f.id===scope)) return;
    const tabs=this.state.tabs.filter(id=>id!==close);
    if(scope && !tabs.includes(scope)) tabs.push(scope);
    this.group=undefined;
    this.set({scope,tabs,...(scope!==this.scope && {selected:[],wire:null,frame:null,selectedFrames:[],error:null})});
  }
  changeProject(board,scope=this.scope,selected=[]) {
    if(this.locked) return;
    const tabs=this.state.tabs.filter(id=>board.flows?.some(f=>f.id===id));
    if(scope && !tabs.includes(scope)) tabs.push(scope);
    this.sessions.clear();
    return this.commit(board,true,undefined,{tabs,scope,selected,wire:null,frame:null,selectedFrames:[]});
  }
  newFlow(rect,t,fold=false) {
    if(this.locked) return;
    try {
      const {project,flow,call}=createFlow(this,t('subflow'),rect,t,fold);
      if(this.changeProject(project,call ? this.scope : flow.id,call ? [call.id] : [])) return flow;
    } catch(error) {this.notify(error.code || 'badGraph',{error:true});}
  }
  addCall(flowId,point,pin) {
    if(this.locked || !this.graph.flows.has(flowId)) return;
    if(dependsOn(this.graph.flows,flowId,this.scope)) return this.notify('recursiveFlow',{error:true});
    const call=makeCall(flowId,point);
    Object.assign(call,vacantSpot(this.graph,call,point));
    const board={...this.board,nodes:[...this.board.nodes,call]};
    if(pin?.kind===EXEC) {
      const from=pin.side==='out'?pin.id:call.id,to=pin.side==='in'?pin.id:call.id;
      const issue=execIssue(new Map(this.graph.nodes).set(call.id,call),this.graph.exec,from,to,pin.side==='out'?pin.port:EXEC);
      if(issue) return this.notify(issue,{error:true});
      board.exec=[...this.graph.exec,controlLink(uid(),from,to,pin.side==='out'?pin.port:EXEC)];
    }
    if(this.change(board)) {this.select([call.id]);return call;}
  }
  deleteFlow(id) {
    if([this.project,...this.project.flows].some(layer=>layer.nodes.some(n=>n.flowId===id)))
      return this.notify('flowInUse',{error:true});
    return this.changeProject({...this.project,flows:this.project.flows.filter(f=>f.id!==id)},this.scope===id?'':this.scope);
  }
  get catalog() { return this.state.catalog; }
  get graph() {
    const {nodes,edges,flows,entry,exec,variables}=this.board;
    const live=this.live,c=this.cached;
    if(!c || c.nodes!==nodes || c.edges!==edges || c.flows!==flows || c.catalog!==this.catalog ||
      c.live!==live || c.entry!==entry || c.exec!==exec || c.variables!==variables || c.globals!==this.project.variables) {
      this.cached={nodes,edges,flows,entry,exec,variables,live,globals:this.project.variables,
        catalog:this.catalog,value:inspect(this.board,this.catalog,live)};
    }
    return this.cached.value;
  }
  get visibleNodes() {return this.board.entry?[this.board.entry,...this.board.nodes]:this.board.nodes;}
  get objects() { return [...this.visibleNodes,...this.board.frames||[]]; }
  get hasContent() {return !!(this.board.nodes.length || this.board.frames?.length);}
  getFrame(id=this.state.frame) { return this.board.frames?.find(f=>f.id===id); }
  getNode(id) { return this.graph.nodes.get(id) || this.graph.runtime?.nodes.get(id); }
  get runtime() {return this.graph.runtime || this.graph;}
  owner(id) {return this.graph.plan?.owners.get(id) || id;}
  async refresh(manual = false, entering = false) {
    if (this.state.progress) return;
    const seq = ++this.sequence;
    if (!this.ready) this.set({ gate: 'loading' });
    try {
      // A temporary provider outage must not hide the user's files. On
      // re-entry check for another window's edits before reusing a cache.
      const check=entering && !this.templateMeta && this.saved===this.project;
      const [availability,data]=await Promise.all([
        this.api.catalog().then(catalog=>({catalog}),error=>({failure:error.code || 'requestFailed'})),
        !this.ready || check ? this.api.load() : null
      ]);
      if(seq!==this.sequence || this.task) return;
      if(data && (!this.ready || data.revision!==this.revision && this.saved===this.project)) {
        this.past=[];
        this.future=[];
        this.archive=new VersionIndex();
        this.revision = data.revision;
        this.saved = readBoard(data.board);
        if([data.board,...data.board.flows || []].some(layer=>layer.variables===undefined && layer.nodes.some(isAccess)))
          this.notify('separatedVariables');
        this.sessions.clear();
        this.ready = true;
        if(this.api.resources) this.loadResources().catch(()=>this.notify('historyFailed',{error:true}));
        this.set({ board: this.saved, scope:'', tabs:[], selected: [], wire: null, frame:null, selectedFrames:[], saving: 'saved' });
      }
      if(availability.failure) {this.set({gate:availability.failure});return;}
      const {catalog}=availability;
      if(!catalog.models.some(m=>!m.unavailable)) {this.set({gate:'noModels',catalog});return;}
      this.set({ gate: '', catalog });
      if (this.resume()) return;
      if (manual) this.notify('refreshed');
    } catch (error) {
      if (seq === this.sequence && !this.task) this.set({ gate: error.code || 'requestFailed' });
    }
  }
  change(board, history = true, group) {
    if (this.locked) return;
    if ((board.frames?.length||0) > MAX_FRAMES || board.nodes.length > MAX_NODES || board.edges.length > 3000) return this.notify('tooLarge', { error: true });
    try {
      const before=this.board;
      const topology=board.edges!==before.edges || board.exec!==before.exec || board.nodes.length!==before.nodes.length;
      if(topology && needsPlan(board)) expandGraph(board);
      board=accommodate(before,board,this.graph,this.catalog);
      const project=storeSheet(this.project,this.scope,board,before);
      if(this.scope && topology) {
        // Even a definition that has no caller on the main canvas must stay
        // loadable. Validate all affected parents before committing an edit.
        const flows=flowMap(project);
        for(const flow of flows.values()) if(flow.id!==this.scope && dependsOn(flows,flow.id,this.scope))
          expandGraph(sheet(project,flow.id));
        if(needsPlan(project)) expandGraph(project);
      }
      if(changedContent(before,board)) this.sessions.clear();
      return this.commit(project,history,group);
    } catch(error) {
      this.notify(error.code || 'badGraph',{error:true});
    }
  }
  commit(board,history,group,extra={}) {
    if (history) {
      const now = Date.now();
      if (!group || this.group !== group || typeof group !== 'symbol' && this.groupTime < now - 650) {
        this.past.push(this.checkpoint());
        if (this.past.length > 80) this.past.shift();
      }
      this.group = group;
      this.groupTime = now;
      this.future.length = 0;
    }
    this.set({ board, error: null, ...extra });
    this.queueSave();
    return true;
  }
  queueSave() {
    clearTimeout(this.timer);
    if (this.state.saving === 'conflict') return;
    this.set({ saving: 'saving' });
    this.timer = setTimeout(() => this.save(), 450);
  }
  async save() {
    clearTimeout(this.timer);
    if (!this.ready || this.state.saving === 'conflict') return;
    if (this.writing) return this.writing;
    this.writing = this.flush();
    try { await this.writing; } finally { this.writing = null; }
  }
  async flush() {
    while (this.saved !== this.project) {
      const board = this.project;
      try {
        const {revision,historyFailed} = await this.api.save(board, this.revision, this.task?.run);
        if(historyFailed) this.notify('historyFailed',{error:true});
        this.revision = revision;
        this.saved = board;
        if (this.task?.jobs.size) this.rememberJob();
      } catch (error) {
        this.set({ saving: error.code === 'conflict' ? 'conflict' : 'saveFailed' });
        this.notify(this.state.saving, { error: true });
        return;
      }
    }
    this.set({ saving: 'saved' });
  }
  async reload() {
    if (this.state.progress || this.writing) return;
    clearTimeout(this.timer);
    this.ready = false;
    this.past = []; this.future = [];
    await this.refresh();
  }
  view(view) {
    if (this.state.gate || view === this.board.view) return;
    this.set({board:replaceSheet(this.project,this.scope,{...this.board,view})});
    this.queueSave();
  }
  checkpoint() {
    return { board: this.project, scope:this.scope, tabs:this.state.tabs, selected: this.state.selected, wire: this.state.wire, frame:this.state.frame, selectedFrames:this.state.selectedFrames };
  }
  history(redo = false) {
    if (this.locked) return;
    const stack = redo ? this.future : this.past;
    if (!stack.length) return;
    (redo ? this.past : this.future).push(this.checkpoint());
    this.group = undefined;
    const previous=stack.pop();
    this.sessions.clear();
    const board=previous.scope===this.scope ? replaceSheet(previous.board,this.scope,{...sheet(previous.board,this.scope),view:this.board.view}) : previous.board;
    this.set({...previous,board,error:null});
    this.queueSave();
  }
  select(ids, wire = null, frame = null, selectedFrames = frame ? [frame] : []) {
    this.set({ selected: ids, wire, frame:selectedFrames[0] || null, selectedFrames });
  }
  selectFrame(id) { this.select([],null,id); }
  contents(id=this.state.frame) {
    const f=this.getFrame(id);
    return f ? members(this.board,f,this.graph) : {nodes:[],frames:[]};
  }
  addFrame(at,title,group) {
    const frame=framed(this.board,this.state.selected,this.graph,at,title,this.state.selectedFrames);
    if(this.change({...this.board,frames:[...(this.board.frames||[]),frame]},true,group)) {
      this.selectFrame(frame.id);
      return frame;
    }
  }
  patchFrame(id,patch,group) {
    const frames=this.board.frames.map(f=>f.id===id?{...f,...patch}:f);
    this.change({...this.board,frames},true,group);
  }
  // Capture members at pointer-down so dragging across another group never picks it up.
  selectionIds() {
    const ids=new Set([...this.state.selected,...this.state.selectedFrames]);
    for(const id of this.state.selectedFrames) {
      const {nodes,frames}=this.contents(id);
      for(const n of [...nodes,...frames]) ids.add(n.id);
    }
    return ids;
  }
  moveSelection(dx,dy,group,ids=this.selectionIds()) {
    const move=n=>ids.has(n.id) ? {...n,x:n.x+dx,y:n.y+dy} : n;
    this.change({...this.board,...(this.board.entry && {entry:move(this.board.entry)}),frames:this.board.frames.map(move),nodes:this.board.nodes.map(move)},true,group);
  }
  dragFrame(id,dx,dy,group,contents=this.contents(id),resize=false) {
    const frame=this.getFrame(id);
    if(!frame) return;
    if(resize) return this.patchFrame(id,resizeFrame(frame,dx,dy),group);
    this.moveSelection(dx,dy,group,new Set([id,...contents.nodes.map(n=>n.id),...contents.frames.map(f=>f.id)]));
  }
  expand(id,rect) {
    const node=this.getNode(id);
    if(!node || !multiple(node)) return;
    try {
      const group=expandRows(this.board,this.graph,node,toolValue(this.graph,node).items,this.catalog);
      const board=append(this.board,group);
      board.view=fit(group.frames.slice(0,3),rect);
      if(this.change(board)) this.selectFrame(group.frames[0].id);
    } catch(error) {
      this.notify(error.message==='batchLimit'?'batchLimit':'tooLarge',{error:true});
    }
  }
  // Limit "run all" to active branches ending at a sink. An explicitly
  // selected task can still be run independently to inspect an alternative.
  targets(scope) { return runTargets(this.board,this.graph,scope); }
  selectedTargets() {
    const nodes=this.state.selected.map(id=>this.getNode(id)).filter(Boolean);
    return nodes.length ? this.targets(nodes) : [];
  }
  modeLocked(id) {
    return this.graph.incoming.get(id).some(e=>e.port==='condition' || e.port==='b');
  }
  patch(id, patch, group) {
    const node=this.getNode(id);
    if(isAccess(node) && ('title' in patch || 'binding' in patch || 'variableId' in patch)) return;
    if(isSetter(node) && patch.conditional===false && this.modeLocked(id)) return this.notify('lockMode',{error:true});
    const board=applyNodes(this.board,n=>n.id===id ? {...n,...patch} : n);
    return this.change(Object.keys(patch).every(k => ['title','expanded'].includes(k)) ? board : dirtyFrom(board, [id]), true, group);
  }
  changeArms(id,delta) {
    const node=this.getNode(id);
    if(this.locked || node?.role!=='sequence' || Math.abs(delta)!==1) return;
    const count=Number(node.params.count)+delta;
    if(count<2 || count>MAX_ARMS) return;
    if(delta<0 && this.graph.exec.some(e=>e.from===id && e.out===armKey(count)))
      return this.notify('execOccupied',{error:true});
    this.patch(id,{params:{count:String(count)}});
  }
  changeOperands(id,delta) {
    const node=this.getNode(id);
    const spec=specFor(node);
    if(this.locked || !spec?.variadic || Math.abs(delta)!==1) return;
    const count=spec.inputs.length+delta;
    if(count<2 || count>OPERANDS.length) return;
    if(delta<0 && this.graph.incoming.get(id).some(e=>portOf(e)===OPERANDS[count])) return;
    this.patch(id,{params:resizeOperands(node,count)});
  }
  addDraft(draft, rect) {
    if (this.locked || !draft) return false;
    try {
      const scope=draft.scope ?? '';
      if(scope && !this.graph.flows.has(scope)) throw new Error('draftStale');
      const { combined, index } = validateAdditions(sheet(this.project,scope),draft,this.catalog);
      if(scope!==this.scope) this.switchTab(scope);
      // Lay out just the new subgraph. The old cards never jump, including
      // when an upstream output on this board is wired into the proposal.
      const ids = new Set(draft.nodes.map(n=>n.id));
      const sub={...emptyBoard(),flows:this.project.flows,nodes:draft.nodes,variables:combined.variables,
        edges:draft.edges.filter(e=>ids.has(e.from)),exec:(draft.exec || []).filter(e=>ids.has(e.from))};
      const arranged = arrange(sub,inspect(sub,this.catalog));
      const old = this.hasContent && bounds(this.objects,this.graph);
      const x = old ? old.x + old.width + 125 : 0;
      const y = old ? old.y : 0;
      const added = arranged.nodes.map(n=>({...n,x:n.x+x,y:n.y+y}));
      const frame=draft.frame && framed({...combined,nodes:added},[...ids],index,{x,y},draft.title||'');
      const entry=!old && this.board.entry?mainStart(x-310,y):null;
      const board = readBoard({ ...combined, ...(entry && {entry}),nodes:[...this.board.nodes,...added],
        ...(frame && {frames:[...combined.frames,frame]}),view:fit([...(entry?[entry]:[]),...frame?[frame]:added],rect,index) });
      if (!this.change(board)) return false;
      if(frame) this.selectFrame(frame.id); else this.select([...ids]);
      this.notify('draftAdded');
      return true;
    } catch {
      this.notify('draftStale', {error:true});
      return false;
    }
  }
  addAccess(key,position,pin,write=false) {
    const variable=this.variable(key);
    if(this.locked || !variable) return;
    try {
      const {node,board}=placeAccess(this,this.board,variable,key,position,pin,write);
      if(this.change(board)) {this.select([node.id]);return node;}
    } catch(error) {this.notify(error.code || 'badGraph',{error:true});}
  }
  addReader(key,position,pin) {return this.addAccess(key,position,pin);}
  addSetter(key,position,pin) {return this.addAccess(key,position,pin,true);}
  bindReader(id,key) {
    const node=this.getNode(id),variable=this.variable(key);
    if(this.locked || !isAccess(node) || !canRead(variable,node) || node.variableId===key) return;
    const board=applyNodes(this.board,n=>n.id!==id?n:retarget(n,key,variable));
    return this.change(dirtyFrom(board,[id,node.variableId]));
  }
  add(kind, role, position, pin, values = {}) {
    const node = { ...createNode(kind, role, freeSpot(this.board.nodes, position), this.catalog), ...values };
    let board = { ...this.board, nodes: [...this.board.nodes, node] };
    if(isAccess(node)) return this.addAccess(values.variableId,position,pin,isSetter(node));
    if(pin?.kind===EXEC) {
      const from=pin.side==='out'?pin.id:node.id,to=pin.side==='in'?pin.id:node.id;
      const issue=execIssue(new Map(this.graph.nodes).set(node.id,node),this.graph.exec,from,to,pin.side==='out'?pin.port:EXEC);
      if(issue) return this.notify(issue,{error:true});
      board.exec=[...this.graph.exec,controlLink(uid(),from,to,pin.side==='out'?pin.port:EXEC)];
    } else if (pin) {
      if(node.kind==='enum' && pin.kind==='enum') {
        const parent=this.getNode(pin.id);
        const binding=pin.side==='in' ? inputFor(parent,pin.kind,this.catalog,pin.port,this.graph)?.binding : sourceNode(this.graph,pin.id,pin.port)?.binding;
        const entry=enumEntries(this.catalog).find(e=>sameBinding(e.binding,binding));
        if(!entry) return this.notify('missingEnum',{error:true});
        const initial=generating(parent) ? fieldValue(parent,entry.field) : pin.side==='in' ? parent.params?.[pin.port] ??
          portFor(parent,'in',pin.port,this.graph.flows)?.value : textOutput(this.graph,pin.id,pin.port);
        bindEnum(node,entry,initial);
      }
      if (pin.side === 'out' && generating(node)) {
        const source = sourceNode(this.graph,pin.id,pin.port);
        const model = source && modelForLink(this.catalog, kind, source);
        if (!model) return this.notify('unsupported', { error: true });
        Object.assign(node, modelPatch(model), { presetId: initialPreset(kind, model) });
        if (pin.kind === 'text' && fixed(presetOf(this.catalog, node))) node.presetId = '';
      }
      const from = pin.side === 'out' ? pin.id : node.id;
      const to = pin.side === 'in' ? pin.id : node.id;
      const port = pin.side === 'in' ? pin.port || pin.kind : combining(node) ? partKey(0) : specFor(node) ? firstPort(specFor(node),pin.kind) : pin.kind==='enum' ? sourceNode(this.graph,pin.id,pin.port).binding.port : pin.kind;
      const out=pin.side==='out' && flowNode(this.getNode(pin.id)) ? pin.port : undefined;
      const issue = connectionIssue(inspect(board, this.catalog), this.catalog, from, to, pin.kind, port,false,out);
      if (issue) { this.notify(issue, { error: true }); return; }
      board = dirtyFrom({ ...board, edges: [...board.edges, { id: uid(), from, to, kind: pin.kind, port, ...(out && {out}) }] }, [to]);
    }
    if (this.change(board)) { this.select([node.id]); return node; }
  }
  link(first, last) {
    if (first.side===last.side) return this.notify('wrongType',{error:true});
    const [out,input]=first.side==='out'?[first,last]:[last,first];
    const to=input.id, from=out.id;
    if(out.kind===EXEC || input.kind===EXEC) {
      if(input.kind!==out.kind) return this.notify('wrongType',{error:true});
      const issue=execIssue(this.graph.nodes,this.graph.exec,from,to,out.port);
      if(issue) return this.notify(issue,{error:true});
      if(this.change({...this.board,exec:[...this.graph.exec,controlLink(uid(),from,to,out.port)]})) this.select([to]);
      return;
    }
    let {kind,port=kind}=input;
    let nodes=this.board.nodes, graph=this.graph;
    if(input.append) {
      const target=graph.nodes.get(to), spec=specFor(target);
      if(!spec?.variadic || spec.inputs.length>=OPERANDS.length || this.locked) return;
      const count=spec.inputs.length+1;
      kind=spec.inputs[0].kind;
      port=OPERANDS[count-1];
      nodes=nodes.map(n=>n!==target ? n : {...n,params:resizeOperands(n,count)});
      // Only commit the extra input with its wire, once validation succeeds.
      graph=inspect({...this.board,nodes},this.catalog);
    }
    const outputId=flowNode(graph.nodes.get(from)) ? out.port : undefined;
    const issue=connectionIssue(graph,this.catalog,from,to,kind,port,true,outputId);
    if(issue) return this.notify(issue,{error:true});
    const edges=[...this.board.edges];
    const source=sourceNode(graph,from,outputId);
    const role=conversionFor(graph,from,to,kind,outputId);
    let origin=source;
    if(role) {
      const at=conversionSpot(graph,graph.nodes.get(from),graph.nodes.get(to),port,outputId);
      origin=createNode(kind,role,at,this.catalog);
      nodes=[...nodes,origin];
      edges.push({id:uid(),from,to:origin.id,kind:source.kind,port:specFor(origin).inputs[0].key,...(outputId && {out:outputId})});
    }
    edges.push({id:uid(),from:origin.id,to,kind,port,...(!role && outputId && {out:outputId})});
    if(this.change(dirtyFrom({...this.board,nodes,edges},[to]))) this.select([to]);
  }
  edgesFor({id,side,port,kind}) {
    if(kind===EXEC || port===EXEC) return this.graph.exec.filter(e=>side==='out'?e.from===id && (!port || (e.out || EXEC)===port):e.to===id);
    return side === 'out' ? (this.graph.outgoing.get(id) || []).filter(e=>!e.out || !port || e.out===port) :
      (this.graph.incoming.get(id) || []).filter(edge => portOf(edge) === (port || kind));
  }
  unlink(pin) {
    const wires = this.edgesFor(pin).map(e => e.id);
    if (wires.length) this.remove([], wires);
  }
  remove(ids = this.state.selected, wire = this.state.wire) {
    ids=ids.filter(id=>!boundary(this.getNode(id)));
    const frames = wire ? this.board.frames : this.board.frames.filter(f=>!this.state.selectedFrames.includes(f.id));
    if (!ids.length && !wire && frames.length===this.board.frames.length) return;
    const removed = new Set(Array.isArray(wire) ? wire : [wire]);
    const {board,dropped}=disconnect({...this.board,frames},e=>removed.has(e.id),ids);
    if (this.change(dirtyFrom(board, dropped.map(e => e.to)))) this.select([]);
  }
  reorder(id, direction) {
    const edges = [...this.board.edges];
    const current = edges.find(e => e.id === id);
    const group = edges.filter(e => e.to === current.to && portOf(e) === portOf(current));
    const other = group[group.indexOf(current) + direction];
    if (!other) return;
    const a = edges.indexOf(current), b = edges.indexOf(other);
    [edges[a], edges[b]] = [other, current];
    this.change(dirtyFrom({ ...this.board, edges }, [current.to]));
  }
  exportSelection() { return portableSelection(this); }
  selection(mode) {
    const selected=this.selectionIds();
    selected.delete(ENTRY);
    if(mode) for(const n of this.board.nodes) if(boundary(n)) selected.delete(n.id);
    if (!selected.size) return;
    const internal=e=>selected.has(e.from) && selected.has(e.to);
    return {
      nodes:this.board.nodes.filter(n=>selected.has(n.id)),
      edges:this.board.edges.filter(internal),
      exec:this.graph.exec.filter(internal),
      frames:this.board.frames.filter(f=>selected.has(f.id))
    };
  }
  copy() {
    const fragment=this.selection('copy');
    if(fragment) this.clipboard={...fragment,sourceScope:this.scope};
    return fragment;
  }
  cut() {
    const fragment=this.copy();
    if(!fragment) return;
    if(!fragment.frames.length) return this.remove();
    const frames=this.board.frames.filter(f=>!fragment.frames.includes(f));
    const {board,dropped}=disconnect({...this.board,frames},()=>false,fragment.nodes.map(n=>n.id));
    if(this.change(dirtyFrom(board,dropped.map(e=>e.to)))) this.select([]);
  }
  paste(point,fragment=this.clipboard,rect) {
    if (!fragment || this.locked || !(fragment.nodes.length || fragment.frames?.length || fragment.variables?.length || fragment.flows?.length)) return;
    const box=bounds([...fragment.nodes,...fragment.frames||[]],this.graph);
    const dx=point ? point.x-box.x : fragment.frames?.length ? box.width+54 : 44;
    const dy=point ? point.y-box.y : fragment.frames?.length ? 0 : 48;
    const group=duplicateFragment(fragment,dx,dy);
    // Clipboard references stay attached only inside the same accessible scope.
    if(fragment.sourceScope!==undefined && fragment.sourceScope!==this.scope) {
      for(const n of group.nodes) if(isAccess(n)) {
        if(!fragment.sourceScope) n.variableId='@'+n.variableId;
        else if(!n.variableId.startsWith('@')) n.variableId=uid();
        else if(!this.scope) n.variableId=n.variableId.slice(1);
      }
    }
    try {
      const imported=!!(fragment.flows?.length || fragment.variables?.length || fragment.exec?.some(e=>e.from===ENTRY));
      const host=imported ? importedFlows(this.project,fragment,group) : this.board;
      const board=append(host,group);
      if(rect) board.view=fit([...group.nodes,...group.frames],rect,inspect(board,this.catalog));
      if(imported ? this.changeProject(board,'') : this.change(board)) {
        if(group.frames.length) this.selectFrame(group.frames[0].id);
        else this.select(group.nodes.map(n=>n.id));
        if(fragment===this.clipboard) this.clipboard={...group,sourceScope:this.scope};
        return true;
      }
    } catch(error) { this.notify(['cycle','recursiveFlow','flowLimit'].includes(error.code)?error.code:'tooLarge',{error:true}); }
  }
  move(ids, dx, dy, group) {
    if(ids.includes(ENTRY)) return this.moveSelection(dx,dy,group,new Set(ids));
    this.change(applyNodes(this.board, n => ids.includes(n.id) ? { ...n, x: n.x + dx, y: n.y + dy } : n), true, group);
  }
  tidy(rect) {
    const board = tidyBoard(this.board,this.graph,this.catalog);
    const content=[...board.nodes,...board.frames||[]];
    if(board.entry && content.length) {
      const area=bounds(content,this.graph);
      const first=board.nodes.find(n=>n.id===board.exec?.find(e=>e.from===ENTRY)?.to);
      board.entry=mainStart(area.x-246,first?.y ?? area.y);
      content.push(board.entry);
    }
    this.change({ ...board, view: fit(content, rect, this.graph) });
  }
  templateSelection() {
    const doc=portableSelection(this);
    if(!doc.nodes.length) throw Object.assign(new Error('selectNodes'),{code:'selectNodes'});
    // Preserve the position of an included entry. A selected segment with
    // just one incoming arrow can also run independently when reused.
    if(!doc.exec.some(e=>e.from===ENTRY)) {
      const ids=new Set(doc.nodes.map(n=>n.id));
      const incoming=this.graph.exec.filter(e=>!ids.has(e.from) && ids.has(e.to));
      if(incoming.length===1) doc.exec.push(controlLink(uid(),ENTRY,incoming[0].to));
    }
    const first=doc.nodes.find(n=>doc.exec.some(e=>e.from===ENTRY && e.to===n.id));
    const area=bounds([...doc.nodes,...doc.frames],inspect(doc,this.catalog));
    doc.entry=mainStart(area.x-246,first?.y ?? area.y);
    return readBoard(doc);
  }
  insertTemplate(archive,title,rect) {
    if(this.locked) return false;
    const blank=!this.scope && !this.hasContent;
    const old=!blank && bounds(this.objects,this.graph);
    const area=bounds([...archive.nodes,...archive.frames],inspect(archive,this.catalog));
    const isolated=this.scope || !blank && archive.exec.some(e=>e.from===ENTRY);
    const group=duplicateFragment(archive,isolated || !old?0:old.x+old.width+130-area.x,
      isolated || !old?0:old.y-area.y,true);
    if(isolated) {
      const {project,id}=templateFlow(this.project,archive,group,title,rect,this.catalog);
      if(this.changeProject(project,id)) {
        this.notify('templateInFlow');
        return true;
      }
      return false;
    }
    const host=importedFlows(this.project,archive,group);
    const board=append(host,group);
    if(blank) board.entry={...archive.entry};
    board.view=fit([...(blank?[board.entry]:[]),...group.nodes,...group.frames],rect,inspect(board,this.catalog));
    if(!this.changeProject(board,'')) return false;
    if(group.frames.length===1) this.selectFrame(group.frames[0].id);
    else this.select(group.nodes.map(n=>n.id));
    return true;
  }
  async upload(file, position, pin, replace) {
    if (this.locked || !file) return;
    if (!replace && (!pin || pin.kind==='text') && /\.(txt|csv|tsv|md|json)$/i.test(file.name)) {
      try {
        if(file.size>64000) return this.notify('tooLarge',{error:true});
        const text=await file.text();
        if(text.length>16000) return this.notify('tooLarge',{error:true});
        const role=/\.(csv|tsv)$/i.test(file.name)?'table':/\.json$/i.test(file.name)?'pickJson':'document';
        const defaults=createNode('text',role,position,this.catalog).params;
        return this.add('text',role,position,pin,{params:{...defaults,text},title:file.name.slice(0,120)});
      } catch { return this.notify('badReference',{error:true}); }
    }
    const kind = file.type.startsWith('audio/') ? 'audio' : file.type.startsWith('video/') ? 'video' : file.type.startsWith('image/') ? 'image' : '';
    if (!kind || pin && pin.kind !== kind || replace && replace.kind !== kind) return this.notify('badReference', { error: true });
    if (pin && !inputFor(this.getNode(pin.id), kind, this.catalog,pin.port||kind,this.graph)?.local) return this.notify('unsupported', { error: true });
    try {
      const data = await this.api.upload(kind, file);
      if (this.locked) throw new Error();
      const patch = { asset: data.asset, url: '', title: file.name.slice(0, 120) };
      if (replace && this.getNode(replace.id)) this.patch(replace.id, patch);
      else this.add(kind, 'source', position, pin, patch);
    } catch (error) { this.notify(error.code || 'requestFailed', { error: true }); }
  }
  async loadResources() {
    const archive=this.archive;
    const {items,incomplete}=await this.api.resources();
    if(archive!==this.archive) return [];
    if(incomplete) this.notify('historyFailed',{error:true});
    for(const row of items) this.archive.add(row);
    this.set({libraryVersion:(this.state.libraryVersion || 0)+1});
    return items;
  }
  versions(node) {return this.archive.versions(this.scope,node);}
  async chooseVersion(id,version) {
    const node=this.getNode(id);
    const scope=this.scope,original=this.graph;
    if(this.locked || !node?.results || !version) return false;
    const request=this.versionRequest=Symbol();
    try {
      if(version.asset) await this.api.checkFile?.(node.kind,version.asset);
      let selected=await fullResult(this.api,version);
      const config=configurationFor(this.catalog,node);
      if(selected.config && config) selected={...selected,acceptedFor:config};
      // A slow text load must not undo an edit, sheet switch or newer pick.
      if(this.locked || this.scope!==scope || this.graph!==original || this.versionRequest!==request) return false;
      const results=[selected,...node.results.filter(r=>versionId(r)!==versionId(selected))].slice(0,12);
      const graph=this.runtime;
      const board=recordResult(this.board,this.graph.plan,id,results);
      const next=graph.outgoing.get(id).filter(e=>!graph.inactive.has(e.id)).map(e=>e.to);
      return this.change(dirtyFrom(board,next));
    } catch(error) { this.notify(error.code || 'historyFailed',{error:true});return false; }
  }
  check(ids) { return this.prepare(ids)?.order || []; }
  prepare(ids) {
    try { return prepareRun(this.board,this.catalog,ids,this.live); }
    catch (error) {
      const id=this.owner(error.node);
      this.select(id?[id]:[]);
      const code=error.code || 'badGraph';
      this.set({error:{id,code}});
      this.notify(code,{error:true});
    }
  }
  rememberJob() {
    const task=this.task;
    const jobs=[...task.jobs].map(([job,{id,slot,rank}])=>{
      // A later iteration can finish before this one. Preserve its place
      // across reloads without storing the output itself in sessionStorage.
      if(slot) {
        const newer=new Set();
        for(const item of task.histories.get(id)) {
          if(item===slot || newer.size===12) break;
          if(item.value && !task.jobs.has(item.job)) newer.add(versionId(item.value));
        }
        rank=newer.size;
      }
      return {id,job,...(rank && {rank})};
    });
    this.ticket.set(jobs.length ? {jobs,revision:this.revision,...(this.scope && {scope:this.scope})}:null);
  }
  resume() {
    const ticket=this.ticket.get();
    if(!ticket || this.locked) return false;
    if(ticket.scope && ticket.scope!==this.scope && ticket.revision===this.revision) this.switchTab(ticket.scope);
    const jobs=ticket.jobs || [ticket];
    if(ticket.revision!==this.revision || (ticket.scope || '')!==this.scope || this.saved!==this.project ||
        jobs.some(({id})=>!executes(this.getNode(id)) || specFor(this.getNode(id))?.run==='local')) {
      this.ticket.set(null);
      this.notify('jobChanged',{error:true});
      return true;
    }
    void this.run(jobs.map(item=>item.id),jobs);
    return true;
  }
  async persistRun(pending=false) {
    if(this.saved===this.project) return;
    await this.save();
    // A sibling can commit another result while the previous flush resolves.
    if(this.saved!==this.project && this.state.saving==='saved') await this.save();
    if(this.saved!==this.project) throw Object.assign(new Error(this.state.saving),{code:this.state.saving,pending});
  }
  async perform(step,index) {
    const {id}=step, task=this.task;
    const runtime=index.runtime || index;
    const node=runtime.nodes.get(id);
    const local=specFor(node)?.run==='local';
    // Multiple iterations of a generator can be in flight at once. Keep
    // history in invocation order even if the final request finishes first.
    if(!task.histories.has(id)) task.histories.set(id,node.results.map(value=>({value})));
    const history=task.histories.get(id);
    const job=local?null:step.job || uid(),slot={job};
    history.splice(step.rank || 0,0,slot);
    if(job) {
      task.jobs.set(job,{id,slot});
      this.rememberJob();
    }
    try {
      const source={node:id,scope:this.scope,title:node.title || '',issued:this.archive.issue()};
      let result;
      if(local) {
        result=await runLocal({graph:runtime,api:this.api},node,task.controller.signal);
        result={...result,rid:uid(),issued:source.issued};
      } else {
        const body=step.job ? undefined : {...requestFor(node,index),source:{
          ...source,run:task.run,revision:this.revision,config:configurationFor(this.catalog,node)
        }};
        result=await waitForResult(this.api,{job,signal:task.controller.signal,get cancel(){return task.cancel;}},body);
      }
      this.archive.add({...source,kind:node.kind,result});
      // A result can finish at the host while the user is stopping the
      // run. Keep it in the archive without replacing the selected output.
      if(task.cancel) {
        this.set({libraryVersion:(this.state.libraryVersion || 0)+1});
        return;
      }
      // Long text is fetched lazily outside the board's hot result cache.
      if(result.detail) {const {detail,...full}=result;result=full;}
      slot.value=result;
      const results=[],seen=new Set();
      for(const {value} of history) {
        if(!value || seen.has(versionId(value))) continue;
        results.push(value);
        seen.add(versionId(value));
        if(results.length===12) break;
      }
      // Retain at most 12 completed versions plus pending slots. Removing
      // only completed tails preserves the rank of late parallel responses.
      if(history.length>12) {
        let kept=0;
        for(let i=0;i<history.length;i++) {
          if(history[i].value && ++kept>12 && !task.jobs.has(history[i].job)) history.splice(i--,1);
        }
      }
      // Merge into the latest sheet. A faster sibling may already have saved
      // its output into this same subworkflow's cache.
      const board=recordResult(this.board,index.plan,id,results);
      this.past.push(this.checkpoint());
      if(this.past.length>80) this.past.shift();
      this.future.length=0;
      this.group=undefined;
      const marked=results[0]!==result?board:dirtyFrom(board,runtime.outgoing.get(id).filter(e=>!runtime.inactive.has(e.id)).map(e=>e.to));
      const updated=accommodate(this.board,marked,this.graph,this.catalog);
      this.set({board:replaceSheet(this.project,this.scope,updated)});
      await this.persistRun(true);
    } catch(error) {
      if(error.pending) task.pending.add(job);
      throw error;
    } finally {
      if(job && !task.pending.has(job)) {
        task.jobs.delete(job);
        this.rememberJob();
      }
    }
  }
  async run(ids,recover,prepared) {
    if(this.locked || !recover && this.resume()) return;
    const run=recover ? {order:ids,steps:[{type:'parallel',branches:recover.map(({id,job,rank})=>[{type:'task',id,job,rank}])}]} : prepared || this.prepare(ids);
    if(!run?.steps.length) return;
    const {order}=run;
    if(run.program) this.sessions.set(this.scope,freshRun());
    const task={run:uid(),cancel:false,controller:new AbortController(),jobs:new Map(),pending:new Set(),histories:new Map()};
    if(recover) for(const {job,id,rank} of recover) task.jobs.set(job,{id,rank});
    this.task=task;
    this.set({error:null});
    const active=new Map(),remaining=new Map(),waiting=new Set();
    for(const id of order) remaining.set(id,(remaining.get(id)||0)+1);
    const dequeue=id=>{
      if(remaining.get(id)===1) remaining.delete(id);
      else remaining.set(id,remaining.get(id)-1);
    };
    let complete=0,total=order.length;
    const update=()=>this.set({progress:{complete,total,active:new Set(active.keys()),waiting:new Set(waiting),
      queued:new Set(remaining.keys()),stopping:task.cancel}});
    update();
    try {
      // Save the exact inputs once, before any concurrent request can start.
      const hasTasks=order.some(id=>executes(this.getNode(id)));
      if(!recover && hasTasks) await this.persistRun();
      // Assignments cannot mutate the board during playback. Paid/local
      // generators need the current full sheet to invalidate all consumers.
      const reduced=!hasTasks && programBoard(this.board,ids);
      await playRun(run,{
        live:this.live,catalog:this.catalog,
        inspect:state=>inspect(reduced || this.board,this.catalog,state),
        yield:()=>new Promise(resolve=>setTimeout(resolve,0)),
        publish:state=>this.sessions.set(this.scope,state),
        stopped:()=>task.cancel || task.failed,
        failed:error=>{
          if(task.failed) return;
          task.failed=true;
          const id=this.owner(error.node || ids[0]);
          this.set({error:{id,code:error.uncertain?'uncertain':error.code || 'requestFailed',http:error.http}});
        },
        waiting:(id,pending)=>{
          if(pending) waiting.add(id);
          else waiting.delete(id);
          update();
        },
        skipped:ids=>{
          for(const id of ids) dequeue(id);
          total-=ids.length;
          update();
        },
        progress:(id,started)=>{
          if(started) active.set(id,(active.get(id)||0)+1);
          else {
            if(active.get(id)===1) active.delete(id);
            else active.set(id,active.get(id)-1);
            dequeue(id);
            complete++;
          }
          update();
        },
        task:(step,index)=>this.perform(step,index)
      });
      this.notify(task.cancel?'cancelled':recover?'recovered':order.every(id=>!executes(this.getNode(id)) ||
        specFor(this.getNode(id))?.run==='local')?'processed':'complete');
    } catch(error) {
      const code=error.uncertain?'uncertain':task.cancel?'cancelled':error.code || 'requestFailed';
      const id=this.owner(error.node || ids[0]);
      if(code==='settingsChanged') this.refreshAfterRun=true;
      this.set({error:{id,code,http:error.http},...(code==='conflict' && {saving:'conflict'})});
      this.notify(code,{error:true});
    } finally {
      this.task=null;
      this.set({progress:null});
      if(this.refreshAfterRun) {this.refreshAfterRun=false;void this.refresh();}
    }
  }
  stop() {
    if(!this.task) return;
    this.task.cancel=true;
    this.task.controller.abort();
    this.set({progress:{...this.state.progress,stopping:true}});
  }
}
