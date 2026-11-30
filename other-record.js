'use strict';
const OtherRecord=(()=>{
 const R=OtherRewards;
 let selected='',shopMode='normal',missionMode='weekly';
 let ui;
 const eventMissions=[];
 const image=name=>{const n=el('img');n.src='assets/items/'+name+'.svg';n.alt='';return n;};
 const type=species=>PokemonTypes.type(species);
 function title(item,species,candyType=type(species)){
  if(item==='pokemon-candy')return candyMap[species]||'ーーーのアメ';
  if(item==='type-candy-s'){
   const name=RegistrationDesign.typeNames[candyType];
   return name?name+'タイプのアメS':'ーーータイプのアメ';
  }
  return R.items[item];
 }
 const icon=(item,species)=>['pokemon-candy','type-candy-s'].includes(item)?ItemIcons.typed(item,type(species)):image(item);
 function quantity(id,name){
  const input=el('input');Object.assign(input,{id,type:'number',inputMode:'numeric',min:'1',max:'1000000000',step:'1',required:true});
  input.setAttribute('aria-label',name+'の個数');return input;
 }
 function itemData(item,amount,source,date,extra){
  return {id:uid(),datetime:date.toISOString(),item,amount,source,...extra};
 }
 async function save(source,item,amount,extra={},date=recordDate()){
  if(!R.amountValid(amount)||!Number.isFinite(date.getTime()))return false;
  if(item==='dream-shard')return ShardUI.saveRecord({method:'other',otherKind:source,amount,memo:'',...extra},date);
  if(item==='pokemon-candy'){
   const r=NapIsland.build(extra.species,amount,date,uid());
   return commit({...state,records:[...state.records,r]},resourceNotice(r));
  }
  const r=itemData(item,amount,source,date,extra);
  return commit({...state,itemRewards:[...(state.itemRewards||[]),r]},'記録しました。');
 }
 function section(heading,fold=true){
  const host=el('section',undefined,'other-design-section'),head=el('div',undefined,'other-design-heading'),body=el('div',undefined,'other-design-body');
  head.append(el('h3',heading));host.append(head,body);
  if(fold){
   const toggle=button('▴',()=>{body.hidden=!body.hidden;toggle.textContent=body.hidden?'▾':'▴';toggle.setAttribute('aria-expanded',String(!body.hidden));},'other-design-fold');
   toggle.setAttribute('aria-label',heading+'の表示');toggle.setAttribute('aria-expanded','true');head.append(toggle);
  }
  return {host,head,body};
 }
 function modeButton(text,action){
  const b=button(text,action,'other-design-mode');b.setAttribute('aria-pressed','false');return b;
 }
 function rewardBadge(item,amount,species){
  const b=el('span',undefined,'other-design-reward');b.append(icon(item,species));
  if(amount!==undefined)b.append(el('span','×'+amount.toLocaleString('ja-JP')));
  return b;
 }
 function countRow(source,item){
  const form=el('form',undefined,'other-design-row other-design-quantity');
  form.dataset.saveFeedback='off';
  const label=el('strong',title(item,'')),art=rewardBadge(item),input=quantity(source+'-'+item,title(item,'')),ok=el('button','OK','other-design-action');
  ok.type='submit';ok.setAttribute('aria-label',title(item,'')+'を記録');
  form.append(art,label,input,ok);
  const speciesRequired=source==='nap_island';let busy=false;
  function update(){
   if(!speciesRequired)return;
   if(['pokemon-candy','type-candy-s'].includes(item)){
    art.replaceChildren(icon(item,selected));label.textContent=title(item,selected);
    input.setAttribute('aria-label',label.textContent+'の個数');
    ok.setAttribute('aria-label',label.textContent+'を記録');
   }
   ok.disabled=busy||!selected||item==='type-candy-s'&&!type(selected);
  }
  form.onsubmit=async e=>{
   e.preventDefault();
   const n=Number(input.value);
   if(ok.disabled||!R.amountValid(n)||speciesRequired&&!selected)return;
   const extra=speciesRequired?{species:selected,...(item==='type-candy-s'?{type:type(selected)}:{})}:{};
   busy=true;ok.disabled=true;
   try{if(await save(source,item,n,extra)&&(!speciesRequired||selected===extra.species))input.value='';}
   catch(err){notice(err.message,true);}
   finally{busy=false;ok.disabled=false;update();}
  };
  update();
  return {form,update};
 }
 function nap(){
  const part=section('おひるね島'),search=el('input'),results=el('div',undefined,'other-design-results');
  Object.assign(search,{type:'search',autocomplete:'off',id:'nap-island-search'});search.setAttribute('aria-label','おひるね島のポケモン名');
  part.host.id='nap-island-section';const searchBox=el('label',undefined,'other-design-search');
  TabIcons.add(searchBox,'search');searchBox.append(search);part.head.insertBefore(searchBox,part.head.lastChild);
  const rows=['handy-candy-s','pokemon-candy','dream-shard','type-candy-s'].map(item=>countRow('nap_island',item));
  results.hidden=true;part.body.append(results,...rows.map(row=>row.form));
  search.oninput=()=>{
   if(selected){for(const row of rows)row.form.reset();}
   selected='';rows.forEach(row=>row.update());results.replaceChildren();
   const query=normalize(search.value);results.hidden=!query;if(!query)return;
   for(const species of names.filter(name=>normalize(C.speciesName(name)).includes(query))){
    results.append(button(C.speciesName(species),()=>{selected=species;search.value=C.speciesName(species);results.hidden=true;rows.forEach(row=>row.update());}));
   }
   if(!results.children.length)results.append(el('p','該当するポケモンがありません。'));
  };
  return part;
 }
 function missionDialog(){
  const date=recordDate(),rank=state.settings.researchRank;
  if(!Number.isFinite(date.getTime()))return;
  if(!DreamClusters.validRank(rank)){notice('設定でリサーチランクを設定してください。',true);return;}
  const week=R.weekFor(date,C);
  AppPanels.open('ウィークリーミッション',body=>{
   const draw=()=>{
    const current=state.weeklyMissions?.[week]||[];
    body.replaceChildren(el('p',C.displayDate(week)+' · リサーチランク '+rank));
    for(const entry of current){
     const row=el('div',undefined,'other-mission-choice');
     const remove=button('削除',async()=>{
      const next=(state.weeklyMissions?.[week]||[]).filter(m=>m.key!==entry.key);
      if(!R.claimed(state,week,entry)&&await commit({...state,weeklyMissions:{...state.weeklyMissions,[week]:next}},null))draw();
     });
     remove.disabled=R.claimed(state,week,entry);
     row.append(el('span',entry.name),remove);body.append(row);
    }
    const form=el('form'),name=el('input'),item=el('select'),amount=quantity('weekly-mission-amount','報酬'),submit=el('button','追加');
    Object.assign(name,{type:'text',required:true,maxLength:120});submit.type='submit';
    for(const key of R.missionItems)item.add(new Option(R.items[key],key));
    for(const [text,control] of [['ゲーム内の達成条件',name],['報酬',item],['個数',amount]]){
     const label=el('label',text);label.append(control);form.append(label);
    }
    form.append(submit);body.append(form);
    form.onsubmit=async e=>{
     e.preventDefault();
     const value=name.value.trim(),key=R.missionKey(value),n=Number(amount.value);
     if(!key||key.length>120||!R.amountValid(n)||!R.missionItems.includes(item.value)){notice('達成条件と報酬の個数を確認してください。',true);return;}
     const rows=state.weeklyMissions?.[week]||[];
     if(rows.some(m=>m.key===key)||R.claimed(state,week,{key})){notice('同じミッションが登録されています。',true);return;}
     submit.disabled=true;
     if(await commit({...state,weeklyMissions:{...state.weeklyMissions,[week]:[...rows,{key,name:value,item:item.value,amount:n,rank}]}},null))draw();
     else submit.disabled=false;
    };
   };
   draw();
  });
 }
 function renderMissions(date){
  const m=ui.mission;
  m.weekly.setAttribute('aria-pressed',String(missionMode==='weekly'));
  m.events.setAttribute('aria-pressed',String(missionMode==='event'));m.events.disabled=!eventMissions.length;
  const week=R.weekFor(date,C),entries=missionMode==='weekly'?state.weeklyMissions?.[week]||[]:eventMissions;
  m.body.replaceChildren();
  for(const entry of entries){
   const done=R.claimed(state,week,entry),row=el('div',undefined,'other-design-row');
   const check=button('✓',async()=>{
    const now=recordDate();
    if(check.disabled||!Number.isFinite(now.getTime())||R.weekFor(now,C)!==week||R.claimed(state,week,entry))return;
    check.disabled=true;
    try{
     await save('mission',entry.item,entry.amount,{
      missionWeek:week,missionKey:entry.key,researchRank:entry.rank,
      ...(entry.item==='dream-shard'?{memo:entry.name}:{missionName:entry.name})
     },now);
    }finally{check.disabled=R.claimed(state,week,entry);}
   },'other-design-action');
   check.disabled=done;check.setAttribute('aria-label',entry.name+(done?' 記録済み':'の報酬を記録'));
   row.classList.toggle('is-recorded',done);row.append(rewardBadge(entry.item,entry.amount),el('strong',entry.name),check);m.body.append(row);
  }
 }
 async function buy(offer,mode,control){
  const date=recordDate();
  if(control.disabled||!R.shopOffers(mode,date).includes(offer)||R.purchaseCount(state,offer)>=(offer.limit??Infinity))return;
  if(!confirm(offer.title+'の取得を記録しますか？'))return;
  control.disabled=true;
  const shopPurchase=uid(),items=offer.items.map(([item,amount])=>itemData(item,amount,'shop',date,{
   shopId:offer.id,shopPurchase,shopTitle:offer.title,shopCost:offer.cost,shopCurrency:mode==='normal'?'diamond':'sleep-point'
  }));
  if(!await commit({...state,itemRewards:[...(state.itemRewards||[]),...items]},'記録しました。'))control.disabled=false;
 }
 function renderShop(date){
  const shop=ui.shop,mode=shopMode,currency=mode==='normal'?'diamond':'sleep-point';
  for(const [key,b] of Object.entries(shop.buttons))b.setAttribute('aria-pressed',String(key===mode));
  shop.body.replaceChildren();
  for(const offer of R.shopOffers(mode,date)){
   const row=el('div',undefined,'other-design-row'),icons=el('span',undefined,'other-design-shop-rewards');
   for(const [item,amount] of offer.items)icons.append(rewardBadge(item,amount));
   const buyButton=button('',()=>buy(offer,mode,buyButton),'other-design-action other-design-currency');
   buyButton.append(image(currency));buyButton.disabled=R.purchaseCount(state,offer)>=(offer.limit??Infinity);
   buyButton.setAttribute('aria-label',offer.title+' '+offer.cost+' '+(mode==='normal'?'ダイヤ':'スリープポイント')+'の取得を記録');
   row.append(icons,el('strong',offer.title),buyButton);shop.body.append(row);
  }
 }
 function mount(root){
  if(ui)return;
  root.classList.add('other-design');
  const mission=section('ミッション',false);
  mission.weekly=modeButton('',()=>{missionMode='weekly';render();missionDialog();});
  const memo=el('span');TabIcons.add(memo,'notebook-pen');memo.querySelector('.tab-label').textContent='ウィークリー';mission.weekly.append(memo);
  mission.weekly.setAttribute('aria-label','ウィークリーミッションを選択');
  mission.events=modeButton('イベント',()=>{missionMode='event';render();});mission.head.append(mission.weekly,mission.events);
  const shop=section('ショップ');shop.host.classList.add('other-design-shop');shop.buttons={};
  for(const [key,text] of [['normal','通常'],['premium','プレミアム']]){
   const b=modeButton(text,()=>{shopMode=key;renderShop(recordDate());});shop.buttons[key]=b;shop.head.insertBefore(b,shop.head.lastChild);
  }
  const island=nap(),achievement=section('アチーブメント');
  for(const item of ['handy-candy-s','handy-candy-m','dream-shard','dream-cluster-s','dream-cluster-m'])achievement.body.append(countRow('achievement',item).form);
  root.append(mission.host,shop.host,island.host,achievement.host);
  ui={mission,shop,island,achievement};
 }
 function render(){
  if(!ui)return;
  ui.mission.host.hidden=!SummaryExtras.otherVisible('mission');
  ui.achievement.host.hidden=!SummaryExtras.otherVisible('achievement');
  ui.island.host.hidden=state.settings.showNapIsland===false;
  const date=recordDate();if(!Number.isFinite(date.getTime()))return;
  renderMissions(date);renderShop(date);
 }
 function appendHistory(root,period){
  for(const r of (state.itemRewards||[]).filter(r=>C.inRange(r,period))){
   const card=el('div',undefined,'card other-item-history');card.dataset.datetime=r.datetime;card.dataset.historySource='other';
   const head=el('div',undefined,'history-topline');head.append(el('strong',title(r.item,r.species,r.type),'history-category'),el('time',historyTime(r.datetime),'history-time'));
   const row=el('div',undefined,'history-meta');row.append(el('strong',R.sources[r.source],'history-method'),qel('strong',r.amount+'個','history-amount'));
   card.append(head,row);
   const detail=r.missionName||r.shopTitle||(r.species&&C.speciesName(r.species));if(detail)card.append(el('p',detail,'history-target'));
   const actions=el('div',undefined,'history-actions');actions.append(button('削除',()=>{
    if(confirm('この道具の記録を削除しますか？'))commit({...state,itemRewards:state.itemRewards.filter(item=>item.id!==r.id)},'記録を削除しました。');
   },'danger'));card.append(actions);root.append(card);
  }
 }
 return {mount,render,appendHistory};
})();
