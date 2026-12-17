// Node IDs are scoped by both the sheet and the full subworkflow call path.
// Reading an old result must not reorder the original generation history.
export function configurationFor(catalog,node) {
  if(node.kind==='text') return catalog.textStamp || '';
  const model=catalog.models.find(m=>m.kind===node.kind && m.providerId===node.providerId && m.model===node.model);
  if(!model?.stamp || model.unavailable) return '';
  if(!node.presetId) return model.stamp;
  const preset=catalog.presets?.[node.kind]?.find(p=>p.id===node.presetId);
  return preset?.stamp ? model.stamp+preset.stamp : '';
}
export const resultKey=(scope,node,kind)=>JSON.stringify([scope || '',node,kind]);
export const versionId=r=>r.rid || r.asset || JSON.stringify([r.time,r.model,r.text?.slice(0,160)]);
export const byCreation=(a,b)=>(a.issued ?? a.time*1000)-(b.issued ?? b.time*1000) || a.time-b.time;
export function versionsOf(node,archived) {
  const results=new Map();
  for(const r of archived || []) results.set(versionId(r),r);
  for(const r of node.results || []) results.set(versionId(r),r);
  return [...results.values()].sort(byCreation);
}
