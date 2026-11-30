import {GOOGLE_CLIENT_ID} from './google-config.mjs';
import {HostAPI,HOST_SCOPE,schemaFromGoogle} from './host-api.mjs';
import {pagesAPI} from './pages-api.mjs?v=20261130';
const $=id=>document.getElementById(id),api=new HostAPI();let timer,busy=false,run=0;
function status(text,error=false){$('hostStatus').textContent=text;$('hostStatus').classList.toggle('error',error);}
function enable(){const connected=!!api.token&&Date.now()<api.expiresAt;$('createFields').disabled=!connected||busy;$('importFields').disabled=!connected||busy;$('connectHost').disabled=busy;$('disconnectHost').disabled=busy;$('disconnectHost').hidden=!connected;}
function disconnect(){run++;clearTimeout(timer);api.disconnect();$('connection').textContent='Connect the Google account that owns your forms.';enable();}
$('disconnectHost').addEventListener('click',disconnect);
$('connectHost').addEventListener('click',()=>{
 if(!globalThis.google?.accounts?.oauth2)return status('Google sign-in has not loaded yet. Check your connection and try again.',true);
 const current=++run;$('connectHost').disabled=true;
 const fail=message=>{if(current!==run)return;disconnect();status(message,true);};
 const client=google.accounts.oauth2.initTokenClient({client_id:GOOGLE_CLIENT_ID,scope:HOST_SCOPE,include_granted_scopes:false,error_callback:()=>fail('Google sign-in was closed or blocked. Please try again.'),callback:result=>{
  if(current!==run)return;try{api.authorize(result);$('connection').textContent='Google connected. You can create a form or load questions from a form you own.';status('Choose Create a meeting form or Use an existing form.');enable();timer=setTimeout(()=>{disconnect();status('Your Google session expired. Connect again to continue.',true);},Math.max(0,api.expiresAt-Date.now()));}catch(error){fail(error.message);}
 }});try{client.requestAccessToken({prompt:'select_account'});}catch(error){fail(error.message);}
});
async function list(){const root=$('managedPages');root.replaceChildren();const pages=await pagesAPI.list();if(!pages.length){const p=document.createElement('p');p.textContent='Your created and connected forms will appear here.';root.append(p);return;}for(const page of pages){const row=document.createElement('div');row.className='managed-page';const title=document.createElement('strong');title.textContent=page.title;const open=document.createElement('a');open.href=new URL(page.path,location.href).href;open.textContent='Open participant page ↗';const edit=document.createElement('a');edit.href=page.formUrl;edit.target='_blank';edit.rel='noopener noreferrer';edit.textContent='Google Forms alternative ↗';row.append(title,open,edit);root.append(row);}}
async function show(form){
 if(form.publishSettings&&(!form.publishSettings.publishState?.isPublished||!form.publishSettings.publishState?.isAcceptingResponses))throw Error('Publish this form and enable responses in Google Forms, then load its questions again.');
 const schema=schemaFromGoogle(form),url=new URL('forms.html',location.href);url.searchParams.set('form',schema.formUrl);url.searchParams.set('title',schema.title);url.searchParams.set('purpose',schema.description.slice(0,500));url.searchParams.set('questions',JSON.stringify(schema));
 $('hostResult').hidden=false;$('loadedTitle').textContent=schema.title;$('loadedQuestions').textContent=schema.questions.length+' questions loaded from Google'+(schema.collectEmail?', plus email collection.':'.');$('hostInvite').value=url.href;$('previewHostInvite').href=url.href;$('editHostForm').href='https://docs.google.com/forms/d/'+encodeURIComponent(form.formId)+'/edit';
 $('hostQuestions').replaceChildren(...schema.questions.map(q=>{const li=document.createElement('li');li.textContent=q.title+(q.required?' (required)':'');return li;}));
 try{await pagesAPI.create({title:schema.title.slice(0,100),purpose:schema.description.slice(0,500),formUrl:schema.formUrl,questions:schema});await list();status('Questions loaded. Preview the custom page, then copy its participant link.');}catch(error){status('The link is ready, but could not be saved in this browser: '+error.message,true);}
 $('hostResult').scrollIntoView({block:'start',behavior:'smooth'});
}
function recovery(form){$('draftRecovery').hidden=false;$('draftRecovery').replaceChildren(document.createTextNode('Your Google Form exists. If setup fails, review it here before creating another: '));const a=document.createElement('a');a.href='https://docs.google.com/forms/d/'+encodeURIComponent(form.formId)+'/edit';a.target='_blank';a.rel='noopener noreferrer';a.textContent='Open the created form ↗';$('draftRecovery').append(a);}
$('newGoogleForm').addEventListener('submit',async event=>{event.preventDefault();if(busy)return;busy=true;enable();$('hostResult').hidden=true;$('draftRecovery').hidden=true;status('Creating your Google Form…');try{const form=await api.create($('newTitle').value,$('newDescription').value,recovery);await show(form);$('draftRecovery').hidden=true;}catch(error){status(error.message+' Check Google Forms before retrying if a creation request was interrupted.',true);}finally{busy=false;enable();}});
$('existingGoogleForm').addEventListener('submit',async event=>{event.preventDefault();if(busy)return;busy=true;enable();$('hostResult').hidden=true;status('Loading questions from Google…');try{await show(await api.load($('existingEditor').value));}catch(error){status(error.message,true);}finally{busy=false;enable();}});
$('copyHostInvite').addEventListener('click',async()=>{try{await navigator.clipboard.writeText($('hostInvite').value);status('Participant link copied.');}catch{$('hostInvite').focus();$('hostInvite').select();status('Select and copy the participant link above.');}});
await list();enable();
