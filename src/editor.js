import {
  bindEnum, createNode, connectionIssue, conversionFor, descendants, emptyBoard, fixed, generating, inspect, initialPreset, inputFor, MAX_NODES,
  modelForLink, modelPatch, output, planRun, preferredModel, presetOf, readBoard, requestFor, uid
} from '../lib/graph.js';
import { activeInput, executes, firstPort, multiple, resizeOperands, specFor } from '../lib/tools.js';
import { OPERANDS } from '../lib/operators.js';
import { MAX_FRAMES } from '../lib/frames.js';
import { runLocal } from './media.js';
import { accommodate, append, duplicateFragment, expandRows, framed, members, resizeFrame, tidyBoard } from './sections.js';
import { combining, enumEntries, sameBinding, fieldValue, partKey, portOf, toolValue } from '../lib/fields.js';
import { canvasApi } from './api.js';
import { jobTicket, waitForResult } from './jobs.js';
import { validateAdditions } from '../lib/workflows.js';
import { arrange, bounds, conversionSpot, fit, freeSpot, WIDTH } from './layout.js';

const blankCatalog = { models: [], presets: {}, active: {} };
const applyNodes = (board, fn) => ({ ...board, nodes: board.nodes.map(fn) });
function dirtyFrom(board, ids) {
  const links = new Map(board.nodes.map(n => [n.id, []]));
  for (const e of board.edges) links.get(e.from).push(e);
  const nodes=new Map(board.nodes.map(n=>[n.id,n]));
  const index={nodes,incoming:new Map(board.nodes.map(n=>[n.id,[]])),tools:new Map(),text:new Map()};
  for(const e of board.edges) index.incoming.get(e.to).push(e);
  const changed = descendants(links,ids,e=>{
    const target=nodes.get(e.to);
    return !activeInput(target,portOf(e),specFor(target)?.conditional ? toolValue(index,target).values.condition : undefined);
  });
  return applyNodes(board, n => changed.has(n.id) && output(n) && executes(n) ? { ...n, dirty: true } : n);
}

export class Editor {
  constructor(session, api = canvasApi(session)) {
    this.api = api;
    this.session = session;
    this.ticket = jobTicket(session);
    this.listeners = new Set();
    this.past = [];
    this.future = [];
    this.state = {
      board: emptyBoard(), catalog: blankCatalog, gate: 'loading', selected: [], wire: null, frame:null, selectedFrames:[],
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
  get board() { return this.state.board; }
  get catalog() { return this.state.catalog; }
  get graph() {
    const { nodes, edges } = this.board;
    if (this.cached?.nodes !== nodes || this.cached.edges !== edges || this.cached.catalog !== this.catalog) {
      this.cached = { nodes, edges, catalog: this.catalog, value: inspect(this.board, this.catalog) };
    }
    return this.cached.value;
  }
  get objects() { return [...this.board.nodes,...this.board.frames||[]]; }
  getFrame(id=this.state.frame) { return this.board.frames?.find(f=>f.id===id); }
  getNode(id) { return this.graph.nodes.get(id); }
  async refresh(manual = false) {
    if (this.state.progress) return;
    const seq = ++this.sequence;
    if (!this.ready) this.set({ gate: 'loading' });
    try {
      const catalog = await this.api.catalog();
      if (seq !== this.sequence || this.task) return;
      if (!catalog.models.some(m => !m.unavailable)) { this.set({ gate: 'noModels', catalog }); return; }
      if (!this.ready) {
        const data = await this.api.load();
        if (seq !== this.sequence) return;
        this.revision = data.revision;
        this.saved = readBoard(data.board);
        this.ready = true;
        this.set({ board: this.saved, selected: [], wire: null, frame:null, selectedFrames:[], saving: 'saved' });
      }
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
    board=accommodate(this.board,board,this.graph,this.catalog);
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
    this.set({ board, error: null });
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
    while (this.saved !== this.board) {
      const board = this.board;
      try {
        const { revision } = await this.api.save(board, this.revision);
        this.revision = revision;
        this.saved = board;
        if (this.task?.job) this.rememberJob();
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
    this.set({ board: { ...this.board, view } });
    this.queueSave();
  }
  checkpoint() {
    return { board: this.board, selected: this.state.selected, wire: this.state.wire, frame:this.state.frame, selectedFrames:this.state.selectedFrames };
  }
  history(redo = false) {
    if (this.locked) return;
    const stack = redo ? this.future : this.past;
    if (!stack.length) return;
    (redo ? this.past : this.future).push(this.checkpoint());
    this.group = undefined;
    const { board, selected, wire, frame, selectedFrames } = stack.pop();
    this.set({ board: { ...board, view: this.board.view }, selected, wire, frame, selectedFrames, error: null });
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
    this.change({...this.board,frames:this.board.frames.map(move),nodes:this.board.nodes.map(move)},true,group);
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
  targets(scope) {
    const pool=scope || this.board.nodes;
    const ids=new Set(pool.map(n=>n.id));
    const sinks=new Set(pool.filter(n=>!this.graph.outgoing.get(n.id).some(e=>ids.has(e.to))).map(n=>n.id));
    const live=new Set(sinks);
    for(const id of live) for(const e of this.graph.incoming.get(id)){
      if(ids.has(e.from) && !this.graph.inactive.has(e.id)) live.add(e.from);
    }
    return pool.filter(n=>live.has(n.id) && (executes(n) || sinks.has(n.id) && this.graph.pending.has(n.id))).map(n=>n.id);
  }
  selectedTargets() {
    const nodes=this.state.selected.map(id=>this.getNode(id)).filter(Boolean);
    return nodes.length ? this.targets(nodes) : [];
  }
  patch(id, patch, group) {
    const board = applyNodes(this.board, n => n.id === id ? { ...n, ...patch } : n);
    this.change(Object.keys(patch).every(k => ['title','expanded'].includes(k)) ? board : dirtyFrom(board, [id]), true, group);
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
      const { combined, index } = validateAdditions(this.board,draft,this.catalog);
      // Lay out just the new subgraph. The old cards never jump, including
      // when an upstream output on this board is wired into the proposal.
      const ids = new Set(draft.nodes.map(n=>n.id));
      const sub = { ...emptyBoard(), nodes:draft.nodes, edges:draft.edges.filter(e=>ids.has(e.from)) };
      const arranged = arrange(sub,inspect(sub,this.catalog));
      const old = this.objects.length && bounds(this.objects,this.graph);
      const x = old ? old.x + old.width + 125 : 0;
      const y = old ? old.y : 0;
      const added = arranged.nodes.map(n=>({...n,x:n.x+x,y:n.y+y}));
      const frame=draft.frame && framed({...combined,nodes:added},[...ids],index,{x,y},draft.title||'');
      const board = readBoard({ ...combined, nodes:[...this.board.nodes,...added],
        ...(frame && {frames:[...combined.frames,frame]}),view:fit(frame?[frame]:added,rect,index) });
      if (!this.change(board)) return false;
      if(frame) this.selectFrame(frame.id); else this.select([...ids]);
      this.notify('draftAdded');
      return true;
    } catch {
      this.notify('draftStale', {error:true});
      return false;
    }
  }
  add(kind, role, position, pin, values = {}) {
    const node = { ...createNode(kind, role, freeSpot(this.board.nodes, position), this.catalog), ...values };
    let board = { ...this.board, nodes: [...this.board.nodes, node] };
    if (pin) {
      if(node.kind==='enum' && pin.kind==='enum') {
        const parent=this.getNode(pin.id);
        const binding=pin.side==='in' ? inputFor(parent,pin.kind,this.catalog,pin.port,this.graph)?.binding : parent.binding;
        const entry=enumEntries(this.catalog).find(e=>sameBinding(e.binding,binding));
        if(!entry) return this.notify('missingEnum',{error:true});
        const initial=generating(parent) ? fieldValue(parent,entry.field) : pin.side==='in' ? parent.params[pin.port] : toolValue(this.graph,parent).text;
        bindEnum(node,entry,initial);
      }
      if (pin.side === 'out' && generating(node)) {
        const source = this.getNode(pin.id);
        const model = source && modelForLink(this.catalog, kind, source);
        if (!model) return this.notify('unsupported', { error: true });
        Object.assign(node, modelPatch(model), { presetId: initialPreset(kind, model) });
        if (pin.kind === 'text' && fixed(presetOf(this.catalog, node))) node.presetId = '';
      }
      const from = pin.side === 'out' ? pin.id : node.id;
      const to = pin.side === 'in' ? pin.id : node.id;
      const port = pin.side === 'in' ? pin.port || pin.kind : combining(node) ? partKey(0) : specFor(node) ? firstPort(specFor(node),pin.kind) : pin.kind==='enum' ? this.getNode(pin.id).binding.port : pin.kind;
      const issue = connectionIssue(inspect(board, this.catalog), this.catalog, from, to, pin.kind, port);
      if (issue) { this.notify(issue, { error: true }); return; }
      board = dirtyFrom({ ...board, edges: [...board.edges, { id: uid(), from, to, kind: pin.kind, port }] }, [to]);
    }
    if (this.change(board)) { this.select([node.id]); return node; }
  }
  link(first, last) {
    if (first.side===last.side) return this.notify('wrongType',{error:true});
    const [out,input]=first.side==='out'?[first,last]:[last,first];
    const to=input.id, from=out.id;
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
    const issue=connectionIssue(graph,this.catalog,from,to,kind,port,true);
    if(issue) return this.notify(issue,{error:true});
    const edges=[...this.board.edges];
    const source=graph.nodes.get(from);
    const role=conversionFor(graph,from,to,kind);
    let origin=source;
    if(role) {
      const at=conversionSpot(graph,source,graph.nodes.get(to),port);
      origin=createNode(kind,role,at,this.catalog);
      nodes=[...nodes,origin];
      edges.push({id:uid(),from,to:origin.id,kind:source.kind,port:specFor(origin).inputs[0].key});
    }
    edges.push({id:uid(),from:origin.id,to,kind,port});
    if(this.change(dirtyFrom({...this.board,nodes,edges},[to]))) this.select([to]);
  }
  edgesFor({id,side,port,kind}) {
    return side === 'out' ? this.graph.outgoing.get(id) || [] :
      (this.graph.incoming.get(id) || []).filter(edge => portOf(edge) === (port || kind));
  }
  unlink(pin) {
    const wires = this.edgesFor(pin).map(e => e.id);
    if (wires.length) this.remove([], wires);
  }
  remove(ids = this.state.selected, wire = this.state.wire) {
    const frames = wire ? this.board.frames : this.board.frames.filter(f=>!this.state.selectedFrames.includes(f.id));
    if (!ids.length && !wire && frames.length===this.board.frames.length) return;
    const removed = new Set(Array.isArray(wire) ? wire : [wire]);
    // A conversion belongs to its link. Unplugging it should not strand a
    // half-connected adapter, or tear down another consumer of its output.
    const deleted=new Set(ids);
    const lost=e=>removed.has(e.id) || deleted.has(e.from) || deleted.has(e.to);
    for(const node of this.board.nodes) if(specFor(node)?.auto) {
      const inputs=this.graph.incoming.get(node.id), outputs=this.graph.outgoing.get(node.id);
      if(inputs.some(lost) || outputs.length && outputs.every(lost)) deleted.add(node.id);
    }
    const dropped=this.board.edges.filter(lost);
    const edges=this.board.edges.filter(e=>!lost(e));
    const board = { ...this.board, frames, nodes: this.board.nodes.filter(n => !deleted.has(n.id)), edges };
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
  selection() {
    const selected=this.selectionIds();
    if (!selected.size) return;
    return {
      nodes: this.board.nodes.filter(n => selected.has(n.id)),
      edges: this.board.edges.filter(e => selected.has(e.from) && selected.has(e.to)),
      frames:this.board.frames.filter(f=>selected.has(f.id))
    };
  }
  copy() {
    const fragment=this.selection();
    if(fragment) this.clipboard=fragment;
    return fragment;
  }
  cut() {
    const fragment=this.copy();
    if(!fragment) return;
    if(!fragment.frames.length) return this.remove();
    const ids=new Set(fragment.nodes.map(n=>n.id));
    const filters=e=>!ids.has(e.from) && !ids.has(e.to);
    const affected=this.board.edges.filter(e=>ids.has(e.from)).map(e=>e.to);
    const board={...this.board,nodes:this.board.nodes.filter(n=>!ids.has(n.id)),edges:this.board.edges.filter(filters),
      frames:this.board.frames.filter(f=>!fragment.frames.includes(f))};
    if(this.change(dirtyFrom(board,affected))) this.select([]);
  }
  paste(point,fragment=this.clipboard,rect) {
    if (!fragment || this.locked || !(fragment.nodes.length || fragment.frames?.length)) return;
    const box=bounds([...fragment.nodes,...fragment.frames||[]],this.graph);
    const dx=point ? point.x-box.x : fragment.frames?.length ? box.width+54 : 44;
    const dy=point ? point.y-box.y : fragment.frames?.length ? 0 : 48;
    const group=duplicateFragment(fragment,dx,dy);
    try {
      const board=append(this.board,group);
      if(rect) board.view=fit([...group.nodes,...group.frames],rect,inspect(board,this.catalog));
      if(this.change(board)) {
        if(group.frames.length) this.selectFrame(group.frames[0].id);
        else this.select(group.nodes.map(n=>n.id));
        if(fragment===this.clipboard) this.clipboard=group;
        return true;
      }
    } catch { this.notify('tooLarge',{error:true}); }
  }
  move(ids, dx, dy, group) {
    this.change(applyNodes(this.board, n => ids.includes(n.id) ? { ...n, x: n.x + dx, y: n.y + dy } : n), true, group);
  }
  tidy(rect) {
    const board = tidyBoard(this.board,this.graph,this.catalog);
    this.change({ ...board, view: fit([...board.nodes,...board.frames||[]], rect, this.graph) });
  }
  template(rect) {
    const text = createNode('text', 'source', { x: 0, y: 0 }, this.catalog);
    const image = createNode('image', 'generate', { x: WIDTH + 86, y: 0 }, this.catalog);
    const video = createNode('video', 'generate', { x: 2 * (WIDTH + 86), y: 0 }, this.catalog);
    const start = preferredModel(this.catalog, 'image', m => m.canGenerate && m.inputs.text);
    const finish = modelForLink(this.catalog, 'video', image);
    if (!start || !finish) return this.notify('noTemplate', { error: true });
    Object.assign(image, modelPatch(start), { presetId: '' });
    Object.assign(video, modelPatch(finish), { presetId: '' });
    const nodes = [text, image, video];
    this.change({ ...emptyBoard(), nodes, edges: [
      { id: uid(), from: text.id, to: image.id, kind: 'text' },
      { id: uid(), from: image.id, to: video.id, kind: 'image' }
    ], view: fit(nodes, rect) });
    this.select([text.id]);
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
  chooseResult(id, index) {
    const node = this.getNode(id);
    const results = [...node.results];
    results.unshift(...results.splice(index, 1));
    const board = applyNodes(this.board, n => n.id === id ? { ...n, results, dirty: false } : n);
    this.change(dirtyFrom(board, this.graph.outgoing.get(id).filter(e=>!this.graph.inactive.has(e.id)).map(e => e.to)));
  }
  check(ids) {
    try { return planRun(this.board, this.catalog, ids); }
    catch (error) {
      this.select([error.node]);
      this.set({ error: { id: error.node, code: error.code } });
      this.notify(error.code, { error: true });
      return [];
    }
  }
  rememberJob() {
    const { id, job } = this.task;
    this.ticket.set({ id, job, revision:this.revision });
  }
  resume() {
    const ticket = this.ticket.get();
    if (!ticket || this.locked) return false;
    if (ticket.revision !== this.revision || !executes(this.getNode(ticket.id)) || specFor(this.getNode(ticket.id))?.run==='local' || this.saved !== this.board) {
      this.ticket.set(null);
      this.notify('jobChanged', { error:true });
      return true;
    }
    void this.run([ticket.id],ticket);
    return true;
  }
  async run(ids, ticket) {
    if (this.locked || !ticket && this.resume()) return;
    const order = ticket ? [ticket.id] : this.check(ids);
    if (!order.length) return;
    const task = { cancel: false, controller: new AbortController() };
    this.task = task;
    this.set({ error: null, progress: { order, step: 0 } });
    try {
      for (const [step, id] of order.entries()) {
        if (task.cancel) break;
        this.set({ progress: { order, step } });
        // Persist the exact inputs before starting a potentially billable job.
        if (!ticket && this.saved !== this.board) {
          await this.save();
          if (this.saved !== this.board) throw Object.assign(new Error(this.state.saving), { code:this.state.saving });
          if (task.cancel) break;
        }
        const node = this.getNode(id);
        task.id = id;
        if(!ticket && step>0) planRun(this.board,this.catalog,[id]);
        let result;
        if(specFor(node)?.run==='local') result=await runLocal(this,node,task.controller.signal);
        else {
          task.job = ticket?.job ?? uid();
          this.rememberJob();
          result = await waitForResult(this.api, task, ticket ? undefined : requestFor(node, this.graph));
          task.job = null;
        }
        const results = [result, ...node.results.filter(r => (r.asset??r.text)!==(result.asset??result.text))].slice(0,12);
        const board = applyNodes(this.board, n => n.id === id ? { ...n, results, dirty: false } : n);
        this.past.push(this.checkpoint());
        if (this.past.length > 80) this.past.shift();
        this.future.length = 0;
        this.group = undefined;
        const marked=dirtyFrom(board,this.graph.outgoing.get(id).filter(e=>!this.graph.inactive.has(e.id)).map(e=>e.to));
        this.set({ board: accommodate(this.board,marked,this.graph,this.catalog) });
        await this.save();
        if (this.saved !== this.board) throw Object.assign(new Error(this.state.saving), { code:this.state.saving, pending:true });
        this.ticket.set(null);
      }
      this.notify(task.cancel ? 'cancelled' : ticket ? 'recovered' : order.every(id=>specFor(this.getNode(id))?.run==='local') ? 'processed' : 'complete');
    } catch (error) {
      if (!error.pending) this.ticket.set(null);
      const code = task.cancel ? 'cancelled' : error.uncertain ? 'uncertain' : error.code || 'requestFailed';
      const id = order[this.state.progress.step];
      this.set({ error: { id, code, http: error.http } });
      this.notify(code, { error: true });
    } finally {
      this.task = null;
      this.set({ progress: null });
    }
  }
  stop() {
    if (!this.task) return;
    this.task.cancel = true;
    this.task.controller.abort();
    if (this.task.job) this.api.cancel(this.task.job).catch(() => {});
    this.set({ progress: { ...this.state.progress, stopping: true } });
  }
}
