'use strict';
// Item acquisitions stay separate from spendable candy and dream shard totals.
const OtherRewards=(()=>{
 const W=typeof WeeklyMissions!=='undefined'?WeeklyMissions:require('./weekly-missions.js');
 const items=Object.freeze({
  'handy-candy-s':'ばんのうアメS','handy-candy-m':'ばんのうアメM','handy-candy-l':'ばんのうアメL',
  'dream-shard':'ゆめのかけら','dream-cluster-s':'ゆめのかたまりS','dream-cluster-m':'ゆめのかたまりM','dream-cluster-l':'ゆめのかたまりL',
  'pokemon-candy':'ポケモンのアメ','type-candy-s':'タイプのアメS','diamond':'ダイヤ','pokemon-incense':'ポケモンのおこう'
 });
 const sources=Object.freeze({mission:'ミッション',shop:'ショップ',nap_island:'おひるね島',achievement:'アチーブメント'});
 const amountValid=n=>Number.isSafeInteger(n)&&n>=1&&n<=1000000000;
 const missionKey=name=>name.normalize('NFKC').replace(/\s+/g,'');
 const missionItems=['dream-shard','dream-cluster-s','dream-cluster-m','dream-cluster-l','handy-candy-s','handy-candy-m','handy-candy-l','type-candy-s','diamond','pokemon-incense'];
 const weekFor=(date,core)=>core.range('week',core.gameDay(date))[0];
 function claimed(state,week,mission){
  return [state.shardRecords||[],state.itemRewards||[]].some(records=>records.some(r=>r.missionWeek===week&&r.missionKey===mission.key));
 }
 function weekEntries(state,week,rank){
  const rows=[...(state.weeklyMissions?.[week]||[])];
  for(const r of [...(state.shardRecords||[]),...(state.itemRewards||[])]){
   if(r.missionWeek!==week||rows.some(m=>m.key===r.missionKey))continue;
   rows.push({key:r.missionKey,name:r.missionName||r.memo||r.missionKey,item:r.item||'dream-shard',amount:r.amount,rank:W.rankValid(r.researchRank)?r.researchRank:rank,...(r.type?{type:r.type}:{})});
  }
  return rows;
 }
 function visibleRandom(state,week){
  return state.weeklyMissionVisibility?.[week]??(state.weeklyMissions?.[week]||[]).filter(m=>W.random.includes(m.template)).map(m=>m.template);
 }
 function missionRows(state,week){
  const rank=W.initialRank(state,week),stored=state.weeklyMissions?.[week]||[],visible=visibleRandom(state,week);
  const defaults=W.candidates(rank),unlinked=weekEntries(state,week,rank).filter(m=>!m.template&&!m.manual);
  const standard=[...W.fixed,...W.random.filter(id=>visible.includes(id))].map(id=>{
   const saved=stored.find(m=>m.template===id);
   if(saved)return saved;
   const base=defaults.find(m=>m.template===id);
   if(!base)return W.placeholder(id);
   return {...base,pending:unlinked.length>0};
  });
  return [...standard,...stored.filter(m=>!W.fixed.includes(m.template)&&!W.random.includes(m.template))];
 }
 function missionSnapshot(state,week,entry,field){
  const patch={},rows=state.weeklyMissions?.[week]||[];
  if(entry&&!rows.some(m=>m.key===entry.key)){
   const {pending,...row}=entry;
   patch.weeklyMissions={...state.weeklyMissions,[week]:[...rows,row]};
  }
  const rank=W.initialRank(state,week)??entry?.rank;
  if(!state.weeklyMissionSettings?.[week]&&W.rankValid(rank)){
   const F=typeof FieldHistory!=='undefined'?FieldHistory:require('./field-history.js');
   patch.weeklyMissionSettings={...state.weeklyMissionSettings,[week]:{rank,field:F.fields.includes(field)?field:'',types:['','','']}};
  }
  return patch;
 }
 // https://www.pokemonsleep.net/news/343537373233373831313231353732383730/
 // https://www.pokemonsleep.net/news/343537363134323332383531303534353935/
 // https://www.pokemonsleep.net/news/343537363931393638383335363832333035/
 // https://www.pokemonsleep.net/news/333038303535373839373332333634323839/
 // https://pokemon-sleep-lab.com/sleep-point/ — first-hand October 2026 exchange log.
 // Track only the resource items covered by this journal.
 const packOffers=(prefix,title,start,end,rewards)=>rewards.map(([size,cost,limit,items])=>({
  id:prefix+'-'+size,title:title.replace('{size}',size),start:Date.parse(start+'+09:00'),end:Date.parse(end+'+09:00'),cost,limit,items
 }));
 const shop={
  normal:[
   // The supplied screen specifies the tracked reward and quantities, with no price.
   {id:'standard-sleep-research',title:'睡眠リサーチパック',start:-Infinity,end:Infinity,items:[['dream-cluster-s',1]]},
   {id:'standard-snorlax-raising',title:'カビゴン育成パック',start:-Infinity,end:Infinity,items:[['dream-cluster-s',1]]},
   ...packOffers('shard-week-3','ゆめのかけらGETウィークパック{size} vol.3','2026-11-22T04:00','2026-12-01T04:00',[
    ['S',250,3,[['dream-cluster-s',4]]],['M',1200,1,[['dream-cluster-m',2],['dream-cluster-s',3]]],['L',3000,1,[['dream-cluster-l',1],['dream-cluster-m',2]]]
   ]),
   ...packOffers('meal-prep-1','したごしらえウィークパック{size} vol.1','2026-11-08T04:00','2026-11-17T04:00',[
    ['S',250,3,[['handy-candy-s',3]]],['M',1200,1,[['handy-candy-m',2]]],['L',3000,1,[['handy-candy-l',1]]]
   ]),
   ...packOffers('banquet-week-1','ごちそうウィークパック{size} vol.1','2026-11-16T06:00','2026-11-24T04:00',[
    ['S',250,3,[['handy-candy-s',4]]],['L',3000,1,[['handy-candy-m',2]]]
   ])
  ],
  premium:[
   {id:'premium-candy-m',title:items['handy-candy-m'],start:Date.parse('2026-10-22T00:00+09:00'),end:Infinity,cost:500,items:[['handy-candy-m',1]]},
   {id:'premium-cluster-m',title:items['dream-cluster-m'],start:Date.parse('2025-10-01T00:00+09:00'),end:Infinity,cost:600,items:[['dream-cluster-m',1]]}
  ]
 };
 const shopOffers=(mode,date)=>shop[mode].filter(offer=>date>=offer.start&&date<offer.end);
 const purchaseCount=(state,offer)=>new Set((state.itemRewards||[]).filter(r=>r.shopId===offer.id).map(r=>r.shopPurchase)).size;
 function validate(state,core,types,map){
  const validType=t=>Object.hasOwn(types.colors,t);
  const validWeek=week=>core.dateOnly(week)&&core.range('week',week)[0]===week;
  if(state.itemRewards!==undefined){
   const records=state.itemRewards,ids=new Set();
   if(!Array.isArray(records))throw Error('道具の履歴');
   for(const r of records){
    if(!r||typeof r.id!=='string'||!r.id||ids.has(r.id)||typeof r.datetime!=='string'||!Number.isFinite(Date.parse(r.datetime))||!Object.hasOwn(sources,r.source)||!Object.hasOwn(items,r.item)||['dream-shard','pokemon-candy'].includes(r.item)||!amountValid(r.amount))throw Error('道具の履歴');
    if(r.species!==undefined&&!Object.hasOwn(map,r.species))throw Error('道具の記録対象');
    if(r.item==='type-candy-s'&&(!validType(r.type)||r.source!=='mission'&&!r.species))throw Error('タイプのアメの履歴');
    if(r.source==='shop'&&(typeof r.shopId!=='string'||typeof r.shopPurchase!=='string'||!amountValid(r.shopCost)||!['diamond','sleep-point'].includes(r.shopCurrency)))throw Error('ショップの履歴');
    ids.add(r.id);
   }
  }
  if(state.weeklyMissionSettings!==undefined){
   const settings=state.weeklyMissionSettings,F=typeof FieldHistory!=='undefined'?FieldHistory:require('./field-history.js');
   if(!settings||typeof settings!=='object'||Array.isArray(settings))throw Error('週のミッション設定');
   for(const [week,s] of Object.entries(settings)){
    if(!validWeek(week)||!s||!W.rankValid(s.rank)||s.field!==''&&!F.fields.includes(s.field)||!Array.isArray(s.types)||s.types.length!==3||s.types.some(t=>t!==''&&!validType(t)))throw Error('週のミッション設定');
    const selected=s.types.filter(Boolean);
    if(new Set(selected).size!==selected.length||selected.length&&!F.info(s.field).ex)throw Error('週のミッション設定');
   }
  }
  if(state.weeklyMissionVisibility!==undefined){
   const weeks=state.weeklyMissionVisibility;
   if(!weeks||typeof weeks!=='object'||Array.isArray(weeks))throw Error('ウィークリーミッションの表示設定');
   for(const [week,ids] of Object.entries(weeks)){
    if(!validWeek(week)||!Array.isArray(ids)||ids.some(id=>!W.random.includes(id))||new Set(ids).size!==ids.length)throw Error('ウィークリーミッションの表示設定');
   }
  }
  if(state.weeklyMissions!==undefined){
   if(!state.weeklyMissions||Array.isArray(state.weeklyMissions)||typeof state.weeklyMissions!=='object')throw Error('ウィークリーミッション');
   for(const [week,rows] of Object.entries(state.weeklyMissions)){
    if(!validWeek(week)||!Array.isArray(rows))throw Error('ウィークリーミッションの週');
    const keys=new Set(),templates=new Set();
    for(const m of rows){
     if(!m||typeof m.name!=='string'||!missionKey(m.name)||m.name.length>120||typeof m.key!=='string'||!m.key||m.key.length>120||keys.has(m.key)||!missionItems.includes(m.item)||!amountValid(m.amount)||!W.rankValid(m.rank)||m.item==='type-candy-s'&&!validType(m.type))throw Error('ウィークリーミッション');
     if(m.template!==undefined){
      if(!Object.hasOwn(W.labels,m.template)||templates.has(m.template))throw Error('ウィークリーミッションの重複');
      templates.add(m.template);
     }else if(m.manual!==true&&m.key!==missionKey(m.name))throw Error('ウィークリーミッション');
     keys.add(m.key);
    }
   }
  }
  const claims=new Set();
  for(const r of [...(state.itemRewards||[]),...(state.shardRecords||[])]){
   if(r.missionKey===undefined&&r.missionWeek===undefined)continue;
   if((r.source||r.otherKind)!=='mission'||!validWeek(r.missionWeek)||typeof r.missionKey!=='string'||!r.missionKey||r.missionKey.length>120)throw Error('ミッション報酬の履歴');
   const key=JSON.stringify([r.missionWeek,r.missionKey]);
   if(claims.has(key))throw Error('ウィークリーミッション報酬の重複');
   claims.add(key);
  }
 }
 return {items,sources,amountValid,missionItems,missionKey,weekFor,claimed,weekEntries,visibleRandom,missionRows,missionSnapshot,shopOffers,purchaseCount,validate};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=OtherRewards;
