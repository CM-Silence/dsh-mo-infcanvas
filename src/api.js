export function canvasApi(workflow) {
  const base = '/api/mo-infcanvas/';
  function url(route, params = {}) {
    if (route === 'agreement' || route === 'projects') return base + route;
    return base + route + '?' + new URLSearchParams({ workflow, ...params });
  }
  async function send(route, method = 'GET', value, params, signal) {
    const binary = value instanceof Blob;
    const wait = route === 'job' ? (method === 'DELETE' ? 4000 : 10000)
      : binary || method === 'POST' && ['chat','projects','optimize'].includes(route) ? 200000 : 30000;
    const controller = new AbortController();
    const cancel = () => controller.abort();
    if(signal?.aborted) cancel();
    else signal?.addEventListener('abort',cancel,{once:true});
    const timer = setTimeout(cancel, wait);
    try {
      const response = await fetch(url(route, params), {
        signal:controller.signal,
        method, credentials: 'same-origin', cache: 'no-store',
        headers: { 'X-Mo-InfCanvas': '1', ...(!binary && value && { 'Content-Type': 'application/json' }) },
        body: binary ? value : JSON.stringify(value)
      });
      if(method==='HEAD') {
        if(response.ok) return true;
        const code=response.status===404?'fileMissing':'requestFailed';
        throw Object.assign(new Error(code),{code});
      }
      const data = await response.json().catch(() => null);
      if (!response.ok || !data) throw Object.assign(new Error(data?.code || 'requestFailed'), {
        code: data?.code || (response.status === 403 || response.status === 401 ? 'forbidden' : 'requestFailed')
      });
      return data;
    } catch(error) {
      if (controller.signal.aborted && !signal?.aborted) throw Object.assign(new Error('requestFailed'),{code:'requestFailed'});
      throw error;
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort',cancel);
    }
  }
  return {
    agreement: signal => send('agreement','GET',undefined,{},signal),
    accept: body => send('agreement','POST',body),
    load: () => send('board'),
    templates: language=>send('templates','GET',undefined,{language}),
    loadTemplate: (language,id,revision)=>send('templates','POST',{id,revision},{language}),
    saveTemplate: (language,value)=>send('templates','PUT',value,{language}),
    deleteTemplate: (language,id,revision)=>send('templates','DELETE',{id,revision},{language}),
    save: (board, revision, run) => send('board', 'PUT', { board, revision, run }),
    catalog: () => send('catalog'),
    projects: () => send('projects'),
    project: body => send('projects','POST',body),
    resources: () => send('resources'),
    resourceText: text => send('resources','GET',undefined,{text}),
    chat: () => send('chat'),
    ask: body => send('chat','POST',body),
    resetChat: body => send('chat','DELETE',body),
    draft: () => send('assistant'),
    consume: id => send('assistant','DELETE',undefined,{id}),
    optimize: (body, signal) => send('optimize', 'POST', body, {}, signal),
    file: (kind, id) => url('file', { kind, id }),
    checkFile:(kind,id)=>send('file','HEAD',undefined,{kind,id}),
    upload: (kind, file, signal) => send('upload', 'POST', file, { kind }, signal),
    start: (id, body, signal) => send('job', 'POST', body, { id }, signal),
    poll: (id,signal) => send('job', 'GET', undefined, { id }, signal),
    cancel: id => send('job', 'DELETE', undefined, { id })
  };
}
