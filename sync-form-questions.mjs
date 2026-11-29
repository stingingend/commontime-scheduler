// Run with public respondent URLs to refresh their custom question definitions.
// Reads public form definitions only; never reads participant responses.
import {readFile,writeFile} from 'node:fs/promises';
import {normalizeForm} from './domain.mjs';
import {validateSchema} from './question-schema.mjs';
const path=new URL('form-questions.json',import.meta.url);
let registry={};try{registry=JSON.parse(await readFile(path,'utf8'));}catch{}
const urls=process.argv.slice(2);if(!urls.length)throw Error('Pass at least one published Google Forms respondent URL.');
for(const input of urls){
 const formUrl=normalizeForm(input),response=await fetch(formUrl);if(!response.ok)throw Error('Could not read '+formUrl);
 const html=await response.text(),match=html.match(/FB_PUBLIC_LOAD_DATA_\s*=\s*(\[[\s\S]*?\]);/);
 if(!match)throw Error('Google did not provide public questions.');
 const info=JSON.parse(match[1])[1],questions=[];
 for(const item of info[1]||[]){
  if([6,8,11,12].includes(item[3]))continue;
  if(![0,1,2,3,4].includes(item[3])||item[4]?.length!==1||item[4][0][4])throw Error('This form needs Google Forms for a question type or validation rule: '+item[1]);
  const entry=item[4][0],options=(entry[1]||[]).map(o=>{if(o[4]||o[2])throw Error('Other answers or branching need Google Forms.');return o[0];});
  questions.push({name:'entry.'+entry[0],title:item[1],help:item[2]||'',type:{0:'text',1:'paragraph',2:'radio',3:'select',4:'checkbox'}[item[3]],required:!!entry[2],options});
 }
 registry[formUrl]=validateSchema({formUrl,title:info[8],description:info[0],collectEmail:!!info[10]?.[6],questions},formUrl);
 console.log('Synced '+questions.length+' questions: '+registry[formUrl].title);
}
await writeFile(path,JSON.stringify(registry,null,2)+'\n');
