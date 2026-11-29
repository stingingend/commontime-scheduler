import {normalizeForm} from './domain.mjs';
import {loadSchema} from './question-schema.mjs';
const $=id=>document.getElementById(id),params=new URLSearchParams(location.search),form=$('questionsForm');
if(params.get('embed')==='1')document.body.classList.add('question-embedded');
function field(question,index){
 const choice=['radio','checkbox'].includes(question.type),wrap=document.createElement(choice?'fieldset':'div');wrap.className='question-field';
 const label=document.createElement(choice?'legend':'label');label.textContent=question.title;if(!choice)label.htmlFor='question-'+index;
 if(question.required){const star=document.createElement('span');star.className='question-required';star.textContent=' *';label.append(star);}wrap.append(label);
 const help=document.createElement('p');help.className='question-help';help.id='help-'+index;help.textContent=question.help;wrap.append(help);
 if(choice){question.options.forEach(option=>{const row=document.createElement('label');row.className='question-option';const input=document.createElement('input');input.type=question.type;input.name=question.name;input.value=option;input.required=question.required&&question.type==='radio';input.setAttribute('aria-describedby',help.id);row.append(input,document.createTextNode(option));wrap.append(row);});if(question.required&&question.type==='checkbox'){const inputs=[...wrap.querySelectorAll('input')];const validate=()=>inputs[0].setCustomValidity(inputs.some(i=>i.checked)?'':'Choose at least one answer.');wrap.addEventListener('change',validate);validate();}}
 else{const input=document.createElement(question.type==='paragraph'?'textarea':question.type==='select'?'select':'input');input.id=label.htmlFor;input.name=question.name;input.required=question.required;input.setAttribute('aria-describedby',help.id);if(question.type==='select'){input.append(new Option('Choose an answer',''));question.options.forEach(option=>input.append(new Option(option,option)));}else if(question.type!=='paragraph')input.type=question.type==='email'?'email':'text';wrap.append(input);}
 return wrap;
}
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
