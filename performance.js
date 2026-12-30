// FORGE Upgrade 10 — personal records and performance centre
(function(){
 const $=s=>document.querySelector(s);
 const clean=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function entries(sessions=db.sessions){
  const rows=[];
  (sessions||[]).forEach(session=>(session.exercises||[]).forEach(entry=>{
   const ex=db.exercises.find(x=>x.id===entry.exerciseId);if(!ex)return;
   (entry.sets||[]).filter(set=>set.done&&set.type!=="Warm-up").forEach(set=>{
    const weight=Number(set.weight)||0,reps=Number(set.reps)||0;
    if(reps>0)rows.push({exerciseId:ex.id,name:ex.name,muscle:ex.muscle||'Other',weight,reps,date:session.date||'',session:session.name||'Workout',unit:set.unit||'reps',perSide:!!set.perSide});
   });
  }));
  return rows.sort((a,b)=>a.date.localeCompare(b.date));
 }
 function recordsFor(rows){
  const grouped={};
  rows.forEach(row=>{
   const key=[row.exerciseId,row.unit,!!row.perSide].join("|");
   const list=grouped[key]||(grouped[key]=[]);
   const previous=list[list.length-1];
   const improved=!previous||(row.weight>previous.weight)||(row.weight===previous.weight&&row.reps>previous.reps);
   if(improved)list.push({...row});
  });
  return grouped;
 }
 function quantityLabel(r){return r.reps+" "+(r.unit==="seconds"?(r.perSide?"sec/side":"sec"):(r.perSide?"reps/side":"reps"));}
 // Compare the same exercise, unit and side convention as the progress page.
 window.forgeSessionRecords=function(saved){
  const prior=recordsFor(entries());
  const current=recordsFor(entries([saved]));
  const records=[];
  for(const [key,track] of Object.entries(current)){
   const best=track[track.length-1],old=prior[key]?.[prior[key].length-1];
   if(!old||best.weight>old.weight||(best.weight===old.weight&&best.reps>old.reps)){
    records.push({name:best.name,weight:best.weight,quantity:quantityLabel(best)});
   }
  }
  return records;
 };
 function renderCentre(){
  const page=$('#progressPage');if(!page)return;
  let panel=$('#performanceCentre');
  if(!panel){panel=document.createElement('section');panel.id='performanceCentre';panel.className='performance-centre';const anchor=$('#milestonePanel')||$('#progressInsights')||page.querySelector('.stats-grid');anchor.insertAdjacentElement('afterend',panel);}
  const rows=entries(),grouped=recordsFor(rows),ids=[...new Set(rows.map(row=>row.exerciseId))];
  const options=db.exercises.slice().sort((a,b)=>a.name.localeCompare(b.name)).map(e=>'<option value="'+clean(e.id)+'">'+clean(e.name)+'</option>').join('');
  const selected=panel.querySelector('#prExercise')?.value||ids[0]||db.exercises[0]?.id||'';
  const allRecords=Object.values(grouped).map(list=>list[list.length-1]).sort((a,b)=>b.date.localeCompare(a.date));
  const best=allRecords[0];
  const total=ids.length;const todayKey=(()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');})();
  const recent=allRecords.slice(0,5).map(r=>'<div class="pr-record-row"><div><b>'+clean(r.name)+'</b><small>'+clean(r.date)+' · '+quantityLabel(r)+'</small></div><strong>'+(r.weight>0?r.weight+' '+clean(db.profile.unit||'kg'):'Bodyweight')+'</strong></div>').join('');
  panel.innerHTML='<div class="section-heading"><h2>Performance centre</h2><span>PERSONAL RECORDS</span></div><div class="pr-overview"><div><b>'+total+'</b><small>EXERCISES WITH RECORDS</small></div><div><b>'+rows.length+'</b><small>WORKING SETS WITH DATA</small></div><div><b>'+allRecords.filter(r=>r.date===todayKey).length+'</b><small>RECORDS SET TODAY</small></div></div><div class="panel pr-feature"><div class="pr-feature-label">MOST RECENT RECORD</div>'+(best?'<h3>'+clean(best.name)+'</h3><strong>'+(best.weight>0?best.weight+' '+clean(db.profile.unit||'kg'):'Bodyweight')+' · '+quantityLabel(best)+'</strong><p>'+clean(best.date)+' · Based on your saved completed sets</p>':'<h3>No records yet</h3><p>Complete and save a workout with reps logged to start building your records.</p>')+'</div><div class="panel pr-exercise-panel"><label class="field-label" for="prExercise">CHOOSE AN EXERCISE</label><select id="prExercise" class="search">'+options+'</select><div id="prExerciseDetail"></div></div><div class="panel pr-recent"><div class="section-heading"><h2>Latest exercise records</h2><span>ALL TIME</span></div>'+(recent||'<div class="empty">Your records will appear here after you save completed sets.</div>')+'</div><p class="muted pr-note">Records reflect completed working sets. Reps or seconds are shown according to the exercise entry, and warm-up sets are excluded.</p>';
  const select=$('#prExercise');if(select){select.value=selected;select.onchange=()=>detail(select.value);}
  detail(selected);
 }
 function detail(id){
  const target=$('#prExerciseDetail');if(!target)return;
  const rows=entries().filter(x=>x.exerciseId===id);
  if(!rows.length){target.innerHTML='<div class="empty">No saved completed working sets for this exercise yet.</div>';return;}
  const grouped=recordsFor(rows),series=Object.values(grouped);
  const sections=series.map(track=>{
   const best=track[track.length-1];
   const category=best.unit==="seconds"?(best.perSide?"SECONDS / SIDE":"SECONDS"):(best.perSide?"REPS / SIDE":"REPS");
   const timeline=track.slice(-8).map((r,i)=>'<div class="pr-timeline-row"><span>'+(i+1)+'</span><div><b>'+(r.weight>0?r.weight+' '+clean(db.profile.unit||'kg'):'Bodyweight')+' · '+quantityLabel(r)+'</b><small>'+clean(r.date)+'</small></div><em>NEW BEST</em></div>').join('');
   return '<div class="pr-record-series"><div class="pr-detail-head"><div><b>'+category+'</b><small>'+clean(best.name)+'</small></div><span>BEST LOGGED</span></div><div class="pr-best-number">'+(best.weight>0?best.weight+' '+clean(db.profile.unit||'kg'):'Bodyweight')+' <small>· '+quantityLabel(best)+'</small></div><p class="muted pr-last-improved">Last improved: '+clean(best.date)+'</p><div class="pr-timeline">'+timeline+'</div></div>';
  }).join('');
  target.innerHTML=sections+'<p class="muted pr-note">Reps, seconds, and per-side results have separate record histories.</p>';
 }
 const baseRender=render;render=function(){baseRender();renderCentre();};
 renderCentre();
})();