// FORGE Upgrade 8 — smart weekly planner
(function(){
 const $=s=>document.querySelector(s);
 let weekOffset=0;
 const pad=n=>String(n).padStart(2,'0');
 const key=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
 const parse=k=>{const [y,m,d]=k.split('-').map(Number);return new Date(y,m-1,d,12);};
 const addDays=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x;};
 const monday=d=>addDays(new Date(d.getFullYear(),d.getMonth(),d.getDate(),12),-((d.getDay()+6)%7));
 const safe=s=>String(s??'').replace(/[&<>\"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;'}[c]));
 function coachDay(date){const p=db.coachProgram;if(!p?.active||!p.startDate)return null;const diff=Math.floor((parse(key(date))-parse(p.startDate))/86400000);if(diff<0||diff>=14)return null;const plan=p.plan||null;return plan?.length?plan[diff%plan.length]:null;}
 function scheduled(date){return (db.schedule||[]).filter(x=>x.date===key(date)).map(x=>db.routines.find(r=>r.id===x.routineId)?.name||'Scheduled routine');}
 function dayInfo(date){const routines=scheduled(date),coach=coachDay(date);if(coach?.type==='REST')return {name:routines.length?'Recovery day · routine also scheduled':'Rest / recovery',kind:'RECOVERY',rest:true};if(routines.length)return {name:routines.join(', '),kind:'SCHEDULED',rest:false};if(coach)return {name:coach.name||'Training',kind:'COACH PLAN',rest:false};return {name:'No session planned',kind:'OPEN',rest:false};}
 function renderPlanner(){
  const page=$('#plannerPage');if(!page)return;let panel=$('#smartPlanner');
  if(!panel){panel=document.createElement('section');panel.id='smartPlanner';panel.className='smart-planner panel';const anchor=$('#coachProgramPanel')||$('#scheduleList');anchor.insertAdjacentElement('afterend',panel);}
  const start=monday(new Date());start.setDate(start.getDate()+weekOffset*7);const dates=Array.from({length:7},(_,i)=>addDays(start,i));
  const today=key(new Date());const todayInfo=dayInfo(new Date());
  const days=dates.map(d=>{const k=key(d),info=dayInfo(d),done=db.sessions.some(s=>s.date===k);return `<article class=\"smart-day ${k===today?'is-today':''} ${info.rest?'is-rest':''} ${done?'is-done':''}\"><div class=\"smart-day-top\"><b>${d.toLocaleDateString(undefined,{weekday:'short'})}</b><small>${pad(d.getDate())}/${pad(d.getMonth()+1)}</small></div><strong>${safe(info.name)}</strong><span>${info.kind}${done?' · COMPLETED':''}</span></article>`;}).join('');
  const upcoming=dates.map(d=>({date:d,info:dayInfo(d)})).find(x=>key(x.date)>=today&&x.info.kind!=='OPEN');
  const message=todayInfo.rest?'Today is marked for recovery. Keep it as a recovery day.':todayInfo.kind!=='OPEN'?'Today: '+todayInfo.name:upcoming?'Next planned session: '+upcoming.info.name+' · '+upcoming.date.toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'short'}):'No upcoming sessions are scheduled. Add a routine or activate your coach programme.';
  panel.innerHTML=`<div class=\"section-heading\"><h2>Smart weekly planner</h2><span>YOUR NEXT 7 DAYS</span></div><div class=\"smart-focus\"><small>UP NEXT</small><b>${safe(message)}</b><p>In-app planning only. FORGE does not send background push notifications.</p></div><div class=\"smart-week-controls\"><button class=\"mini-btn\" id=\"smartPrev\" aria-label=\"Previous week\">‹</button><b>${dates[0].toLocaleDateString(undefined,{day:'numeric',month:'short'})} – ${dates[6].toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'})}</b><button class=\"mini-btn\" id=\"smartNext\" aria-label=\"Next week\">›</button></div><div class=\"smart-days\">${days}</div><button class=\"secondary full\" id=\"smartToday\">BACK TO THIS WEEK</button><p class=\"muted smart-note\">Coach-programme days and recovery days are shown as provided. This view does not change your coach’s plan. Use “Add” below to schedule your own saved routines.</p>`;
  $('#smartPrev').onclick=()=>{weekOffset--;renderPlanner();};$('#smartNext').onclick=()=>{weekOffset++;renderPlanner();};$('#smartToday').onclick=()=>{weekOffset=0;renderPlanner();};
 }
 const previousRender=render;render=function(){previousRender();renderPlanner();};
 renderPlanner();
})();