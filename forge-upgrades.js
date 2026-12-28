// FORGE Build 26 — workout history management
(function(){
 const $=selector=>document.querySelector(selector);
 const $$=selector=>[...document.querySelectorAll(selector)];
 const STORAGE_KEY="forge-local-v1";
 const SAFETY_KEY="forge-local-safety-backup-v1";
 const ROLLBACK_KEY="forge-pre-restore-v1";
 const escapeText=value=>String(value??"").replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
 const pad=value=>String(value).padStart(2,"0");
 const makeDateKey=date=>date.getFullYear()+"-"+pad(date.getMonth()+1)+"-"+pad(date.getDate());
 const completedWorkingSets=entry=>(entry?.sets||[]).filter(set=>set.done&&set.type!=="Warm-up");
 const allSessions=()=>Array.isArray(db.sessions)?db.sessions:[];
 const allExercises=()=>Array.isArray(db.exercises)?db.exercises:[];
 function durationLabel(started,ended){
  const elapsed=Number(ended)-Number(started);if(!Number.isFinite(elapsed)||elapsed<=0)return "Duration not recorded";
  const minutes=Math.round(elapsed/60000);return minutes>=60?Math.floor(minutes/60)+"h "+(minutes%60)+"m":minutes+" min";
 }
 function setDescription(set){
  const quantity=String(set.reps||"—")+" "+(set.unit==="seconds"?"sec":"reps")+(set.perSide?" / side":"");
  const load=Number(set.weight)>0?String(set.weight)+" "+String(db.profile?.unit||"kg")+" · ":"";
  return load+quantity;
 }

 // 1) More useful saved-workout cards and detailed history.
 sessionCard=function(session){
  const exercises=session.exercises||[];
  const completed=exercises.reduce((count,entry)=>count+(entry.sets||[]).filter(set=>set.done).length,0);
  const extras=[session.date||"Date not recorded",exercises.length+" exercises",completed+" completed sets"];
  if(session.ended&&session.started)extras.push(durationLabel(session.started,session.ended));
  return '<article class="item-card forge-history-card"><div><h3>'+escapeText(session.name||"Workout")+'</h3><p>'+extras.map(escapeText).join(" · ")+'</p>'+(Number.isFinite(Number(session.intensity))&&session.intensity!==null?'<small class="muted">INTENSITY: '+Number(session.intensity)+'/10</small>':(session.feedback?'<small class="muted">FELT: '+escapeText(session.feedback)+'</small>':""))+'</div><button class="mini-btn" data-session="'+escapeText(session.id)+'">VIEW</button></article>';
 };
 openSavedSession=function(sessionId){
  const session=allSessions().find(item=>item.id===sessionId);
  if(!session){toast("Workout not found");return;}
  const exercises=session.exercises||[];
  const completed=exercises.reduce((count,entry)=>count+(entry.sets||[]).filter(set=>set.done).length,0);
  const working=exercises.reduce((count,entry)=>count+completedWorkingSets(entry).length,0);
  const duration=session.started&&session.ended?durationLabel(session.started,session.ended):"Duration not recorded";
  const exerciseHTML=exercises.map((entry,index)=>{
   const exercise=allExercises().find(item=>item.id===entry.exerciseId);
   const original=entry.substitutedFrom?allExercises().find(item=>item.id===entry.substitutedFrom):null;
   const sets=entry.sets||[];
   const setHTML=sets.map((set,setIndex)=>{
    const state=set.done?"COMPLETED":"NOT COMPLETED",type=set.type==="Warm-up"?"WARM-UP":"WORKING";
    const note=set.note?'<small>'+escapeText(set.note)+'</small>':"";
    return '<div class="forge-history-set '+(set.done?"is-complete":"")+'"><span class="forge-history-set-number">SET '+(setIndex+1)+'</span><div><b>'+escapeText(setDescription(set))+'</b><small>'+type+' · '+state+(set.target?" · TARGET "+escapeText(set.target):"")+'</small>'+note+'</div></div>';
   }).join("")||'<p class="muted">No sets recorded.</p>';
   return '<section class="panel forge-history-exercise"><div class="section-heading"><h3>'+escapeText(exercise?.name||"Exercise "+(index+1))+'</h3><span>'+sets.filter(set=>set.done).length+' / '+sets.length+' SETS</span></div>'+
    (original?'<p class="muted forge-substitution-note">Substituted for '+escapeText(original.name)+' in this session.</p>':"")+
    (entry.exerciseNote?'<div class="forge-history-note"><b>SESSION EXERCISE NOTE</b><p>'+escapeText(entry.exerciseNote)+'</p></div>':"")+setHTML+'</section>';
  }).join("");
  const sessionNotes=session.notes?'<section class="forge-history-note"><b>SESSION NOTES</b><p>'+escapeText(session.notes)+'</p></section>':"";
  const feedback=Number.isFinite(Number(session.intensity))&&session.intensity!==null?'<div class="forge-history-meta"><span>SESSION INTENSITY</span><b>'+Number(session.intensity)+' / 10</b></div>':(session.feedback?'<div class="forge-history-meta"><span>SESSION FEEDBACK</span><b>'+escapeText(session.feedback)+'</b></div>':"");
  const checks='<div class="forge-history-checks"><span>Warm-up: <b>'+(session.warmupDone?"Completed":"Not recorded")+'</b></span><span>Cool-down: <b>'+(session.cooldownDone?"Completed":"Not recorded")+'</b></span></div>';
  modal('<div class="eyebrow">SAVED WORKOUT</div><h2>'+escapeText(session.name||"Workout")+'</h2><p class="muted">'+escapeText(session.date||"Date not recorded")+' · '+escapeText(duration)+'</p>'+
   '<div class="forge-history-summary"><div><b>'+exercises.length+'</b><small>EXERCISES</small></div><div><b>'+completed+'</b><small>COMPLETED SETS</small></div><div><b>'+working+'</b><small>WORKING SETS</small></div></div>'+
   feedback+checks+sessionNotes+exerciseHTML+'<button type="button" class="secondary full" id="closeHistory">CLOSE</button>');
  const close=$("#closeHistory");if(close)close.onclick=closeModal;
  const editButton=document.createElement("button");
  editButton.type="button";editButton.className="secondary full";editButton.id="editSavedWorkout";editButton.textContent="EDIT THIS WORKOUT";
  if(close)close.insertAdjacentElement("beforebegin",editButton);
  editButton.onclick=()=>editSavedWorkout(sessionId);
  const duplicateButton=document.createElement("button");
  duplicateButton.type="button";duplicateButton.className="secondary full";duplicateButton.id="duplicateSavedWorkout";
  duplicateButton.textContent="DUPLICATE AS NEW WORKOUT";
  if(close)close.insertAdjacentElement("beforebegin",duplicateButton);
  duplicateButton.onclick=async()=>{
   const current=allSessions().find(item=>item.id===sessionId);
   if(!current){toast("Workout not found");return;}
   if(!Array.isArray(current.exercises)||!current.exercises.length){toast("This workout has no exercises to duplicate");return;}
   if(db.active){
    if(await window.forgeConfirm("A workout is already in progress. Open that workout instead? The saved workout will not be duplicated.",{title:"Workout already in progress",confirmLabel:"OPEN ACTIVE WORKOUT"})){
     closeModal();openSession();
    }
    return;
   }
   if(!await window.forgeConfirm("Create a new workout using the same exercises and set layout? Previous weights and reps will be copied as starting points, but every set will be marked incomplete. Your saved workout will remain unchanged.",{title:"Duplicate this workout?",confirmLabel:"CREATE NEW WORKOUT"}))return;
   const originalActive=db.active;
   const originalStorage=localStorage.getItem(STORAGE_KEY);
   const exercises=current.exercises.map(entry=>({
    exerciseId:entry.exerciseId,
    exerciseNote:String(entry.exerciseNote||""),
    sets:(Array.isArray(entry.sets)?entry.sets:[]).map(set=>({
     weight:set.weight??"",
     reps:set.reps??"",
     target:set.target??"",
     unit:set.unit||"reps",
     perSide:!!set.perSide,
     note:String(set.note||""),
     type:set.type==="Warm-up"?"Warm-up":"Working",
     done:false
    }))
   }));
   db.active={
    id:id(),
    name:"Copy of "+String(current.name||"Workout").slice(0,48),
    started:Date.now(),
    exercises:exercises
   };
   try{
    forgeStore.write(JSON.stringify(db));
    render();
    closeModal();
    openSession();
    toast("Duplicate workout ready");
   }catch(error){
    db.active=originalActive;
    try{if(originalStorage===null)forgeStore.write(null);else forgeStore.write(originalStorage);}catch(restoreError){}
    toast("Could not create the duplicate. Your saved workout is unchanged.");
   }
  };
  const deleteButton=document.createElement("button");
  deleteButton.type="button";deleteButton.className="danger full";deleteButton.id="deleteSavedWorkout";
  deleteButton.textContent="DELETE THIS WORKOUT";
  if(close)close.insertAdjacentElement("beforebegin",deleteButton);
  deleteButton.onclick=async()=>{
   const current=allSessions().find(item=>item.id===sessionId);
   if(!current){toast("Workout not found");closeModal();return;}
   if(!await window.forgeConfirm("This removes the workout on this device. Review the change in Profile before removing it from the cloud. FORGE will create a safety snapshot first. This cannot be undone from the history screen.",{title:"Delete this workout?",confirmLabel:"DELETE WORKOUT",danger:true}))return;
   if(!createSnapshot("before-delete-workout",db)){
    window.forgeAlert("FORGE could not create a safety snapshot. Your workout has not been deleted. Check device storage and try again.",{title:"Deletion cancelled"});
    return;
   }
   const next=JSON.parse(JSON.stringify(db));
   const index=next.sessions.findIndex(item=>item.id===sessionId);
   if(index<0){toast("Workout not found");return;}
   next.sessions.splice(index,1);
   try{
    setDataSafely(next);
    closeModal();
    toast("Workout deleted. A safety snapshot was saved in Profile.");
   }catch(error){
    window.forgeAlert(error.message||"The workout could not be deleted. Your original data has been preserved.",{title:"Deletion failed"});
   }
  };
 };


 // Build 27 — edit an existing saved workout without changing the active session.
 function editSavedWorkout(sessionId){
  const original=allSessions().find(item=>item.id===sessionId);
  if(!original){toast("Workout not found");return;}
  const draft=JSON.parse(JSON.stringify(original));
  const exerciseOptions=()=>allExercises().slice().sort((a,b)=>String(a.name).localeCompare(String(b.name))).map(ex=>'<option value="'+escapeText(ex.id)+'">'+escapeText(ex.name)+'</option>').join("");
  const draw=()=>{
   const cards=(draft.exercises||[]).map((entry,index)=>{
    const exercise=allExercises().find(item=>item.id===entry.exerciseId);
    const sets=(entry.sets||[]).map((set,setIndex)=>
     '<div class="forge-edit-set"><span class="forge-edit-set-number">SET '+(setIndex+1)+'</span>'+
     '<input class="search" type="number" min="0" step="0.5" aria-label="Set '+(setIndex+1)+' weight" placeholder="Weight" value="'+escapeText(set.weight??"")+'" data-edit-set="'+index+'-'+setIndex+'-weight">'+
     '<input class="search" type="number" min="0" step="1" aria-label="Set '+(setIndex+1)+' reps or seconds" placeholder="Reps / sec" value="'+escapeText(set.reps??"")+'" data-edit-set="'+index+'-'+setIndex+'-reps">'+
     '<select class="search" aria-label="Set type" data-edit-set="'+index+'-'+setIndex+'-type"><option value="Working" '+(set.type!=="Warm-up"?"selected":"")+'>Working</option><option value="Warm-up" '+(set.type==="Warm-up"?"selected":"")+'>Warm-up</option></select>'+
     '<label class="forge-edit-done"><input type="checkbox" data-edit-set="'+index+'-'+setIndex+'-done" '+(set.done?"checked":"")+'> Completed</label>'+
     '<button type="button" class="mini-btn" data-edit-remove-set="'+index+'-'+setIndex+'">REMOVE SET</button></div>'
    ).join("");
    return '<section class="panel forge-edit-exercise"><div class="section-heading"><h3>'+escapeText(exercise?.name||"Exercise")+'</h3><button type="button" class="mini-btn" data-edit-remove-exercise="'+index+'">REMOVE EXERCISE</button></div>'+
     '<label class="field-label">EXERCISE NOTES</label><textarea class="search" rows="2" data-edit-entry-note="'+index+'">'+escapeText(entry.exerciseNote||"")+'</textarea>'+
     '<div class="forge-edit-set-list">'+(sets||'<p class="muted">No sets yet.</p>')+'</div>'+
     '<button type="button" class="secondary full" data-edit-add-set="'+index+'">＋ ADD SET</button></section>';
   }).join("");
   modal('<div class="eyebrow">EDIT SAVED WORKOUT</div><h2>Workout details</h2>'+
    '<label class="field-label" for="forgeEditName">WORKOUT NAME</label><input class="search" id="forgeEditName" maxlength="60" value="'+escapeText(draft.name||"Workout")+'">'+
    '<label class="field-label" for="forgeEditDate">WORKOUT DATE</label><input class="search" id="forgeEditDate" type="date" value="'+escapeText(draft.date||"")+'">'+
    '<label class="field-label" for="forgeEditIntensity">SESSION INTENSITY (1–10)</label><input class="search" id="forgeEditIntensity" type="number" min="1" max="10" step="1" placeholder="Not recorded" value="'+(Number.isFinite(Number(draft.intensity))&&draft.intensity!==null?escapeText(draft.intensity):"")+'">'+
    '<label class="field-label" for="forgeEditNotes">WORKOUT NOTES</label><textarea class="search" id="forgeEditNotes" rows="3">'+escapeText(draft.notes||"")+'</textarea>'+
    '<label class="forge-edit-done"><input type="checkbox" id="forgeEditWarmup" '+(draft.warmupDone?"checked":"")+'> Warm-up completed</label>'+
    '<label class="forge-edit-done"><input type="checkbox" id="forgeEditCooldown" '+(draft.cooldownDone?"checked":"")+'> Cool-down completed</label>'+
    '<div class="section-heading"><h2>Exercises and sets</h2><span>'+draft.exercises.length+' EXERCISES</span></div>'+cards+
    '<label class="field-label" for="forgeEditAddExercise">ADD EXERCISE</label><select class="search" id="forgeEditAddExercise"><option value="">Choose an exercise</option>'+exerciseOptions()+'</select>'+
    '<button type="button" class="secondary full" id="forgeEditAddExerciseBtn">＋ ADD EXERCISE</button>'+
    '<button type="button" class="primary full" id="forgeSaveWorkoutEdits">SAVE CHANGES</button>'+
    '<button type="button" class="secondary full" id="forgeCancelWorkoutEdits">CANCEL</button>');
   const root=$("#modalContent");
   root.querySelector("#forgeEditName").oninput=e=>draft.name=e.target.value;
   root.querySelector("#forgeEditDate").onchange=e=>draft.date=e.target.value;
   root.querySelector("#forgeEditIntensity").onchange=e=>{const value=e.target.value.trim();draft.intensity=value?Math.max(1,Math.min(10,Math.round(Number(value)))):null;};
   root.querySelector("#forgeEditNotes").oninput=e=>draft.notes=e.target.value;
   root.querySelector("#forgeEditWarmup").onchange=e=>draft.warmupDone=e.target.checked;
   root.querySelector("#forgeEditCooldown").onchange=e=>draft.cooldownDone=e.target.checked;
   root.querySelectorAll("[data-edit-entry-note]").forEach(input=>input.oninput=()=>{draft.exercises[Number(input.dataset.editEntryNote)].exerciseNote=input.value;});
   root.querySelectorAll("[data-edit-set]").forEach(input=>input.addEventListener("change",()=>{
    const [i,j,field]=input.dataset.editSet.split("-"),set=draft.exercises[Number(i)]?.sets?.[Number(j)];if(!set)return;
    if(field==="done")set.done=input.checked;else if(field==="type")set.type=input.value;else set[field]=input.value;
   }));
   root.querySelectorAll("[data-edit-remove-exercise]").forEach(button=>button.onclick=()=>{
    draft.exercises.splice(Number(button.dataset.editRemoveExercise),1);draw();
   });
   root.querySelectorAll("[data-edit-remove-set]").forEach(button=>button.onclick=()=>{
    const [i,j]=button.dataset.editRemoveSet.split("-").map(Number);draft.exercises[i]?.sets.splice(j,1);draw();
   });
   root.querySelectorAll("[data-edit-add-set]").forEach(button=>button.onclick=()=>{
    const entry=draft.exercises[Number(button.dataset.editAddSet)];if(entry){const sample=entry.sets[0]||{};entry.sets.push({weight:"",reps:"",target:sample.target||"",unit:sample.unit||"reps",perSide:!!sample.perSide,note:"",done:false,type:"Working"});}draw();
   });
   root.querySelector("#forgeEditAddExerciseBtn").onclick=()=>{
    const id=root.querySelector("#forgeEditAddExercise").value,exercise=allExercises().find(item=>item.id===id);
    if(!exercise)return toast("Choose an exercise first");
    if(draft.exercises.some(entry=>entry.exerciseId===id))return toast("That exercise is already in this workout");
    draft.exercises.push({exerciseId:id,sets:[{weight:"",reps:"",target:"",unit:"reps",perSide:false,note:"",done:false,type:"Working"}]});draw();
   };
   root.querySelector("#forgeCancelWorkoutEdits").onclick=()=>openSavedSession(sessionId);
   root.querySelector("#forgeSaveWorkoutEdits").onclick=async()=>{
    draft.name=String(draft.name||"").trim();draft.notes=String(draft.notes||"").trim();
    if(!draft.name)return toast("Enter a workout name");
    if(!/^\d{4}-\d{2}-\d{2}$/.test(String(draft.date||"")))return toast("Choose a valid workout date");
    if(!draft.exercises.length)return toast("Keep at least one exercise in the workout");
    if(draft.exercises.some(entry=>!entry.exerciseId||!Array.isArray(entry.sets)))return toast("Check the exercise entries before saving");
    if(!await window.forgeConfirm("Save these changes to the selected workout? Your existing workout record will be updated, and FORGE will create a safety snapshot first.",{title:"Save workout edits?",confirmLabel:"SAVE CHANGES"}))return;
    if(!createSnapshot("before-edit-workout",db)){
     window.forgeAlert("FORGE could not create a safety snapshot. Your changes have not been saved. Check device storage.",{title:"Edit cancelled"});return;
    }
    const next=JSON.parse(JSON.stringify(db)),position=next.sessions.findIndex(item=>item.id===sessionId);
    if(position<0){toast("Workout not found");return;}
    next.sessions[position]=draft;
    try{setDataSafely(next);openSavedSession(sessionId);toast("Saved workout updated");}
    catch(error){window.forgeAlert(error.message||"The workout could not be updated. Your original data has been preserved.",{title:"Save failed"});}
   };
  };
  draw();
 }

 // 2) Permanent exercise notes are separate from one-session exercise notes.
 function saveExerciseNote(exercise,value){
  const old=exercise.coachNotes||"";exercise.coachNotes=String(value||"").trim().slice(0,500);
  try{forgeStore.write(JSON.stringify(db));render();toast("Permanent exercise note saved");}
  catch(error){exercise.coachNotes=old;toast("Could not save the note. Check device storage.");}
 }
 const previousExerciseInfo=exerciseInfo;
 exerciseInfo=function(exerciseId){
  previousExerciseInfo(exerciseId);
  const exercise=allExercises().find(item=>item.id===exerciseId),root=$("#modalContent");
  if(!exercise||!root||root.querySelector("#forgePermanentExerciseNote"))return;
  const panel=document.createElement("section");panel.className="guide-panel forge-permanent-note";
  panel.innerHTML='<div class="section-heading"><h2>Permanent exercise note</h2><span>SAVED TO LIBRARY</span></div><p class="muted">A reminder that stays with this exercise across future workouts. Session notes remain separate.</p><textarea id="forgePermanentExerciseNote" rows="3" maxlength="500" placeholder="Technique cue, machine setup or reminder..."></textarea><button type="button" class="secondary full" id="savePermanentExerciseNote">SAVE PERMANENT NOTE</button>';
  const target=root.querySelector("#guidePrimary")||root.querySelector("#addToQuick")||root.firstChild;
  if(target)target.insertAdjacentElement("beforebegin",panel);else root.appendChild(panel);
  panel.querySelector("#forgePermanentExerciseNote").value=exercise.coachNotes||"";
  panel.querySelector("#savePermanentExerciseNote").onclick=()=>saveExerciseNote(exercise,panel.querySelector("#forgePermanentExerciseNote").value);
 };
 const previousSessionModal=renderSessionModal;
 renderSessionModal=function(...args){
  previousSessionModal(...args);
  if(!db.active)return;
  const cards=$$("#activeExercises .panel");
  cards.forEach((card,index)=>{
   const entry=db.active.exercises[index];if(!entry)return;
   const exercise=allExercises().find(item=>item.id===entry.exerciseId);
   if(exercise?.coachNotes){
    const saved=document.createElement("div");saved.className="forge-session-permanent-note";
    const label=document.createElement("b");label.textContent="PERMANENT NOTE";
    const copy=document.createElement("p");copy.textContent=exercise.coachNotes;
    saved.append(label,copy);card.appendChild(saved);
   }
   const routine=db.routines.find(item=>item.id===db.active.routineId);
   const indexInRoutine=entry.routineExerciseIndex;
   const canUpdate=!!routine&&Number.isInteger(indexInRoutine)&&indexInRoutine>=0&&indexInRoutine<routine.exercises.length;
   if(entry.substitutedFrom){
    const original=allExercises().find(item=>item.id===entry.substitutedFrom);
    const info=document.createElement("div");info.className="forge-routine-update";
    info.innerHTML='<b>SESSION-ONLY SUBSTITUTE</b><p>This session uses '+escapeText(exercise?.name||"the replacement")+' instead of '+escapeText(original?.name||"the original exercise")+'. Your saved coach programme has not been changed.</p>';
    if(canUpdate&&!card.querySelector(".forge-save-substitute")){
     const button=document.createElement("button");button.type="button";button.className="secondary full forge-save-substitute";button.textContent="SAVE THIS SUBSTITUTE TO ROUTINE";
     button.onclick=async()=>{
      if(routine.exercises[indexInRoutine]===entry.exerciseId){toast("Saved routine already uses this exercise");return;}
      if(routine.exercises[indexInRoutine]!==entry.substitutedFrom){toast("Saved routine changed since this workout started. Review it in the routine editor.");return;}
      if(!await window.forgeConfirm("Use "+(exercise?.name||"this exercise")+" in "+routine.name+" for future workouts? This does not change the active workout or your coach programme.",{title:"Save substitution to routine?",confirmLabel:"UPDATE ROUTINE"}))return;
      const old=routine.exercises[indexInRoutine];routine.exercises[indexInRoutine]=entry.exerciseId;
      try{forgeStore.write(JSON.stringify(db));render();button.textContent="ROUTINE UPDATED";button.disabled=true;toast("Saved routine updated for future workouts");}
      catch(error){routine.exercises[indexInRoutine]=old;toast("Could not save the routine update. Check device storage.");}
     };
     info.appendChild(button);
    }
    card.appendChild(info);
   }
   const substitution=card.querySelector(".session-substitution"),select=substitution?.querySelector("select");
   if(canUpdate&&select&&!substitution.querySelector(".forge-update-routine")){
    const button=document.createElement("button");button.type="button";button.className="secondary full forge-update-routine";button.textContent="ALSO UPDATE SAVED ROUTINE";
    button.onclick=async()=>{
     const choice=allExercises().find(item=>item.id===select.value);if(!choice)return;
     const expected=entry.substitutedFrom||entry.exerciseId;
     if(routine.exercises[indexInRoutine]===choice.id){toast("Saved routine already uses this exercise");return;}
     if(routine.exercises[indexInRoutine]!==expected){toast("Saved routine changed since this workout started. Open the routine editor to review it.");return;}
     if(!await window.forgeConfirm("Replace this exercise in "+routine.name+" for future workouts? The current workout and coach programme will remain unchanged.",{title:"Update saved routine?",confirmLabel:"UPDATE ROUTINE"}))return;
     const old=routine.exercises[indexInRoutine];routine.exercises[indexInRoutine]=choice.id;
     try{forgeStore.write(JSON.stringify(db));render();button.textContent="ROUTINE UPDATED";button.disabled=true;toast("Saved routine updated for future workouts");}
     catch(error){routine.exercises[indexInRoutine]=old;toast("Could not save the routine update. Check device storage.");}
    };
    substitution.appendChild(button);
   }
  });
 };

 // 3) Weekly training report, based on actual saved logs.
 function windowSessions(daysBack){
  const end=new Date();end.setHours(12,0,0,0);const start=new Date(end);start.setDate(start.getDate()-6-daysBack);
  const finish=new Date(end);finish.setDate(finish.getDate()-daysBack);
  const startKey=makeDateKey(start),endKey=makeDateKey(finish);
  return allSessions().filter(session=>session.date>=startKey&&session.date<=endKey);
 }
 function reportCounts(sessions){
  const ids=new Set();let sets=0,completed=0,notes=0;
  sessions.forEach(session=>{
   if(String(session.notes||"").trim())notes++;
   (session.exercises||[]).forEach(entry=>{
    const done=(entry.sets||[]).filter(set=>set.done);completed+=done.length;
    const working=completedWorkingSets(entry);sets+=working.length;
    if(working.length)ids.add(entry.exerciseId);
   });
  });
  return {workouts:sessions.length,sets,completed,exercises:ids.size,notes};
 }
 function comparison(current,previous,label){
  const delta=current-previous;if(delta===0)return "Same as previous 7 days";
  return Math.abs(delta)+" "+label+(Math.abs(delta)===1?"":"s")+" "+(delta>0?"more":"fewer")+" than previous 7 days";
 }
 function ensurePanel(id,anchor,className){
  let panel=$("#"+id);
  if(!panel){panel=document.createElement("section");panel.id=id;panel.className=className;anchor.insertAdjacentElement("afterend",panel);}
  else if(panel.previousElementSibling!==anchor)anchor.insertAdjacentElement("afterend",panel);
  return panel;
 }
 function renderWeeklyReport(anchor){
  const page=$("#progressPage");if(!page)return null;
  const panel=ensurePanel("forgeWeeklyReport",anchor,"forge-weekly-report");
  const recent=windowSessions(0),current=reportCounts(recent),previous=reportCounts(windowSessions(7));
  const newest=recent.slice().sort((a,b)=>(b.ended||0)-(a.ended||0))[0];
  panel.innerHTML='<div class="section-heading"><h2>Weekly training report</h2><span>LAST 7 DAYS</span></div>'+
   '<div class="forge-report-grid"><div><b>'+current.workouts+'</b><small>WORKOUTS</small><em>'+escapeText(comparison(current.workouts,previous.workouts,"workout"))+'</em></div>'+
   '<div><b>'+current.sets+'</b><small>WORKING SETS</small><em>'+escapeText(comparison(current.sets,previous.sets,"set"))+'</em></div>'+
   '<div><b>'+current.exercises+'</b><small>EXERCISES</small><em>'+escapeText(comparison(current.exercises,previous.exercises,"exercise"))+'</em></div></div>'+
   (newest?'<p class="muted forge-report-foot">Most recent session: '+escapeText(newest.name||"Workout")+' · '+escapeText(newest.date||"Date not recorded")+'</p>':'<p class="muted forge-report-foot">Your completed workouts will appear here after you save a session.</p>')+
   '<p class="muted forge-report-foot">The report describes saved activity; it is not a target or a measure of recovery. Rest days are part of your programme.</p>';
  return panel;
 }

 // 4) Exercise performance trends, kept separate by measurement type.
 const trendSelection={};
 function metricOptions(exerciseId){
  const groups={};
  allSessions().forEach(session=>{
   (session.exercises||[]).filter(entry=>entry.exerciseId===exerciseId).forEach(entry=>{
    (entry.sets||[]).filter(set=>set.done&&set.type!=="Warm-up").forEach(set=>{
     const unit=set.unit==="seconds"?"seconds":"reps",side=!!set.perSide,key=unit+"|"+(side?"side":"total");
     const group=groups[key]||(groups[key]={unit,side,load:false,quantity:false});
     if(Number(set.weight)>0)group.load=true;
     if(Number(set.reps)>0)group.quantity=true;
    });
   });
  });
  const options=[];
  Object.keys(groups).forEach(key=>{
   const group=groups[key],unitLabel=group.unit==="seconds"?"seconds":"reps",sideLabel=group.side?" · per side":"";
   if(group.load)options.push({key:key+"|load",unit:group.unit,side:group.side,valueType:"load",label:"Load ( "+String(db.profile?.unit||"kg")+" ) · "+(group.unit==="seconds"?"time-based sets":"rep-based sets")+sideLabel});
   if(group.quantity)options.push({key:key+"|quantity",unit:group.unit,side:group.side,valueType:"quantity",label:(group.unit==="seconds"?"Time":"Reps")+sideLabel});
  });
  return options;
 }
 function trendRows(exerciseId,metric){
  const rows=[];
  allSessions().forEach(session=>{
   let best=null;
   (session.exercises||[]).forEach(entry=>{
    if(entry.exerciseId!==exerciseId)return;
    (entry.sets||[]).forEach(set=>{
     if(!set.done||set.type==="Warm-up"||(set.unit==="seconds"?"seconds":"reps")!==metric.unit||!!set.perSide!==metric.side)return;
     const value=metric.valueType==="load"?Number(set.weight)||0:Number(set.reps)||0;
     if(value<=0)return;
     if(best===null||value>best.value)best={value:value,set:set};
    });
   });
   if(best)rows.push({date:session.date||"",ended:session.ended||0,name:session.name||"Workout",value:best.value});
  });
  return rows.sort((a,b)=>a.date.localeCompare(b.date)||a.ended-b.ended).slice(-10);
 }
 function trendSVG(rows,metric){
  const width=340,height=156,left=36,right=12,top=18,bottom=118;
  const values=rows.map(row=>row.value),minimum=Math.min(...values),maximum=Math.max(...values),range=maximum-minimum||1;
  const points=rows.map((row,index)=>{
   const x=rows.length===1?172:left+index*(width-left-right)/(rows.length-1);
   const y=bottom-((row.value-minimum)/range)*(bottom-top);
   return {x:x,y:y,row:row};
  });
  const polyline=points.map(point=>point.x.toFixed(1)+","+point.y.toFixed(1)).join(" ");
  const circles=points.map(point=>'<circle cx="'+point.x.toFixed(1)+'" cy="'+point.y.toFixed(1)+'" r="4" fill="var(--green)"><title>'+escapeText(point.row.date)+': '+point.row.value+'</title></circle><text x="'+point.x.toFixed(1)+'" y="'+(point.y-9).toFixed(1)+'" text-anchor="middle" class="forge-trend-value">'+point.row.value+'</text><text x="'+point.x.toFixed(1)+'" y="140" text-anchor="middle" class="forge-trend-date">'+escapeText(point.row.date.slice(5))+'</text>').join("");
  return '<svg class="forge-trend-svg" viewBox="0 0 '+width+' '+height+'" role="img" aria-label="'+escapeText(metric.label)+' over the last '+rows.length+' saved workouts"><line x1="'+left+'" y1="'+bottom+'" x2="'+(width-right)+'" y2="'+bottom+'" stroke="var(--line)" stroke-width="1"/><line x1="'+left+'" y1="'+top+'" x2="'+left+'" y2="'+bottom+'" stroke="var(--line)" stroke-width="1"/><polyline points="'+polyline+'" fill="none" stroke="var(--green)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'+circles+'</svg>';
 }
 function renderTrendPanel(anchor){
  const panel=ensurePanel("forgeExerciseTrend",anchor,"forge-exercise-trend");
  const exerciseSelect=$("#prExercise"),exerciseId=exerciseSelect?.value||"";
  if(exerciseSelect&&!exerciseSelect.dataset.forgeTrendBound){exerciseSelect.dataset.forgeTrendBound="1";exerciseSelect.addEventListener("change",()=>renderTrendPanel(anchor));}
  if(!exerciseId){panel.innerHTML='<div class="section-heading"><h2>Exercise performance graph</h2><span>ALL TIME</span></div><div class="empty">Select an exercise with saved records to see its performance trend.</div>';return panel;}
  const options=metricOptions(exerciseId);
  const selected=options.find(option=>option.key===trendSelection[exerciseId])||options[0];
  if(!selected){panel.innerHTML='<div class="section-heading"><h2>Exercise performance graph</h2><span>ALL TIME</span></div><div class="empty">Complete and save working sets for this exercise to build a graph.</div>';return panel;}
  trendSelection[exerciseId]=selected.key;
  const rows=trendRows(exerciseId,selected);
  panel.innerHTML='<div class="section-heading"><h2>Exercise performance graph</h2><span>ALL TIME · LAST 10 SESSIONS</span></div>'+
   '<label class="field-label" for="forgeTrendMetric">MEASUREMENT</label><select id="forgeTrendMetric" class="search">'+options.map(option=>'<option value="'+escapeText(option.key)+'" '+(option.key===selected.key?"selected":"")+'>'+escapeText(option.label)+'</option>').join("")+'</select>'+
   '<div class="forge-trend-summary"><b>'+escapeText(selected.label)+'</b><span>'+(rows.length?rows.length+" logged sessions":"No matching results")+'</span></div>'+
   (rows.length?trendSVG(rows,selected):'<div class="empty">No completed working sets match this measurement yet.</div>')+
   '<p class="muted forge-report-foot">Each point shows your best recorded set for that measurement in one saved workout. Different measurements are never combined.</p>';
  const metric=$("#forgeTrendMetric");if(metric)metric.onchange=()=>{trendSelection[exerciseId]=metric.value;renderTrendPanel(anchor);};
  return panel;
 }

 // 5) Movement-pattern analysis of completed working sets.
 function movementPattern(exercise){
  if(exercise?.movementPattern)return exercise.movementPattern;
  const name=String(exercise?.name||"").toLowerCase();
  if(/plank|dead bug|bird dog|sit.?up|leg raises?|hanging knee raise|bear crawl/.test(name))return "Core & stability";
  if(/vertical jump|lateral hop/.test(name))return "Power & landing";
  if(/bench press|push.?up|cable fly/.test(name))return "Horizontal push";
  if(/shoulder press|overhead press/.test(name))return "Vertical push";
  if(/lat pulldown|pull.?up|chin.?up/.test(name))return "Vertical pull";
  if(/row|face pull/.test(name))return "Horizontal pull";
  if(/squat|leg press|lunge|leg extension/.test(name))return "Squat & lunge";
  if(/romanian deadlift|deadlift|glute bridge|leg curl/.test(name))return "Hip hinge";
  if(/calf raise|curl|triceps|lateral raise|wrist curl|y.?t.?w/.test(name))return "Accessory";
  return "Other / unclassified";
 }
 function renderMovementPatterns(anchor){
  const page=$("#progressPage");if(!page)return null;
  const panel=ensurePanel("forgeMovementPatterns",anchor,"forge-movement-patterns");
  const groups={};
  allSessions().forEach(session=>(session.exercises||[]).forEach(entry=>{
   const sets=completedWorkingSets(entry).length;if(!sets)return;
   const exercise=allExercises().find(item=>item.id===entry.exerciseId),pattern=movementPattern(exercise);
   const group=groups[pattern]||(groups[pattern]={sets:0,exercises:new Set(),sessions:new Set()});
   group.sets+=sets;if(exercise)group.exercises.add(exercise.name);group.sessions.add(session.id||session.date||"session");
  }));
  const rows=Object.entries(groups).sort((a,b)=>b[1].sets-a[1].sets),max=Math.max(1,...rows.map(row=>row[1].sets));
  const content=rows.length?rows.map(([name,value])=>'<div class="forge-pattern-row"><div><b>'+escapeText(name)+'</b><small>'+value.sets+' working sets · '+value.exercises.size+' exercises · '+value.sessions.size+' workouts</small></div><div class="forge-pattern-track"><i style="width:'+(value.sets/max*100)+'%"></i></div></div>').join(""):'<div class="empty">Save completed workouts to see your movement-pattern summary.</div>';
  panel.innerHTML='<div class="section-heading"><h2>Movement-pattern analysis</h2><span>ALL TIME</span></div>'+content+'<p class="muted forge-report-foot">Exercises are grouped by their primary movement pattern using the exercise library. Custom or unmatched exercises appear as Other / unclassified. This is a training log summary, not a target to balance at every workout.</p>';
  return panel;
 }

 // 6) Safer backup exports, import validation and rollback-aware restores.
 async function sha256(text){
  if(!window.crypto?.subtle||!window.TextEncoder)return null;
  const digest=await window.crypto.subtle.digest("SHA-256",new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map(value=>value.toString(16).padStart(2,"0")).join("");
 }
 function validateBackupFile(object){
  if(!object||object.app!=="FORGE"||!object.data||typeof object.data!=="object")throw Error("This is not a valid FORGE backup.");
  const data=object.data;
  if(!Array.isArray(data.sessions)||!Array.isArray(data.exercises))throw Error("The backup is missing its exercise or workout-history data.");
  if(data.sessions.length>10000||data.exercises.length>2000)throw Error("The backup contains more records than FORGE can safely import.");
  const ids=new Set();
  data.exercises.forEach(exercise=>{
   if(!exercise||typeof exercise.id!=="string"||!exercise.id||typeof exercise.name!=="string"||!exercise.name.trim())throw Error("An exercise entry is incomplete.");
   if(ids.has(exercise.id))throw Error("The backup contains duplicate exercise IDs.");
   ids.add(exercise.id);
  });
  data.sessions.forEach(session=>{
   if(!session||typeof session!=="object"||!Array.isArray(session.exercises))throw Error("A saved workout is missing its exercise list.");
   session.exercises.forEach(entry=>{
    if(!entry||typeof entry.exerciseId!=="string"||!Array.isArray(entry.sets))throw Error("A workout exercise entry is incomplete.");
    entry.sets.forEach(set=>{if(!set||typeof set!=="object"||Array.isArray(set))throw Error("A workout contains an invalid set entry.");});
   });
  });
  if(data.routines!==undefined){
   if(!Array.isArray(data.routines)||data.routines.length>1000)throw Error("The routine list is invalid.");
   data.routines.forEach(routine=>{if(!routine||typeof routine.id!=="string"||typeof routine.name!=="string"||!Array.isArray(routine.exercises)||!routine.exercises.every(id=>typeof id==="string"))throw Error("A saved routine is incomplete.");});
  }
  if(data.schedule!==undefined){
   if(!Array.isArray(data.schedule))throw Error("The planner schedule is invalid.");
   data.schedule.forEach(item=>{if(!item||typeof item!=="object"||typeof item.date!=="string")throw Error("A scheduled workout entry is invalid.");});
  }
  if(data.achievements!==undefined&&!Array.isArray(data.achievements))throw Error("The achievements list is invalid.");
  if(data.favourites!==undefined&&!Array.isArray(data.favourites))throw Error("The favourites list is invalid.");
  if(data.profile!==undefined&&(!data.profile||typeof data.profile!=="object"||Array.isArray(data.profile)))throw Error("The profile settings are invalid.");
  if(data.active!==undefined&&data.active!==null){
   if(typeof data.active!=="object"||!Array.isArray(data.active.exercises))throw Error("The active workout is invalid.");
   data.active.exercises.forEach(entry=>{if(!entry||typeof entry.exerciseId!=="string"||!Array.isArray(entry.sets))throw Error("The active workout contains an incomplete exercise.");});
  }
  return true;
 }
 window.forgeValidateData=data=>validateBackupFile({app:"FORGE",data});
 function createSnapshot(reason,data){
  try{localStorage.setItem(SAFETY_KEY,JSON.stringify({createdAt:new Date().toISOString(),reason:reason,data:data}));return true;}
  catch(error){return false;}
 }
 function setDataSafely(nextData){
  const original=db,originalStorage=localStorage.getItem(STORAGE_KEY);
  try{
   const candidate=normalizeDatabase(nextData);
   forgeStore.write(JSON.stringify(candidate));
   db=candidate;render();return true;
  }catch(error){
   db=original;
   try{if(originalStorage===null)forgeStore.write(null);else forgeStore.write(originalStorage);}catch(restoreError){}
   try{render();}catch(renderError){}
   throw error;
  }
 }
 $("#exportBtn").onclick=async()=>{
  try{
   db.profile=db.profile||{};const previous=db.profile.lastExportedAt;
   db.profile.lastExportedAt=new Date().toISOString();
   const dataText=JSON.stringify(db),checksum=await sha256(dataText);
   const object={app:"FORGE",version:2,exportedAt:new Date().toISOString(),checksum:checksum,data:JSON.parse(dataText)};
   try{forgeStore.write(JSON.stringify(db));render();}
   catch(error){db.profile.lastExportedAt=previous;throw Error("Could not update the export record. Check device storage.");}
   const blob=new Blob([JSON.stringify(object,null,2)],{type:"application/json"});
   const url=URL.createObjectURL(blob),link=document.createElement("a");
   link.href=url;link.download="forge-backup-"+makeDateKey(new Date())+".json";link.click();
   setTimeout(()=>URL.revokeObjectURL(url),1500);toast("Verified-format backup exported");
  }catch(error){window.forgeAlert(error.message||"Backup export failed.",{title:"Backup couldn't be exported"});}
 };
 $("#importFile").onchange=async event=>{
  const input=event.target,file=input.files?.[0];if(!file)return;
  try{
   if(file.size>10*1024*1024)throw Error("This backup is larger than 10 MB and cannot be imported safely.");
   const object=JSON.parse(await file.text());validateBackupFile(object);
   if(object.checksum){
    const actual=await sha256(JSON.stringify(object.data));
    if(!actual)throw Error("This browser cannot verify the backup's integrity. Open FORGE in Safari and try again.");
    if(actual!==object.checksum)throw Error("The backup integrity check failed. The file may be incomplete or corrupted.");
   }
   if(!await window.forgeConfirm("FORGE has checked the backup structure. Restoring it replaces local workouts and routines. Changes can sync to your connected account. A separate safety snapshot will be created first.",{title:"Restore verified backup?",confirmLabel:"RESTORE BACKUP",danger:true}))return;
   if(!createSnapshot("before-import",db))throw Error("FORGE could not create a safety snapshot because device storage may be full. Export your current backup and free some storage before restoring.");
   setDataSafely(object.data);toast("Backup validated and restored");
  }catch(error){await window.forgeAlert(error.message||"Could not import this backup.",{title:"Backup couldn't be restored"});}
  finally{input.value="";}
 };
 function bindSafetyRestore(){
  const createButton=$("#createSafetySnapshot");
  if(createButton)createButton.onclick=()=>{if(!createSnapshot("manual",db))return toast("Could not create a safety snapshot. Check device storage.");render();toast("Safety snapshot created");};
  const button=$("#restoreSafetySnapshot");if(!button)return;
  button.onclick=async()=>{
   let snapshot=null;
   try{snapshot=JSON.parse(localStorage.getItem(SAFETY_KEY)||"null");if(!snapshot?.data)throw Error("No safety snapshot is available.");validateBackupFile({app:"FORGE",data:snapshot.data});}
   catch(error){return window.forgeAlert(error.message||"The safety snapshot is invalid.",{title:"Snapshot couldn't be restored"});}
   if(!await window.forgeConfirm("Restore the safety snapshot created "+new Date(snapshot.createdAt).toLocaleString()+"? Changes can sync to your account. Current data will be preserved first.",{title:"Restore safety snapshot?",confirmLabel:"RESTORE SNAPSHOT",danger:true}))return;
   if(!createSnapshot(ROLLBACK_KEY,db))return window.forgeAlert("Could not preserve the current data before restoring. Check device storage.",{title:"Restore cancelled"});
   try{
    setDataSafely(snapshot.data);toast("Safety snapshot restored");
   }catch(error){window.forgeAlert(error.message||"Snapshot restore failed.",{title:"Snapshot couldn't be restored"});}
  };
 }
 $("#resetBtn").onclick=async()=>{
  const allowReset=()=>forgeStore.canReset && !localStorage.getItem("forge-sync-owner-v1");
  const explain=()=>window.forgeAlert("Connect to the internet and sign out before resetting this device. Your cloud history will stay intact.",{title:"Reset is only available when signed out"});
  if(!allowReset())return explain();
  if(!await window.forgeConfirm("This permanently deletes the workouts, routines, programme data and progress stored on this device. FORGE will create a safety snapshot first.",{title:"Delete all FORGE data?",confirmLabel:"DELETE ALL DATA",danger:true}))return;
  if(!allowReset())return explain();
  if(!createSnapshot("before-reset",db))return window.forgeAlert("FORGE could not create a safety snapshot because device storage may be full. Export a backup before resetting.",{title:"Reset cancelled"});
  try{setDataSafely(fresh());toast("App data reset. A safety snapshot is available in Profile.");}
  catch(error){window.forgeAlert(error.message||"Could not reset app data.",{title:"Reset failed"});}
 };

 function renderEnhancements(){
  const page=$("#progressPage");if(!page)return;
  const centre=$("#performanceCentre")||$("#progressInsights")||page.querySelector(".stats-grid");
  if(!centre)return;
  const weekly=renderWeeklyReport(centre);
  const trend=renderTrendPanel(weekly||centre);
  renderMovementPatterns(trend||weekly||centre);
 }
 const baseRender=render;
 render=function(){baseRender();renderEnhancements();bindSafetyRestore();};
 renderEnhancements();bindSafetyRestore();
})();