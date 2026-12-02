import {normalizeForm} from './domain.mjs';
export function validateSchema(value,formUrl){
 const form=normalizeForm(formUrl);
 if(!value||normalizeForm(value.formUrl)!==form||!Array.isArray(value.questions)||!value.questions.length||value.questions.length>100)throw Error('The question connection does not match this form.');
 const seen=new Set();
 const questions=value.questions.map(q=>{
  if(!q||!/^entry\.\d+$/.test(q.name)||seen.has(q.name)||!['text','paragraph','radio','checkbox','select','email'].includes(q.type)||typeof q.title!=='string'||!q.title.trim())throw Error('This form has a question that needs the Google Forms version.');
  seen.add(q.name);
  const options=Array.isArray(q.options)?q.options.map(String):[];
  if(['radio','checkbox','select'].includes(q.type)&&(!options.length||options.length>100))throw Error('Missing answer choices.');
  return {name:q.name,title:q.title.slice(0,500),help:String(q.help||'').slice(0,2000),type:q.type,required:!!q.required,options};
 });
 return {formUrl:form,title:String(value.title||'Your availability').slice(0,200),description:String(value.description||'').slice(0,2000),collectEmail:!!value.collectEmail,questions};
}
export function questionPayload(search,hash=''){return new URLSearchParams(hash.replace(/^#/,'')).get('questions')||new URLSearchParams(search).get('questions');}
export async function loadSchema(formUrl,search=location.search,hash=globalThis.location?.hash||''){
 const supplied=questionPayload(search,hash);
 if(supplied){if(supplied.length>40000)throw Error('The question link is too long.');return validateSchema(JSON.parse(supplied),formUrl);}
 const response=await fetch(new URL('form-questions.json?v=20261129-questions',import.meta.url));
 if(!response.ok)throw Error('Could not load the form questions.');
 const registry=await response.json();
 return validateSchema(registry[normalizeForm(formUrl)],formUrl);
}
