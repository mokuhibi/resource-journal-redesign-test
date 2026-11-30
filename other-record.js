'use strict';
const OtherRecord=(()=>{
 const R=OtherRewards,W=WeeklyMissions;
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
 function icon(item,species,candyType=type(species)){
  if(['pokemon-candy','type-candy-s'].includes(item))return ItemIcons.typed(item,candyType);
  if(item==='pokemon-incense'){const node=el('span');TabIcons.add(node,'sparkles');return node;}
  return image(item);
 }
 function quantity(id,name){
  const input=el('input');Object.assign(input,{id,type:'number',inputMode:'numeric',min:'1',max:'1000000000',step:'1',required:true});
  input.setAttribute('aria-label',name+'の個数');return input;
 }
 function itemData(item,amount,source,date,extra){
  return {id:uid(),datetime:date.toISOString(),item,amount,source,...extra};
 }
 async function save(source,item,amount,extra={},date=recordDate(),patch={}){
  if(!R.amountValid(amount)||!Number.isFinite(date.getTime()))return false;
  if(item==='dream-shard')return ShardUI.saveRecord({method:'other',otherKind:source,amount,memo:'',...extra},date,patch);
  if(item==='pokemon-candy'){
   const r=NapIsland.build(extra.species,amount,date,uid());
   return commit({...state,records:[...state.records,r]},resourceNotice(r));
  }
  const r=itemData(item,amount,source,date,extra);
  return commit({...state,...patch,itemRewards:[...(state.itemRewards||[]),r]},'記録しました。');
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
 function rewardBadge(item,amount,species,candyType=type(species)){
  const b=el('span',undefined,'other-design-reward');b.append(icon(item,species,candyType));
  b.setAttribute('role','img');
  b.setAttribute('aria-label',title(item,species,candyType)+(amount===undefined?'':' ×'+amount));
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
    art.setAttribute('aria-label',label.textContent);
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
 const labeled=(text,input)=>{const label=el('label',text);label.append(input);return label;};
 function missionVisibilityDialog(){
  const date=recordDate();
  if(!Number.isFinite(date.getTime()))return;
  const week=R.weekFor(date,C);
  AppPanels.open('ウィークリーミッション',body=>{
   const list=el('div',undefined,'other-mission-visibility');
   const controls=W.random.map(id=>{
    const input=el('input');input.type='checkbox';input.value=id;
    list.append(labeled(W.labels[id],input));
    return input;
   });
   const sync=()=>{
    const visible=R.visibleRandom(state,week);
    for(const input of controls){input.checked=visible.includes(input.value);input.disabled=false;}
   };
   list.onchange=async()=>{
    const now=recordDate();
    if(!Number.isFinite(now.getTime())||R.weekFor(now,C)!==week){AppPanels.close();return;}
    const selected=controls.filter(input=>input.checked).map(input=>input.value);
    for(const input of controls)input.disabled=true;
    const patch=R.missionSnapshot(state,week,null,FieldHistoryUI.field(now));
    try{await commit({...state,...patch,weeklyMissionVisibility:{...state.weeklyMissionVisibility,[week]:selected}},null,true,true);}
    finally{sync();}
   };
   sync();body.append(list);
  });
 }
 function missionDialog(){
  const date=recordDate();
  if(!Number.isFinite(date.getTime()))return;
  const week=R.weekFor(date,C),saved=state.weeklyMissionSettings?.[week],rank=W.initialRank(state,week);
  const field=saved?.field??FieldHistoryUI.field(date);
  const typeNames=RegistrationDesign.typeNames,types=Object.entries(typeNames).map(([id,text])=>({id,text}));
  const draft={rank,field:FieldHistory.fields.includes(field)?field:'',types:[...(saved?.types||['','',''])]};
  const existing=R.weekEntries(state,week,rank);
  const picked=new Set([...W.fixed,...R.visibleRandom(state,week),...existing.map(m=>m.template).filter(Boolean)]);
  if(saved)W.expert.forEach((id,i)=>{if(saved.types[i]&&!picked.has(id))picked.add('skip:'+id);});
  const linked=new Map(existing.filter(m=>m.template).map(m=>[m.template,m]));
  const manual=existing.filter(m=>m.manual&&!m.template).map(m=>({...m}));
  const legacy=existing.filter(m=>!m.template&&!m.manual);
  const overrides=new Map();
  const defaults=W.candidates(rank,draft.types,typeNames);
  for(const [id,m] of linked){
   const base=defaults.find(candidate=>candidate.template===id);
   if(!base||R.claimed(state,week,m))continue;
   overrides.set(id,{...(m.name!==base.name?{name:m.name}:{}),...(m.amount!==base.amount?{amount:m.amount}:{})});
  }
  AppPanels.open('ウィークリーミッション',body=>{
   const form=el('form',undefined,'other-mission-form'),controls=el('div',undefined,'other-mission-controls');
   const rankInput=el('input'),fieldInput=el('select'),list=el('div'),review=el('div');
   const submit=el('button','週の設定を保存');submit.type='submit';
   Object.assign(rankInput,{type:'number',inputMode:'numeric',min:'1',max:'70',required:true,value:rank??''});
   optionList(fieldInput,FieldHistory.definitions.map(f=>({id:f.id,text:f.name})),draft.field,'フィールド未設定');
   controls.append(labeled('リサーチランク',rankInput),labeled('対象フィールド',fieldInput));
   const typeFields=el('div',undefined,'other-mission-types');
   const typeInputs=W.expert.map((id,i)=>{
    const input=el('select');
    optionList(input,types,draft.types[i],'未選択');
    input.onchange=()=>{draft.types[i]=input.value;draw();};
    typeFields.append(labeled(W.labels[id],input));return input;
   });
   const addManual=button('手入力を追加',()=>{
    manual.push({key:'manual:'+uid(),manual:true,name:'',item:'dream-shard',amount:'',rank:draft.rank});
    draw();list.querySelector('.other-mission-manual:last-child input')?.focus();
   });
   form.append(controls,typeFields,review,list,addManual,submit);
   body.append(el('p',C.displayDate(week)+'の週'),form);
   rankInput.oninput=()=>{draft.rank=Number(rankInput.value);draw();};
   fieldInput.onchange=()=>{
    draft.field=fieldInput.value;
    draft.types.fill('');
    for(const input of typeInputs)input.value='';
    for(const id of W.expert){picked.delete('skip:'+id);overrides.delete(id);}
    draw();
   };
   const decisions=new Map();
   function draw(){
    const isEx=FieldHistory.info(draft.field).ex;
    typeFields.hidden=!isEx;
    const candidates=W.candidates(draft.rank,isEx?draft.types:[],typeNames);
    review.replaceChildren();list.replaceChildren();
    for(const old of legacy){
     const available=candidates.filter(m=>m.item===old.item&&!linked.has(m.template)&&(m.item!=='type-candy-s'||m.type===old.type));
     const exact=available.find(m=>R.missionKey(m.name)===R.missionKey(old.name));
     if(decisions.get(old.key)!=='manual'&&!available.some(m=>m.template===decisions.get(old.key)))decisions.delete(old.key);
     if(!decisions.has(old.key)&&exact)decisions.set(old.key,exact.template);
     const choice=el('select');
     optionList(choice,[{id:'manual',text:'別の手入力として保持'},...available.map(m=>({id:m.template,text:W.labels[m.template]}))],decisions.get(old.key),'既存の記録との対応を選択');
     choice.required=true;choice.onchange=()=>{decisions.set(old.key,choice.value);draw();};
     review.append(labeled(old.name+(R.claimed(state,week,old)?'（受取済み）':''),choice));
    }
    const assigned=new Map(legacy.filter(m=>decisions.get(m.key)&&decisions.get(m.key)!=='manual').map(m=>[decisions.get(m.key),m]));
    const active=[];
    function group(heading,ids){
     const box=el('fieldset');box.append(el('legend',heading));list.append(box);
     for(const id of ids){
      const base=candidates.find(m=>m.template===id);
      const old=linked.get(id)||assigned.get(id),done=old&&R.claimed(state,week,old);
      if(!base&&!done)continue;
      const entry=done?{...old,template:id}:{...base,...old&&{key:old.key},...assigned.has(id)&&{name:old.name,amount:old.amount},...overrides.get(id)};
     const checked=done||assigned.has(id)||(W.expert.includes(id)?!picked.has('skip:'+id):picked.has(id));
      const row=el('div',undefined,'other-mission-choice');
      const label=W.labels[id]+(done?'（受取済み）':'');
      if(W.expert.includes(id)){
       const toggle=el('input');toggle.type='checkbox';toggle.checked=!!checked;toggle.disabled=!!done||assigned.has(id);
       toggle.onchange=()=>{if(toggle.checked)picked.delete('skip:'+id);else picked.add('skip:'+id);draw();};
       row.append(labeled(label,toggle));
      }else if(checked)row.append(el('strong',label));
      else continue;
      box.append(row);
      if(checked){
       editRow(row,entry,done,updates=>overrides.set(id,{...overrides.get(id),...updates}));
       active.push(entry);
      }
     }
    }
    group('カビゴン評価',W.fixed);
    if(W.random.some(id=>picked.has(id)||assigned.has(id)))group('ランダムミッションの詳細',W.random);
    if(isEx||W.expert.some(id=>linked.has(id)))group('EX追加ミッション',W.expert);
    for(const entry of manual){
     const row=el('fieldset',undefined,'other-mission-choice other-mission-manual'),done=R.claimed(state,week,entry);
     row.append(el('legend',done?'手入力（受取済み）':'手入力'));
     const reward=el('select'),candyType=el('select');
     optionList(reward,R.missionItems.map(id=>({id,text:R.items[id]})),entry.item);
     optionList(candyType,types,entry.type,'タイプを選択');
     reward.disabled=candyType.disabled=done;
     reward.onchange=()=>{entry.item=reward.value;if(entry.item!=='type-candy-s')delete entry.type;draw();};
     candyType.required=entry.item==='type-candy-s';candyType.onchange=()=>{entry.type=candyType.value;};
     row.append(labeled('報酬',reward));
     if(candyType.required)row.append(labeled('アメのタイプ',candyType));
     editRow(row,entry,done,updates=>Object.assign(entry,updates));
     if(!done)row.append(button('削除',()=>{manual.splice(manual.indexOf(entry),1);draw();}));
     list.append(row);
    }
    form.onsubmit=async e=>{
     e.preventDefault();
     if(!W.rankValid(draft.rank)||R.weekFor(recordDate(),C)!==week){notice('対象の週とリサーチランクを確認してください。',true);return;}
     const selected=draft.types.filter(Boolean);
     if(new Set(selected).size!==selected.length){notice('EXの好物タイプはそれぞれ異なるタイプを選択してください。',true);return;}
     if(legacy.some(m=>!decisions.get(m.key))||assigned.size!==legacy.filter(m=>decisions.get(m.key)!=='manual').length){
      notice('旧ミッションと自動候補の対応を1件ずつ指定してください。',true);return;
     }
     const rows=[
      ...active,
      ...manual.map(m=>({...m,rank:R.claimed(state,week,m)?m.rank:draft.rank})),
      ...legacy.filter(m=>decisions.get(m.key)==='manual').map(m=>({...m,manual:true,rank:W.rankValid(m.rank)?m.rank:draft.rank}))
     ].map(m=>({...m,name:m.name.trim(),rank:W.rankValid(m.rank)?m.rank:draft.rank}));
     const names=new Set(rows.map(m=>R.missionKey(m.name)));
     if(names.has('')||names.size!==rows.length||rows.some(m=>!R.amountValid(m.amount))){
      notice('達成条件の重複や報酬数量を確認してください。',true);return;
     }
     submit.disabled=true;
     const next={...state,weeklyMissionSettings:{...state.weeklyMissionSettings,[week]:{...draft,types:[...draft.types]}},weeklyMissions:{...state.weeklyMissions,[week]:rows}};
     if(await commit(next,null))AppPanels.close();
     else submit.disabled=false;
    };
   }
   draw();
  });
 }
 function editRow(row,entry,done,change){
  const controls=el('div',undefined,'other-mission-values'),name=el('input'),amount=quantity('','報酬');
  Object.assign(name,{type:'text',required:true,maxLength:120,value:entry.name,disabled:!!done});
  amount.value=entry.amount;amount.disabled=!!done;
  name.oninput=()=>{entry.name=name.value;change({name:entry.name});};
  amount.oninput=()=>{entry.amount=Number(amount.value);change({amount:entry.amount});};
  controls.append(labeled('達成条件',name),labeled('数量',amount));
  row.append(controls,el('small',title(entry.item,'',entry.type)));
 }
 function renderMissions(date){
  const m=ui.mission;
  m.weekly.classList.toggle('is-selected',missionMode==='weekly');
  m.events.setAttribute('aria-pressed',String(missionMode==='event'));m.events.disabled=!eventMissions.length;
  const week=R.weekFor(date,C),entries=missionMode==='weekly'?R.missionRows(state,week):eventMissions;
  m.body.replaceChildren();
  for(const entry of entries){
   const done=R.claimed(state,week,entry),row=el('div',undefined,'other-design-row');
   const check=button('✓',async()=>{
    const now=recordDate();
    if(check.disabled||!Number.isFinite(now.getTime())||R.weekFor(now,C)!==week||R.claimed(state,week,entry))return;
    const field=FieldHistoryUI.field(now);
    check.disabled=true;
    try{
     await save('mission',entry.item,entry.amount,{
      missionWeek:week,missionKey:entry.key,researchRank:entry.rank,
      ...(entry.type?{type:entry.type}:{}),
      ...(entry.item==='dream-shard'?{memo:entry.name}:{missionName:entry.name})
     },now,R.missionSnapshot(state,week,entry,field));
    }finally{check.disabled=R.claimed(state,week,entry);}
   },'other-design-action');
   check.disabled=done||entry.pending===true;check.setAttribute('aria-label',entry.name+(done?' 記録済み':'の報酬を記録'));
   if(entry.pending)check.title='ウィークリーの文字を押して対象週の設定を確認';
   const description=el('strong',entry.name);
   if(entry.template&&entry.name!==W.labels[entry.template])description.prepend(el('small',W.labels[entry.template],'other-mission-label'));
   row.classList.toggle('is-recorded',done);row.append(rewardBadge(entry.item,entry.amount,'',entry.type),description,check);m.body.append(row);
  }
 }
 async function buy(offer,mode,control){
  const date=recordDate();
  if(control.disabled||!R.amountValid(offer.cost)||!R.shopOffers(mode,date).includes(offer)||R.purchaseCount(state,offer)>=(offer.limit??Infinity))return;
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
   buyButton.append(image(currency));buyButton.disabled=!R.amountValid(offer.cost)||R.purchaseCount(state,offer)>=(offer.limit??Infinity);
   if(offer.cost===undefined){buyButton.classList.add('is-display-only');buyButton.title='価格未確認';}
   buyButton.setAttribute('aria-label',offer.cost===undefined?offer.title+'（価格未確認）':offer.title+' '+offer.cost+' '+(mode==='normal'?'ダイヤ':'スリープポイント')+'の取得を記録');
   row.append(icons,el('strong',offer.title),buyButton);shop.body.append(row);
  }
 }
 function mount(root){
  if(ui)return;
  root.classList.add('other-design');
  const mission=section('ミッション',false);
  mission.weekly=el('span',undefined,'other-design-mode other-mission-weekly');
  const memo=button('',()=>{missionMode='weekly';render();missionVisibilityDialog();});TabIcons.add(memo,'notebook-pen');
  memo.setAttribute('aria-label','表示するウィークリーミッションを選択');
  const settings=button('ウィークリー',()=>{missionMode='weekly';render();missionDialog();});settings.setAttribute('aria-label','ウィークリーミッションの週設定');
  mission.weekly.append(memo,settings);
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
