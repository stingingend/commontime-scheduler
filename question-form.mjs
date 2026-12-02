import {normalizeForm} from './domain.mjs';
import {loadSchema} from './question-schema.mjs?v=20261202-easy';
import {questionField as field} from './question-fields.mjs?v=20261202';
const $=id=>document.getElementById(id),params=new URLSearchParams(location.search),form=$('questionsForm');
if(params.get('embed')==='1')document.body.classList.add('question-embedded');

try{
 const url=normalizeForm(params.get('form')||'');$('questionGoogle').href=url;
 const schema=await loadSchema(url);document.title=schema.title+' · CommonTime';$('questionTitle').textContent=schema.title;$('questionDescription').textContent=schema.description;
 form.action=url.replace(/\/viewform$/,'/formResponse');
 if(schema.collectEmail){const email=document.createElement('div');email.className='question-field';const label=document.createElement('label');label.htmlFor='responseEmail';label.textContent='Your email *';const input=document.createElement('input');input.type='email';input.id='responseEmail';input.name='emailAddress';input.required=true;input.autocomplete='email';email.append(label,input);$('questionFields').append(email);}
 schema.questions.forEach((q,index)=>$('questionFields').append(field(q,index)));form.hidden=false;
 form.addEventListener('submit',()=>{$('questionSend').disabled=true;form.hidden=true;$('questionResult').hidden=false;$('resultTitle').focus();});
 $('questionReceipt').addEventListener('load',()=>{if(!$('questionResult').hidden)$('resultMessage').textContent='The submission page has loaded. Check the receipt below or wait for your confirmation email to verify acceptance. Please check before sending again.';});
 $('questionEdit').addEventListener('click',()=>{$('questionResult').hidden=true;form.hidden=false;$('questionSend').disabled=false;});
}catch(error){$('questionTitle').textContent='Open your organizer’s form';$('questionError').textContent='The custom questions are not connected yet. Use the Google Forms link below to send your answers to the correct organizer.';$('questionError').hidden=false;}
