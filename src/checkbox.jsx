import React from 'react';
import { Button } from './icons.jsx';

// An omitted Anything option inherits the model default. Preserve that third
// state explicitly: unchecked means false, the dash means no override.
export function Checkbox({t,label,value,disabled,onChange,param,inheritable=false,linked=false,compact=false,empty}) {
  const ref=React.useRef(null);
  const unset=value==='';
  const checked=value===true || value==='true' || value===1 || value==='1';
  React.useLayoutEffect(()=>{ref.current.indeterminate=unset;},[unset]);
  const status=unset ? (empty ?? (linked?'…':t('defaults'))) : t(inheritable ? checked?'on':'off' : String(checked));
  return <div className="mi-checkbox" title={status?label+' · '+status:label}>
    <label>
      <input ref={ref} type="checkbox" aria-label={label} data-param={param} disabled={disabled}
        checked={checked} onChange={e=>onChange(e.target.checked)}/>
      {!compact && <span>{status}</span>}
    </label>
    {inheritable && !unset && !linked && <Button icon="undo" label={t('defaults')} className="mi-inherit"
      size={13} disabled={disabled} onClick={()=>onChange('')}/>}
  </div>;
}
