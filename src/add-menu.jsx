import React from 'react';
import { Icon } from './icons.jsx';
import { accessLabel, nodeGroups, placeMenu, searchRows, variableShortcut } from './node-menu.js';
import { viewport, visibleArea } from './viewport.js';

export function AddMenu({ui,menu}) {
  const {editor,t} = ui;
  const {at,pin} = menu;
  const ref = React.useRef(null);
  const list = React.useRef(null);
  const child = React.useRef(null);
  const timer = React.useRef();
  const focus = React.useRef(null);
  const openedAt = React.useRef(0);
  const [query,setQuery] = React.useState('');
  const [active,setActive] = React.useState(null);
  const [layout,setLayout] = React.useState({width:240});
  const [offset,setOffset] = React.useState(0);
  const {compact,flip,panelHeight,...position} = layout;
  const groups = nodeGroups(editor,pin);
  const commands = [];
  const actions = [];
  const command = (key,icon,run,hint,alias,available=false) => ({key,icon,run,hint,alias,disabled:!available && editor.locked});
  const shortcut=variableShortcut(editor,pin);
  const create=shortcut && {...command(shortcut,'variable',()=>pin ? ui.declare(pin.kind,pin,at,true) : ui.dialog('addVariable')),
    shortcut:true,kind:pin?.kind,alias:t('addVariable')};
  const shortcuts=create?[create]:[];
  if(create && pin && editor.scope) shortcuts.push({...create,local:true,alias:t('newTypedLocalVariable').replace('{type}',t(pin.kind)),
    run:()=>ui.declare(pin.kind,pin,at,false)});
  if (!pin) {
    commands.push(command('examples','grid',()=>ui.dialog('examples'),null,'templates'),
      command('addFrame','frame',()=>ui.comment(at),'C','frame comment'),
      command('upload','upload',()=>ui.pickFile({position:at})));
    if(ui.canSaveSelection()) commands.push(command('saveSelection','save',ui.saveSelection));
    if (editor.clipboard) commands.push(command('paste','copy',()=>editor.paste(at),'Ctrl V'));
    if (editor.hasContent) {
      actions.push(command('fit','fit',ui.fit,'Home',null,true),
        command('arrange','arrange',ui.arrange), command('selectAll','select',ui.selectAll,'Ctrl A',null,true));
    }
  }
  const categories = actions.length ? [...groups,{key:'canvasActions',icon:'canvas',rows:actions}] : groups;
  const group = categories.find(entry => entry.key === active);
  const searching = !!query.trim();
  const inline = compact && group;
  const stopHover = () => clearTimeout(timer.current);
  const parentItem = key => list.current.querySelector('[data-category="'+key+'"]');

  React.useLayoutEffect(() => {
    const root = ref.current.parentElement;
    const page = viewport(root);
    const height = ref.current.offsetHeight;
    const update = () => setLayout(placeMenu(menu,visibleArea(root),height));
    update();
    const observer = new ResizeObserver(update);
    observer.observe(root);
    observer.observe(page);
    window.addEventListener('resize', update);
    page.addEventListener('scroll', update);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', update);
      page.removeEventListener('scroll', update);
      stopHover();
    };
  }, [menu]);

  React.useLayoutEffect(() => {
    if (!group || compact) return;
    const row = parentItem(active)?.getBoundingClientRect();
    if (!row || !child.current) return;
    const origin = ref.current.getBoundingClientRect();
    const area = visibleArea(ref.current.parentElement);
    const min = area.top + 6 - layout.top;
    setOffset(Math.max(min,Math.min(row.top-origin.top-7, min+layout.maxHeight-child.current.offsetHeight)));
  }, [active,compact,layout,group?.rows.length]);

  React.useLayoutEffect(() => {
    const target = focus.current;
    focus.current = null;
    if (target === 'first') (child.current || list.current).querySelector('button:enabled')?.focus();
    else if (target) parentItem(target)?.focus();
  });
  React.useLayoutEffect(() => { list.current.scrollTop = 0; }, [query,inline?.key]);

  function open(key, keyboard=false) {
    stopHover();
    if (keyboard && active === key && child.current) {
      child.current.querySelector('button:enabled')?.focus();
      return;
    }
    // An automatic scroll to the clicked item can fire its scroll event
    // after the submenu opens. Only close on subsequent movement.
    openedAt.current = list.current.scrollTop;
    focus.current = keyboard ? 'first' : null;
    setActive(key);
  }
  function back() {
    stopHover();
    focus.current = active;
    setActive(null);
  }
  function hover(e,key) {
    if (compact || e.pointerType !== 'mouse') return;
    stopHover();
    if (active !== key) timer.current = setTimeout(() => open(key), active ? 180 : 100);
  }
  function keyDown(e) {
    if (e.nativeEvent.isComposing) return;
    stopHover();
    const key = e.key;
    const input = e.target.tagName === 'INPUT';
    const sub = child.current?.contains(e.target);
    const category = e.target.dataset.category;
    if (group && (key === 'Escape' || key === 'ArrowLeft' && !input)) {
      back();
    } else if (key === 'ArrowRight' && category) {
      open(category,true);
    } else if (['ArrowDown','ArrowUp','Enter','Home','End'].includes(key)) {
      if (input && (key === 'Home' || key === 'End')) return;
      const rows = [...(sub ? child.current : list.current.parentElement).querySelectorAll('button:enabled:not(.mi-add-back)')];
      const index = rows.indexOf(e.target);
      if (key === 'Enter') {
        if (e.target.matches('.mi-add-back')) back();
        else (rows[index] || rows[0])?.click();
      } else if (rows.length) {
        if (!sub && !compact) setActive(null);
        const next = key === 'Home' ? 0 : key === 'End' ? rows.length-1 :
          key === 'ArrowDown' ? (index+1)%rows.length : (index<=0 ? rows.length : index)-1;
        rows[next].focus();
      }
    } else return;
    e.preventDefault();
    e.stopPropagation();
  }
  function item(row) {
    const label = row.local ? row.alias : row.variable ? accessLabel(row,t) : row.flow ? t('callFlow')+' · '+row.name :
      row.shortcut && pin ? t('newTypedVariable').replace('{type}',t(row.key)) : t(row.key);
    const disabled = row.run ? row.disabled : editor.locked;
    return <button key={row.local?'local':row.flow || (row.variable?row.role+row.variable:row.key)} type="button" className={'mi-menu-row'+(row.shortcut?' mi-create-variable':'')} role="menuitem" title={label}
      data-kind={row.kind} data-node-role={row.role} disabled={disabled}
      onPointerEnter={e=>child.current?.contains(e.currentTarget) ? stopHover() : hover(e,null)}
      onClick={()=>{
        ui.closeMenu();
        if (row.run) row.run();
        else if(row.variable) ui.access(row.variable,row.write,at,pin);
        else if(row.flow) ui.callFlow(row.flow,at,pin);
        else ui.create(row.kind,row.role,at,pin);
      }}>
      {row.symbol ? <i className="mi-op-symbol" aria-hidden="true">{row.symbol}</i> : <Icon name={row.icon} size={16}/>}
      <span>{label}</span>{row.hint && <kbd>{row.hint}</kbd>}
    </button>;
  }
  function category({key,icon,rows}) {
    const label = t(key);
    return <button key={key} type="button" className={'mi-menu-row'+(active===key?' is-active':'')}
      role="menuitem" data-category={key} aria-haspopup="menu" aria-expanded={active===key} title={label}
      onPointerEnter={e=>hover(e,key)} onClick={()=>open(key,true)}>
      <Icon name={icon} size={16}/><span>{label}</span>
      <span className="mi-add-count" aria-hidden="true">{rows.length}</span>
      <Icon name={flip?'left':'right'} size={14}/>
    </button>;
  }
  const matches = searching && searchRows([...shortcuts,...groups.flatMap(g=>g.rows),...commands,...actions],query,t);
  return <div ref={ref} className="mi-menu mi-menu-add" style={position} onKeyDown={keyDown}
    onContextMenu={e=>e.preventDefault()} onPointerLeave={stopHover}>
    <div className="mi-popover mi-add-main" style={{maxHeight:panelHeight}}>
      <label className="mi-search" onPointerEnter={e=>hover(e,null)}><Icon name="search" size={15}/>
        <input autoFocus type="search" aria-label={t('search')} placeholder={t('search')} value={query}
          onChange={e=>{open(null);setQuery(e.target.value);}}/>
      </label>
      {!inline && !searching && shortcuts.map(item)}
      {inline && <button type="button" className="mi-menu-row mi-add-back" title={t('backToCategories')}
        aria-label={t('backToCategories')} onClick={back}>
        <Icon name="left" size={15}/><span>{t(active)}</span>
      </button>}
      <div ref={list} className="mi-add-list" role="menu" aria-label={t(inline?active:'add')}
        onScroll={e=>{if (group && !compact && e.currentTarget.scrollTop!==openedAt.current) open(null);}}>
        {searching ? matches.map(item) : inline ? group.rows.map(item) : <>
          {groups.map(category)}
          {!!commands.length && <><hr/>{commands.map(item)}</>}
          {!!actions.length && category(categories.at(-1))}
        </>}
        {!(searching ? matches.length : create || groups.length) && <small>{t('nothing')}</small>}
      </div>
    </div>
    {group && !compact && <div key={active} ref={child} className="mi-popover mi-add-sub" role="menu"
      aria-label={t(active)} onPointerEnter={stopHover}
      style={{left:flip?'-100%':'100%',top:offset,maxHeight:layout.maxHeight}}>
      {group.rows.map(item)}
    </div>}
  </div>;
}
