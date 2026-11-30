'use strict';
// 発動履歴を読むだけの集計。資源の獲得記録には書き戻さない。
const SkillTimeline=(()=>{
 const C=typeof CandyCore!=='undefined'?CandyCore:require('./core.js');
 const skill=r=>r&&(['mew','delibird'].includes(r.method)||r.method==='skill'&&r.source!=='nap_island'&&r.otherKind!=='nap_island'||r.method==='lucky');
 function records(data){
  const main=(data.records||[]).filter(skill),ids=new Set(main.map(r=>r.id));
  const shards=(data.shardRecords||[]).filter(r=>skill(r)&&r.source!=='mew'&&!ids.has(r.activationId||r.id));
  return [...main,...shards].filter(r=>Number.isFinite(Date.parse(r.datetime)));
 }
 const hour=r=>Number(C.localInput(r.datetime).slice(11,13));
 const band=count=>count>=45?'high':count>=30?'mid':'normal';
 const shade=(count,max)=>count===0?0:Math.max(1,Math.ceil(4*count/max));
 function day(data,date){const hours=Array(24).fill(0);for(const r of records(data))if(C.gameDay(r.datetime)===date)hours[(hour(r)+20)%24]++;return {date,total:hours.reduce((a,b)=>a+b,0),hours};}
 function week(data,date){const start=C.range('week',date)[0],days=Array.from({length:7},(_,i)=>day(data,C.addDays(start,i)));return {start,days,max:Math.max(0,...days.flatMap(d=>d.hours))};}
 function month(data,date){const start=C.range('month',date)[0],end=C.range('month',date)[1],days=[];for(let d=start;d<end;d=C.addDays(d,1))days.push(day(data,d));return {start,days};}
 let mode='week',anchor='';
 function show(host,data){
  if(!host)return;anchor||=C.gameDay(new Date());host.replaceChildren();
  const input=el('input');input.type='date';input.value=anchor;input.id='skill-history-date';input.setAttribute('aria-label','メインスキル履歴の基準日');input.onchange=()=>{if(C.dateOnly(input.value)){anchor=input.value;show(host,state);}};
  const controls=PeriodPicker.header({
   input,
   select:kind=>{mode=kind;show(host,state);},
   move:amount=>{anchor=PeriodPicker.shift(anchor,mode,amount);show(host,state);},
   today:()=>{mode='day';anchor=C.gameDay(new Date());show(host,state);}
  });
  controls.sync(mode,anchor);
  host.append(controls.root);
  if(mode==='week'||mode==='day'){
   const daily=mode==='day'?day(data,anchor):null;
   const result=daily?{days:[daily],max:Math.max(...daily.hours)}:week(data,anchor);
   const grid=el('div',undefined,'skill-timeline-week');
   if(daily)grid.classList.add('skill-timeline-single');
   grid.append(el('span','時間','skill-timeline-corner'));
   for(const d of result.days){const head=el('div',undefined,'skill-timeline-day');head.append(el('small',C.weekday(d.date).replace(/[()]/g,'')),el('small',d.date.slice(5).replace('-','/')),el('strong',String(d.total),'skill-total-'+band(d.total)));grid.append(head);}
   for(let h=0;h<24;h++){grid.append(el('span',String((h+4)%24).padStart(2,'0'),'skill-timeline-hour'));for(const d of result.days){const n=d.hours[h],cell=el('span',String(n),'skill-timeline-cell skill-shade-'+shade(n,result.max));cell.setAttribute('aria-label',d.date+' '+(h+4)%24+'時 '+n+'回');grid.append(cell);}}
   host.append(grid);
  }else if(mode==='month'){
   appendMonth(host,data,anchor);
  }else{
   const months=new Map();
   for(const record of records(data)){
    const start=C.range('month',C.gameDay(record.datetime))[0];
    if(!months.has(start))months.set(start,[]);
    months.get(start).push(record);
   }
   if(!months.size)appendMonth(host,data,anchor);
   for(const start of [...months.keys()].sort().reverse()){
    host.append(el('p',start.slice(0,4)+'年'+Number(start.slice(5,7))+'月','calendar-month'));
    appendMonth(host,{records:months.get(start)},start);
   }
  }
 }
 function appendMonth(host,data,anchor){
   const result=month(data,anchor),grid=el('div',undefined,'skill-timeline-month');
   for(const name of ['月','火','水','木','金','土','日'])grid.append(el('span',name,'skill-timeline-weekday'));
   const offset=(new Date(result.start).getUTCDay()+6)%7;for(let i=0;i<offset;i++)grid.append(el('span',undefined,'skill-timeline-blank'));
   for(const d of result.days){const cell=el('div',undefined,'skill-timeline-monthday');cell.append(el('small',String(Number(d.date.slice(-2)))),el('strong',String(d.total),'skill-total-'+band(d.total)));grid.append(cell);}host.append(grid);
 }
 return {records,skill,hour,band,shade,day,week,month,show};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=SkillTimeline;
