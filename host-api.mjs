import {formIdFromInput} from './google-api.mjs';
import {validateSchema} from './question-schema.mjs?v=20261202-easy';
export const HOST_SCOPE='https://www.googleapis.com/auth/forms.body';
export function formReady(form){return !form.publishSettings||!!(form.publishSettings.publishState?.isPublished&&form.publishSettings.publishState?.isAcceptingResponses);}
function editableContent(form){
 // Revision IDs can change for reasons other than question edits. Compare the
 // fields this editor writes, then use Google's latest revision for the batch.
 return JSON.stringify({schema:schemaFromGoogle(form),items:(form.items||[]).filter(item=>item.questionItem).map(item=>({itemId:item.itemId,questionId:item.questionItem.question.questionId,shuffle:!!item.questionItem.question.choiceQuestion?.shuffle}))});
}
export function schemaFromGoogle(form){
 if(form.settings?.quizSettings?.isQuiz)throw Error('Quizzes need the Google Forms version.');
 if(form.settings?.emailCollectionType==='VERIFIED')throw Error('This form requires verified Google sign-in. Use Google Forms, or change email collection to responder input.');
 const questions=[];
 for(const item of form.items||[]){
  if(item.pageBreakItem||item.questionGroupItem)throw Error('Sections and question grids need the Google Forms version.');
  if(!item.questionItem)continue;
  const q=item.questionItem.question;
  if(!/^[a-f0-9]{1,8}$/i.test(q.questionId||''))throw Error('Google returned an unsupported question ID.');
  let type,options=[];
  if(q.textQuestion)type=q.textQuestion.paragraph?'paragraph':'text';
  else if(q.choiceQuestion){type={RADIO:'radio',CHECKBOX:'checkbox',DROP_DOWN:'select'}[q.choiceQuestion.type];options=(q.choiceQuestion.options||[]).map(o=>{if(o.isOther||o.goToAction||o.goToSectionId)throw Error('Other answers and branching need Google Forms.');return o.value;});}
  if(!type)throw Error('This form has a question type that needs Google Forms.');
  questions.push({name:'entry.'+parseInt(q.questionId,16),title:item.title,help:item.description||'',type,required:!!q.required,options});
 }
 return validateSchema({formUrl:form.responderUri,title:form.info.title,description:form.info.description||'',collectEmail:form.settings?.emailCollectionType==='RESPONDER_INPUT',questions},form.responderUri);
}
export const DEFAULT_QUESTIONS=[{title:'What is the meeting about?',type:'text',required:true},{title:'When are you available?',help:'Include a future date, time, time zone, and meeting length.',type:'paragraph',required:true}];
export function questionItem(q){
 if(!String(q.title||'').trim())throw Error('Give every question a title.');
 const question={required:!!q.required,...(q.questionId?{questionId:q.questionId}:{})};
 if(['text','paragraph'].includes(q.type))question.textQuestion={paragraph:q.type==='paragraph'};
 else if(['radio','checkbox','select'].includes(q.type)){
  const choices=(q.options||[]).map(v=>String(v).trim()).filter(Boolean);
  if(choices.length<1||choices.length>100||new Set(choices).size!==choices.length)throw Error('Choice questions need 1–100 different answer options.');
  question.choiceQuestion={type:{radio:'RADIO',checkbox:'CHECKBOX',select:'DROP_DOWN'}[q.type],options:choices.map(value=>({value}))};
 }else throw Error('Choose a supported question type.');
 return {title:q.title.trim(),description:String(q.help||''),...(q.itemId?{itemId:q.itemId}:{}),questionItem:{question}};
}
export function createRequests(title,description,questions=DEFAULT_QUESTIONS,collectEmail=true){
 if(!String(title).trim()||String(title).length>100)throw Error('Enter a meeting title of up to 100 characters.');
 if(String(description).length>500)throw Error('Keep the introduction to 500 characters.');
 if(!questions.length||questions.length>50)throw Error('Add between 1 and 50 questions.');
 if(JSON.stringify({title,description,questions}).length>34000)throw Error('This form is too large for a participant link. Shorten the questions or remove some answer choices.');
 return [
  {updateFormInfo:{info:{description},updateMask:'description'}},
  {updateSettings:{settings:{emailCollectionType:collectEmail?'RESPONDER_INPUT':'DO_NOT_COLLECT'},updateMask:'emailCollectionType'}},
  ...questions.map((q,index)=>({createItem:{item:questionItem(q),location:{index}}}))
 ];
}
export class HostAPI{
 constructor(fetcher=globalThis.fetch.bind(globalThis)){this.fetcher=fetcher;this.disconnect();}
 disconnect(){this.token='';this.expiresAt=0;}
 authorize(result){if(result.error||!result.access_token)throw Error(result.error_description||result.error||'Google sign-in failed.');if(!(result.scope||'').split(' ').includes(HOST_SCOPE))throw Error('Allow Google Forms access to create or import a form.');this.token=result.access_token;this.expiresAt=Date.now()+Number(result.expires_in)*1000-30000;}
 async request(path,method='GET',body){
  if(!this.token||Date.now()>=this.expiresAt){this.disconnect();throw Error('Connect Google to continue.');}
  const response=await this.fetcher('https://forms.googleapis.com/v1/forms'+path,{method,headers:{Authorization:'Bearer '+this.token,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});
  let data;try{data=await response.json();}catch{throw Error('Google returned an unreadable response. Check your form in Google before retrying.');}
  if(!response.ok){if(response.status===401)this.disconnect();throw Error(data.error?.message||'Google could not complete the request.');}return data;
 }
 async load(input){return this.request('/'+encodeURIComponent(formIdFromInput(input)));}
 async publish(input){
  const form=await this.load(input);
  if(!form.publishSettings)throw Error('Open this older form in Google Forms to enable responses.');
  const base='/'+encodeURIComponent(form.formId);
  await this.request(base+':setPublishSettings','POST',{publishSettings:{publishState:{isPublished:true,isAcceptingResponses:true}},updateMask:'publishState'});
  return this.load(form.formId);
 }
 async create(title,description,onDraft=()=>{},questions=DEFAULT_QUESTIONS,collectEmail=true){
  const requests=createRequests(title,description,questions,collectEmail);
  const draft=await this.request('','POST',{info:{title:title.trim(),documentTitle:title.trim()}});
  onDraft(draft);
  const base='/'+encodeURIComponent(draft.formId);
  await this.request(base+':batchUpdate','POST',{includeFormInResponse:true,requests});
  await this.request(base+':setPublishSettings','POST',{publishSettings:{publishState:{isPublished:true,isAcceptingResponses:true}},updateMask:'publishState'});
  return this.request(base);
 }
 async save(form,title,description,questions,collectEmail){
  createRequests(title,description,questions,collectEmail);
  const current=await this.load(form.formId);
  if(editableContent(current)!==editableContent(form))throw Error('The questions or settings changed in Google. Your draft is kept here. Load the latest form before saving.');
  const old=current.items||[],kept=new Set(questions.map(q=>q.itemId).filter(Boolean));
  if(questions.some(q=>q.itemId&&!old.some(item=>item.itemId===q.itemId)))throw Error('Load this form again before saving.');
  const removed=old.map((item,index)=>({item,index})).filter(({item})=>item.questionItem&&!kept.has(item.itemId));
  const remaining=old.filter(item=>!removed.some(r=>r.item.itemId===item.itemId));
  const requests=[{updateFormInfo:{info:{title,description},updateMask:'title,description'}},{updateSettings:{settings:{emailCollectionType:collectEmail?'RESPONDER_INPUT':'DO_NOT_COLLECT'},updateMask:'emailCollectionType'}}];
  removed.reverse().forEach(({index})=>requests.push({deleteItem:{location:{index}}}));
  let end=remaining.length;
  questions.forEach(q=>{if(q.itemId){requests.push({updateItem:{item:questionItem(q),location:{index:remaining.findIndex(item=>item.itemId===q.itemId)},updateMask:'title,description,questionItem'}});}else requests.push({createItem:{item:questionItem(q),location:{index:end++}}});});
  const body={requests,...(current.revisionId?{writeControl:{requiredRevisionId:current.revisionId}}:{})};
  await this.request('/'+encodeURIComponent(current.formId)+':batchUpdate','POST',body);
  return this.load(current.formId);
 }
}
