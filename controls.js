// FORGE active workout controls — direct, session-safe control handlers
(function(){
 const $=selector=>document.querySelector(selector);
 const baseRenderSessionModal=renderSessionModal;
 function saveAndRender(){
  try{persistActive();}catch(error){toast("Could not save this workout change. Check device storage.");return false;}
  renderSessionModal();return true;
 }
 async function removeActiveExercise(item,session){
  session=session||db.active;
  if(!session||db.active!==session||!Array.isArray(session.exercises))return false;
  if(session.pausedAt){toast("Resume the workout before removing exercises");return false;}
  const index=session.exercises.indexOf(item);
  if(index<0)return false;
  const exercise=db.exercises.find(entry=>entry.id===item.exerciseId);
  const name=exercise?.name||"this exercise";
  if(typeof window.forgeConfirm!=="function"){toast("Confirmation dialog unavailable. Reopen FORGE and try again.");return false;}
  const confirmed=await window.forgeConfirm("Remove "+name+" from this workout? Its logged sets will not be included when you save the session.",{title:"Remove this exercise?",confirmLabel:"REMOVE EXERCISE",danger:true});
  if(!confirmed)return false;
  if(db.active!==session){toast("This workout is no longer active");return false;}
  const currentIndex=session.exercises.indexOf(item);
  if(currentIndex<0)return false;
  const wasRoundView=!!session.roundView;
  const removed=session.exercises.splice(currentIndex,1)[0];
  if(session.roundView&&session.exercises.length<2)session.roundView=false;
  try{persistActive();}catch(error){session.exercises.splice(currentIndex,0,removed);session.roundView=wasRoundView;toast("Could not save the removal. The exercise has been kept.");return false;}
  renderSessionModal();
  toast(name+" removed from this workout");
  return true;
 }
 window.forgeRemoveActiveExercise=removeActiveExercise;
 function moveExercise(session,item,direction){
  if(!session||db.active!==session||session.pausedAt)return;
  const from=session.exercises.indexOf(item),to=from+direction;
  if(from<0||to<0||to>=session.exercises.length)return;
  [session.exercises[from],session.exercises[to]]=[session.exercises[to],session.exercises[from]];
  if(!saveAndRender()){[session.exercises[from],session.exercises[to]]=[session.exercises[to],session.exercises[from]];}
 }
 function removeSet(session,item,set){
  if(!session||db.active!==session||session.pausedAt)return;
  if(!item||!Array.isArray(item.sets)||item.sets.length<=1){toast("Keep at least one set for this exercise");return;}
  const index=item.sets.indexOf(set);if(index<0)return;
  const removed=item.sets.splice(index,1)[0];
  if(!saveAndRender()){item.sets.splice(index,0,removed);}
 }
 renderSessionModal=function(...args){
  baseRenderSessionModal(...args);
  const session=db.active,modalRoot=$("#modalContent"),wrap=$("#activeExercises");
  if(!session||!modalRoot||!wrap)return;
  const paused=!!session.pausedAt;
  const status=document.createElement("div");
  status.className="session-control-status"+(paused?" is-paused":"");
  status.innerHTML=paused?"<b>WORKOUT PAUSED</b><span>Resume when you're ready. Paused time won't count. Editing controls are disabled while paused.</span>":"<b>SESSION CONTROLS</b><span>Reorder exercises, remove an exercise or adjust its sets.</span>";
  modalRoot.insertBefore(status,wrap);
  const pause=document.createElement("button");
  pause.type="button";pause.className=paused?"primary full":"secondary full";
  pause.id="toggleWorkoutPause";pause.textContent=paused?"▶ RESUME WORKOUT":"Ⅱ PAUSE WORKOUT";
  modalRoot.insertBefore(pause,wrap);
  pause.onclick=()=>{
   if(!db.active||db.active!==session)return;
   if(db.active.pausedAt){db.active.started+=Date.now()-db.active.pausedAt;delete db.active.pausedAt;toast("Workout resumed");}
   else{db.active.pausedAt=Date.now();toast("Workout paused");}
   saveAndRender();
  };
  [...wrap.querySelectorAll(".panel")].forEach((card,index)=>{
   const item=session.exercises[index];if(!item)return;
   const heading=card.querySelector(".section-heading");
   if(heading){
    const actions=document.createElement("div");actions.className="session-exercise-actions";
    const up=document.createElement("button");up.type="button";up.className="mini-btn";up.textContent="↑";up.setAttribute("aria-label","Move exercise up");up.disabled=index===0||paused;up.onclick=()=>moveExercise(session,item,-1);
    const down=document.createElement("button");down.type="button";down.className="mini-btn";down.textContent="↓";down.setAttribute("aria-label","Move exercise down");down.disabled=index===session.exercises.length-1||paused;down.onclick=()=>moveExercise(session,item,1);
    const remove=document.createElement("button");remove.type="button";remove.className="mini-btn session-remove-btn";remove.textContent="REMOVE";remove.setAttribute("aria-label","Remove "+(db.exercises.find(entry=>entry.id===item.exerciseId)?.name||"exercise")+" from workout");remove.disabled=paused;remove.onclick=()=>removeActiveExercise(item,session);
    actions.appendChild(up);actions.appendChild(down);actions.appendChild(remove);heading.appendChild(actions);
   }
   const rows=card.querySelectorAll(".set-row");
   if(rows.length){
    const header=rows[0],extra=document.createElement("small");extra.textContent="EDIT";header.appendChild(extra);
    rows.forEach((row,rowIndex)=>{
     if(rowIndex===0)return;
     const set=item.sets[rowIndex-1];if(!set)return;
     const removeButton=document.createElement("button");removeButton.type="button";removeButton.className="set-remove-btn";removeButton.textContent="×";removeButton.title="Remove set "+rowIndex;removeButton.disabled=paused;removeButton.setAttribute("aria-label","Remove set "+rowIndex);
     removeButton.onclick=()=>removeSet(session,item,set);row.appendChild(removeButton);
    });
   }
  });
  if(paused){
   modalRoot.querySelectorAll("input, #addSessionExercise, #finishSession, #cancelSession, [data-addset]").forEach(element=>element.disabled=true);
   pause.disabled=false;
  }
 };
 render();
})();
