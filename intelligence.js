// FORGE Workout Intelligence — local progress comparisons and weekly summaries.
(function(){
  const $=s=>document.querySelector(s);
  const key=d=>{const x=new Date(d.getFullYear(),d.getMonth(),d.getDate());return x.getFullYear()+"-"+String(x.getMonth()+1).padStart(2,"0")+"-"+String(x.getDate()).padStart(2,"0")};
  const completed=e=>(e?.sets||[]).filter(s=>s.done);
  const totalSets=s=>(s.exercises||[]).reduce((n,e)=>n+completed(e).length,0);
  const lastDays=n=>{const now=new Date(),out=[];for(let i=n-1;i>=0;i--){const d=new Date(now);d.setDate(now.getDate()-i);out.push(key(d));}return out};
  function summaryHTML(){
    const days=lastDays(7),sessions=db.sessions.filter(s=>days.includes(s.date));
    const sets=sessions.reduce((n,s)=>n+totalSets(s),0);
    const minutes=sessions.reduce((n,s)=>n+(Number(s.duration)||((s.ended&&s.started)?Math.max(0,Math.round((s.ended-s.started)/60000)):0)),0);
    const activeDays=new Set(sessions.map(s=>s.date)).size;
    return '<div class="intelligence-summary"><div><b>'+sessions.length+'</b><small>SESSIONS</small></div><div><b>'+sets+'</b><small>COMPLETED SETS</small></div><div><b>'+minutes+'</b><small>MINUTES</small></div><div><b>'+Math.max(0,7-activeDays)+'</b><small>NON-TRAINING DAYS</small></div></div><p class="muted intelligence-note">Last 7 days · Recovery days are part of a balanced training week.</p>';
  }
  function historyFor(id){
    return db.sessions.slice().sort((a,b)=>(a.date||"").localeCompare(b.date||"")||(a.ended||0)-(b.ended||0))
      .map(s=>({session:s,exercise:(s.exercises||[]).find(e=>e.exerciseId===id)}))
      .filter(x=>x.exercise&&completed(x.exercise).length);
  }
  function exerciseMarkup(id){
    if(!id)return '<div class="empty">Log a workout to see exercise progress here.</div>';
    const rows=historyFor(id).slice(-8),ex=db.exercises.find(e=>e.id===id);
    if(!rows.length)return '<div class="empty">No completed sets recorded for this exercise yet.</div>';
    const weighted=rows.some(r=>completed(r.exercise).some(s=>Number(s.weight)>0));
    const vals=rows.map(r=>weighted?Math.max(0,...completed(r.exercise).map(s=>Number(s.weight)||0)):completed(r.exercise).length);
    const max=Math.max(1,...vals);
    const bars=rows.map((r,i)=>'<div class="intelligence-bar-col"><b>'+ (vals[i]||0) +'</b><div class="intelligence-bar-track"><i style="height:'+Math.max(5,vals[i]/max*100)+'%"></i></div><small>'+String(r.session.date||"").slice(5)+'</small></div>').join("");
    const latest=rows[rows.length-1],prior=rows.length>1?rows[rows.length-2]:null;
    const latestBest=vals[vals.length-1],priorBest=prior?vals[vals.length-2]:null;
    let comparison=prior? (weighted?(latestBest>priorBest?"Your latest logged top weight is higher than the previous session.":latestBest<priorBest?"Your latest logged top weight is lower than the previous session.":"Your top logged weight matches the previous session."):(latestBest>priorBest?"You completed more sets than last time.":latestBest<priorBest?"You completed fewer sets than last time.":"Completed set count matches last time.")):"This is your first recorded session for this exercise.";
    return '<div class="intelligence-chart">'+bars+'</div><p class="muted intelligence-note">'+(weighted?"Top logged weight ("+escUnit()+")":"Completed sets")+' · '+rows.length+' recent sessions</p><div class="intelligence-comparison"><b>SESSION COMPARISON</b><p>'+comparison+'</p><small>Keep technique controlled and use a comfortable load. Any change to your coach-prescribed work should be checked with your coach.</small></div>';
  }
  function escUnit(){return db.profile?.unit||"kg"}
  function renderPanel(){
    const page=$("#progressPage");if(!page)return;
    let panel=$("#workoutIntelligence");if(!panel){panel=document.createElement("div");panel.id="workoutIntelligence";panel.className="intelligence-panel";const stats=page.querySelector(".stats-grid");stats.insertAdjacentElement("afterend",panel);}
    const options=db.exercises.slice().sort((a,b)=>a.name.localeCompare(b.name)).map(e=>'<option value="'+e.id+'">'+e.name.replace(/[&<>"]/g,"")+'</option>').join("");
    const selected=panel.querySelector("#intelligenceExercise")?.value||db.exercises[0]?.id||"";
    panel.innerHTML='<div class="section-heading"><h2>Workout intelligence</h2><span>YOUR TRENDS</span></div><div class="panel"><b class="intelligence-label">WEEKLY SUMMARY</b>'+summaryHTML()+'</div><div class="panel intelligence-exercise-panel"><label class="field-label" for="intelligenceExercise">EXERCISE PROGRESS</label><select id="intelligenceExercise" class="search">'+options+'</select><div id="intelligenceExerciseHistory">'+exerciseMarkup(selected)+'</div></div>';
    const select=$("#intelligenceExercise");if(select){select.value=selected;select.onchange=()=>{$("#intelligenceExerciseHistory").innerHTML=exerciseMarkup(select.value);};}
  }
  const baseRender=render;
  render=function(){baseRender();renderPanel();};
  const baseSessionModal=renderSessionModal;
  renderSessionModal=function(){
    baseSessionModal();
    const active=db.active,wrap=$("#activeExercises");if(!active||!wrap)return;
    [...wrap.querySelectorAll(".panel")].forEach((card,i)=>{
      const item=active.exercises[i];if(!item)return;
      const history=historyFor(item.exerciseId),last=history[history.length-1];
      const ex=db.exercises.find(x=>x.id===item.exerciseId);
      const note=document.createElement("div");note.className="intelligence-session-note";
      note.innerHTML=last?'<b>LAST SESSION · '+(last.session.date||"")+'</b><span>'+completed(last.exercise).map(s=>(s.weight||"—")+db.profile.unit+" × "+(s.reps||"—")).join(" · ")+'</span>':'<b>FIRST LOGGED SESSION</b><span>Complete your sets with comfortable, controlled technique.</span>';
      card.appendChild(note);
    });
  };
  render();
})();
