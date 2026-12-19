// FORGE Upgrade 7 — detailed progress dashboard
(function(){
 const $=s=>document.querySelector(s);
 const done=e=>(e.sets||[]).filter(x=>x.done);
 function renderPanel(){
  const all=db.sessions.flatMap(s=>(s.exercises||[]).map(e=>({session:s,entry:e})));
  const page=$('#progressPage');if(!page)return;
  let panel=$('#progressInsights');
  if(!panel){panel=document.createElement('section');panel.id='progressInsights';panel.className='progress-insights';const anchor=$('#workoutIntelligence');(anchor||page.querySelector('.stats-grid')).insertAdjacentElement('afterend',panel);}
  const now=new Date(),weeks=[];
  for(let w=3;w>=0;w--){const end=new Date(now);end.setDate(now.getDate()-w*7);const start=new Date(end);start.setDate(end.getDate()-6);const keys=[];for(let d=new Date(start);d<=end;d.setDate(d.getDate()+1))keys.push(d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'));const sessions=db.sessions.filter(s=>keys.includes(s.date));weeks.push({label:'W'+(4-w),sessions:sessions.length,sets:sessions.reduce((n,s)=>n+(s.exercises||[]).reduce((a,e)=>a+done(e).length,0),0)});}
  const maxSessions=Math.max(1,...weeks.map(w=>w.sessions));
  const chart=weeks.map(w=>'<div class="progress-week"><b>'+w.sessions+'</b><div class="progress-week-track"><i style="height:'+Math.max(4,w.sessions/maxSessions*100)+'%"></i></div><small>'+w.label+'</small><span>'+w.sets+' sets</span></div>').join('');
  const muscle={};all.forEach(({entry})=>{const n=done(entry).length;if(!n)return;const ex=db.exercises.find(x=>x.id===entry.exerciseId);const name=ex?.muscle||'Other';muscle[name]=(muscle[name]||0)+n;});
  const muscleRows=Object.entries(muscle).sort((a,b)=>b[1]-a[1]);const maxMuscle=Math.max(1,...muscleRows.map(x=>x[1]));
  const muscleHTML=muscleRows.length?muscleRows.map(([name,count])=>'<div class="muscle-row"><div><b>'+name.replace(/[&<>\"]/g,'')+'</b><span>'+count+' sets</span></div><div class="muscle-track"><i style="width:'+(count/maxMuscle*100)+'%"></i></div></div>').join(''):'<div class="empty">Complete and save workouts to see muscle-group statistics.</div>';
  const records={};all.forEach(({entry})=>{const ex=db.exercises.find(x=>x.id===entry.exerciseId);if(!ex)return;done(entry).filter(set=>set.type!=="Warm-up").forEach(set=>{const weight=Number(set.weight)||0,reps=Number(set.reps)||0;if(!records[ex.id]||weight>records[ex.id].weight||(weight===records[ex.id].weight&&reps>records[ex.id].reps))records[ex.id]={name:ex.name,weight,reps,date:entry.session.date||"",unit:set.unit||"reps",perSide:!!set.perSide};});});
  const prs=Object.values(records).sort((a,b)=>b.weight-a.weight||b.reps-a.reps).slice(0,8);
  const recordHTML=prs.length?prs.map(r=>'<div class="record-row"><div><b>'+r.name.replace(/[&<>\"]/g,'')+'</b><small>'+(r.reps||"—")+' '+(r.unit==="seconds"?(r.perSide?"sec/side":"sec"):(r.perSide?"reps/side":"reps"))+' · '+(r.date||"date not recorded")+'</small></div><strong>'+(r.weight>0?r.weight+' '+(db.profile.unit||'kg'):'Bodyweight')+'</strong></div>').join(''):'<div class="empty">Your completed exercise records will appear here.</div>';
  const total=all.reduce((n,x)=>n+done(x.entry).length,0);
  panel.innerHTML='<div class="section-heading"><h2>Progress dashboard</h2><span>LAST 4 WEEKS</span></div><div class="panel"><div class="progress-metrics"><div><b>'+db.sessions.length+'</b><small>TOTAL SESSIONS</small></div><div><b>'+total+'</b><small>COMPLETED SETS</small></div><div><b>'+Object.keys(records).length+'</b><small>EXERCISES LOGGED</small></div></div><div class="progress-week-chart">'+chart+'</div><p class="muted progress-footnote">Weekly totals use the most recent 28 days, grouped into rolling 7-day periods.</p></div><div class="panel progress-subpanel"><div class="section-heading"><h2>Sets by muscle group</h2><span>ALL TIME</span></div>'+muscleHTML+'</div><div class="panel progress-subpanel"><div class="section-heading"><h2>Top exercise records</h2><span>ALL TIME</span></div>'+recordHTML+'<p class="muted progress-footnote">Records show the highest completed working-set load per exercise; reps or seconds break ties. Warm-up sets are excluded.</p></div>';
 }
 const baseRender=render;render=function(){baseRender();renderPanel();};
 renderPanel();
})();