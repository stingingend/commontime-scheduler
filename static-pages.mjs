import {normalizeForm} from './domain.mjs';
import {validateSchema} from './question-schema.mjs';
export class StaticPages {
 constructor(storage){this.storage=storage;this.key='commontime-public-form-pages-v1';}
 async list(){try{const rows=JSON.parse(this.storage.getItem(this.key)||'[]');if(!Array.isArray(rows))return [];return rows.filter(p=>p&&typeof p.title==='string'&&typeof p.formUrl==='string'&&typeof p.path==='string');}catch{return [];}}
 async create(data){
  const title=String(data.title||'').trim(),purpose=String(data.purpose||'').trim(),formUrl=normalizeForm(data.formUrl);
  if(!title||title.length>100)throw Error('Enter a title of up to 100 characters.');
  if(!formUrl)throw Error('Attach a published Google Form first.');
  if(purpose.length>500)throw Error('Keep the introduction to 500 characters.');
  const questions=data.questions?validateSchema(data.questions,formUrl):null;
  const rows=await this.list(),prior=rows.find(p=>p.formUrl===formUrl);if(prior&&!questions)return {created:false,page:prior};
  const query=new URLSearchParams({form:formUrl,title,purpose});
  if(questions){const raw=JSON.stringify(questions);if(raw.length>40000)throw Error('This form has too many questions for a share link.');query.set('questions',raw);}
  const page={id:prior?.id||'form-'+Date.now()+'-'+Math.random().toString(36).slice(2),title,purpose,formUrl,path:'forms.html?'+query,createdAt:prior?.createdAt||new Date().toISOString()};
  try{this.storage.setItem(this.key,JSON.stringify([page,...rows.filter(p=>p.formUrl!==formUrl)].slice(0,200)));}catch{throw Error('Browser storage is unavailable. Allow storage to save your form list.');}
  return {created:!prior,page};
 }
 async get(id){const page=(await this.list()).find(p=>p.id===id);if(!page)throw Error('This saved page is unavailable. Use its full participant link.');return page;}
}
