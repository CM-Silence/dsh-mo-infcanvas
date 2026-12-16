// Store only the correlation IDs in this browser tab. Prompts, paths and
// credentials never go into Web Storage. A reload can only poll, never submit.
export function jobTicket(session) {
  const key = 'mo-infcanvas:job:' + session;
  let memory;
  return {
    get() {
      if (memory) return memory;
      try {
        const item = JSON.parse(sessionStorage.getItem(key));
        if (item && typeof item.id === 'string' && typeof item.job === 'string' &&
          Number.isSafeInteger(item.revision)) return item;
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

const pause = ms => new Promise(resolve => setTimeout(resolve,ms));
export async function waitForResult(api, task, payload, delay = pause) {
  let status;
  if (payload) {
    try {
      status = await api.start(task.job, payload);
    } catch (error) {
      // The host may have accepted a request whose response was lost.
      if (error.code && error.code !== 'requestFailed') throw error;
    }
  }
  let misses = 0;
  while (!status || status.state === 'running') {
    if (status || misses || payload) await delay(650 + misses * 450);
    try {
      status = task.cancel ? await api.cancel(task.job) : await api.poll(task.job);
      misses = 0;
    } catch (error) {
      if (error.code === 'jobMissing' && (status || !payload || misses >= 2)) throw error;
      if (++misses > 4) throw Object.assign(new Error('uncertain'), { code:'uncertain', pending:true });
    }
  }
  if (status.state !== 'done') throw Object.assign(new Error(),status);
  return status.result;
}
