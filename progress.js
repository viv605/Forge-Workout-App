// FORGE Upgrade 7 — detailed progress dashboard
(function(){
 const $=s=>document.querySelector(s);
 const completed=e=>(e?.sets||[]).filter(set=>set.done);
 const working=e=>completed(e).filter(set=>set.type!=="Warm-up");
 const pad=n=>String(n).padStart(2,"0");
 const dateKey=d=>d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
 const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 function recordLabel(record){
  const quantity=record.quantity+" "+(record.unit==="seconds"?(record.perSide?"sec/side":"sec"):(record.perSide?"reps/side":"reps"));
  return quantity+" · "+(record.date||"date not recorded");
 }
 function renderPanel(){
  const sessions=Array.isArray(db.sessions)?db.sessions:[];
  const exercises=Array.isArray(db.exercises)?db.exercises:[];
  const all=sessions.flatMap(session=>(session.exercises||[]).map(entry=>({session,entry})));
  const page=$("#progressPage");if(!page)return;
  let panel=$("#progressInsights");
  if(!panel){panel=document.createElement("section");panel.id="progressInsights";panel.className="progress-insights";const anchor=$("#workoutIntelligence");(anchor||page.querySelector(".stats-grid")).insertAdjacentElement("afterend",panel);}

  // Four consecutive seven-day windows, ending today. Summary cards use this same 28-day period.
  const today=new Date(),todayStart=new Date(today.getFullYear(),today.getMonth(),today.getDate(),12);
  const weeks=[];
  for(let w=3;w>=0;w--){
   const end=new Date(todayStart);end.setDate(todayStart.getDate()-w*7);
   const start=new Date(end);start.setDate(end.getDate()-6);
   const startKey=dateKey(start),endKey=dateKey(end);
   const weekSessions=sessions.filter(session=>session.date>=startKey&&session.date<=endKey);
   const weekSets=weekSessions.reduce((n,session)=>n+(session.exercises||[]).reduce((a,entry)=>a+completed(entry).length,0),0);
   const shortDate=d=>d.toLocaleDateString(undefined,{day:"numeric",month:"short"});
   const sameMonth=start.getMonth()===end.getMonth()&&start.getFullYear()===end.getFullYear();
   const label=sameMonth?start.getDate()+"–"+end.getDate()+" "+end.toLocaleDateString(undefined,{month:"short"}):shortDate(start)+"–"+shortDate(end);
   weeks.push({label,startKey,endKey,sessions:weekSessions.length,sets:weekSets});
  }
  const periodStart=weeks[0].startKey,periodEnd=weeks[weeks.length-1].endKey;
  const recentSessions=sessions.filter(session=>session.date>=periodStart&&session.date<=periodEnd);
  const recentSets=recentSessions.reduce((n,session)=>n+(session.exercises||[]).reduce((a,entry)=>a+completed(entry).length,0),0);
  const recentExerciseIds=new Set(recentSessions.flatMap(session=>(session.exercises||[]).filter(entry=>completed(entry).length).map(entry=>entry.exerciseId)));
  const maxSessions=Math.max(1,...weeks.map(week=>week.sessions));
  const chart=weeks.map(week=>{
   const height=Math.max(4,Math.round(week.sessions/maxSessions*100));
   const description=week.label+" · "+week.sessions+" workouts · "+week.sets+" completed sets";
   return '<div class="progress-week" title="'+esc(description)+'" aria-label="'+esc(description)+'"><b>'+week.sessions+'</b><div class="progress-week-track"><i style="height:'+height+'%"></i></div><small>'+esc(week.label)+'</small><span>'+week.sets+' sets</span></div>';
  }).join("");

  // Muscle totals are all-time completed sets (including warm-up sets).
  const muscle={};
  all.forEach(({entry})=>{
   const count=completed(entry).length;if(!count)return;
   const exercise=exercises.find(item=>item.id===entry.exerciseId);
   const name=exercise?.muscle||"Other";
   muscle[name]=(muscle[name]||0)+count;
  });
  const muscleRows=Object.entries(muscle).sort((a,b)=>b[1]-a[1]);
  const maxMuscle=Math.max(1,...muscleRows.map(row=>row[1]));
  const muscleHTML=muscleRows.length?muscleRows.map(([name,count])=>
   '<div class="muscle-row"><div><b>'+esc(name)+'</b><span>'+count+' sets</span></div><div class="muscle-track"><i style="width:'+(count/maxMuscle*100)+'%"></i></div></div>'
  ).join(""):'<div class="empty">Complete and save workouts to see muscle-group statistics.</div>';

  // One highest working-set result per exercise and measurement type. Reps and seconds are never compared.
  const records={};
  all.forEach(({session,entry})=>{
   const exercise=exercises.find(item=>item.id===entry.exerciseId);if(!exercise)return;
   working(entry).forEach(set=>{
    const quantity=Number(set.reps)||0,weight=Number(set.weight)||0;
    if(quantity<=0)return;
    const unit=set.unit==="seconds"?"seconds":"reps",perSide=!!set.perSide;
    const key=[exercise.id,unit,perSide?"side":"total"].join("|");
    const candidate={id:exercise.id,name:exercise.name,weight,quantity,date:session.date||"",unit,perSide};
    const current=records[key];
    if(!current||candidate.weight>current.weight||(candidate.weight===current.weight&&candidate.quantity>current.quantity))records[key]=candidate;
   });
  });
  const prs=Object.values(records).sort((a,b)=>b.date.localeCompare(a.date)||a.name.localeCompare(b.name)).slice(0,8);
  const recordHTML=prs.length?prs.map(record=>
   '<div class="record-row"><div><b>'+esc(record.name)+'</b><small>'+esc(recordLabel(record))+'</small></div><strong>'+(record.weight>0?record.weight+' '+esc(db.profile.unit||"kg"):'Bodyweight')+'</strong></div>'
  ).join(""):'<div class="empty">Your completed exercise records will appear here.</div>';

  panel.innerHTML=
   '<div class="section-heading"><h2>Progress dashboard</h2><span>LAST 28 DAYS</span></div>'+
   '<div class="panel"><div class="progress-metrics">'+
    '<div><b>'+recentSessions.length+'</b><small>WORKOUTS · 28 DAYS</small></div>'+
    '<div><b>'+recentSets+'</b><small>COMPLETED SETS · 28 DAYS</small></div>'+
    '<div><b>'+recentExerciseIds.size+'</b><small>EXERCISES TRAINED · 28 DAYS</small></div>'+
   '</div><div class="progress-chart-heading"><b>WEEKLY ACTIVITY</b><span>OLDEST → NEWEST</span></div><div class="progress-week-chart">'+chart+'</div>'+
   '<p class="muted progress-footnote">Set totals include completed warm-up sets. Each bar covers one seven-day period; summary cards and weekly bars use the same last-28-days window.</p></div>'+
   '<div class="panel progress-subpanel"><div class="section-heading"><h2>Sets by muscle group</h2><span>ALL TIME</span></div>'+muscleHTML+
   '<p class="muted progress-footnote">Counts all completed sets, including sets marked as warm-ups.</p></div>'+
   '<div class="panel progress-subpanel"><div class="section-heading"><h2>Latest exercise records</h2><span>ALL TIME</span></div>'+recordHTML+
   '<p class="muted progress-footnote">Highest completed working-set load per exercise and measurement type. Reps and seconds are kept separate; warm-up sets are excluded.</p></div>';
 }
 const baseRender=render;render=function(){baseRender();renderPanel();};
 renderPanel();
})();