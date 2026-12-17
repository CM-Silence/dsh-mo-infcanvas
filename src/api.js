export function canvasApi(session) {
  const base = '/api/mo-infcanvas/';
  function url(route, params = {}) {
    if (route === 'agreement') return base + route;
    return base + route + '?' + new URLSearchParams({ session, ...params });
  }
  async function send(route, method = 'GET', value, params, signal) {
    const binary = value instanceof Blob;
    const response = await fetch(url(route, params), {
      signal, method, credentials: 'same-origin', cache: 'no-store',
      headers: { 'X-Mo-InfCanvas': '1', ...(!binary && value && { 'Content-Type': 'application/json' }) },
      body: binary ? value : JSON.stringify(value)
    });
    const data = await response.json().catch(() => null);
    if (!response.ok || !data) throw Object.assign(new Error(data?.code || 'requestFailed'), {
      code: data?.code || (response.status === 403 || response.status === 401 ? 'forbidden' : 'requestFailed')
    });
    return data;
  }
  return {
    agreement: signal => send('agreement','GET',undefined,{},signal),
    accept: body => send('agreement','POST',body),
    load: () => send('board'),
    templates: language=>send('templates','GET',undefined,{language}),
    loadTemplate: (language,id,revision)=>send('templates','POST',{id,revision},{language}),
    saveTemplate: (language,value)=>send('templates','PUT',value,{language}),
    deleteTemplate: (language,id,revision)=>send('templates','DELETE',{id,revision},{language}),
    save: (board, revision) => send('board', 'PUT', { board, revision }),
    catalog: () => send('catalog'),
    presence: (active,scope='',selected=[]) => send('assistant','POST',undefined,
      active?{active:'1',scope,selected:selected.slice(0,60).join(',')}:{active:'0'}),
    draft: () => send('assistant'),
    consume: id => send('assistant','DELETE',undefined,{id}),
    optimize: (body, signal) => send('optimize', 'POST', body, {}, signal),
    file: (kind, id) => url('file', { kind, id }),
    upload: (kind, file, signal) => send('upload', 'POST', file, { kind }, signal),
    start: (id, body) => send('job', 'POST', body, { id }),
    poll: id => send('job', 'GET', undefined, { id }),
    cancel: id => send('job', 'DELETE', undefined, { id })
  };
}
