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

 // Build 27.1 — monthly workout calendar.
 let monthOffset=0;
 function renderWorkoutMonth(){
  const page=$('#plannerPage');if(!page)return;
  let panel=$('#forgeWorkoutCalendar');
  if(!panel){panel=document.createElement('section');panel.id='forgeWorkoutCalendar';panel.className='panel forge-month-calendar';const anchor=$('#smartPlanner');if(anchor)anchor.insertAdjacentElement('afterend',panel);else page.prepend(panel);}
  const first=new Date();first.setDate(1);first.setMonth(first.getMonth()+monthOffset);
  const start=monday(first),today=key(new Date());
  const monthLabel=first.toLocaleDateString(undefined,{month:'long',year:'numeric'});
  const cells=Array.from({length:42},(_,index)=>{const date=addDays(start,index),k=key(date),inMonth=date.getMonth()===first.getMonth(),sessions=(db.sessions||[]).filter(s=>s.date===k),info=dayInfo(date),scheduledToday=(db.schedule||[]).some(x=>x.date===k),coach=coachDay(date),rest=!!info.rest;
   const classes=['forge-calendar-day',inMonth?'':'outside-month',k===today?'is-today':'',sessions.length?'has-workout':'',rest&&!sessions.length?'is-rest':'',scheduledToday||coach?'is-planned':''].filter(Boolean).join(' ');
   const marker=sessions.length?'<i class="forge-calendar-dot done"></i>':rest?'<i class="forge-calendar-dot rest"></i>':scheduledToday||coach?'<i class="forge-calendar-dot planned"></i>':'';
   return '<button type="button" class="'+classes+'" data-calendar-date="'+k+'" aria-label="'+k+(sessions.length?', '+sessions.length+' completed workouts':'')+'"><b>'+date.getDate()+'</b>'+marker+'</button>';
  }).join('');
  panel.innerHTML='<div class="section-heading"><h2>Workout calendar</h2><span>MONTH VIEW</span></div><div class="forge-calendar-controls"><button type="button" class="mini-btn" id="forgeMonthPrev" aria-label="Previous month">‹</button><b>'+monthLabel+'</b><button type="button" class="mini-btn" id="forgeMonthNext" aria-label="Next month">›</button></div><div class="forge-calendar-grid forge-calendar-weekdays">'+['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(d=>'<span>'+d+'</span>').join('')+'</div><div class="forge-calendar-grid">'+cells+'</div><div class="forge-calendar-legend"><span><i class="forge-calendar-dot done"></i> Completed</span><span><i class="forge-calendar-dot planned"></i> Planned</span><span><i class="forge-calendar-dot rest"></i> Recovery</span></div><button type="button" class="secondary full" id="forgeMonthToday">BACK TO THIS MONTH</button><p class="muted forge-calendar-note">Completed workouts are taken from your saved history. Planned and recovery days follow your existing planner and coach programme.</p>';
  $('#forgeMonthPrev').onclick=()=>{monthOffset--;renderWorkoutMonth();};
  $('#forgeMonthNext').onclick=()=>{monthOffset++;renderWorkoutMonth();};
  $('#forgeMonthToday').onclick=()=>{monthOffset=0;renderWorkoutMonth();};
  panel.querySelectorAll('[data-calendar-date]').forEach(button=>button.onclick=()=>{
   const k=button.dataset.calendarDate,date=parse(k),sessions=(db.sessions||[]).filter(s=>s.date===k),info=dayInfo(date);
   if(sessions.length){
    modal('<div class="eyebrow">WORKOUTS · '+k+'</div><h2>'+sessions.length+' completed workout'+(sessions.length===1?'':'s')+'</h2>'+sessions.map((s,index)=>'<button type="button" class="secondary full" data-calendar-session="'+safe(s.id)+'">'+safe(s.name||'Workout')+' · '+(s.exercises||[]).length+' exercises</button>').join('')+'<button type="button" class="secondary full" id="forgeCalendarClose">CLOSE</button>');
    panel.querySelectorAll('[data-calendar-session]').forEach(()=>{});
    document.querySelectorAll('[data-calendar-session]').forEach(b=>b.onclick=()=>openSavedSession(b.dataset.calendarSession));
    const close=$('#forgeCalendarClose');if(close)close.onclick=closeModal;
   }else{
    const label=info.rest?'Recovery day':info.kind==='OPEN'?'No workout recorded or planned':info.name;
    modal('<div class="eyebrow">CALENDAR · '+k+'</div><h2>'+safe(label)+'</h2><p class="muted">'+(info.rest?'This date is marked for recovery in your coach plan.':info.kind==='OPEN'?'There is no saved workout for this date.':safe(info.kind)+' · '+safe(info.name))+'</p><button type="button" class="secondary full" id="forgeCalendarClose">CLOSE</button>');
    const close=$('#forgeCalendarClose');if(close)close.onclick=closeModal;
   }
  });
 }

 const previousRender=render;render=function(){previousRender();renderPlanner();renderWorkoutMonth();};
 renderPlanner();renderWorkoutMonth();
})();