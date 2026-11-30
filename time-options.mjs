import {slotInstant} from './domain.mjs';

export function generateTimeOptions({startDate,endDate,weekdays=[1,2,3,4,5],startTime='09:00',endTime='17:00',duration=30,interval=60,timeZone='America/New_York'},now=Date.now()) {
 const day=value=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(value||''))throw Error('Choose a start and end date.');const n=Date.parse(value+'T00:00:00Z');if(!Number.isFinite(n)||new Date(n).toISOString().slice(0,10)!==value)throw Error('Choose valid dates.');return n;};
 const first=day(startDate),last=day(endDate);
 if(last<first||last-first>30*86400000)throw Error('Choose a date range of up to 31 days.');
 const minutes=value=>{if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(value||''))throw Error('Choose valid daily hours.');const [h,m]=value.split(':').map(Number);return h*60+m;};
 const open=minutes(startTime),close=minutes(endTime);duration=Number(duration);interval=Number(interval);
 if(!Number.isInteger(duration)||duration<5||duration>480||!Number.isInteger(interval)||interval<5||interval>480)throw Error('Meeting length and spacing must be between 5 and 480 minutes.');
 if(close-open<duration)throw Error('Daily hours must leave room for a full meeting.');
 if(!Array.isArray(weekdays)||!weekdays.length||weekdays.some(d=>!Number.isInteger(d)||d<0||d>6))throw Error('Select at least one weekday.');
 let dateFormat,timeFormat,wallFormat,offsetFormat;
 try{dateFormat=new Intl.DateTimeFormat('en-US',{timeZone,weekday:'short',year:'numeric',month:'short',day:'numeric'});timeFormat=new Intl.DateTimeFormat('en-US',{timeZone,hour:'numeric',minute:'2-digit'});wallFormat=new Intl.DateTimeFormat('en-GB',{timeZone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'});offsetFormat=new Intl.DateTimeFormat('en-US',{timeZone,timeZoneName:'shortOffset'});}catch{throw Error('Choose a valid time zone.');}
 const options=[];
 for(let date=first;date<=last;date+=86400000){if(!weekdays.includes(new Date(date).getUTCDay()))continue;const iso=new Date(date).toISOString().slice(0,10);
  for(let m=open;m+duration<=close;m+=interval){const wall=String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');const start=slotInstant(iso,wall,timeZone);
   if(start.getTime()<=Number(now)||wallFormat.format(start)!==wall)continue;
   const end=new Date(start.getTime()+duration*60000),endWall=String(Math.floor((m+duration)/60)).padStart(2,'0')+':'+String((m+duration)%60).padStart(2,'0');
   if(wallFormat.format(end)!==endWall)continue;
   const offset=offsetFormat.formatToParts(start).find(p=>p.type==='timeZoneName').value;
   options.push(`${dateFormat.format(start)} · ${timeFormat.format(start)} – ${timeFormat.format(end)} (${timeZone}, ${offset})`);
   if(options.length>100)throw Error('This creates more than 100 choices. Shorten the date range or increase spacing.');
  }
 }
 if(!options.length)throw Error('No future times fit these settings. Try later dates or wider daily hours.');
 return options;
}
