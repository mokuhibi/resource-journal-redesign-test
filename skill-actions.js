'use strict';
// 入力の再配置だけを担当。睡眠・かたまり・その他の既存フォームは移動して再利用します。
const SkillActions=(()=>{
 const drafts=new Map();
 const visible=p=>{const settings=typeof state==='undefined'?{}:state.settings,key=p.species==='ミュウ'?'mew':p.species==='デリバード'?'delibird':copies(p)?'copy':metronome(p)?'metronome':'shards';return C.actionAllowed(settings,key,'displayActions')&&(!['copy','metronome'].includes(key)||settings.displayActions?.[key]!==undefined||settings.showOtherCandy!==false||settings.showShardSkill!==false);};
 const ownManual=p=>copies(p)||typeof state!=='undefined'&&state.settings.displayActions?.metronome===true;

 const copies=p=>['メタモン','バリヤード','マネネ'].includes(p.species);
 const metronome=p=>p.species!=='ミュウ'&&SK.id(SK.forPokemon(p))==='metronome';
 function copySources(p,team=currentTeam()){
  return team.filter(q=>q&&q.id!==p.id&&!copies(q)&&(q.species==='ミュウ'||q.species==='デリバード'||SK.find(SK.forPokemon(q))));
 }
 function capabilities(p,team=currentTeam()){
  if(metronome(p))return {candy:true,shards:true};
  const sources=copySources(p,team),keys=sources.map(q=>SK.id(SK.forPokemon(q)));
  // ミュウの追加アメは通常発動と同じ個数データを使用する。
  return {candy:sources.some(q=>['ミュウ','デリバード'].includes(q.species))||keys.includes('metronome'),shards:keys.some(k=>['dream_shard_s','aura_sphere','super_luck','metronome'].includes(k))};
 }
 const eventSkill=(actor,source=null,date=recordDate())=>typeof EventEffects==='undefined'?{effectiveLevel:Math.min(C.recordProfile(actor).skillLevel,SK.copyCap(source||actor)||C.skillCap(actor.species)),boost:0,bonuses:[]}:EventEffects.skill(actor,EventEffects.recordDay(date),source,undefined,EventEffects.recordField(EventEffects.recordDay(date),date));
 const shardAmounts=(kind,actor,source,date=recordDate())=>C.shardAmounts(kind,eventSkill(actor,source,date).effectiveLevel).map(n=>typeof EventEffects==='undefined'?n:EventEffects.shards(n,actor,C.gameDay(date)).amount);
 const copiedMewAmounts=(actor,source,date=recordDate())=>{const level=eventSkill(actor,source,date).effectiveLevel;if(!Number.isInteger(level)||level<1||level>C.skillCap('ミュウ'))return null;const amounts=C.mewAmounts(level);return Array.isArray(amounts)&&amounts.length&&amounts.every(n=>Number.isSafeInteger(n)&&n>0)?amounts:null;};
 function effect(source){
  const key=SK.id(SK.forPokemon(source));
  return source.species==='ミュウ'?'mew-copy':source.species==='デリバード'?'candy':key==='metronome'?'metronome':key==='super_luck'?'lucky':SK.shardMode(source);
 }
 const numeric=(value,name)=>{const raw=String(value??'').trim().replaceAll(',',''),n=raw===''?0:Number(raw);if(!Number.isSafeInteger(n)||n<0||n>1000000000)throw Error(name+'は0以上の整数で入力してください。');return n;};
 function build(p,data,options={}){
  const team=options.team||currentTeam(),slot=team.findIndex(q=>q?.id===p.id)+1,date=options.date||recordDate(),id=options.id||uid(),actor={...clone(p),profile:clone(C.recordProfile(p))};
  if(!slot||!Number.isFinite(date.getTime()))throw Error('編成と記録日時を確認してください。');
  const baseCandy=numeric(data.candy,'アメ'),bonusCandy=numeric(data.mewPresentCandy,'追加アメ'),candy=baseCandy+bonusCandy,shards=numeric(data.shards,'ゆめのかけら'),mew=p.species==='ミュウ',only=data.only===true;
  if(bonusCandy&&(!mew||SK.id(SK.forPokemon(p))!=='metronome'||data.outcome!=='skill_20'||bonusCandy!==4))throw Error('追加アメの記録内容を確認してください。');
  const source=copies(p)?copySources(p,team).find(q=>q.id===data.sourceId):null,kind=source?effect(source):null;
  if(copies(p)&&!source)throw Error('コピー先を選んでください。');
  const cap=mew?{candy:recordVisible('mew'),shards:SummaryExtras.shardVisible('skill')&&['metronome','dream_shard_s'].includes(SK.id(SK.forPokemon(p)))}:capabilities(p,team);
  if(source){cap.candy=['candy','metronome','mew-copy'].includes(kind);cap.shards=kind==='mew-copy'?['metronome','dream_shard_s'].includes(SK.id(SK.forPokemon(source))):['fixed','random','lucky','metronome'].includes(kind);}
  if(!mew&&!source&&!ownManual(p)){cap.candy=cap.candy&&recordVisible('skill');cap.shards=cap.shards&&SummaryExtras.shardVisible('skill');}
  if(candy&&!cap.candy||shards&&!cap.shards)throw Error('現在の表示設定・編成では記録できない獲得物です。');
  if(only&&(!(metronome(p)||source&&['candy','lucky','metronome'].includes(kind))||candy||shards)||!only&&!candy&&!shards)throw Error('獲得数を入力してください。');
  const legacy=mew&&typeof state!=='undefined'?C.eventFor(state.events,C.gameDay(date),'mew'):{name:'通常',multiplier:1,boost:0},skillEffect=eventSkill(actor,source,date),event={...legacy,boost:Math.max(legacy.boost,skillEffect.boost),...(skillEffect.bonuses.length?{name:[...new Set(skillEffect.bonuses.map(b=>b.name))].join('・')}:{}),...(skillEffect.bonuses.length?{bonuses:skillEffect.bonuses,date:skillEffect.date,field:skillEffect.field}:{})};
  if(kind==='mew-copy'&&copiedMewAmounts(actor,source,date)&&!copiedMewAmounts(actor,source,date).includes(candy))throw Error('適用Lvに対応するアメ個数を選んでください。');
  if(kind==='mew-copy'&&!candy)throw Error('ミュウをコピーした時の実際のアメ個数と獲得先を入力してください。');
  if(mew&&!C.mewAmounts(Math.min(C.skillCap(p.species),actor.profile.skillLevel+event.boost)).includes(baseCandy))throw Error('ミュウのスキルLvに対応するアメ個数を選んでください。');
  if(source&&kind==='candy'&&(candy&&candy!==4||shards))throw Error('プレゼントの獲得数を確認してください。');
  if(source&&['fixed','lucky'].includes(kind)&&!shardAmounts(kind,actor,source,date).includes(shards))throw Error('発動個体のスキルLvに対応する獲得数を選んでください。');
  const target=candy?team[Number(data.target)-1]:null;if(candy&&!target)throw Error('アメの獲得先を選んでください。');
  const outcome=source&&SK.find(SK.forPokemon(source))&&SK.id(SK.forPokemon(source))!=='metronome'?SK.id(SK.forPokemon(source)):String(data.outcome||'');if(outcome&&!SK.find(outcome))throw Error('発動結果を確認してください。');
  const r={id,activationId:id,activationVersion:1,datetime:date.toISOString(),method:mew?'mew':'skill',amount:candy,shardAmount:shards,resourceFlags:{candy:Boolean(candy||only&&cap.candy),shards:Boolean(shards||only&&cap.shards)},outcomeSkillId:outcome,registeredMainSkill:SK.value(SK.forPokemon(p)),mainSkillId:SK.id(SK.forPokemon(p)),recordedSkillLevel:actor.profile.skillLevel,slot:target?Number(data.target):null,pokemonId:target?.id||null,pokemon:target?storedLabel(target):'スキルのみ',species:target?.species||null,nickname:target?.nickname||'',candy:target?candyMap[target.species]:null,context:{rulesVersion:3,team:clone(team),actor,actorId:p.id,actorSlot:slot,event,...(typeof FieldHistoryUI!=='undefined'?{fieldContext:FieldHistoryUI.context(date)}:{}),effectiveLevel:source?skillEffect.effectiveLevel:Math.min(SK.copyCap(actor)||C.skillCap(p.species),actor.profile.skillLevel+event.boost)}};
  if(bonusCandy)Object.assign(r,{mewBaseCandy:baseCandy,mewPresentCandy:bonusCandy});
  if(source&&['fixed','lucky'].includes(kind)&&typeof EventEffects!=='undefined'){const base=C.shardAmounts(kind,skillEffect.effectiveLevel).find(n=>EventEffects.shards(n,actor,C.gameDay(date)).amount===shards);r.context.shardBonus=EventEffects.shards(base,actor,C.gameDay(date));}
  if(source){r.sourcePokemonId=source.id;r.sourcePokemon=clone(source);r.sourceSkillId=SK.id(SK.forPokemon(source));}
  if(mew&&shards&&SK.id(SK.forPokemon(p))==='dream_shard_s'){r.firedSkill=SK.value('dream_shard_s');r.outcomeSkillId='dream_shard_s';}
  return r;
 }
 async function save(p,data){try{const r=build(p,data);if($('auto-now').checked)$('datetime').value=C.localInput(r.datetime);if(await commit({...state,records:[...state.records,r]},resourceNotice(r))){drafts.delete(p.id);renderRecord();return true;}}catch(e){notice(e.message,true);}return false;}
 function saveActivation(p,source=null){
  const date=recordDate(),context=skillContext('skill',p.id,date),mainSkillId=SK.id(SK.forPokemon(p));
  if(!context||!Number.isFinite(date.getTime())||!SK.find(mainSkillId)||source&&!copySources(p).some(q=>q.id===source.id)){notice('メインスキルと記録日時を確認してください。',true);return false;}
  const r={id:uid(),datetime:date.toISOString(),method:'skill',skillOnlyActivation:true,amount:0,slot:null,pokemonId:null,pokemon:'スキルのみ',species:null,nickname:'',candy:null,mainSkillId,registeredMainSkill:SK.value(mainSkillId),recordedSkillLevel:context.actor.profile.skillLevel,context,...(source?{sourcePokemonId:source.id,sourcePokemon:clone(source),sourceSkillId:SK.id(SK.forPokemon(source))}:{})};
  return commit({...state,records:[...state.records,r]},'メインスキルを記録しました。');
 }
 function field(placeholder,value,oninput){const i=el('input');Object.assign(i,{type:'number',inputMode:'numeric',min:'0',max:'1000000000',step:'1',value:value||'',placeholder});i.setAttribute('aria-label',placeholder);i.oninput=()=>oninput(i.value);return i;}
 function title(card,p,slot){card.append(skillRecordHeading(p),skillRecordDetail(p));}
 function mewMetronome(card,p,draft){
  const row=card.closest('.pokemon-figma-row'),expanded=draft.metronomeView===2,team=currentTeam();row.classList.add('figma-mew-metronome');
  if(expanded){row.classList.add('figma-mew-metronome-expanded');const controls=row.querySelector('.pokemon-figma-controls'),target=team[(draft.metronomeTarget||1)-1];controls.append(el('span',target?candyMap[target.species]:'','figma-metronome-target'));const back=button('',()=>{draft.metronomeView=1;render();},'pokemon-figma-action');back.dataset.icon='back';back.setAttribute('aria-label','画面1に戻る');back.append(el('span',undefined,'pokemon-figma-icon'));controls.append(back);}
  const values=[...C.mewAmounts(eventSkill(p).effectiveLevel)].reverse(),grid=targets(card,p,(target,base)=>{const shardAmount=Number(draft.shards||0),present=expanded&&shardAmount===0;return save(p,{target,candy:base,shards:shardAmount||'',...(present?{mewPresentCandy:4,outcome:'skill_20'}:shardAmount?{outcome:'dream_shard_s'}:{})});},false,values);
  for(const [i,box] of [...grid.children].entries()){
   const actions=box.querySelector('.mew-actions');if(!actions)continue;
   if(expanded){const mark=el('span','4','figma-metronome-bonus');mark.hidden=Number(draft.shards||0)>0;box.insertBefore(mark,actions);}
   else{const next=button('↓',()=>{draft.metronomeView=2;draft.metronomeTarget=i+1;render();},'figma-metronome-switch');next.setAttribute('aria-label',(i+1)+'番目の獲得先で追加報酬を記録');box.querySelector('.record-row-content').append(next);}
  }
  if(expanded)grid.append(field('ゆめのかけら',draft.shards,v=>{draft.shards=v;for(const mark of grid.querySelectorAll('.figma-metronome-bonus'))mark.hidden=Number(v)>0;}));
 }
 function rewards(card,p,slot){
  const draft=drafts.get(p.id)||{candy:'',shards:'',target:'',outcome:''};drafts.set(p.id,draft);
  if(p.species==='ミュウ'){
   if(!card.closest('.pokemon-figma-row'))title(card,p,slot);
   const skillId=SK.id(SK.forPokemon(p)),canShard=SummaryExtras.shardVisible('skill')&&['metronome','dream_shard_s'].includes(skillId),random=skillId==='dream_shard_s'&&!!card.closest('.pokemon-figma-row');
   if(skillId==='metronome'&&card.closest('.pokemon-figma-row')){mewMetronome(card,p,draft);return;}
   if(random){card.closest('.pokemon-figma-row').classList.add('figma-mew-random');draft.shardsByTarget??={};}
   const grid=targets(card,p,(target,amount)=>save(p,{candy:amount,shards:random?draft.shardsByTarget[target]||'':canShard?draft.shards:'',target}),false,null,random?target=>field('ゆめのかけら',draft.shardsByTarget[target]||'',value=>draft.shardsByTarget[target]=value):null);
   if(canShard&&!random)grid.append(field('ゆめのかけら',draft.shards,v=>draft.shards=v));return;
  }
  if(!card.closest('.pokemon-figma-row'))title(card,p,slot);
  if(copies(p)){
   const sources=el('div',undefined,'skill-choice-grid copy-targets');sources.setAttribute('aria-label','コピー先');
   for(const q of copySources(p)){const name=(q.nickname||C.speciesName(q.species))+(draft.sourceId===q.id?' · '+mainSkillText(q):''),b=button(name,()=>{draft.sourceId=draft.sourceId===q.id?'':q.id;draft.target='';draft.candy=draft.shards='';if(card.closest('.pokemon-figma-row'))render();else{card.replaceChildren();rewards(card,p,slot);}});b.setAttribute('aria-pressed',String(draft.sourceId===q.id));b.dataset.sourceId=q.id;if(card.closest('.pokemon-figma-row')){const option=el('div',undefined,'figma-copy-option');b.textContent='';b.classList.add('pokemon-figma-action');b.dataset.icon='copy';b.setAttribute('aria-label',name+'をコピー先に選択');b.append(el('span',undefined,'pokemon-figma-icon'));option.append(el('span',name,'figma-copy-name'),b);sources.append(option);}else sources.append(b);}card.append(sources);
   const source=copySources(p).find(q=>q.id===draft.sourceId);if(!source)return;
   const kind=effect(source),data={sourceId:source.id};card.classList.toggle('copied-mew',kind==='mew-copy');
   if(!kind){if(!card.closest('.pokemon-figma-row'))card.append(button('記録',()=>saveActivation(p,source)));return;}
   if(kind==='mew-copy'){
    const amounts=copiedMewAmounts(p,source),canShard=['metronome','dream_shard_s'].includes(SK.id(SK.forPokemon(source)));
    if(!amounts){manual(card,p,draft,{candy:true,shards:canShard},true);return;}
    const grid=targets(card,p,(target,candy)=>save(p,{...data,target,candy,shards:canShard?draft.shards:''}),false,amounts);
    if(canShard)grid.append(field('ゆめのかけら',draft.shards,v=>draft.shards=v));return;
   }
   if(kind==='candy'){targets(card,p,(target,amount)=>save(p,{...data,target,candy:amount,only:amount===0}),true);return;}
   if(kind!=='metronome'){
    if(!visible(p))return;
    const form=el('form',undefined,'shard-skill-form copied-shard-form');
    if(kind==='random'){form.append(field('ゆめのかけら',draft.shards,v=>draft.shards=v));const submit=el('button','記録');submit.type='submit';form.append(submit);form.onsubmit=e=>{e.preventDefault();save(p,{...data,shards:draft.shards});};}
    else {form.classList.add('shard-lucky-actions');for(const amount of shardAmounts(kind,p,source)){
     if(kind==='lucky'&&card.closest('.pokemon-figma-row')){const choice=el('div',undefined,'figma-lucky-choice'),b=button('',()=>save(p,{...data,shards:amount,only:amount===0}),'pokemon-figma-action');if(amount)b.dataset.icon='stone';else setSkillIcon(b,source);b.setAttribute('aria-label',amount?amount.toLocaleString('ja-JP')+'個を記録':'スキルのみを記録');b.append(el('span',undefined,'pokemon-figma-icon'));if(amount)choice.append(el('strong',amount.toLocaleString('ja-JP')));choice.append(b);form.append(choice);}
     else form.append(button(amount?amount.toLocaleString()+'個':'スキルのみ',()=>save(p,{...data,shards:amount,only:amount===0})));
    }if(kind==='lucky'&&card.closest('.pokemon-figma-row')){card.closest('.pokemon-figma-row').classList.add('figma-copy-lucky');sources.hidden=true;}}
    card.append(form);return;
   }
  }
  manual(card,p,draft);
 }
 function manual(card,p,draft,selectedCap=null,requireCandy=false){
  const cap=selectedCap||capabilities(p);if(!selectedCap&&!ownManual(p)){cap.candy=cap.candy&&recordVisible('skill');cap.shards=cap.shards&&SummaryExtras.shardVisible('skill');}
  const form=el('form',undefined,'activation-form metronome-form'),submit=el('button','記録');submit.type='submit';
  const valid=()=>{const raw=String(draft.candy||'').replaceAll(',','').trim(),n=Number(raw);submit.disabled=!!((requireCandy&&!draft.target)||cap.candy&&draft.target&&(!raw||!Number.isSafeInteger(n)||n<=0||n>1000000000));};
  if(cap.candy){
   const choices=el('div',undefined,'skill-choice-grid candy-choices');choices.setAttribute('aria-label','アメの獲得先');
   const input=field('アメの個数',draft.candy,v=>{draft.candy=v;valid();});input.disabled=!draft.target;
   currentTeam().forEach((q,i)=>{const b=button(q?candyMap[q.species]:'未設定',()=>{draft.target=draft.target===String(i+1)?'':String(i+1);input.disabled=!draft.target;for(const x of choices.children)x.setAttribute('aria-pressed',String(x===b&&!!draft.target));valid();});b.disabled=!q;b.setAttribute('aria-pressed',String(draft.target===String(i+1)));choices.append(b);});form.append(choices,input);
  }
  if(cap.shards)form.append(field('ゆめのかけら',draft.shards,v=>{draft.shards=v;valid();}));
  form.append(submit);valid();form.onsubmit=e=>{e.preventDefault();if(submit.disabled)return;const candy=cap.candy&&draft.target?draft.candy:'',shards=cap.shards?draft.shards:'';try{save(p,{sourceId:draft.sourceId,target:draft.target,candy,shards,only:!numeric(candy,'アメ')&&!numeric(shards,'ゆめのかけら')});}catch(error){notice(error.message,true);}};card.append(form);
 }
 function targets(card,p,recordTarget,zero,amounts=null,shardField=null){
  const grid=el('div',undefined,'record-slots activation-targets'),defaults=zero?[4]:C.mewAmounts(eventSkill(p).effectiveLevel),values=amounts||(p.species==='ミュウ'&&card.closest('.pokemon-figma-row')?[...defaults].reverse():defaults);grid.dataset.optionCount=String(values.length);
  currentTeam().forEach((q,i)=>{const box=el('div',undefined,'help-card candy-target-row'),content=el('span',undefined,'record-row-content'),name=q?candyMap[q.species]:'未設定',label=el('strong');
   if(q&&name.endsWith('のアメ')){const base=name.slice(0,-3);label.append(el('span',base),el('span','のアメ'));label.classList.add('split-candy-name');}else label.textContent=name;
   content.append(label);box.append(el('small',i===0?'1R':String(i+1)),content);if(shardField){const input=shardField(i+1);input.disabled=!q;box.append(input);}const actions=el('div',undefined,'mew-actions');for(const amount of values){const b=button('',()=>recordTarget(i+1,amount));b.disabled=!q;b.setAttribute('aria-label',(i===0?'1R':String(i+1))+' '+name+'を'+amount+'個記録');if(p.species==='ミュウ'&&!zero){if(card.closest('.figma-mew:not(.figma-mew-random,.figma-mew-metronome-expanded)')){
    rewardButton(b,String(amount),'flame','#ffbb55');
   }else{b.classList.add('pokemon-figma-mew-amount');setSkillIcon(b,p,true);b.style.setProperty('--skill-icon',`url("assets/record-pokemon/${b.dataset.icon}.svg")`);b.append(el('span',undefined,'pokemon-figma-icon'),el('span',String(amount),'pokemon-figma-amount'));}}else b.textContent=String(amount);actions.append(b);}box.append(actions);grid.append(box);});
  if(zero){const box=el('div',undefined,'help-card candy-target-row skill-only-target'),actions=el('div',undefined,'mew-actions');actions.append(button('スキルのみ',()=>recordTarget(6,0)));box.append(actions);grid.append(box);}card.append(grid);return grid;
 }
 function setupGuide(root){
  const empty=state.pokemon.length===0;if(!empty&&currentTeam().some(Boolean))return false;
  const guide=el('div',undefined,'record-setup-guide');guide.append(el('p',empty?'ポケモンが登録されていません。':'ポケモンが編成されていません。'),button(empty?'新規登録へ':'チーム編成へ',()=>{AppNavigation.enter(rememberScreen());TeamUI.show(empty?'register':'team','',false);showTab('team');}));root.append(guide);return true;
 }
 function mount(){
  const host=$('record-main-view');if(!host)return;
  for(const [key,name] of [['skills','メインスキル'],['other','その他']])if(!$('action-'+key)){const pane=el(key==='other'?'details':'section');pane.id='action-'+key;pane.setAttribute('aria-label',name);host.append(pane);}
  const other=$('shard-other-form'),cluster=$('cluster-panel');
  // 元のフォームとハンドラーをそのまま移動。その他のみ折りたたむ。
  if(other.parentElement.tagName==='DETAILS'){
   const old=other.parentElement,box=el('div',undefined,'card shard-other-record');old.replaceWith(box);box.append(other);
  }
  if(cluster.tagName==='DETAILS'){
   const box=el('div',undefined,'card record-cluster-panel');box.id=cluster.id;cluster.replaceWith(box);box.append(el('h3','ゆめのかたまり','record-subheading'),...Array.from(cluster.children).filter(n=>n.tagName!=='SUMMARY'));
  }
  const root=$('action-other');root.classList.add('shards');
  if(!root.querySelector('summary')){const heading=el('summary','その他','record-subheading');root.prepend(heading);}
  root.append(other.parentElement,$('cluster-panel'));
  if(!root.dataset.otherLayout){
   root.dataset.otherLayout='split';
   const clusterForm=$('shard-cluster-form'),size=$('cluster-size').closest('label'),count=$('cluster-count').closest('label');
   for(const [label,input,title] of [[size,$('cluster-size'),'ゆめのかたまり'],[count,$('cluster-count'),'個数']]){for(const n of [...label.childNodes])if(n.nodeType===3)n.remove();input.setAttribute('aria-label',title);if(input.tagName==='INPUT')input.placeholder=title;}
   const clusterRow=el('div',undefined,'other-cluster-row');clusterRow.append(size,count);clusterForm.querySelector('.filters').replaceWith(clusterRow);clusterForm.querySelector('.cluster-result-label').hidden=true;
   const result=$('cluster-amount').closest('.cluster-result-row');clusterRow.append($('cluster-amount'),result.querySelector('button'));result.remove();
   const methodRow=el('div',undefined,'other-method-row'),saveRow=el('div',undefined,'other-method-row');
   methodRow.append($('shard-other-kind').closest('label'),$('shard-other-amount').closest('label'));const save=other.querySelector('button[type=submit]');saveRow.append($('shard-other-memo').closest('label'),save);other.append(methodRow,saveRow);
   $('cluster-panel').querySelector('h3').textContent='ゆめのかたまり';
  }
  root.append(other.parentElement);if($('nap-island-details'))root.append($('nap-island-details'));root.append($('cluster-panel'));
  const select=$('shard-other-kind');
  for(const option of select.options)if(option.value){const enabled=SummaryExtras.otherVisible(option.value);option.hidden=!enabled;option.disabled=!enabled;}
  if(select.selectedOptions[0]?.disabled)select.value='';
  $('cluster-panel').hidden=!SummaryExtras.shardVisible('cluster');other.hidden=!SummaryExtras.shardVisible('other');other.parentElement.hidden=other.hidden;

 }
 function show(){
  if(!$('record-main-view'))return;
  if($('help-section'))$('help-section').hidden=true;
  if(!$('action-skills')||!$('action-other'))return;
  $('action-skills').hidden=!C.actionAllowed(state.settings,'skills','displayActions')&&!recordVisible('help');
  $('action-other').hidden=!C.actionAllowed(state.settings,'other','displayActions');
  let empty=$('record-empty');if(!empty){empty=el('p','表示する記録項目がありません。設定タブから変更できます。','muted');empty.id='record-empty';$('record-main-view').append(empty);}
  empty.hidden=!$('action-skills').hidden||!$('action-other').hidden&&(!$('cluster-panel').hidden||!$('shard-other-form').hidden||state.settings.showNapIsland===true);
  for(const id of ['record-candy-heading','record-shard-heading','shard-records','research-panel'])if($(id))$(id).hidden=true;
  for(const method of ['mew','delibird','other'])if($(method+'-section'))$(method+'-section').hidden=true;
 }
 function skillAppearance(p){
  if(copies(p))return ['copy','#ffc600'];
  const mapped=({
   metronome:['skill-finger','#ffbd00'],energy_s:['flame','#ffa600'],energy_m:['flame','#ffa600'],dream_shard_s:['stone','#ffd300'],
   ingredient_s:['skill-ingredient','#ffbd00'],energizing_cheer_s:['recovery','#00ed60'],charge_strength_s:['recovery','#00ed60'],energy_all_s:['recovery','#00ed60'],
   cooking_chance_s:['skill-cooking-chance','#ffbd00'],cooking_power_s:['skill-cooking','#ffbd00'],helper_support_s:['skill-support','#ffbd00'],berry_burst:['skill-berry-burst','#ffa600'],
   skill_01:['recovery','#00ed60'],skill_02:['skill-boost-electric','#fede00'],skill_03:['skill-boost-fire','#fe662d'],skill_04:['skill-boost-water','#2a99fe'],
   skill_05:['skill-apple-check','#ffbd00'],skill_06:['recovery','#00ed60'],super_luck:['skill-apple-check','#ffbd00'],skill_08:['flame','#ffa600'],
   skill_09:['recovery','#00ed60'],skill_10:['skill-berry-burst','#ffa600'],skill_11:['copy','#ffc600'],skill_12:['recovery','#00ed60'],
   skill_13:['recovery','#00ed60'],skill_14:['copy','#ffc600'],skill_15:['skill-berry-burst','#ffa600'],skill_16:['flame','#ffa600'],
   skill_17:['flame','#ffa600'],skill_18:['skill-cooking-assist','#ffbd00'],skill_19:['skill-ingredient','#ffbd00'],skill_20:['skill-ingredient','#ffbd00'],
   skill_21:['skill-cooking','#ffbd00'],skill_22:['skill-apple-check','#ffbd00']
  })[SK.id(SK.forPokemon(p))];
  if(mapped)return mapped;
  const name=SK.name(SK.forPokemon(p));
  if(/ゆびをふる/.test(name))return ['skill-finger','#ffbd00'];
  if(/ゆめのかけら|はどうだん/.test(name))return ['stone','#ffd300'];
  if(/食材セレクト/.test(name))return ['skill-apple-check','#ffbd00'];
  if(/食材/.test(name))return ['skill-ingredient','#ffbd00'];
  if(/料理|おてつだい/.test(name))return ['skill-cooking','#ffbd00'];
  if(/げんき/.test(name))return ['recovery','#00ed60'];
  return ['flame','#ffa600'];
 }
 function setSkillIcon(button,p,small=false){
  const [icon,color]=skillAppearance(p);button.dataset.icon=icon;button.style.setProperty('--skill-color',color);
  if(icon.startsWith('skill-')){button.dataset.skillSvg='true';button.style.setProperty('--skill-svg',`url("assets/record-pokemon/${small&&['skill-support','skill-boost-electric'].includes(icon)?icon+'-small':icon}.svg")`);}
 }
 function rewardButton(button,amount,icon,color='#ffbd00'){
  button.classList.add('pokemon-figma-reward');
  button.dataset.rewardAmount=amount;
  const face=el('span',undefined,'pokemon-figma-reward-face');
  face.dataset.icon=icon;
  face.style.setProperty('--skill-color',color);
  face.append(el('span',undefined,'pokemon-figma-icon'));
  button.replaceChildren(el('span',amount,'pokemon-figma-reward-amount'),face);
 }
 const luckyButtons=new WeakMap();
 function renderShardControls(original,row,controls,body,p){
  original.classList.add('pokemon-figma-shard');
  const mode=SK.shardMode(p);
  if(mode==='random'){
   row.classList.add('figma-random-shards');
   const form=original.querySelector('.shard-skill-form'),submit=form?.querySelector('button[type="submit"]');
   if(submit){
    form.querySelector('input[data-pokemon]').placeholder='ゆめのかけら';
    submit.dataset.icon='stone';
    submit.style.setProperty('--skill-color','#ffbd00');
    submit.classList.add('pokemon-figma-action');
    submit.setAttribute('aria-label',mainSkillText(p)+'を記録');
    submit.replaceChildren(el('span',undefined,'pokemon-figma-icon'));
   }
  }else if(mode==='lucky'){
   row.classList.add('figma-lucky-shards');
   const actions=luckyButtons.get(original)||[...original.querySelectorAll('.shard-lucky-actions button')];
   luckyButtons.set(original,actions);
   const choices=el('div',undefined,'figma-lucky-shard-choices');
   for(const button of actions){
    const amount=button.dataset.rewardAmount??button.textContent;
    if(amount==='スキルのみ'){
     button.dataset.rewardAmount=amount;
     button.classList.add('pokemon-figma-action');
     setSkillIcon(button,p);
     button.replaceChildren(el('span',undefined,'pokemon-figma-icon'));
     controls.append(button);
    }else{
     rewardButton(button,amount,'stone');
     choices.append(button);
    }
   }
   if(choices.childElementCount)body.append(choices);
  }else{
   for(const button of original.querySelectorAll('.shard-fixed-option button')){
    rewardButton(button,button.dataset.rewardAmount??button.textContent,'stone');
   }
  }
  controls.append(original);
 }
 function pokemonHeading(p,slot){
  const head=el('div',undefined,'pokemon-figma-identity'),words=el('div',undefined,'pokemon-figma-words'),badge=el('span',undefined,'pokemon-figma-skill');
  words.append(el('strong',p.nickname?.trim()||C.speciesName(p.species)),el('small',C.speciesName(p.species)));
  badge.append(el('span','Lv.'+C.recordProfile(p).skillLevel));
  const candy=button('',()=>record('help',slot,2),'pokemon-figma-candy');candy.type='button';candy.setAttribute('aria-label',recordPosition(slot)+' '+C.speciesName(p.species)+'のアメ拾いを記録');candy.disabled=!recordVisible('help')||!Object.hasOwn(candyMap,p.species);PokemonTypes.apply(candy,p.species);candy.append(el('span',undefined,'pokemon-figma-icon'));
  head.append(words,badge,candy);return head;
 }
 function activationCount(date){
  const period=C.range('day',C.gameDay(date));
  return state.records.filter(r=>['mew','delibird','skill'].includes(r.method)&&C.inRange(r,period)).length+(state.shardRecords||[]).filter(r=>['skill','lucky'].includes(r.method)&&C.inRange(r,period)).length;
 }
 function render(){
  mount();const root=$('action-skills');if(!root)return;const shardRows=[...$('shard-skill-inputs').querySelectorAll('.shard-skill-row'),...root.querySelectorAll('.pokemon-figma-shard')].filter(n=>!n.classList.contains('copy-skill-card'));const skillsAllowed=C.actionAllowed(state.settings,'skills','displayActions'),date=recordDate(),heading=el('h2',undefined,'record-subheading');heading.append(el('span','ポケモン','pokemon-section-name'),el('span','メインスキル','pokemon-section-skill'),el('strong',activationCount(Number.isFinite(date.getTime())?date:new Date())+'回','pokemon-section-count'));root.replaceChildren(heading);if((!skillsAllowed&&!recordVisible('help'))||setupGuide(root)){show();return;}if(skillsAllowed&&typeof EventEffects!=='undefined')EventEffects.renderField(root,EventEffects.recordDay());
  currentTeam().forEach((p,i)=>{if(!p||p.provisional)return;const slot=i+1,key=SK.id(SK.forPokemon(p)),cap=capabilities(p);
   if(!skillsAllowed&&!recordVisible('help'))return;
   const row=el('div',undefined,'pokemon-figma-row'),controls=el('div',undefined,'pokemon-figma-controls'),body=el('div',undefined,'pokemon-figma-body');row.dataset.actorId=p.id;row.append(pokemonHeading(p,slot),controls,body);
   if(!skillsAllowed||!visible(p)){}
   else if(p.species==='ミュウ'&&recordVisible('mew')){row.classList.add('figma-mew');rewards(body,p,slot);}
   else if(p.species==='デリバード'&&recordVisible('delibird')){row.classList.add('figma-delibird');targets(body,p,(target,n)=>record('delibird',target,n,p.id),true);}
   else if((metronome(p)||copies(p))&&(copies(p)?copySources(p).length>0:ownManual(p)?cap.candy||cap.shards:cap.candy&&recordVisible('skill')||cap.shards&&SummaryExtras.shardVisible('skill'))){
    row.classList.add(copies(p)?'figma-copy':'figma-metronome');rewards(body,p,slot);
    if(copies(p)){const selected=drafts.get(p.id)?.sourceId,source=copySources(p).find(q=>q.id===selected);if(selected){const b=button('',()=>{drafts.get(p.id).sourceId='';render();},'pokemon-figma-action');row.dataset.selectedSource='true';b.type='button';b.dataset.icon='back';b.setAttribute('aria-label','コピー先の選択に戻る');b.append(el('span',undefined,'pokemon-figma-icon'));controls.append(b);}if(source){const badge=row.querySelector('.pokemon-figma-skill');setSkillIcon(badge,source,true);if(!effect(source)){const action=button('',()=>saveActivation(p,source),'pokemon-figma-action');action.type='button';setSkillIcon(action,source);action.setAttribute('aria-label',mainSkillText(source)+'を記録');action.append(el('span',undefined,'pokemon-figma-icon'));controls.append(action);}}}
   }
   else if(p.species!=='ミュウ'&&!copies(p)&&!metronome(p)&&SummaryExtras.shardVisible('skill')&&SK.shardMode(p)){
    const original=shardRows.find(n=>n.querySelector('.shard-record-name small')?.textContent===recordPosition(slot));
    if(original)renderShardControls(original,row,controls,body,p);
   }
   else if(SK.find(key)){const b=button('',()=>saveActivation(p),'pokemon-figma-action');b.type='button';setSkillIcon(b,p);b.setAttribute('aria-label',mainSkillText(p)+'を記録');b.append(el('span',undefined,'pokemon-figma-icon'));controls.append(b);}
   root.append(row);
  });
  if(!root.querySelector('[data-actor-id]'))root.append(el('p','記録できるスキルのポケモンが編成にいません。','muted'));
  show();
 }
 function history(root,r){
  const only=r.skillOnlyActivation===true,card=el('div',undefined,'card '+(r.amount||only?'skill':'shards')),actions=el('div',undefined,'history-actions');card.dataset.datetime=r.datetime;
  actions.append(button('訂正',(host,done,cancel)=>only?editActivation(r,host,done,cancel):edit(r,host,done,cancel)),button('削除',()=>{if(confirm('このスキル発動の記録を削除しますか？'))commit({...state,records:state.records.filter(x=>x.id!==r.id)},'スキル記録を削除');},'danger'));
  const actor=r.context.actor;historyCard(card,{...r,slot:r.context.actorSlot,pokemonSnapshot:actor},r.method==='mew'?'ミュウ':'スキル',r.amount?r.candy:'スキルのみ',label(actor),actions);
  if(only){card.append(el('p',SK.name(r.sourceSkillId||r.mainSkillId)+' · Lv.'+r.recordedSkillLevel,'history-supplement'));card.historyInfo.r=r;finishHistoryCard(card);root.append(card);return;}
  // 履歴は発動ごとに1枚。両獲得量・発動個体を常に残します。
  const meta=card.querySelector('.history-meta');if(r.resourceFlags.shards&&r.amount)meta.append(qel('span','ゆめのかけら '+r.shardAmount+'個'));
  if(r.method!=='mew')card.append(el('p',mainSkillText(actor)+' · Lv.'+r.recordedSkillLevel+(r.outcomeSkillId?' · '+SK.name(r.outcomeSkillId):' · 結果不明'),'history-supplement'));
  card.historyInfo.r=r;finishHistoryCard(card);root.append(card);
 }
 function editActivation(r,host,done,cancel){
  const form=el('form'),date=el('input'),error=el('p');date.type='datetime-local';date.value=C.localInput(r.datetime);date.required=true;date.setAttribute('aria-label','記録日時');form.append(date,error);const save=el('button','保存');save.type='submit';form.append(save,button('キャンセル',()=>cancel()));host.append(form);
  form.onsubmit=async e=>{e.preventDefault();const parsed=C.fromInput(date.value);if(!Number.isFinite(parsed.getTime())){error.textContent='日時を確認してください。';return;}if(await commit({...state,records:state.records.map(x=>x.id===r.id?{...x,datetime:parsed.toISOString()}:x)},'スキル記録を訂正しました。'))done();};DateUI.update();return ()=>form.remove();
 }
 function edit(r,host,done,cancel){
  if(r.skillOnlyActivation===true)return editActivation(r,host,done,cancel);
  const dialog=el('dialog'),form=el('form');(host||dialog).append(form);if(!host){document.body.append(dialog);form.append(el('h2','スキル記録の訂正'));}
  const date=el('input');Object.assign(date,{type:'datetime-local',value:C.localInput(r.datetime),required:true});date.setAttribute('aria-label','記録日時');
  const amount=field('アメの個数',String(r.amount),()=>{}),shards=field('ゆめのかけら',String(r.shardAmount),()=>{}),target=el('select'),recipients=[...state.pokemon];if(r.pokemonId&&!recipients.some(p=>p.id===r.pokemonId)){const old=r.context?.team?.find(p=>p?.id===r.pokemonId);if(old)recipients.unshift(old);}optionList(target,recipients.map(p=>({id:p.id,text:label(p)})),r.pokemonId||'','アメの獲得先');target.setAttribute('aria-label','アメの獲得先');
  amount.value=String(r.amount);shards.value=String(r.shardAmount);const error=el('p'),save=el('button','保存');save.type='submit';form.append(error,save,button('キャンセル',()=>host?cancel():dialog.close()));dialog.onclose=()=>dialog.remove();
  form.onsubmit=async e=>{e.preventDefault();try{const current=state.records.find(x=>x.id===r.id);if(!current)throw Error('記録が見つかりません。');const a=numeric(amount.value,'アメ'),s=numeric(shards.value,'ゆめのかけら');if(r.mewPresentCandy&&s)throw Error('プレゼントの記録にゆめのかけらは加算できません。');const p=a?recipients.find(p=>p.id===target.value):null,base=a-(r.mewPresentCandy||0);if(a&&!p||r.method==='mew'&&!C.mewAmounts(r.context?.effectiveLevel??r.recordedSkillLevel).includes(base))throw Error('アメ個数と獲得先を確認してください。');const next={...current,datetime:date.value===C.localInput(r.datetime)?r.datetime:C.fromInput(date.value).toISOString(),amount:a,shardAmount:s,resourceFlags:{candy:!!a||r.resourceFlags.candy,shards:!!s||r.resourceFlags.shards},slot:p?r.slot:null,pokemonId:p?.id||null,pokemon:p?storedLabel(p):'スキルのみ',species:p?.species||null,nickname:p?.nickname||'',candy:p?candyMap[p.species]:null,pokemonSnapshot:p?clone(p):null,updatedAt:new Date().toISOString()};if(r.mewPresentCandy)next.mewBaseCandy=base;if(next.method==='mew'&&!s&&!r.mewPresentCandy){delete next.firedSkill;next.outcomeSkillId='';}else if(next.method==='mew'&&SK.id(next.registeredMainSkill)==='dream_shard_s'&&s){next.firedSkill=SK.value('dream_shard_s');next.outcomeSkillId='dream_shard_s';}if(await commit({...state,records:state.records.map(x=>x.id===r.id?next:x)},'スキル記録を訂正')){if(host)done();else dialog.close();}}catch(e){error.textContent=e.message;}};
  DateUI.update();if(!host)dialog.showModal();return ()=>dialog.remove();
 }
 return {setupGuide,render,show,build,saveActivation,capabilities,copySources,copiedMewAmounts,history,edit,appearance:skillAppearance};
})();
