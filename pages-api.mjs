import {StaticPages} from './static-pages.mjs?v=20261202-easy';
let storage;try{storage=globalThis.localStorage;}catch{}
export const pagesAPI=new StaticPages(storage);
export async function registerCreatedGoogleForm(result){
 if(!result||!(result.respondentUrl||result.formUrl))throw Error('Google form creation must return its published respondent URL first.');
 return pagesAPI.create({title:result.title,purpose:result.description||result.purpose||'',formUrl:result.respondentUrl||result.formUrl,questions:result.questions});
}
