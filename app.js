'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const today=()=>iso(new Date());
const dateOK=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&!isNaN(Date.parse(d))&&new Date(d+'T00:00:00Z').toISOString().slice(0,10)===d;
const num=(x,a,b)=>typeof x==='number'&&Number.isFinite(x)&&x>=a&&x<=b;
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const idOK=s=>typeof s==='string'&&/^[\w-]{1,40}$/.test(s);
const low=s=>s.trim().toLowerCase();
const fmt=x=>Number(x.toFixed(2)).toLocaleString();
const MUSCLES=['Chest','Back','Shoulders','Biceps','Triceps','Quads','Hamstrings','Glutes','Calves','Core','Cardio','Other'];
const WD=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
const LIB={'Incline barbell bench press':'Chest','Standing barbell military press':'Shoulders','Dumbbell lateral raises':'Shoulders','Straight-bar tricep extensions':'Triceps','Cable chest fly':'Chest','Lat pulldown':'Back','Seated cable row':'Back','Dumbbell bicep curl':'Biceps','Hammer curl':'Biceps','Leg press':'Quads','Face pull':'Shoulders','Barbell squat':'Quads','Romanian deadlift':'Hamstrings','Leg curl':'Hamstrings','Hip thrust':'Glutes','Standing calf raise':'Calves','Hanging knee raise':'Core','Treadmill':'Cardio'};
const libMuscle=n=>Object.entries(LIB).find(([k])=>low(k)===low(n))?.[1]||'Other';
const mk=n=>({name:n,muscle:libMuscle(n),target:10});
const starter=()=>[
 {id:'A',name:'Workout A',wd:[0],ex:Object.keys(LIB).slice(0,5).map(mk)},
 {id:'B',name:'Workout B',wd:[2],ex:[...Object.keys(LIB).slice(5,10),'Face pull'].map(mk)},
 {id:'legs',name:'Legs & Core',wd:[4],ex:['Barbell squat','Romanian deadlift','Leg curl','Standing calf raise','Hanging knee raise'].map(mk)}];
const blank=()=>({version:3,profile:{height:null,baseline:null,goal:'Build muscle',target:3,rest:90,lastBackup:null},weights:[],sessions:[],activities:[],days:starter()});
const STATS=[['min','Duration (minutes)',1,1440],['kcal','Active calories (kcal)',0,10000],['hr','Average heart rate (optional)',30,250]];
const stats=o=>Object.fromEntries(STATS.map(([k,,a,b])=>[k,num(o[k],a,b)?o[k]:null]));
const readStats=o=>Object.fromEntries(STATS.map(([k,l,a,b])=>{if(o[k]===''||o[k]==null)return [k,null];const n=Number(o[k]);if(!num(n,a,b))throw Error('Check '+l+'.');return [k,n]}));
const summary=o=>[o.min&&o.min+' min',o.kcal!=null&&o.kcal+' kcal',o.hr&&o.hr+' bpm'].filter(Boolean).join(' · ');
const exClean=e=>{if(typeof e.name!=='string')throw Error('Invalid exercise');return {name:e.name.trim(),muscle:MUSCLES.includes(e.muscle)?e.muscle:libMuscle(e.name)}};

function normalize(raw){
 if(!raw||!Array.isArray(raw.sessions)||!Array.isArray(raw.weights))throw Error('Invalid backup structure');
 const out=blank(),p=raw.profile||{},o=out.profile;
 if(num(p.height,50,250))o.height=p.height;
 if(num(p.baseline,20,300))o.baseline=p.baseline;
 if(typeof p.goal==='string')o.goal=p.goal.slice(0,200);
 if(num(p.target,1,7))o.target=p.target;
 if(num(p.rest,0,600))o.rest=p.rest;
 if(dateOK(p.lastBackup))o.lastBackup=p.lastBackup;
 if(num(p.age,1,120))o.age=p.age;
 if(p.dog===true)o.dog=true;
 out.weights=raw.weights.map(w=>{if(!dateOK(w.date)||!num(w.kg,20,300))throw Error('Invalid weight entry');return {date:w.date,kg:w.kg}});
 if(!out.weights.length&&num(raw.weight,20,300))out.weights.push({date:today(),kg:raw.weight});
 out.sessions=raw.sessions.map(s=>{
  if(!idOK(s.type)||!dateOK(s.date)||!Array.isArray(s.exercises))throw Error('Invalid session');
  return {...stats(s),id:idOK(s.id)?s.id:uid(),type:s.type,title:typeof s.title==='string'?s.title:'Workout '+s.type,date:s.date,notes:typeof s.notes==='string'?s.notes:'',
  exercises:s.exercises.map(e=>{const c=exClean(e);if(!c.name||!Array.isArray(e.sets))throw Error('Invalid exercise');
   c.sets=e.sets.map(x=>{const a=Array.isArray(x),kg=a?parseFloat(x[0]):x.kg,reps=a?Number(x[1]):x.reps;
    if(!num(kg,0,2000)||!num(reps,1,1000)||!Number.isInteger(reps))throw Error('Invalid set');
    return {kg,reps,warm:!a&&x.warm===true,rir:!a&&num(x.rir,0,10)?x.rir:null}});return c})}});
 out.activities=(Array.isArray(raw.activities)?raw.activities:[]).map(x=>{if(!dateOK(x.date)||typeof x.name!=='string')throw Error('Invalid activity');return {id:idOK(x.id)?x.id:uid(),name:x.name.slice(0,40),date:x.date,...stats(x)}});
 if(Array.isArray(raw.days))out.days=raw.days.map(d=>{if(!idOK(d.id)||!Array.isArray(d.ex))throw Error('Invalid workout day');
  return {id:d.id,name:String(d.name).slice(0,60),wd:(d.wd||[]).filter(n=>Number.isInteger(n)&&n>=0&&n<7),ex:d.ex.map(e=>({...exClean(e),target:num(e.target,1,1000)?e.target:10}))}});
 else for(const d of out.days){ /* old data: keep the exercises actually used */
  const last=out.sessions.filter(s=>s.type===d.id).sort((a,b)=>b.date.localeCompare(a.date))[0];
  if(last)d.ex=last.exercises.map(e=>({name:e.name,muscle:e.muscle,target:10}))}
 return out}

/* ---------- people and storage ---------- */
const read=k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}};
const write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){alert('Could not save on this device. Free some storage or export a backup.');return false}};
let people=read('forgePeople');
if(!people||!Array.isArray(people.list)||!people.list.length)people={current:'me',list:[{id:'me',name:'Me'}]};
const keyFor=id=>id==='me'?'forgeData':'forgeData_'+id;
let data,draft,unreadable,view='home',timerEnd=0;
const key=()=>keyFor(people.current), person=()=>people.list.find(p=>p.id===people.current);
function load(){
 data=blank();unreadable=false;
 try{const r=localStorage.getItem(key());if(r)data=normalize(JSON.parse(r))}catch(e){unreadable=true;alert('Saved data could not be read and has not been overwritten. Restore a backup before logging.')}
 draft=read(key()+'_draft')}
function commit(next){
 if(unreadable&&!confirm('Existing storage could not be read. Replace it?'))return false;
 if(!write(key(),next))return false;data=next;unreadable=false;return true}
const save=()=>commit(data);
const saveDraft=()=>{if(draft)write(key()+'_draft',draft);else localStorage.removeItem(key()+'_draft')};

/* ---------- calculations ---------- */
const sorted=()=>data.sessions.slice().sort((a,b)=>b.date.localeCompare(a.date));
const working=e=>e.sets.filter(x=>!x.warm);
const volume=s=>s.exercises.reduce((n,e)=>n+working(e).reduce((m,x)=>m+x.kg*x.reps,0),0);
const lastOf=(name,skip)=>{for(const s of sorted()){if(s.id===skip)continue;const e=s.exercises.find(e=>low(e.name)===low(name));if(e)return e}};
const best=(name,skip)=>Math.max(-1,...data.sessions.filter(s=>s.id!==skip).flatMap(s=>s.exercises.filter(e=>low(e.name)===low(name)).flatMap(e=>working(e).map(x=>x.kg))));
const names=()=>{const m=new Map();[...Object.keys(LIB),...data.days.flatMap(d=>d.ex.map(e=>e.name)),...data.sessions.flatMap(s=>s.exercises.map(e=>e.name))].forEach(n=>n&&m.set(low(n),n));return [...m.values()]};
const monday=(back=0)=>{const d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()-(d.getDay()+6)%7-7*back);return d};
const weekDates=back=>WD.map((_,i)=>{const d=monday(back);d.setDate(d.getDate()+i);return iso(d)});
const inWeek=back=>{const w=weekDates(back);return data.sessions.filter(s=>w.includes(s.date))};
const trained=back=>new Set(inWeek(back).map(s=>s.date)).size;
function streak(){let n=0,b=1;while(trained(b)>=data.profile.target){n++;b++}return n+(trained(0)>=data.profile.target?1:0)}
const muscleSets=back=>{const m={};inWeek(back).forEach(s=>s.exercises.forEach(e=>m[e.muscle]=(m[e.muscle]||0)+working(e).length));return m};
const latestWeight=()=>data.weights.slice().sort((a,b)=>b.date.localeCompare(a.date))[0]?.kg??data.profile.baseline;

/* ---------- views ---------- */
const btn=(t,f,c='')=>`<button class="btn ${c}" onclick="${f}">${t}</button>`;
const card=h=>`<div class="card">${h}</div>`;
const options=(list,v)=>list.map(m=>`<option ${m===v?'selected':''}>${m}</option>`).join('');
const bars=(rows,unit)=>rows.length?rows.map(([l,v,extra=''])=>`<div class="barrow"><div class="row"><span>${esc(l)}</span><strong>${fmt(v)} ${unit} ${extra}</strong></div><div class="bar"><i style="width:${v/Math.max(1,...rows.map(r=>r[1]))*100}%"></i></div></div>`).join(''):'<div class="muted">No data yet.</div>';
const DOG='<svg class="dog" viewBox="0 0 160 80" role="img" aria-label="Dachshund"><g stroke="#a9622f" stroke-linecap="round" fill="none"><path d="M24 42Q8 36 10 20" stroke-width="6"/><path d="M36 54v16h7M52 54v16h7M100 54v16h7M115 54v16h7" stroke-width="8"/></g><g fill="#a9622f"><rect x="20" y="34" width="104" height="28" rx="14"/><path d="M102 40L116 14h18l22 16q4 9-8 10l-18 2-8 16z"/></g><ellipse cx="117" cy="32" rx="9" ry="19" fill="#6e3b1c" transform="rotate(14 117 32)"/><circle cx="135" cy="23" r="2.5" fill="#111"/><circle cx="154" cy="31" r="4" fill="#111"/></svg>';
let pick='',range=91,muscle='Chest',offset=0,day='';
function line(rows,goal=null,min=null){
 if(!rows.length)return '<p class="muted">No data for this period yet.</p>';
 const v=rows.map(r=>r[1]).concat(goal??[]),lo=min??Math.min(...v)*.95,hi=Math.max(...v,lo+1)*1.02;
 const t0=Date.parse(rows[0][0]),span=Date.parse(rows.at(-1)[0])-t0,x=r=>span?36+(Date.parse(r[0])-t0)/span*276:174,y=n=>130-(n-lo)/(hi-lo)*116;
 const t=(a,b,c,d='start')=>`<text x="${a}" y="${b}" text-anchor="${d}">${c}</text>`;
 return `<svg class="chart" viewBox="0 0 320 155">${[lo,(lo+hi)/2,hi].map(n=>`<path class="grid" d="M36 ${y(n)}H312"/>`+t(0,y(n)+3,+n.toFixed(1))).join('')}${goal==null?'':`<path class="goal" d="M36 ${y(goal)}H312"/>`}<polyline points="${rows.map(r=>x(r)+','+y(r[1])).join(' ')}"/>${rows.map(r=>`<circle cx="${x(r)}" cy="${y(r[1])}" r="3"><title>${r[0]}: ${+r[1].toFixed(1)}</title></circle>`).join('')}${t(36,150,rows[0][0])}${rows.length>1?t(312,150,rows.at(-1)[0],'end'):''}</svg>`}
let act=null;
const statFields=(obj,then,o)=>STATS.map(([k,l])=>`<label class="block">${l}<input class="field" type="number" inputmode="decimal" value="${esc(o[k])}" oninput="${obj}.${k}=this.value;${then}"></label>`).join('');
const burned=test=>[...data.sessions,...data.activities].filter(x=>test(x.date)).reduce((n,x)=>n+(x.kcal||0),0);
function logActivity(id){const x=data.activities.find(x=>x.id===id);act=x?{...x}:{name:'Tennis',date:view==='calendar'&&day?day:today(),min:'',kcal:'',hr:''};go('activity')}
function saveActivity(){try{if(!act.name.trim()||!dateOK(act.date))throw Error('Enter an activity name and date.');const s=readStats(act);if(!s.min)throw Error('Enter the duration in minutes.');
 const x={id:act.id||uid(),name:act.name.trim(),date:act.date,...s};if(commit({...data,activities:[x,...data.activities.filter(a=>a.id!==x.id)]})){act=null;go('home')}}catch(e){alert(e.message)}}
function delActivity(id){if(confirm('Delete this activity?')){commit({...data,activities:data.activities.filter(x=>x.id!==id)});render()}}
const V={
activity(){if(!act)return V.home();return `<h2>Log activity</h2>${card(`<label class="block">Activity<input class="field" value="${esc(act.name)}" oninput="act.name=this.value"></label><label class="block">Date<input class="field" type="date" value="${esc(act.date)}" onchange="act.date=this.value"></label>${statFields('act','0',act)}${btn('Save activity','saveActivity()')} ${btn('Cancel',"go('home')",'secondary')}`)}`},
home(){const w=weekDates(0),t=today(),lb=data.profile.lastBackup,now=muscleSets(0),was=muscleSets(1);
 return (data.profile.dog?card(DOG+`<div class="muted">${trained(0)>=data.profile.target?'Weekly target reached. Top dog! 🐾':'Your training buddy is ready. 🐾'}</div>`):'')+(draft?card(`<b>Unfinished: ${esc(draft.title)}</b><p>${btn('Resume workout',"go('log')")} ${btn('Discard','discard()','secondary')}</p>`):'')
 +(data.sessions.length&&(!lb||(Date.now()-Date.parse(lb))/864e5>14)?card(`Time to back up your records. ${btn('Export backup','backup()','small')}`):'')
 +card(`<div class="eyebrow">Goal</div><b>${esc(data.profile.goal||'Set a goal in Settings')}</b><div class="big">${trained(0)} of ${data.profile.target}</div><div class="muted">training days this week · ${streak()} week streak</div>`)
 +`<h2>Calories burned</h2><div class="stats">${[['TODAY',d=>d===t],['THIS WEEK',d=>w.includes(d)],['THIS MONTH',d=>d.startsWith(t.slice(0,7))]].map(([l,f])=>`<div class="stat"><span>${l}</span><strong>${fmt(burned(f))}</strong><span>kcal</span></div>`).join('')}</div>${btn('+ Log tennis or other activity','logActivity()')}<h2>This week</h2><div class="week">${w.map((d,i)=>{const done=data.sessions.some(s=>s.date===d),plan=data.days.filter(x=>x.wd.includes(i));
   return `<div class="${done?'done':''} ${d===t?'now':''}"><b>${WD[i]}</b><small>${done?'✓ Done':plan.length?esc(plan.map(p=>p.name).join(', ')):'Rest'}</small></div>`}).join('')}</div>
 <h2>Start a workout</h2>${data.days.map(d=>card(`<div class="row"><div><b>${esc(d.name)}</b><div class="muted">${d.ex.length} exercises</div></div>${btn('Start',`start('${d.id}')`)}</div>`)).join('')}
 <h2>Working sets by muscle</h2>${card(bars(MUSCLES.filter(m=>now[m]||was[m]).map(m=>[m,now[m]||0,`<small class="muted">(last week ${was[m]||0})</small>`]),'sets'))}`},
log(){if(!draft)return V.home();
 return `<div class="row"><h2>${esc(draft.title)}</h2>${btn('Discard','discard()','secondary small')}</div>
 <label>Date<input class="field" type="date" value="${esc(draft.date)}" onchange="draft.date=this.value;saveDraft()"></label>
 <datalist id="names">${names().map(n=>`<option value="${esc(n)}">`).join('')}</datalist>`
 +draft.ex.map((e,i)=>{const p=e.name&&lastOf(e.name,draft.editId),ws=p?working(p):[];
  const up=ws.length&&ws.every(x=>x.reps>=e.target&&x.rir!==0)&&ws.some(x=>x.kg>0);
  return card(`<div class="row"><input class="field grow" list="names" placeholder="Exercise name" value="${esc(e.name)}" onchange="rename(${i},this.value)">${btn('Remove',`dropEx(${i})`,'secondary small')}</div>
  <div class="row"><select class="field grow" onchange="draft.ex[${i}].muscle=this.value;saveDraft();render()">${options(MUSCLES,e.muscle)}</select><span class="muted">Target ${e.target} reps</span></div>
  ${ws.length?`<p class="notice">Last: ${ws.map(x=>`${x.kg} kg × ${x.reps}`).join(' · ')}${up?`<br><b class="accent">Target hit. Try a small weight increase.</b>`:''}</p>`:''}
  ${e.sets.map((s,j)=>`<div class="setrow">${['kg',e.muscle==='Cardio'?'min':'reps','left'].map((l,k)=>{const f=['kg','reps','rir'][k];return `<input type="number" step="any" min="0" inputmode="decimal" placeholder="${l}" aria-label="${f==='rir'?'Reps left in reserve':l}" value="${esc(s[f])}" oninput="draft.ex[${i}].sets[${j}].${f}=this.value;saveDraft()">`}).join('')}
  <label><input type="checkbox" ${s.warm?'checked':''} onchange="draft.ex[${i}].sets[${j}].warm=this.checked;saveDraft()">W</label>
  ${btn('✓',`tick(${i},${j})`,'small '+(s.done?'':'secondary'))}${btn('×',`dropSet(${i},${j})`,'secondary small')}</div>`).join('')}
  ${btn('+ Add set',`addSet(${i})`,'secondary small')}`)}).join('')
 +`<p class="notice">Columns: kg, reps, reps left in the tank, W = warm-up. Tap ✓ when a set is done. Only ticked sets are saved.</p>
 ${btn('+ Add exercise','addEx()','secondary')}
 <h2>From your watch</h2>${card(statFields('draft','saveDraft()',draft))}
 <label class="block">Notes<textarea class="field" oninput="draft.notes=this.value;saveDraft()">${esc(draft.notes)}</textarea></label>
 <label class="block"><input type="checkbox" ${draft.keep?'checked':''} onchange="draft.keep=this.checked;saveDraft()"> Save this exercise list to my plan</label>
 <p>${btn('Finish workout','finish()')}</p>`},
plan(){return `<h2>My workout plan</h2><datalist id="names">${names().map(n=>`<option value="${esc(n)}">`).join('')}</datalist>`+data.days.map((d,i)=>card(
 `<div class="row"><input class="field grow" aria-label="Workout name" value="${esc(d.name)}" onchange="data.days[${i}].name=this.value.trim()||'Workout';save();render()">${btn('Delete',`delDay(${i})`,'secondary small')}</div>
 <div class="chips">${WD.map((w,n)=>btn(w,`toggleDay(${i},${n})`,'small '+(d.wd.includes(n)?'':'secondary'))).join('')}</div>`
 +d.ex.map((e,j)=>`<div class="planrow"><input class="field" list="names" placeholder="Exercise" value="${esc(e.name)}" onchange="planEx(${i},${j},'name',this.value)">
 <select class="field" onchange="planEx(${i},${j},'muscle',this.value)">${options(MUSCLES,e.muscle)}</select>
 <input class="field" type="number" min="1" aria-label="Target reps or minutes" value="${e.target}" onchange="planEx(${i},${j},'target',this.value)">
 ${btn('↑',`moveEx(${i},${j})`,'secondary small')}${btn('×',`delPlanEx(${i},${j})`,'secondary small')}</div>`).join('')
 +btn('+ Add exercise',`data.days[${i}].ex.push({name:'',muscle:'Other',target:10});save();render()`,'secondary small'))).join('')+btn('+ New workout day','addDay()')},
history(){return '<h2>History</h2>'+(sorted().map(s=>card(`<details><summary><b>${esc(s.title)} · ${s.date}</b><div class="muted">${[fmt(volume(s))+' kg volume',summary(s)].filter(Boolean).join(' · ')}</div></summary>${s.exercises.map(e=>`<p><b>${esc(e.name)}</b><br>${e.sets.map(x=>`${x.kg} kg × ${x.reps}${x.warm?' (warm-up)':''}${x.rir!=null?` · ${x.rir} left`:''}`).join('<br>')}</p>`).join('')}<p class="notice">${esc(s.notes)}</p>${btn('Edit',`edit('${s.id}')`,'secondary small')} ${btn('Delete',`delSession('${s.id}')`,'secondary small')}</details>`)).join('')||card('No workouts yet.'))+'<h2>Tennis and other activities</h2>'+(data.activities.slice().sort((a,b)=>b.date.localeCompare(a.date)).map(x=>card(`<b>${esc(x.name)} · ${x.date}</b><p class="muted">${summary(x)}</p>${btn('Edit',`logActivity('${x.id}')`,'secondary small')} ${btn('Delete',`delActivity('${x.id}')`,'secondary small')}`)).join('')||card('None logged yet.'))},
progress(){const w=latestWeight(),h=data.profile.height,all=sorted().reverse(),ex=[...new Map(all.flatMap(s=>s.exercises.map(e=>[low(e.name),e.name]))).values()];
 if(!ex.includes(pick))pick=ex[0]||'';
 const since=range?iso(new Date(Date.now()-range*864e5)):'';
 const strength=all.filter(s=>s.date>=since).flatMap(s=>{const v=s.exercises.filter(e=>low(e.name)===low(pick)).flatMap(working).map(x=>x.reps>1?x.kg*(1+x.reps/30):x.kg);return v.length?[[s.date,Math.max(...v)]]:[]});
 const ws=data.weights.slice().sort((a,b)=>a.date.localeCompare(b.date));
 const avg=ws.map(x=>{const near=ws.filter(y=>{const d=(Date.parse(x.date)-Date.parse(y.date))/864e5;return d>=0&&d<7});return [x.date,near.reduce((n,y)=>n+y.kg,0)/near.length]}).filter(x=>x[0]>=since);
 const weeks=[...Array(12).keys()].reverse(),label=b=>weekDates(b)[0];
 return `<div class="chips">${[[30,'1 month'],[91,'3 months'],[0,'All time']].map(([d,t])=>btn(t,`range=${d};render()`,'small '+(range===d?'':'secondary'))).join('')}</div>
 <h2>Strength per exercise</h2>${card(`<select class="field" onchange="pick=names()[this.value];render()">${ex.map(n=>`<option value="${names().indexOf(n)}" ${n===pick?'selected':''}>${esc(n)}</option>`).join('')}</select>${line(strength)}<p class="notice">Estimated one-rep max in kg, from weight and reps. Heaviest weight lifted: ${Math.max(0,best(pick))} kg. Less accurate for high-rep sets.</p>`)}
 <h2>Body weight</h2>${card(`<div class="big">${w??'—'} kg</div><div class="muted">${w&&h?'BMI '+(w/(h/100)**2).toFixed(1):''}</div><input id="newWeight" class="field" type="number" step=".1" placeholder="Today's weight">${btn('Save','saveWeight()')}${line(avg)}<p class="notice">7-day average in kg.</p>`)}
 <h2>Training days per week</h2>${card(line(weeks.map(b=>[label(b),trained(b)]),data.profile.target,0)+'<p class="notice">Last 12 weeks. The dashed line is your target.</p>')}
 <h2>Sets per muscle per week</h2>${card(`<select class="field" onchange="muscle=this.value;render()">${options(MUSCLES,muscle)}</select>${line(weeks.map(b=>[label(b),muscleSets(b)[muscle]||0]),null,0)}<p class="notice">Working sets, last 12 weeks.</p>`)}`},
calendar(){const m=new Date(new Date().getFullYear(),new Date().getMonth()+offset,1,12),n=new Date(m.getFullYear(),m.getMonth()+1,0).getDate();
 const days=[...Array(n)].map((_,i)=>iso(new Date(m.getFullYear(),m.getMonth(),i+1,12))),done=new Set(data.sessions.map(s=>s.date)),other=new Set(data.activities.map(x=>x.date));
 const list=data.sessions.filter(s=>s.date===day);
 return `<div class="row">${btn('‹','offset--;render()','secondary')}<h2>${m.toLocaleDateString('en-GB',{month:'long',year:'numeric'})}</h2>${btn('›','offset++;render()','secondary')}</div>
 <div class="cal">${WD.map(d=>`<small>${d}</small>`).join('')}${'<span></span>'.repeat((m.getDay()+6)%7)}${days.map((d,i)=>`<button class="${done.has(d)?'done':other.has(d)?'other':d<today()?'missed':''} ${d===today()?'now':''}" onclick="day='${d}';render()">${i+1}${other.has(d)?'<i>●</i>':''}</button>`).join('')}</div>
 <p class="notice">Orange: gym. Blue: tennis or other. A dot means an activity was logged. Grey: nothing. ${days.filter(d=>done.has(d)).length} gym day(s), ${fmt(burned(d=>days.includes(d)))} kcal this month. Tap a day for details.</p>
 ${day?card(`<b>${day}</b>${list.map(s=>`<p>${esc(s.title)} ${summary(s)}<br><span class="muted">${s.exercises.map(e=>esc(e.name)).join(' · ')}</span></p>`).join('')}${data.activities.filter(x=>x.date===day).map(x=>`<p>${esc(x.name)} ${summary(x)}</p>`).join('')}<p><b>${fmt(burned(d=>d===day))} kcal burned</b></p>${btn('+ Log activity','logActivity()','secondary small')}`):''}`},
settings(){const p=data.profile,f=(id,l,v)=>`<label class="block">${l}<input class="field" id="${id}" value="${esc(v)}" ${id==='goal'?'':'type="number"'}></label>`;
 return `<h2>People</h2>${card(`<p>Current: <b>${esc(person().name)}</b>. Each person has a separate plan, history and backup.</p>${btn('+ Add person','addPerson()')} ${btn('Rename','renamePerson()','secondary')} ${people.current==='me'?'':btn('Delete person','delPerson()','secondary')}`)}
 <h2>Profile</h2>${card(f('height','Height (cm)',p.height)+f('baseline','Starting weight (kg)',p.baseline)+f('goal','Goal',p.goal)+f('target','Training days per week (1–7)',p.target)+f('rest','Rest timer in seconds (0 = off)',p.rest)+btn('Save profile','saveProfile()')+`<label class="block"><input type="checkbox" ${p.dog?'checked':''} onchange="data.profile.dog=this.checked;save();render()"> Dachshund theme 🐾</label>`)}
 <h2>Backup</h2>${card(`${btn('Export backup','backup()')} ${btn('Import backup',"$('importFile').click()",'secondary')} <p>${btn('Reset this person\'s data','resetData()','secondary')}</p>`)}`}};
function render(){
 $('who').innerHTML=people.list.map(p=>`<option value="${p.id}" ${p.id===people.current?'selected':''}>${esc(p.name)}</option>`).join('');
 document.body.classList.toggle('pup',!!data.profile.dog);
 $('app').innerHTML=V[view]()+(data.profile.dog&&view!=='home'?DOG:'');
 document.querySelectorAll('.tab').forEach(t=>t.classList.toggle('active',t.dataset.v===view))}
function go(v){view=v;render();scrollTo(0,0)}
const redraw=()=>{saveDraft();render()};

/* ---------- workout ---------- */
const emptySet=()=>({kg:'',reps:'',rir:'',warm:false,done:false});
const fill=name=>{const p=lastOf(name);return p&&p.sets.length?p.sets.map(x=>({...emptySet(),kg:x.kg,reps:x.reps,warm:x.warm})):[emptySet()]};
const replaceOK=()=>!draft||confirm('Discard the unfinished workout?');
function start(id){
 if(draft&&!draft.editId&&draft.type===id)return go('log');
 if(!replaceOK())return;const d=data.days.find(d=>d.id===id);
 draft={type:id,title:d.name,date:today(),notes:'',keep:false,ex:d.ex.map(e=>({...e,sets:fill(e.name)}))};saveDraft();go('log')}
function edit(id){
 if(!replaceOK())return;const s=data.sessions.find(s=>s.id===id),d=data.days.find(d=>d.id===s.type);
 draft={...stats(s),editId:id,type:s.type,title:s.title,date:s.date,notes:s.notes,keep:false,ex:s.exercises.map(e=>({name:e.name,muscle:e.muscle,target:d?.ex.find(x=>low(x.name)===low(e.name))?.target||10,sets:e.sets.map(x=>({...x,rir:x.rir??'',done:true}))}))};saveDraft();go('log')}
function discard(){if(confirm('Discard these unsaved changes?')){draft=null;saveDraft();stopTimer();go('home')}}
function rename(i,v){const e=draft.ex[i];e.name=names().find(n=>low(n)===low(v))||v.trim();
 const p=e.name&&lastOf(e.name);e.muscle=p?p.muscle:libMuscle(e.name);
 if(e.sets.every(s=>s.kg===''&&s.reps===''))e.sets=fill(e.name);redraw()}
function addEx(){draft.ex.push({name:'',muscle:'Other',target:10,sets:[emptySet()]});redraw()}
function dropEx(i){if(confirm('Remove this exercise from the workout?')){draft.ex.splice(i,1);redraw()}}
function addSet(i){const s=draft.ex[i].sets;s.push({...emptySet(),...(s.length?{kg:s.at(-1).kg,reps:s.at(-1).reps}:{})});redraw()}
function dropSet(i,j){draft.ex[i].sets.splice(j,1);redraw()}
function tick(i,j){const s=draft.ex[i].sets[j];s.done=!s.done;if(s.done&&data.profile.rest){timerEnd=Date.now()+data.profile.rest*1000;clock()}redraw()}
function stopTimer(){timerEnd=0;$('timer').hidden=true}
function clock(){if(!timerEnd)return;const left=Math.ceil((timerEnd-Date.now())/1000);$('timer').hidden=false;
 $('timer').textContent=left>0?`Rest ${Math.floor(left/60)}:${String(left%60).padStart(2,'0')} · tap to skip`:(data.profile.dog?'🐾 ':'')+'Rest over. Next set!';
 if(left<-5)stopTimer()}
setInterval(clock,500);
function finish(){try{
 let skipped=0;
 const ex=draft.ex.map(e=>{const sets=e.sets.filter(s=>{if(!s.done&&(s.kg!==''||s.reps!==''))skipped++;return s.done}).map(s=>{
   const kg=s.kg===''&&['Cardio','Core'].includes(e.muscle)?0:s.kg===''?NaN:Number(s.kg),reps=Number(s.reps),rir=s.rir===''?null:Number(s.rir);
   if(!num(kg,0,2000)||!num(reps,1,1000)||!Number.isInteger(reps)||rir!==null&&!num(rir,0,10))throw Error('Check the ticked sets for '+(e.name||'an exercise')+': weight, whole-number reps, and 0–10 reps left.');
   return {kg,reps,warm:s.warm,rir}});return {name:e.name.trim(),muscle:e.muscle,sets}}).filter(e=>e.sets.length);
 if(ex.some(e=>!e.name))throw Error('Enter exercise names.');
 if(!dateOK(draft.date)||!ex.some(e=>working(e).length))throw Error('Enter a date and tick at least one working set.');
 if(skipped&&!confirm(skipped+' unticked set(s) will not be saved. Finish anyway?'))return;
 const prs=ex.filter(e=>{const b=best(e.name,draft.editId);return b>=0&&working(e).some(x=>x.kg>b)}).map(e=>e.name);
 const s={...readStats(draft),id:draft.editId||uid(),type:draft.type,title:draft.title,date:draft.date,notes:draft.notes,exercises:ex};
 const days=data.days.map(d=>d.id===draft.type&&draft.keep?{...d,ex:draft.ex.filter(e=>e.name.trim()).map(e=>({name:e.name.trim(),muscle:e.muscle,target:e.target}))}:d);
 if(!commit({...data,days,sessions:[s,...data.sessions.filter(x=>x.id!==s.id)]}))return;
 draft=null;saveDraft();stopTimer();go('home');if(prs.length)alert((data.profile.dog?'🌭🐾 Top dog! ':'')+'New personal record: '+prs.join(', '));
}catch(e){alert(e.message)}}
function delSession(id){if(confirm('Delete this workout permanently?')){commit({...data,sessions:data.sessions.filter(s=>s.id!==id)});if(draft?.editId===id){draft=null;saveDraft()}render()}}

/* ---------- plan ---------- */
function addDay(){data.days.push({id:uid(),name:'New workout',wd:[],ex:[]});save();render()}
function delDay(i){if(confirm('Delete this workout day? Past history is kept.')){data.days.splice(i,1);save();render()}}
function toggleDay(i,n){const w=data.days[i].wd,k=w.indexOf(n);k<0?w.push(n):w.splice(k,1);save();render()}
function planEx(i,j,f,v){const e=data.days[i].ex[j];
 if(f==='name'){e.name=names().find(n=>low(n)===low(v))||v.trim();if(e.muscle==='Other')e.muscle=libMuscle(e.name)}
 else if(f==='target')e.target=num(Number(v),1,1000)?Number(v):10;else e.muscle=v;
 save();render()}
function moveEx(i,j){const x=data.days[i].ex;if(j){[x[j-1],x[j]]=[x[j],x[j-1]];save();render()}}
function delPlanEx(i,j){if(confirm('Remove this exercise from the plan?')){data.days[i].ex.splice(j,1);save();render()}}

/* ---------- profile, people, backup ---------- */
function saveWeight(){const v=Number($('newWeight').value);if(!num(v,20,300))return alert('Enter a valid weight in kg.');
 if(commit({...data,weights:[{date:today(),kg:v},...data.weights.filter(w=>w.date!==today())]}))render()}
function saveProfile(){const n=id=>$(id).value===''?null:Number($(id).value),h=n('height'),b=n('baseline'),t=n('target'),r=n('rest');
 if(h!==null&&!num(h,50,250)||b!==null&&!num(b,20,300)||!num(t,1,7)||!Number.isInteger(t)||!num(r,0,600))return alert('Check height, weight, days (1–7) and rest (0–600).');
 if(commit({...data,profile:{...data.profile,height:h,baseline:b,target:t,rest:r,goal:$('goal').value.trim()}})){alert('Saved.');render()}}
function switchPerson(id){stopTimer();pick=day='';offset=0;people.current=id;write('forgePeople',people);load();go('home')}
function addPerson(){const n=prompt('Name of the new person')?.trim();if(!n)return;const id=uid();people.list.push({id,name:n.slice(0,30)});switchPerson(id)}
function renamePerson(){const n=prompt('New name',person().name)?.trim();if(n){person().name=n.slice(0,30);write('forgePeople',people);render()}}
function delPerson(){if(!confirm(`Permanently delete ${person().name} and all their records?`))return;
 localStorage.removeItem(key());localStorage.removeItem(key()+'_draft');people.list=people.list.filter(p=>p.id!==people.current);switchPerson('me')}
function backup(){const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'})),a=document.createElement('a');
 a.href=url;a.download=`forge-${person().name.replace(/[^\w-]+/g,'_')}-${today()}.json`;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
 data.profile.lastBackup=today();save();render()}
$('importFile').addEventListener('change',async e=>{const f=e.target.files[0];if(!f)return;try{
 if(f.size>2e7)throw Error('Backup too large.');const next=normalize(JSON.parse(await f.text()));
 if(confirm(`Replace ${person().name}'s records with ${next.sessions.length} workout(s)?`)&&commit(next)){draft=null;saveDraft();go('home');alert('Backup restored.')}
}catch(err){alert('Import failed: '+err.message)}finally{e.target.value=''}});
function resetData(){if(confirm(`Permanently delete ${person().name}'s records? Export a backup first.`)&&commit(blank())){draft=null;saveDraft();go('home')}}
load();render();
if('serviceWorker'in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('./sw.js').catch(e=>console.warn(e));
