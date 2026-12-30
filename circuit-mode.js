// FORGE Upgrade 15 — optional circuit and round-based workout view
(function(){
 const $=selector=>document.querySelector(selector);
 let restInterval=null;
 const escape=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 function roundsIn(session){return Math.max(0,...(session.exercises||[]).map(item=>(item.sets||[]).length));}
 function roundSetCount(session,index){return (session.exercises||[]).filter(item=>Array.isArray(item.sets)&&!!item.sets[index]).length;}
 function roundDoneCount(session,index){return (session.exercises||[]).filter(item=>Array.isArray(item.sets)&&item.sets[index]?.done).length;}
 function quantityLabel(set){
  if(set.unit==="seconds")return set.perSide?"SECONDS / SIDE":"SECONDS";
  if(set.perSide&&/leg/i.test(set.note||""))return "REPS / LEG";
  return set.perSide?"REPS / SIDE":"REPS";
 }
 function targetText(set){
  const target=set.target||set.reps;
  if(!target)return "Follow the target set by your coach.";
  return "TARGET · "+target+" "+quantityLabel(set).toLowerCase();
 }
 function timeText(seconds){
  const value=Math.max(0,Math.ceil(seconds));
  return String(Math.floor(value/60)).padStart(2,"0")+":"+String(value%60).padStart(2,"0");
 }
 function persistRoundState(){
  try{persistActive();return true;}catch(error){toast("Could not save this round change");return false;}
 }
 function stopRestTicker(){if(restInterval){clearInterval(restInterval);restInterval=null;}}
 function syncRestTicker(session){
  stopRestTicker();
  const tick=()=>{
   const active=db.active;
   if(!active||active.id!==session.id){stopRestTicker();return;}
   const display=$("#circuitRestDisplay");
   if(active.pausedAt){if(display)display.textContent="PAUSED";stopRestTicker();return;}
   if(!active.roundRestUntil){if(display)display.textContent="Ready";stopRestTicker();return;}
   const remaining=Math.max(0,Math.ceil((active.roundRestUntil-Date.now())/1000));
   if(display)display.textContent=timeText(remaining);
   if(remaining<=0){
    delete active.roundRestUntil;
    persistRoundState();
    stopRestTicker();
    if(navigator.vibrate)navigator.vibrate([120,70,120]);
    toast("Round rest complete");
    if($("#circuitRestPanel"))renderSessionModal();
   }
  };
  tick();
  if(db.active?.roundRestUntil&&!db.active?.pausedAt)restInterval=setInterval(tick,250);
 }
 function attachPauseRestHandling(root,session){
  const pause=root.querySelector("#toggleWorkoutPause");
  if(!pause||pause.dataset.roundRestBound)return;
  pause.dataset.roundRestBound="1";
  const original=pause.onclick;
  pause.onclick=()=>{
   const active=db.active;
   if(active&&active.id===session.id){
    const wasPaused=!!active.pausedAt;
    if(!wasPaused&&active.roundRestUntil){
     active.roundRestRemaining=Math.max(0,Math.ceil((active.roundRestUntil-Date.now())/1000));
     delete active.roundRestUntil;
     stopRestTicker();
     persistRoundState();
    }else if(wasPaused&&active.roundRestRemaining>0){
     active.roundRestUntil=Date.now()+active.roundRestRemaining*1000;
     delete active.roundRestRemaining;
     persistRoundState();
    }
   }
   if(typeof original==="function")original();
  };
 }
 function renderCircuitPanel(root,wrap,session,totalRounds,roundIndex){
  const items=(session.exercises||[]).map((entry,index)=>({entry,index,set:entry.sets?.[roundIndex]})).filter(item=>item.set);
  const complete=items.filter(item=>item.set.done).length;
  const total=items.length;
  const cards=items.map((item,position)=>{
   const ex=db.exercises.find(entry=>entry.id===item.entry.exerciseId);
   const set=item.set;
   const quantityName=quantityLabel(set);
   const context=", "+escape(ex?.name||"Exercise "+(item.index+1))+", round "+(roundIndex+1);
   const target=targetText(set);
   const note=set.note&&!/^(each side|each leg|seconds each side)$/i.test(set.note)?'<p class="circuit-exercise-note">'+escape(set.note)+'</p>':'';
   const warmup=set.type==="Warm-up";
   return '<article class="circuit-exercise-card '+(set.done?'is-complete':'')+'">'+
    '<div class="circuit-exercise-heading"><span class="circuit-exercise-number">'+String(position+1).padStart(2,"0")+'</span><div class="circuit-exercise-title"><h3>'+escape(ex?.name||"Exercise")+'</h3><small>'+escape(ex?.muscle||"Exercise")+(warmup?' · WARM-UP':'')+'</small></div><span class="circuit-status">'+(set.done?'DONE':'UP NEXT')+'</span></div>'+
    '<p class="circuit-target">'+escape(target)+'</p>'+note+
    '<div class="circuit-input-grid">'+
     '<label>LOAD ('+escape(db.profile.unit||"kg")+')<input type="number" min="0" step="0.5" inputmode="decimal" placeholder="Optional" value="'+escape(set.weight||"")+'" aria-label="Load ('+escape(db.profile.unit||"kg")+')'+context+'" data-circuit-weight="'+item.index+'-'+roundIndex+'" '+(session.pausedAt?'disabled':'')+'></label>'+
     '<label>'+escape(quantityName)+'<input type="number" min="0" step="1" inputmode="numeric" placeholder="'+escape(set.target||"")+'" value="'+escape(set.reps||"")+'" aria-label="'+escape(quantityName)+context+'" data-circuit-quantity="'+item.index+'-'+roundIndex+'" '+(session.pausedAt?'disabled':'')+'></label>'+
    '</div>'+
    '<label class="circuit-complete"><input type="checkbox" aria-label="Set completed'+context+'" data-circuit-done="'+item.index+'-'+roundIndex+'" '+(set.done?'checked':'')+' '+(session.pausedAt?'disabled':'')+'><span><b>Set completed</b><small>Mark this set when you have finished it.</small></span></label>'+
    '<button type="button" class="mini-btn circuit-guide" data-circuit-guide="'+escape(item.entry.exerciseId)+'">HOW TO DO IT</button>'+
    '<button type="button" class="mini-btn circuit-remove" data-circuit-remove="'+item.index+'" '+(session.pausedAt?'disabled':'')+'>REMOVE EXERCISE</button>'+
   '</article>';
  }).join("");
  const panel=document.createElement("section");
  panel.id="circuitRoundPanel";panel.className="circuit-round-panel";
  const progress=total?Math.round(complete/total*100):0;
  const remaining=session.roundRestRemaining||0;
  const restActive=!!session.roundRestUntil;
  const restDuration=Math.min(600,Math.max(15,Number(db.profile.restDuration)||90));
  panel.innerHTML=
   '<div class="circuit-round-header"><div><span class="circuit-kicker">CIRCUIT SEQUENCE</span><h2>ROUND '+(roundIndex+1)+' <span>OF '+totalRounds+'</span></h2></div><div class="circuit-round-count"><b id="circuitRoundDone">'+complete+'/'+total+'</b><small>SETS DONE</small></div></div>'+
   '<div class="circuit-progress-track"><i id="circuitRoundProgressBar" style="width:'+progress+'%"></i></div>'+
   '<p class="circuit-round-hint">Work through the listed exercises in order. Each round uses the matching set already in your programme. Nothing in your prescribed plan is changed.</p>'+
   '<div class="circuit-exercise-list">'+(cards||'<div class="empty">No exercises have a set in this round.</div>')+'</div>'+
   '<section class="circuit-rest-panel" id="circuitRestPanel"><div><b>REST BETWEEN ROUNDS</b><span id="circuitRestDisplay">'+(restActive?'--:--':remaining?'PAUSED · '+timeText(remaining):'Ready')+'</span></div><button type="button" class="secondary" id="circuitRestAction" '+(session.pausedAt?'disabled':'')+'>'+(restActive?'SKIP REST':remaining?'RESUME REST':'START REST · '+restDuration+'s')+'</button></section>'+
   '<div class="circuit-round-nav"><button type="button" class="secondary" id="circuitPreviousRound" '+(roundIndex<=0||session.pausedAt?'disabled':'')+'>← PREVIOUS</button><button type="button" class="primary" id="circuitNextRound" '+(roundIndex>=totalRounds-1||session.pausedAt?'disabled':'')+'>NEXT ROUND →</button></div>'+
   '<p class="circuit-round-footnote">Round view is optional. Switch back to the exercise list at any time to add or remove exercises and sets.</p>';
  wrap.insertAdjacentElement("beforebegin",panel);
  const updateProgress=()=>{
   const nowDone=roundDoneCount(session,roundIndex),nowTotal=roundSetCount(session,roundIndex);
   const label=panel.querySelector("#circuitRoundDone"),bar=panel.querySelector("#circuitRoundProgressBar");
   if(label)label.textContent=nowDone+"/"+nowTotal;
   if(bar)bar.style.width=(nowTotal?Math.round(nowDone/nowTotal*100):0)+"%";
   panel.querySelectorAll(".circuit-exercise-card").forEach(card=>{
    const check=card.querySelector("[data-circuit-done]");if(!check)return;
    card.classList.toggle("is-complete",check.checked);
    const status=card.querySelector(".circuit-status");if(status)status.textContent=check.checked?"DONE":"UP NEXT";
   });
  };
  panel.querySelectorAll("[data-circuit-weight]").forEach(input=>input.oninput=input.onchange=()=>{
   const [i,j]=input.dataset.circuitWeight.split("-").map(Number),set=db.active?.exercises?.[i]?.sets?.[j];
   if(set){set.weight=input.value;persistRoundState();}
  });
  panel.querySelectorAll("[data-circuit-quantity]").forEach(input=>input.oninput=input.onchange=()=>{
   const [i,j]=input.dataset.circuitQuantity.split("-").map(Number),set=db.active?.exercises?.[i]?.sets?.[j];
   if(set){set.reps=input.value;persistRoundState();}
  });
  panel.querySelectorAll("[data-circuit-done]").forEach(input=>input.onchange=()=>{
   const [i,j]=input.dataset.circuitDone.split("-").map(Number),set=db.active?.exercises?.[i]?.sets?.[j];
   if(set){set.done=input.checked;persistRoundState();updateProgress();}
  });
  panel.querySelectorAll("[data-circuit-guide]").forEach(button=>button.onclick=()=>exerciseInfo(button.dataset.circuitGuide));
  panel.querySelectorAll("[data-circuit-remove]").forEach(button=>button.onclick=()=>{
   const item=session.exercises[Number(button.dataset.circuitRemove)];
   if(!item)return;
   if(typeof window.forgeRemoveActiveExercise!=="function"){toast("Exercise removal is unavailable. Return to the exercise list and try again.");return;}
   window.forgeRemoveActiveExercise(item,session);
  });
  const previous=panel.querySelector("#circuitPreviousRound");
  if(previous)previous.onclick=()=>{session.roundIndex=Math.max(0,roundIndex-1);persistRoundState();renderSessionModal();};
  const next=panel.querySelector("#circuitNextRound");
  if(next)next.onclick=()=>{session.roundIndex=Math.min(totalRounds-1,roundIndex+1);persistRoundState();renderSessionModal();};
  const rest=panel.querySelector("#circuitRestAction");
  if(rest)rest.onclick=()=>{
   if(session.roundRestUntil){delete session.roundRestUntil;delete session.roundRestRemaining;stopRestTicker();persistRoundState();toast("Round rest skipped");renderSessionModal();return;}
   const seconds=remaining||restDuration;
   session.roundRestUntil=Date.now()+seconds*1000;delete session.roundRestRemaining;
   persistRoundState();renderSessionModal();
  };
  syncRestTicker(session);
 }
 const previousRender=renderSessionModal;
 renderSessionModal=function(...args){
  stopRestTicker();
  previousRender(...args);
  const session=db.active,root=$("#modalContent"),wrap=$("#activeExercises");
  if(!session||!root||!wrap)return;
  const totalRounds=roundsIn(session);
  if((session.exercises||[]).length<2||totalRounds<1){
   if(session.roundRestUntil)syncRestTicker(session);
   return;
  }
  session.roundIndex=Math.min(Math.max(0,Number(session.roundIndex)||0),totalRounds-1);
  const roundIndex=session.roundIndex;
  const toolbar=document.createElement("section");
  toolbar.className="circuit-mode-toolbar";
  toolbar.innerHTML='<div><b>WORKOUT DISPLAY</b><small>'+(session.roundView?'Round-by-round sequence':'All exercises and sets')+'</small></div><button type="button" class="mini-btn" id="toggleCircuitView">'+(session.roundView?'EXERCISE LIST':'ROUND VIEW')+'</button>';
  wrap.insertAdjacentElement("beforebegin",toolbar);
  const toggle=toolbar.querySelector("#toggleCircuitView");
  if(toggle)toggle.onclick=()=>{session.roundView=!session.roundView;persistRoundState();renderSessionModal();};
  const pause=root.querySelector("#toggleWorkoutPause");
  if(pause)attachPauseRestHandling(root,session);
  if(session.roundView){
   wrap.classList.add("hidden");
   renderCircuitPanel(root,wrap,session,totalRounds,roundIndex);
  }else if(session.roundRestUntil){
   syncRestTicker(session);
  }
 };
})();
