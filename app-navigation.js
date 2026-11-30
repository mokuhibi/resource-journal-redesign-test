// Screen history is local to this page instance. It never stores form or journal data in browser history.
const AppNavigation=(()=>{
 const stack=[];
 const browserKey='resourceJournalBack',session=String(Date.now());
 let leaving=false,removingMarker=false;
 const control=document.getElementById('app-back-button');
 const marked=()=>history.state?.[browserKey]===session;
 function sync(){
  control.hidden=!stack.length;
  if(stack.length&&!marked()&&!removingMarker)history.pushState({...history.state,[browserKey]:session},'');
  if(!stack.length&&marked()&&!removingMarker){removingMarker=true;history.back();}
 }
 function enter(restore,guard=null){
  stack.push({restore,guard});
  sync();
 }
 function guard(check){if(stack.length)stack.at(-1).guard=check;}
 async function back(saved=false){
  if(!stack.length||leaving)return false;
  leaving=true;
  try{
   const entry=stack.at(-1);
   if(!saved&&entry.guard&&await entry.guard()===false)return false;
   stack.pop();
   await entry.restore();
   return true;
  }finally{leaving=false;sync();}
 }
 async function home(open){
  if(leaving)return;
  leaving=true;
  try{
   const entry=stack.at(-1);
   if(entry?.guard&&await entry.guard()===false)return;
   if(await open()===false)return;
   stack.length=0;
  }finally{leaving=false;sync();}
 }
 function protect(form){
  const fields=()=>JSON.stringify([...form.querySelectorAll('input:not(.comma-input),select,textarea')].map(n=>
   n.type==='checkbox'||n.type==='radio'?[n.id,n.checked]:[n.id,n.value]));
  const initial=fields();
  return ()=>fields()===initial||confirm('保存していない変更を破棄して戻りますか？');
 }
 function mount(host=$('bottom-actions')){
  if(host===$('bottom-actions'))host.prepend(control);else host.append(control);
 }
 control.onclick=()=>back();
 if(history.state?.[browserKey]){
  const clean={...history.state};delete clean[browserKey];history.replaceState(clean,'');
 }
 window.addEventListener('popstate',()=>{
  if(removingMarker){removingMarker=false;sync();return;}
  if(stack.length&&!marked())back();
 });
 return {enter,guard,back,home,protect,mount,hasBack:()=>stack.length>0};
})();
