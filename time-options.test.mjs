import test from 'node:test';
import assert from 'node:assert/strict';
import {generateTimeOptions} from './time-options.mjs';
const base={startDate:'2026-12-07',endDate:'2026-12-08',startTime:'09:00',endTime:'10:00',duration:30,interval:30,timeZone:'America/New_York'};
test('generates dated meeting choices with duration and time zone',()=>{const choices=generateTimeOptions(base,0);assert.equal(choices.length,4);assert.match(choices[0],/Dec 7, 2026.*9:00 AM.*9:30 AM.*America\/New_York, GMT-5/);assert.match(choices[3],/Dec 8, 2026.*9:30 AM.*10:00 AM/);});
test('filters weekdays and already started times',()=>{assert.equal(generateTimeOptions({...base,weekdays:[2]},0).length,2);assert.equal(generateTimeOptions(base,Date.parse('2026-12-07T14:15:00Z')).length,3);});
test('rejects invalid dates, empty days, excessive options and short hours',()=>{for(const change of [{startDate:'2026-02-30'},{weekdays:[]},{endTime:'09:15'},{endDate:'2027-01-31'},{endDate:'2026-12-31',endTime:'17:00',interval:15}])assert.throws(()=>generateTimeOptions({...base,...change},0));});
test('skips nonexistent daylight saving times',()=>{const choices=generateTimeOptions({...base,startDate:'2027-03-14',endDate:'2027-03-14',weekdays:[0],startTime:'01:00',endTime:'04:00'},0);assert.equal(choices.length,3);assert.ok(choices.every(c=>!c.includes('2:00 AM')&&!c.includes('2:30 AM')));});
