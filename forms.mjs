import {readParticipant,normalizeForm} from './domain.mjs';
import {pagesAPI} from './pages-api.mjs';
const $=id=>document.getElementById(id);
try{
 const pageId=location.pathname.startsWith('/forms/')?location.pathname.slice('/forms/'.length):new URLSearchParams(location.search).get('page');
 const meeting=pageId?await pagesAPI.get(pageId):{...readParticipant(location.search),purpose:(new URLSearchParams(location.search).get('purpose')||'').slice(0,500)},form=new URL(normalizeForm(meeting.formUrl));
 $('participantTitle').textContent=meeting.title||'Share your availability';
 document.title=(meeting.title?meeting.title+' · ':'')+'CommonTime';
 if(meeting.purpose)$('participantPurpose').textContent=meeting.purpose;
 if(pageId){document.querySelector('.participant-back').href='/organizer.html#pages';document.querySelector('.client-nav .brand').href='/organizer.html#pages';}
 $('participantDirect').href=form.href;$('participantFallback').href=form.href;
 if(form.href==="https://docs.google.com/forms/d/e/1FAIpQLSfA-UQvuJkVaTuOYdc2dbkIfKFV-M4NhJ0G9rBYmlIiLGnftg/viewform"){
  const frame=$('participantForm');frame.title='CommonTime meeting request';frame.id='participantCustomForm';
  frame.src=new URL('custom-form.html?embed=1',import.meta.url).href;
  document.querySelector('.participant-provider').textContent='CommonTime';
  document.querySelector('.participant-form-note').textContent='Choose your date, time, and meeting length.';
  document.querySelector('.participant-form-bottom span').textContent='Prefer the original form?';
 }else{
  form.searchParams.set('embedded','true');$('participantForm').src=form.href;
  document.querySelector('.participant-form-note').textContent='This organizer uses Google Forms. Fill out their form below.';
 }
 $('participantContent').hidden=false;$('participantFaq').hidden=false;
}catch{
 $('participantError').hidden=false;
 $('participantErrorText').textContent='We couldn’t open this form. Ask the organizer to send you a new link.';
 $('participantForm').removeAttribute('src');
}
