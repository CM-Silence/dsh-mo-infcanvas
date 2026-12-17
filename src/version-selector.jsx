import React from 'react';
import { versionId } from '../lib/results.js';
import { Button } from './icons.jsx';

export function currentIndex(node,versions) {
  const current=node.results?.[0];
  return current ? versions.findIndex(result=>versionId(result)===versionId(current)) : -1;
}

export function VersionSelector({ui,node}) {
  const {editor,t}=ui;
  const versions=editor.versions(node);
  if(!versions.length) return null;
  const index=currentIndex(node,versions);
  return <span className="mi-versions">
    {versions.length>1 && <Button icon="left" size={12} label={t('previousVersion')} disabled={editor.locked || index<=0}
      onClick={()=>editor.chooseVersion(node.id,versions[index-1])}/>}
    <Button label={t('history')} onClick={()=>ui.dialog('history',node.id)}>
      {index<0?'—':'V'+(index+1)} / {versions.length}
    </Button>
    {versions.length>1 && <Button icon="right" size={12} label={t('nextVersion')} disabled={editor.locked || index+1>=versions.length}
      onClick={()=>editor.chooseVersion(node.id,versions[index+1])}/>}
  </span>;
}
