// Store job IDs, revision and relative result order in this tab. Prompts, paths and
// credentials never go into Web Storage. A reload can only poll, never submit.
export function jobTicket(workflow) {
  const key = 'mo-infcanvas:job:' + workflow;
  let memory;
  return {
    get() {
      if (memory) return memory;
      try {
        const item = JSON.parse(sessionStorage.getItem(key));
        const jobs=item?.jobs ?? [item];
        if (Number.isSafeInteger(item?.revision) && Array.isArray(jobs) && jobs.length && jobs.length<=12 &&
          jobs.every(j=>typeof j?.id==='string' && typeof j.job==='string' &&
            (j.rank===undefined || Number.isInteger(j.rank) && j.rank>=0 && j.rank<=12)) &&
          new Set(jobs.map(j=>j.job)).size===jobs.length) return item;
      } catch { /* Private sessions may block storage. */ }
    },
    set(item) {
      memory = item;
      try {
        if (item) sessionStorage.setItem(key, JSON.stringify(item));
        else sessionStorage.removeItem(key);
      } catch { /* The current editor still has the job in memory. */ }
    }
  };
}

function pause(ms,signal) {
  return new Promise(resolve=>{
    const timer=setTimeout(done,ms);
    function done() {
      clearTimeout(timer);
      signal?.removeEventListener('abort',done);
      resolve();
    }
    if(signal?.aborted) done();
    else signal?.addEventListener('abort',done,{once:true});
  });
}
function unresolved() {
  return Object.assign(new Error('uncertain'),{code:'uncertain',pending:true,uncertain:true});
}
export async function waitForResult(api, task, payload, delay = pause) {
  const {job,signal}=task;
  const stopping=()=>task.cancel || signal?.aborted;
  const deadline=Date.now()+17*60*1000;
  let status,cancelling;
  // Send DELETE immediately, even while a POST response is outstanding.
  // A lost response is always recovered by job ID, never a second POST.
  function stop() {
    cancelling ||= api.cancel(job).catch(error=>({error}));
  }
  signal?.addEventListener('abort',stop,{once:true});
  try {
    if(payload && !stopping()) {
      try { status=await api.start(job,payload,signal); }
      catch(error) {
        if(!stopping() && typeof error.code==='string' && error.code!=='requestFailed') throw error;
      }
    }
    let misses=0,attempts=0;
    while(!status || status.state==='running') {
      if(Date.now()>=deadline) throw unresolved();
      if(!stopping() && (status || misses || payload)) await delay(650+misses*450,signal);
      const cancellingNow=stopping();
      if(cancellingNow) {
        if(++attempts>3) throw unresolved();
        if(attempts>1) await delay(350);
        stop();
      }
      try {
        if(cancellingNow) {
          const reply=await cancelling;
          cancelling=null;
          if(reply?.error) throw reply.error;
          if(!reply) continue;
          status=reply;
        } else status=await api.poll(job,signal);
        misses=0;
      } catch(error) {
        if(stopping()) continue;
        if(error.code==='jobMissing' && (status || !payload || misses>=2)) throw error;
        if(++misses>4) throw unresolved();
      }
    }
    if(status.state!=='done') throw Object.assign(new Error(),status);
    return status.result;
  } finally { signal?.removeEventListener('abort',stop); }
}
