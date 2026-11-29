// Add to the host's CommonTime Apps Script project. No participant installation.
// Reads only the published question definition, never submitted responses.
function commonTimeQuestionSchema_(form) {
 var url=form.getPublishedUrl(),html=UrlFetchApp.fetch(url).getContentText();
 var match=html.match(/FB_PUBLIC_LOAD_DATA_\s*=\s*(\[[\s\S]*?\]);/);
 if(!match)throw new Error('Publish the Google Form before creating its custom link.');
 var info=JSON.parse(match[1])[1],questions=[];
 (info[1]||[]).forEach(function(item){
  if([6,8,11,12].indexOf(item[3])!==-1)return;
  if([0,1,2,3,4].indexOf(item[3])===-1||!item[4]||item[4].length!==1||item[4][0][4])throw new Error('Use Google Forms for this question type or validation rule: '+item[1]);
  var entry=item[4][0],options=(entry[1]||[]).map(function(o){if(o[4]||o[2])throw new Error('Other answers and branching require Google Forms.');return o[0];});
  questions.push({name:'entry.'+entry[0],title:item[1],help:item[2]||'',type:{0:'text',1:'paragraph',2:'radio',3:'select',4:'checkbox'}[item[3]],required:!!entry[2],options:options});
 });
 return {formUrl:url,title:form.getTitle(),description:form.getDescription(),collectEmail:!!(info[10]&&info[10][6]),questions:questions};
}
function getCustomWebsiteShareDetails() {
 var form=FormApp.getActiveForm(),schema=commonTimeQuestionSchema_(form);
 var base=PropertiesService.getScriptProperties().getProperty('COMMONTIME_WEBSITE_URL')||'https://stingingend.github.io/commontime-scheduler/';
 if(!/^https:\/\/[a-z0-9.-]+(?::\d+)?(?:\/[a-z0-9._~!$&'()*+,;=:@%/-]*)?$/i.test(base))throw new Error('Set a valid website URL.');
 var query='form='+encodeURIComponent(schema.formUrl)+'&title='+encodeURIComponent(schema.title)+'&questions='+encodeURIComponent(JSON.stringify(schema));
 if(query.length>40000)throw new Error('This form is too large for a custom share link.');
 return {participantUrl:base.replace(/\/$/,'')+'/forms.html?'+query,questions:schema};
}
