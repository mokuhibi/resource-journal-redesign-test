'use strict';
// 履歴・分析で共通の日付ヘッダー。集計には従来の期間・日付入力値をそのまま渡します。
const PeriodPicker=(()=>{
 const instances=[];
 function shift(day,kind,amount){
  if(kind==='all')return day;
  if(kind!=='month')return C.addDays(day,amount*(kind==='week'?7:1));
  const d=new Date(day.slice(0,7)+'-01T00:00:00Z');d.setUTCMonth(d.getUTCMonth()+amount);
  const last=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate();
  d.setUTCDate(Math.min(Number(day.slice(8)),last));return d.toISOString().slice(0,10);
 }
 // 同一年の今年はMM/DD、別年・年またぎは年も表示する。集計用の日付は変更しない。
 function datesText(start,end=start){
  const year=C.gameDay(new Date()).slice(0,4),showYear=start.slice(0,4)!==year||end.slice(0,4)!==year;
  const format=d=>showYear?C.displayDate(d):d.slice(5).replace('-','/')+C.displayDate(d).slice(10);
  return format(start)+(start===end?'':'〜'+format(end));
 }
 // 睡眠の記録入力には既存の日付配置を使う。
 function dayHeader(input,kind='day'){
  const root=el('div',undefined,'period-picker single-day'),top=el('div',undefined,'period-picker-top'),center=el('label',undefined,'period-picker-date period-picker-day'),text=el('span',rangeText(kind,input.value));
  input.dataset.nativeRange='true';
  input.addEventListener('change',()=>{if(C.dateOnly(input.value))text.textContent=rangeText(kind,input.value);});
  const move=amount=>{input.value=shift(input.value,kind,amount);input.dispatchEvent(new Event('change',{bubbles:true}));};
  const prev=button('＜',()=>move(-1)),next=button('＞',()=>move(1));const unit=kind==='week'?'週':kind==='month'?'月':'日';prev.setAttribute('aria-label','前の'+unit);next.setAttribute('aria-label','次の'+unit);prev.disabled=next.disabled=kind==='all';
  center.append(text,input);top.append(prev,center,next);root.append(top);return root;
 }
 function rangeText(kind,day){const range=C.range(kind,day);return range?datesText(range[0],C.addDays(range[1],-1)):'全期間';}
 function sync(){RangePicker.sync();for(const item of instances)item.sync();}
 function header({select,move,today,input,openDate}){
  const root=el('div',undefined,'journal-period-header'),reading=el('div',undefined,'journal-period-reading');
  const prev=button('‹',()=>move(-1)),next=button('›',()=>move(1));
  const center=input?el('label',undefined,'journal-period-date'):button('',openDate,'journal-period-date');
  const text=el('span',undefined,'journal-period-dates');
  center.append(text);
  if(input){
   input.dataset.nativeRange='true';
   center.append(input);
  }
  reading.append(prev,center,next);
  const quick=el('div',undefined,'journal-period-choices');
  quick.setAttribute('role','group');quick.setAttribute('aria-label','表示期間');
  for(const [key,name] of [['day','日'],['week','週'],['month','月'],['all','全']]){
   const choice=button(name,()=>select(key));choice.dataset.period=key;
   if(key==='all')choice.setAttribute('aria-label','全期間');
   quick.append(choice);
  }
  const reset=button('',today,'journal-period-reset');TabIcons.add(reset,'undo');reset.setAttribute('aria-label','今日に戻る');
  quick.append(reset);root.append(reading,quick);
  return {root,center,sync(kind,day,range=C.range(kind,day)){
   const full=d=>d.replaceAll('-','/')+' '+C.weekday(d).slice(1,-1)+'曜日';
   const dates=!range?['全期間']:range[0]===C.addDays(range[1],-1)?[full(range[0])]:[full(range[0]),full(C.addDays(range[1],-1))];
   text.replaceChildren(...dates.map(d=>el('span',d)));
   prev.disabled=next.disabled=kind==='all';
   const unit=({day:'日',week:'週',month:'月'})[kind]||'期間';
   prev.setAttribute('aria-label','前の'+unit);next.setAttribute('aria-label','次の'+unit);
   for(const choice of quick.querySelectorAll('[data-period]'))choice.setAttribute('aria-pressed',String(choice.dataset.period===kind));
  }};
 }
 function selectHistory(kind,day){
  const period=$('history-period'),date=$('history-date');
  period.value=kind;if(day)date.value=day;
  period.dispatchEvent(new Event('change',{bubbles:true}));
 }
 function mount(config){
  const period=$(config.period),date=$(config.date),old=period.closest('.card');
  let validDay=date.value||C.gameDay(new Date());date.value=validDay;
  const item=header({input:date,select:kind=>selectHistory(kind),move:n=>selectHistory(period.value,shift(validDay,period.value,n)),today:()=>selectHistory('day',C.gameDay(new Date()))});
  period.hidden=true;item.root.append(period);old.replaceWith(item.root);
  function update(){if(C.dateOnly(date.value))validDay=date.value;item.sync(period.value,validDay);}
  const refresh=()=>{if(!C.dateOnly(date.value))date.value=validDay;update();config.render();};
  period.onchange=date.onchange=refresh;
  instances.push({sync:update});update();
 }
 function init(){
  mount({period:'history-period',date:'history-date',render:()=>{renderHistory();SleepUI.refreshHistory();}});
  RangePicker.mount({period:'period',date:'summary-date',render:renderSummary});
  RangePicker.mount({period:'shard-period',date:'shard-date',render:()=>ShardUI.renderSummary()});
  DateUI.update();
 }
 return {init,sync,shift,rangeText,datesText,dayHeader,header,selectHistory};
})();
