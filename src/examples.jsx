import React from 'react';
import { recipes } from './recipes.js';
import { specFor } from '../lib/tools.js';
import { Icon } from './icons.jsx';

export function RecipeList({ui,close}) {
  const {t,editor}=ui;
  return <>
    <p className="mi-detail">{t('recipeHint')}</p>
    <div className="mi-examples">
      {recipes.map(({key,icons})=>{
        const disabled=key==='recipeDraft' && editor.catalog.ai===false;
        return <button type="button" key={key} data-recipe={key} disabled={disabled || editor.locked}
          onClick={()=>{close();ui.addRecipe(key);}}>
          <span>{icons.map((name,i)=><React.Fragment key={name}>
            {i>0 && <Icon name="right" size={13}/>}
            <i data-kind={specFor({role:name})?.kind||name} title={t(name)}><Icon name={name} size={17}/></i>
          </React.Fragment>)}</span>
          <strong>{t(key)}</strong>
          <small>{disabled?t('noAI'):t(key+'Hint')}</small>
        </button>;
      })}
    </div>
  </>;
}
