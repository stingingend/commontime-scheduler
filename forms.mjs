import {readParticipant,normalizeForm} from './domain.mjs';
import {questionPayload} from './question-schema.mjs?v=20261202-easy';
import {pagesAPI} from './pages-api.mjs?v=20261202-easy';
const $=id=>document.getElementById(id);
document.querySelector('.meeting-jump').addEventListener('click',event=>{event.preventDefault();$('availability').scrollIntoView({block:'start',behavior:'smooth'});});
try{
 const pageId=location.pathname.startsWith('/forms/')?location.pathname.slice('/forms/'.length):new URLSearchParams(location.search).get('page');
 const meeting=pageId?await pagesAPI.get(pageId):{...readParticipant(location.search),purpose:(new URLSearchParams(location.search).get('purpose')||'').slice(0,500)},form=new URL(normalizeForm(meeting.formUrl));
 $('participantTitle').textContent=meeting.title||'Share your availability';
 document.title=(meeting.title?meeting.title+' · ':'')+'CommonTime';
 if(meeting.purpose)$('participantPurpose').textContent=meeting.purpose;
 if(pageId){document.querySelector('.participant-back').href='/organizer.html#pages';document.querySelector('.client-nav .brand').href='/organizer.html#pages';}
 $('participantDirect').href=form.href;$('participantFallback').href=form.href;
 {
  const frame=$('participantForm');frame.title='CommonTime custom form';
  const custom=new URL('question-form.html',import.meta.url);custom.searchParams.set('v','20261202-easy');custom.searchParams.set('embed','1');custom.searchParams.set('form',form.href);
  const savedURL=meeting.path?new URL(meeting.path,location.href):null;const questions=questionPayload(location.search,location.hash)||(meeting.questions?JSON.stringify(meeting.questions):savedURL?questionPayload(savedURL.search,savedURL.hash):null);if(questions)custom.hash=new URLSearchParams({questions}).toString();
  frame.src=custom.href;frame.id='participantCustomForm';
  frame.addEventListener('load',()=>{try{const main=frame.contentDocument.querySelector('.question-shell');if(main){const resize=()=>frame.style.height=(main.scrollHeight+16)+'px';new ResizeObserver(resize).observe(main);resize();}}catch{}});
  document.querySelector('.participant-provider').textContent='CommonTime';
  document.querySelector('.participant-form-note').textContent='Answer your organizer’s questions below.';
  document.querySelector('.participant-form-bottom span').textContent='Prefer the original form?';
 }
 $('participantContent').hidden=false;$('participantFaq').hidden=false;
}catch{
 $('participantError').hidden=false;
 $('participantErrorText').textContent='We couldn’t open this form. Ask the organizer to send you a new link.';
 document.querySelector('#participantForm, #participantCustomForm')?.removeAttribute('src');
}
