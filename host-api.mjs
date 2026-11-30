import {formIdFromInput} from './google-api.mjs';
import {validateSchema} from './question-schema.mjs';
export const HOST_SCOPE='https://www.googleapis.com/auth/forms.body';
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
export function createRequests(title,description){
 if(!String(title).trim()||String(title).length>100)throw Error('Enter a meeting title of up to 100 characters.');
 if(String(description).length>500)throw Error('Keep the introduction to 500 characters.');
 return [
  {updateFormInfo:{info:{description},updateMask:'description'}},
  {updateSettings:{settings:{emailCollectionType:'RESPONDER_INPUT'},updateMask:'emailCollectionType'}},
  {createItem:{item:{title:'What is the meeting about?',questionItem:{question:{required:true,textQuestion:{paragraph:false}}}},location:{index:0}}},
  {createItem:{item:{title:'When are you available?',description:'Include a future date, time, time zone, and meeting length.',questionItem:{question:{required:true,textQuestion:{paragraph:true}}}},location:{index:1}}}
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
 async create(title,description,onDraft=()=>{}){
  const requests=createRequests(title,description);
  const draft=await this.request('','POST',{info:{title:title.trim(),documentTitle:title.trim()}});
  onDraft(draft);
  const base='/'+encodeURIComponent(draft.formId);
  await this.request(base+':batchUpdate','POST',{includeFormInResponse:true,requests});
  await this.request(base+':setPublishSettings','POST',{publishSettings:{publishState:{isPublished:true,isAcceptingResponses:true}},updateMask:'publishState'});
  return this.request(base);
 }
}
