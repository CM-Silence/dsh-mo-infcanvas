import { readFile, writeFile } from 'node:fs/promises';
import { LANGUAGES, TERMS_VERSION } from '../lib/terms.js';
import { clauses } from '../src/agreement-strings.js';
import { messages } from '../src/locale.js';

// Keep a readable snapshot of each published version, including the explanations
// and confirmation text, without collecting information from users.
export function agreementText() {
  const names = {zh:'简体中文',en:'English',ja:'日本語',es:'Español',fr:'Français',de:'Deutsch',ru:'Русский',pt:'Português'};
  const blocks = ['# '+messages.zh.termsTitle];
  for (const language of LANGUAGES) {
    const t=messages[language];
    const body = [t.termsIntro];
    clauses.forEach(([title,important,detail,example],i)=>{
      body.push('### '+(i+1)+'. '+t[title],'**'+t[important]+'** '+t[detail]);
      if (example) body.push(t[example]);
    });
    body.push(t.termsQuestions,'> ☐ '+t.termsCheck);
    if(language==='zh') blocks.push('## '+names[language],...body);
    else blocks.push('<details>\n<summary>'+names[language]+' · '+t.termsTitle+'</summary>',...body,'</details>');
  }
  return blocks.join('\n\n')+'\n';
}

export async function checkTerms(checkOnly) {
  const wanted = agreementText();
  const path = new URL('../docs/agreement-v'+TERMS_VERSION+'.md',import.meta.url);
  let actual;
  try { actual=(await readFile(path,'utf8')).replaceAll('\r\n','\n'); }
  catch (err) {
    if (err.code!=='ENOENT' || checkOnly) throw err;
    await writeFile(path,wanted,{flag:'wx'});
    return;
  }
  if (actual!==wanted) throw new Error('Archived terms differ. Preserve the old agreement and bump TERMS_VERSION when changing clauses.');
}
