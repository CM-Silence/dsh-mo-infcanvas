import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { readJson, writeJson } from './disk.js';
import { textModel } from './generation.js';
import { loadBoard, problem } from './storage.js';

const textBlock=text=>({type:'text',text});
const user=text=>({role:'user',content:[textBlock(text)]});
const assistant=(content,provider,model,replayState)=>({
  role:'assistant',id:randomUUID(),content,source:{kind:'model',provider,model,...(replayState && {replayState})}
});

// Reconstruct only visible exchanges from this project's own transcript.
// Routing metadata, raw provider responses and reasoning never go to disk.
function recent(turns) {
  const selected=[];
  let size=0;
  for(const turn of turns.slice(-16).reverse()) {
    size+=turn.question.length+turn.answer.length;
    if(size>48000) break;
    selected.unshift(user(turn.question),assistant([textBlock(turn.answer)],turn.provider,turn.model));
  }
  return selected;
}

async function respond(ctx,canvas,thread,question,context,progress) {
  const {signal}=context;
  const {llm,selection}=textModel(ctx);
  const {model,provider}=selection;
  const tools=[...canvas.tools.values()].map(({name,description,parameters})=>({name,description,parameters}));
  const messages=[...recent(thread.turns),user(question)];
  for(let round=0;round<12;round++) {
    signal.throwIfAborted();
    const call=await llm.prepareCall({provider,model,maxTokens:6144},signal);
    const blocks=new Map();
    let finish,replay;
    progress.text='';
    for await(const chunk of call.stream({...call.config,signal,system:canvas.system,messages,tools,sessionId:thread.id})) {
      signal.throwIfAborted();
      if(chunk.type==='text-delta') {
        const part=blocks.get(chunk.index)?.text || '';
        blocks.set(chunk.index,textBlock(part+chunk.text));
        progress.text=(progress.text+chunk.text).slice(0,24000);
      }
      if(chunk.type==='block-end' && chunk.block) blocks.set(chunk.index,chunk.block);
      if(chunk.type==='finish') { finish=chunk.reason?.kind; replay=chunk.replayState; }
    }
    signal.throwIfAborted();
    const content=[...blocks.entries()].sort(([a],[b])=>a-b).map(([,block])=>block);
    const calls=content.filter(part=>part.type==='tool-call');
    if(!calls.length) {
      const answer=content.filter(b=>b.type==='text').map(b=>b.text).join('').trim();
      if(!answer || answer.length>32000 || finish!=='stop') throw problem('aiFailed',502);
      return {question,answer,provider,model,time:Date.now(),tools:progress.tools};
    }
    if(!['tool-calls','stop'].includes(finish) || calls.length+progress.tools.length>32) throw problem('aiFailed',502);
    messages.push(assistant(content,provider,model,replay));
    for(const request of calls) {
      signal.throwIfAborted();
      const tool=canvas.tools.get(request.name);
      let data={ok:false,issue:'Use only the four InfCanvas tools with JSON object arguments.'};
      if(tool && typeof request.arguments==='string' && request.arguments.length<=100000) {
        progress.tools.push(request.name);
        try {
          const args=JSON.parse(request.arguments);
          if(args && typeof args==='object' && !Array.isArray(args)) data=await tool.execute(args,context);
        } catch { data={ok:false,issue:'Cannot validate these canvas arguments. Inspect the workflow and retry.'}; }
      }
      signal.throwIfAborted();
      const result=JSON.stringify(data);
      messages.push({role:'tool',id:randomUUID(),source:{kind:'tool',callId:request.id},
        toolCallId:request.id,isError:data.ok===false,
        content:[textBlock(result.length<=100000?result:'Result too large. Narrow the query or omit text.')]});
    }
  }
  throw problem('aiFailed',502);
}

const turnId=id=>typeof id==='string' && /^(?:[a-f0-9]{32}|[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12})$/.test(id);
const text=(value,max)=>typeof value==='string' && value.length>0 && value.length<=max;
function validateTurn(body) {
  const {turn,question,scope,selected}=body || {};
  if(!turnId(turn) || !text(question,8000) || !question.trim() ||
      typeof scope!=='string' || !/^[\w-]{0,100}$/.test(scope) || !Array.isArray(selected) ||
      selected.length>60 || selected.some(v=>typeof v!=='string'|| !/^[\w-]{1,100}$/.test(v))) throw problem('badGraph');
}
function readTurn(turn) {
  const {id,question,answer,provider,model,tools,time}=turn || {};
  if(!turnId(id) || !text(question,8000) || !text(answer,32000) || !text(provider,512) ||
      !text(model,512) || !Number.isSafeInteger(time) || !Array.isArray(tools) || tools.length>32 ||
      tools.some(name=>!text(name,100))) throw problem('loadFailed',500);
  return {id,question,answer,provider,model,tools,time};
}

export function createChat(ctx,canvas,disposed) {
  const current=new Map();
  const file=dir=>path.join(dir,'assistant.json');
  async function history(dir,id) {
    const thread=await readJson(file(dir),{id:'infcanvas-'+id,turns:[]});
    if(typeof thread?.id!=='string' || !thread.id.startsWith('infcanvas-') || !turnId(thread.id.slice(10)) ||
        !Array.isArray(thread.turns)) throw problem('loadFailed',500);
    return {id:thread.id,turns:thread.turns.map(readTurn)};
  }
  return {
    busy:dir=>current.has(dir),
    async request(dir,id,method,body) {
      const running=current.get(dir);
      if(method==='GET') {
        const thread=await history(dir,id);
        return {...thread,running:current.get(dir)?.progress || null};
      }
      if(method==='DELETE' && body?.turn) {
        if(running?.progress?.id===body.turn) running.controller.abort();
        return {ok:true};
      }
      if(running) throw problem('projectBusy',409);
      if(method==='POST') validateTurn(body);
      const controller=new AbortController();
      const signal=AbortSignal.any([controller.signal,disposed,AbortSignal.timeout(180000)]);
      const progress=method==='POST'?{id:body.turn,question:body.question,tools:[],text:''}:null;
      current.set(dir,{controller,progress});
      try {
        const thread=await history(dir,id);
        if(body?.thread!==thread.id) throw problem('staleContext',409);
        if(method==='DELETE') {
          const cleared={id:'infcanvas-'+randomUUID(),turns:[]};
          await writeJson(file(dir),cleared);
          canvas.forget(dir);
          return cleared;
        }
        const {turn,question,revision,scope,selected}=body;
        if(thread.turns.some(t=>t.id===turn)) return thread;
        const saved=await loadBoard(dir);
        if(body.count!==thread.turns.length || revision!==saved.revision ||
            scope && !saved.board.flows?.some(f=>f.id===scope)) throw problem('staleContext',409);
        const context={dir,scope,selected,revision,signal};
        let result,abort;
        try {
          signal.throwIfAborted();
          const stopped=new Promise((_,reject)=>{
            abort=()=>reject(signal.reason);
            signal.addEventListener('abort',abort,{once:true});
          });
          result=await Promise.race([
            respond(ctx,canvas,thread,question.trim(),context,progress),
            stopped
          ]);
          signal.throwIfAborted();
        } catch(error) {
          if(error.code==='noAI') throw error;
          throw problem(controller.signal.aborted?'cancelled':'aiFailed',502);
        } finally { if(abort) signal.removeEventListener('abort',abort); }
        thread.turns.push(readTurn({...result,id:turn}));
        await writeJson(file(dir),thread);
        return thread;
      } finally { current.delete(dir); }
    }
  };
}
