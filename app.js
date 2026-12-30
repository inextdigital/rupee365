'use strict';
const YEAR=2027, GOAL=365*366/2, STORE='rupee365-2027-v1';
const MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
const money=n=>'₹'+n.toLocaleString('en-IN');
const dayOfYear=(m,d)=>Math.round((Date.UTC(YEAR,m,d)-Date.UTC(YEAR,0,1))/86400000)+1;
const countDays=m=>new Date(YEAR,m+1,0).getDate();
const range=m=>Array.from({length:countDays(m)},(_,i)=>dayOfYear(m,i+1));
const sum=arr=>arr.reduce((a,b)=>a+b,0);
const valid=a=>Array.isArray(a)&&a.every(n=>Number.isInteger(n)&&n>=1&&n<=365);
const $=id=>document.getElementById(id);
function getToday(){const now=new Date();return {year:now.getFullYear(),month:now.getMonth(),date:now.getDate()}}
let marks=new Set(), storageWarning=false;
try{const raw=localStorage.getItem(STORE);if(raw){const a=JSON.parse(raw);if(valid(a))marks=new Set(a);else storageWarning=true}}catch(e){storageWarning=true}
let today=getToday(), month=today.year===YEAR?today.month:today.year<YEAR?0:11, toastTimer;
function toast(s){$('toast').textContent=s;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2800)}
function persist(next){try{localStorage.setItem(STORE,JSON.stringify([...next].sort((a,b)=>a-b)));marks=next;return true}catch(e){toast('Could not save. Check browser storage settings.');return false}}
function streak(){let end=today.year<YEAR?0:today.year>YEAR?365:dayOfYear(today.month,today.date);if(end&&!marks.has(end)&&today.year===YEAR)end--;let n=0;while(end>0&&marks.has(end)){n++;end--}return n}
function render(){
 today=getToday();const total=sum([...marks]),pct=total/GOAL*100;
 $('total').textContent=money(total);$('remaining').textContent=money(GOAL-total)+' remaining';$('percent').textContent=pct.toFixed(pct===0||pct===100?0:1)+'% saved';$('bar').style.width=pct+'%';$('progress').setAttribute('aria-valuenow',pct.toFixed(1));
 $('days').innerHTML=marks.size+'<span>/365</span>';$('streak').innerHTML=streak()+' <span>days</span>';
 $('todayAmount').textContent=today.year===YEAR?money(dayOfYear(today.month,today.date)):'—';
 $('monthTitle').textContent=MONTHS[month]+' '+YEAR;$('monthSelect').value=month;$('prev').disabled=month===0;$('next').disabled=month===11;
 const nums=range(month);$('monthSaved').textContent=money(sum(nums.filter(n=>marks.has(n))));$('monthGoal').textContent=money(sum(nums));
 const grid=$('calendar');grid.replaceChildren();
 for(let i=0;i<new Date(YEAR,month,1).getDay();i++){const blank=document.createElement('span');blank.setAttribute('aria-hidden','true');grid.append(blank)}
 for(const [i,n] of nums.entries()){
  const b=document.createElement('button'),checked=marks.has(n),current=today.year===YEAR&&today.month===month&&today.date===i+1;
  b.className='day'+(checked?' checked':'')+(current?' current':'');b.type='button';b.dataset.day=n;
  b.setAttribute('aria-pressed',String(checked));b.setAttribute('aria-label',MONTHS[month]+' '+(i+1)+', day '+n+', '+money(n)+(checked?', saved':', not saved')+(current?', today':''));
  if(current)b.setAttribute('aria-current','date');
  b.innerHTML='<span class="date">'+(i+1)+'</span><span class="amount">'+money(n)+'</span>';
  b.onclick=()=>{const next=new Set(marks);checked?next.delete(n):next.add(n);if(persist(next)){render();grid.querySelector('[data-day="'+n+'"]')?.focus({preventScroll:true});toast(checked?money(n)+' mark removed':money(n)+' saved!')}};
  grid.append(b);
 }
 const list=$('monthList');list.replaceChildren();
 MONTHS.forEach((name,m)=>{const days=range(m),done=days.filter(n=>marks.has(n)),saved=sum(done),goal=sum(days),b=document.createElement('button');b.type='button';b.className='month-item'+(month===m?' active':'');b.setAttribute('aria-label',name+', '+money(saved)+' of '+money(goal)+', '+done.length+' days saved');b.innerHTML='<strong><span>'+name+'</span><span>'+money(saved)+'</span></strong><small>'+done.length+'/'+days.length+' days · Goal '+money(goal)+'</small><div class="mini"><span style="width:'+saved/goal*100+'%"></span></div>';b.onclick=()=>{month=m;render();$('monthTitle').scrollIntoView({behavior:'smooth',block:'start'})};list.append(b)});
}
MONTHS.forEach((name,m)=>$('monthSelect').add(new Option(name,m)));
$('monthSelect').onchange=e=>{month=Number(e.target.value);render()};$('prev').onclick=()=>{if(month>0){month--;render()}};$('next').onclick=()=>{if(month<11){month++;render()}};
$('today').onclick=()=>{today=getToday();if(today.year!==YEAR){toast(today.year<YEAR?'Your challenge begins 1 January 2027.':'Your 2027 challenge has ended.');month=today.year<YEAR?0:11}else month=today.month;render()};
$('settings').onclick=()=>$('settingsDialog').showModal();$('closeSettings').onclick=()=>$('settingsDialog').close();
$('export').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify({app:'Rupee365',year:YEAR,saved:[...marks].sort((a,b)=>a-b)},null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='rupee365-2027-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('Backup downloaded')};
$('importFile').onchange=async e=>{const file=e.target.files[0];if(!file)return;try{const data=JSON.parse(await file.text());if(data.app!=='Rupee365'||data.year!==YEAR||!valid(data.saved))throw Error('Invalid backup');if(confirm('Replace all existing savings marks with this backup?')&&persist(new Set(data.saved))){render();$('settingsDialog').close();toast('Backup restored')}}catch(err){toast('Invalid 2027 savings backup.')}finally{e.target.value=''}};
$('reset').onclick=()=>{if(confirm('Remove all saved marks? This cannot be undone without a backup.')&&persist(new Set())){render();$('settingsDialog').close();toast('All marks cleared')}};
window.addEventListener('storage',e=>{if(e.key===STORE){try{const data=e.newValue===null?[]:JSON.parse(e.newValue);if(valid(data)){marks=new Set(data);render()}}catch{}}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)render()});
let installPrompt;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;$('install').hidden=false});
$('install').onclick=async()=>{if(installPrompt){await installPrompt.prompt();await installPrompt.userChoice;installPrompt=null;$('install').hidden=true}};
window.addEventListener('appinstalled',()=>{$('install').hidden=true;toast('Rupee365 installed!')});
if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(console.warn);
render();if(storageWarning)toast('Stored progress could not be loaded; check your backup.');
