'use strict';
const SnorlaxRating=(()=>{
 const C=typeof CandyCore!=='undefined'?CandyCore:require('./core.js');
 const F=typeof FieldHistory!=='undefined'?FieldHistory:require('./field-history.js');
 // Per-rank payouts (not energy): wikiwiki.jp/poke_sleep/リサーチフィールド/{field}/カビゴン評価.
 // Both EX tables are under リサーチフィールド/EXモード. Normal 1 is the starting rank.
 const rewards={
  "ワカクサ本島":[0,35,45,50,61,69,90,109,130,140,151,159,173,177,345,352,359,367,374,381,389,397,405,413,747,762,1564,1595,1601,1887,3192,3425,4117,4875,7128],
  "シアンの砂浜":[0,54,70,78,94,107,139,169,201,217,233,246,268,295,324,357,392,431,475,522,574,632,695,764,841,925,1017,1198,1841,2170,3671,3939,4734,5606,8197],
  "トープ洞窟":[0,77,99,111,134,153,199,241,287,310,333,352,382,421,463,509,560,616,678,745,820,902,992,1091,1200,1320,1452,1598,1758,1933,2127,4066,5352,6337,9266],
  "ウノハナ雪原":[0,117,151,169,204,233,303,367,437,472,507,536,583,641,705,775,853,938,1032,1135,1249,1374,1511,1662,1828,2011,2212,2433,2677,2944,3239,3563,3919,4311,7202],
  "ラピスラズリ湖畔":[0,144,187,208,252,288,374,453,539,582,625,661,719,769,823,880,942,1008,1198,1300,1410,1528,1656,1794,1943,2103,2276,2463,2664,2718,2924,2954,3161,4754,11405],
  "ゴールド旧発電所":[0,224,291,325,392,448,582,705,839,906,974,1029,1119,1175,1234,1295,1360,1428,1583,1674,1771,1873,1980,2093,2213,2338,2471,2611,3321,3357,3795,4060,5080,6264,13349],
  "アンバー渓谷":[0,294,382,427,515,588,732,895,1057,1131,1253,1337,1401,1473,1592,1655,1776,1835,1980,2073,2222,2359,2537,2766,3056,3230,3371,3596,3701,4277,4674,5320,6550,7938,16776],
  "ワカクサ本島EX":[0,466,605,675,790,905,1170,1379,1619,1719,1757,2007,2182,2291,2406,2411,2639,2771,2880,3299,3383,3402,3848,4049,4448,4513,4769,5040,5262,6794,6975,7039,7255,7616,13652],
  "シアンの砂浜EX":[0,466,605,675,790,905,1206,1447,1671,1796,1968,2196,2326,2458,2683,3188,3350,3533,3638,3866,4027,4291,4626,5160,5460,5722,5905,6239,6491,8343,9530,9601,9694,11255,29112]
 };
 const categories=[['ノーマル','normal',5],['スーパー','super',5],['ハイパー','hyper',5],['マスター','master',20]];
 const ranks=categories.flatMap(([name,icon,n])=>Array.from({length:n},(_,i)=>({name:name+' '+(i+1),icon})));
 function cumulative(field,rank){
  return Object.hasOwn(rewards,field)&&Number.isInteger(rank)&&rank>=0&&rank<ranks.length
   ?rewards[field].slice(0,rank+1).reduce((sum,reward)=>sum+reward,0):null;
 }
 function linked(records,week,field){
  return records.filter(r=>r.method==='other'&&r.snorlaxRating?.field===field&&F.week(C.gameDay(r.datetime))===week);
 }
 function change(records,date,field,rank,newId){
  const goal=cumulative(field,rank);
  if(goal===null)throw Error('報酬を確認できるフィールドと評価を選択してください。');
  const rows=linked(records,F.week(C.gameDay(date)),field);
  const amount=C.sum(rows),delta=goal-amount;
  if(delta===0&&rows.at(-1)?.snorlaxRating.rank===rank)return {records,delta};
  let next=records;
  if(delta<0){
   let remaining=-delta;
   const replacements=new Map();
   // Keep earlier credited rewards and correct the latest dates first.
   for(const r of [...rows].reverse().sort((a,b)=>Date.parse(b.datetime)-Date.parse(a.datetime))){
    if(!remaining)break;
    const take=Math.min(remaining,r.amount);remaining-=take;
    replacements.set(r.id,r.amount>take?{...r,amount:r.amount-take}:null);
   }
   next=records.flatMap(r=>replacements.has(r.id)?replacements.get(r.id)||[]:r);
  }
  const entry={id:newId,datetime:date.toISOString(),method:'other',otherKind:'unclassified',memo:'カビゴン評価：'+ranks[rank].name+'（'+F.info(field).name+'）',amount:Math.max(0,delta),snorlaxRating:{field,rank}};
  return {records:[...next,entry],delta};
 }
 function rankLabel(control,rank,fallback=''){
  control.replaceChildren();
  if(rank){
   const namespace='http://www.w3.org/2000/svg';
   const icon=document.createElementNS(namespace,'svg'),use=document.createElementNS(namespace,'use');
   icon.setAttribute('class','record-rating-icon');
   icon.setAttribute('viewBox','0 0 24 24');
   icon.setAttribute('width','24');icon.setAttribute('height','24');
   icon.setAttribute('aria-hidden','true');
   use.setAttribute('href','#rating-icon-'+rank.icon);
   icon.append(use);control.append(icon);
  }
  control.append(el('span',rank?.name??fallback));
 }
 function render(root,date,field){
  const box=el('section',undefined,'record-rating');
  box.append(el('h2','カビゴン評価'));
  const row=el('div',undefined,'record-rating-controls');
  const supported=Object.hasOwn(rewards,field),week=F.week(C.gameDay(date));
  let selected=linked(state.shardRecords,week,field).at(-1)?.snorlaxRating.rank;
  const picker=button('',()=>AppPanels.open('カビゴン評価',body=>{
   const list=el('div',undefined,'record-rating-list');
   ranks.forEach((rank,i)=>{
    const option=button('',()=>AppPanels.close(()=>{
     selected=i;rankLabel(picker,rank);update();
    }),'record-rating-choice');
    rankLabel(option,rank);
    option.setAttribute('aria-pressed',String(i===selected));list.append(option);
   });
   body.append(list);
  }),'record-rating-choice');
  picker.setAttribute('aria-haspopup','dialog');
  picker.disabled=!supported;
  rankLabel(picker,ranks[selected],supported?'評価を選択':'フィールドを選択');
  const add=button('⇧',async()=>{
   if(add.disabled)return;
   const current=recordDate();
   // A date change can invalidate a selection made before the clock crossed 04:00.
   if(C.gameDay(current)!==C.gameDay(date)||FieldHistoryUI.field(current)!==field){renderRecord();return;}
   const result=change(state.shardRecords,current,field,selected,uid());
   if(result.records===state.shardRecords)return;
   if(result.delta<0&&!confirm('この週の'+F.info(field).name+'のカビゴン評価報酬を'+(-result.delta).toLocaleString('ja-JP')+'個減らしますか？'))return;
   await commit({...state,shardRecords:result.records},'カビゴン評価を記録しました。');
  },'record-overview-circle');
  add.setAttribute('aria-label','カビゴン評価を記録');
  const update=()=>{add.disabled=!supported||selected===undefined;};update();
  row.append(picker,add);box.append(row);root.append(box);
 }
 return {cumulative,change,render};
})();
if(typeof module!=='undefined')module.exports=SnorlaxRating;
