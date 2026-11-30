'use strict';
const WeeklyMissions=(()=>{
 // RR 1–65: https://wikiwiki.jp/poke_sleep/ミッション
 // https://bulbapedia.bulbagarden.net/wiki/Mission_(Sleep)#Weekly_Missions
 // RR 66–70 and rating bands: https://wiki.pokesleep.com/ja/missions#mission-thresholds
 // Candy, bedtime, diamonds, biscuits, favorite berries, Handy Candy S, meals, friends, berries, shards.
 const ranks=[null,
  [62,4,15,10,47,2,14,6,295,70], // 1
  [68,4,15,10,73,2,14,7,452,90], // 2
  [74,4,15,10,82,2,14,7,504,120], // 3
  [80,4,15,10,92,2,15,7,562,140], // 4
  [87,4,15,11,102,2,15,7,620,150], // 5
  [94,4,15,11,113,2,15,8,683,170], // 6
  [100,5,15,11,124,2,16,8,748,200], // 7
  [108,5,15,11,136,2,16,8,812,220], // 8
  [114,5,15,12,145,2,16,8,862,240], // 9
  [121,5,15,12,149,2,17,9,881,240], // 10
  [128,5,15,12,152,2,17,9,894,250], // 11
  [136,5,15,12,155,2,17,9,908,260], // 12
  [144,5,15,12,159,2,17,9,927,280], // 13
  [151,5,15,12,164,2,17,9,947,290], // 14
  [159,5,15,12,167,2,17,9,961,300], // 15
  [167,5,15,12,172,2,17,9,980,310], // 16
  [175,5,15,12,175,2,17,9,995,320], // 17
  [183,5,15,12,180,2,17,9,1015,330], // 18
  [189,5,15,12,184,2,17,9,1034,360], // 19
  [192,5,15,12,188,2,17,9,1049,370], // 20
  [195,5,15,13,192,2,17,9,1069,380], // 21
  [197,5,15,13,197,2,17,9,1089,390], // 22
  [200,5,15,13,201,2,17,9,1104,410], // 23
  [203,5,15,13,206,2,17,9,1125,430], // 24
  [206,5,15,13,210,2,17,9,1140,440], // 25
  [208,5,15,13,215,2,17,9,1161,460], // 26
  [212,5,15,13,220,2,17,9,1181,480], // 27
  [215,5,15,13,225,2,17,9,1202,510], // 28
  [217,5,15,13,229,2,17,9,1218,540], // 29
  [220,5,15,13,234,2,17,9,1239,560], // 30
  [222,5,15,13,238,2,17,9,1254,580], // 31
  [224,5,15,13,244,2,17,9,1276,590], // 32
  [225,5,15,13,249,2,17,9,1297,610], // 33
  [227,5,15,13,255,2,17,9,1319,630], // 34
  [228,5,15,13,260,2,17,9,1340,670], // 35
  [230,5,15,13,266,2,17,9,1362,700], // 36
  [232,5,15,14,270,2,17,9,1379,720], // 37
  [233,5,15,14,276,2,17,9,1401,750], // 38
  [235,5,15,14,282,2,17,9,1423,780], // 39
  [236,5,15,14,288,3,17,9,1445,820], // 40
  [238,5,15,14,292,3,17,10,1462,840], // 41
  [240,5,15,14,298,3,17,10,1484,870], // 42
  [241,5,15,14,304,3,17,10,1507,910], // 43
  [244,5,15,14,310,3,17,10,1529,930], // 44
  [245,5,15,14,317,3,17,10,1552,950], // 45
  [247,5,15,14,323,3,17,10,1575,1010], // 46
  [248,5,15,14,329,3,17,10,1598,1060], // 47
  [250,5,15,14,336,3,17,10,1622,1120], // 48
  [252,5,15,14,342,3,17,10,1645,1160], // 49
  [253,5,15,14,349,3,17,10,1668,1210], // 50
  [255,5,15,14,354,3,17,10,1686,1240], // 51
  [257,5,15,14,361,3,17,10,1710,1270], // 52
  [259,5,15,14,367,3,17,10,1733,1310], // 53
  [260,5,15,15,374,3,17,10,1757,1370], // 54
  [262,5,15,15,381,3,17,10,1781,1430], // 55
  [264,5,15,15,388,3,17,10,1806,1500], // 56
  [266,5,15,15,395,3,17,10,1830,1540], // 57
  [268,5,15,15,402,3,17,10,1854,1590], // 58
  [269,5,15,15,410,3,17,10,1879,1670], // 59
  [271,5,15,15,417,3,17,10,1903,1740], // 60
  [273,5,15,15,424,3,17,10,1928,1810], // 61
  [275,5,15,15,432,3,17,10,1953,1870], // 62
  [277,5,15,15,436,3,17,10,1966,1960], // 63
  [279,5,15,15,440,3,17,10,1972,2000], // 64
  [281,5,15,15,444,3,17,10,1984,2060], // 65
  [283,5,15,15,448,3,17,10,1992,2120], // 66
  [285,5,15,15,452,3,17,10,2000,2190], // 67
  [286,5,15,15,456,3,17,10,2008,2260], // 68
  [287,5,15,15,460,3,17,10,2016,2340], // 69
  [289,5,15,15,465,3,17,10,2025,2420], // 70
 ];
 const bands=[
  [[6,'ノーマル4'],[15,'ノーマル5'],[35,'スーパー1'],[70,'スーパー2']],
  [[3,'スーパー3'],[9,'スーパー4'],[19,'スーパー5'],[29,'ハイパー1'],[39,'ハイパー2'],[49,'ハイパー3'],[70,'ハイパー4']],
  [[2,'ハイパー1'],[5,'ハイパー2'],[11,'ハイパー3'],[18,'ハイパー4'],[24,'ハイパー5'],[31,'マスター1'],[44,'マスター2'],[70,'マスター3']]
 ];
 const fixed=['rating-small','rating-medium','rating-large'];
 const fixedRewards=[['dream-shard'],['dream-cluster-s',1],['pokemon-incense',1]];
 const random=['meals','friends','berries','favorite-berries','biscuits','bedtime','candies'];
 const randomRewards=[['dream-shard'],['dream-shard'],['dream-shard'],['handy-candy-s'],['handy-candy-s'],['diamond',15],['diamond',15]];
 const expert=['ex-main','ex-sub-1','ex-sub-2'];
 const labels=Object.freeze({
  'rating-small':'カビゴン評価・小','rating-medium':'カビゴン評価・中','rating-large':'カビゴン評価・大',
  meals:'料理を作る',friends:'ポケモンを仲間にする',berries:'カビゴンにきのみをあげる',
  'favorite-berries':'カビゴンに好きなきのみをあげる',biscuits:'ポケサブレ等を使う',bedtime:'ねむりの約束を守る',candies:'アメを使う',
  'ex-main':'EX メイン好物','ex-sub-1':'EX サブ好物1','ex-sub-2':'EX サブ好物2'
 });
 const rankValid=rank=>Number.isInteger(rank)&&!!ranks[rank];
 function placeholder(template){
  const [item,amount]=[...fixedRewards,...randomRewards][[...fixed,...random].indexOf(template)];
  return {template,name:labels[template],item,amount,pending:true};
 }
 function initialRank(state,week){
  const saved=state.weeklyMissionSettings||{};
  const previous=Object.keys(saved).filter(day=>day<week).sort().at(-1);
  return saved[week]?.rank??state.weeklyMissions?.[week]?.[0]?.rank??saved[previous]?.rank??state.settings.researchRank;
 }
 function candidates(rank,types=[],typeNames={}){
  if(!rankValid(rank))return [];
  const [candies,bedtime,diamonds,biscuits,favorites,handy,meals,friends,berries,shards]=ranks[rank];
  const create=(template,name,item,amount,extra)=>({key:'weekly:'+template,template,name,item,amount,rank,...extra});
  const rows=fixed.map((id,i)=>create(id,'カビゴンを'+bands[i].find(([max])=>rank<=max)[1]+'にしよう',fixedRewards[i][0],fixedRewards[i][1]??shards));
  rows.push(
   create('meals','料理を'+meals+'回つくろう','dream-shard',shards),
   create('friends','ポケモンを'+friends+'匹仲間にしよう','dream-shard',shards),
   create('berries','カビゴンにきのみを'+berries+'個あげよう','dream-shard',shards),
   create('favorite-berries','カビゴンの好きなきのみを'+favorites+'個あげよう','handy-candy-s',handy),
   create('biscuits','ポケサブレ等を'+biscuits+'個使おう','handy-candy-s',handy),
   create('bedtime','ねむりの約束を'+bedtime+'回まもろう','diamond',diamonds),
   create('candies','アメを'+candies+'個使おう','diamond',diamonds)
  );
  for(const [i,id] of expert.entries()){
   const type=types[i];
   if(type&&Object.hasOwn(typeNames,type))rows.push(create(id,typeNames[type]+'タイプのポケモンを編成して累計20時間ねむろう',i?'type-candy-s':'handy-candy-s',5,{type}));
  }
  return rows;
 }
 return {rankValid,initialRank,candidates,placeholder,fixed,random,expert,labels};
})();
if(typeof module!=='undefined')module.exports=WeeklyMissions;
