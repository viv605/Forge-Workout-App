// FORGE Upgrade 13 — personalisation, exercise library and data protection
(function(){
 const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
 const SAFETY_KEY="forge-local-safety-backup-v1";
 db.favourites=Array.isArray(db.favourites)?db.favourites:[];
 db.profile=db.profile||{};
 db.profile.favouriteExercises=db.profile.favouriteExercises||[];
 const muscleOptions=["Chest","Back","Shoulders","Biceps","Triceps","Legs","Glutes","Core","Forearms","Full body","Other"];
 const equipmentOptions=["Bodyweight","Dumbbell","Barbell","Machine","Cable","Resistance band","Bench","Other"];
 let muscleFilter="all",equipmentFilter="all",favouritesOnly=false;
 const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 function persist(){try{localStorage.setItem("forge-local-v1",JSON.stringify(db));}catch(e){toast("Could not save FORGE data");}}
 function favourites(){return db.favourites||(db.favourites=[]);}
 function toggleFavourite(exerciseId){
  const list=favourites(),index=list.indexOf(exerciseId);
  if(index>=0)list.splice(index,1);else list.push(exerciseId);
  persist();renderLibrary();
 }
 function ensureLibraryControls(){
  const search=$("#exerciseSearch");if(!search)return;
  let controls=$("#exerciseLibraryControls");
  if(!controls){
   controls=document.createElement("div");controls.id="exerciseLibraryControls";controls.className="exercise-library-controls";
   search.insertAdjacentElement("afterend",controls);
  }
  const muscles=[...new Set(db.exercises.map(x=>x.muscle).filter(Boolean))].sort();
  const equipment=[...new Set(db.exercises.map(x=>x.equipment).filter(Boolean))].sort();
  controls.innerHTML='<div class="library-filter-row"><label><span>MUSCLE GROUP</span><select id="libraryMuscleFilter"><option value="all">All muscles</option>'+muscles.map(x=>'<option value="'+esc(x)+'">'+esc(x)+'</option>').join("")+'</select></label><label><span>EQUIPMENT</span><select id="libraryEquipmentFilter"><option value="all">All equipment</option>'+equipment.map(x=>'<option value="'+esc(x)+'">'+esc(x)+'</option>').join("")+'</select></label></div><div class="library-action-row"><button type="button" class="mini-btn library-fav-filter '+(favouritesOnly?"active":"")+'" id="libraryFavFilter">★ FAVOURITES ONLY</button><button type="button" class="primary library-add-btn" id="addCustomExercise">＋ CUSTOM EXERCISE</button></div><div class="library-result-count" id="libraryResultCount"></div>';
  $("#libraryMuscleFilter").value=muscleFilter;$("#libraryEquipmentFilter").value=equipmentFilter;
  $("#libraryMuscleFilter").onchange=e=>{muscleFilter=e.target.value;renderLibrary();};
  $("#libraryEquipmentFilter").onchange=e=>{equipmentFilter=e.target.value;renderLibrary();};
  $("#libraryFavFilter").onclick=()=>{favouritesOnly=!favouritesOnly;renderLibrary();};
  $("#addCustomExercise").onclick=()=>exerciseEditor();
 }
 function renderLibrary(){
  ensureLibraryControls();
  const q=($("#exerciseSearch")?.value||"").trim().toLowerCase();
  const saved=favourites();
  const list=db.exercises.filter(ex=>{
   const text=(ex.name+" "+ex.muscle+" "+ex.equipment).toLowerCase();
   return (!q||text.includes(q))&&(muscleFilter==="all"||ex.muscle===muscleFilter)&&(equipmentFilter==="all"||ex.equipment===equipmentFilter)&&(!favouritesOnly||saved.includes(ex.id));
  }).sort((a,b)=>a.name.localeCompare(b.name));
  const wrap=$("#exerciseList");if(!wrap)return;
  wrap.innerHTML=list.map(ex=>'<article class="exercise-card personal-exercise-card" data-exercise-card="'+esc(ex.id)+'"><div class="exercise-card-main" data-open-exercise="'+esc(ex.id)+'"><b>'+esc(ex.name)+'</b><small>'+esc(ex.muscle||"Other")+' · '+esc(ex.equipment||"Other")+(ex.custom?' · CUSTOM':'')+'</small></div><div class="exercise-card-actions"><button type="button" class="exercise-favourite '+(saved.includes(ex.id)?"is-favourite":"")+'" data-favourite="'+esc(ex.id)+'" aria-label="'+(saved.includes(ex.id)?"Remove from":"Add to")+' favourites">'+(saved.includes(ex.id)?"★":"☆")+'</button>'+(ex.custom?'<button type="button" class="exercise-edit" data-edit-exercise="'+esc(ex.id)+'">EDIT</button>':'')+'</div></article>').join("")||'<div class="empty library-empty">No exercises match these filters. Try changing the search or filters.</div>';
  $("#libraryResultCount").textContent=list.length+" EXERCISE"+(list.length===1?"":"S")+" SHOWN · "+saved.length+" FAVOURITES";
  const fav=$("#libraryFavFilter");if(fav)fav.classList.toggle("active",favouritesOnly);
  $$("[data-open-exercise]").forEach(b=>b.onclick=()=>exerciseInfo(b.dataset.openExercise));
  $$("[data-favourite]").forEach(b=>b.onclick=e=>{e.stopPropagation();toggleFavourite(b.dataset.favourite);});
  $$("[data-edit-exercise]").forEach(b=>b.onclick=e=>{e.stopPropagation();exerciseEditor(b.dataset.editExercise);});
 }
 function exerciseEditor(exerciseId){
  const existing=db.exercises.find(x=>x.id===exerciseId),isEdit=!!existing;
  const ex=existing||{name:"",muscle:"Other",equipment:"Bodyweight",instructions:"Use controlled movement and follow your coach's technique guidance.",custom:true};
  modal('<div class="eyebrow">EXERCISE LIBRARY</div><h2>'+(isEdit?"Edit custom exercise":"Create custom exercise")+'</h2><label class="field-label" for="customExerciseName">EXERCISE NAME</label><input id="customExerciseName" maxlength="60" placeholder="e.g. Band pull-apart" value="'+esc(ex.name)+'"><label class="field-label" for="customExerciseMuscle">MUSCLE GROUP</label><select id="customExerciseMuscle" class="search">'+muscleOptions.map(x=>'<option '+(x===ex.muscle?"selected":"")+'>'+x+'</option>').join("")+'</select><label class="field-label" for="customExerciseEquipment">EQUIPMENT</label><select id="customExerciseEquipment" class="search">'+equipmentOptions.map(x=>'<option '+(x===ex.equipment?"selected":"")+'>'+x+'</option>').join("")+'</select><label class="field-label" for="customExerciseInstructions">YOUR NOTES / INSTRUCTIONS</label><textarea id="customExerciseInstructions" rows="3" maxlength="500" placeholder="Add your own technique reminders">'+esc(ex.instructions||"")+'</textarea><p class="muted custom-exercise-note">Custom exercises are saved locally. Check new exercises and technique with your coach before adding them to a prescribed programme.</p><button class="primary full" id="saveCustomExercise">'+(isEdit?"SAVE CHANGES":"ADD EXERCISE")+'</button>'+(isEdit?'<button class="danger full" id="deleteCustomExercise">DELETE CUSTOM EXERCISE</button>':'')+'<button class="secondary full" id="cancelCustomExercise">CANCEL</button>');
  $("#saveCustomExercise").onclick=()=>{
   const name=$("#customExerciseName").value.trim(),muscle=$("#customExerciseMuscle").value,equipment=$("#customExerciseEquipment").value,instructions=$("#customExerciseInstructions").value.trim();
   if(!name){toast("Enter an exercise name");return;}
   if(db.exercises.some(x=>x.id!==exerciseId&&x.name.trim().toLowerCase()===name.toLowerCase())){toast("An exercise with that name already exists");return;}
   if(isEdit){ex.name=name;ex.muscle=muscle;ex.equipment=equipment;ex.instructions=instructions||"Follow the technique demonstrated by your coach."; }
   else db.exercises.push({id:id(),name,muscle,equipment,instructions:instructions||"Follow the technique demonstrated by your coach.",custom:true});
   save();closeModal();renderLibrary();toast(isEdit?"Custom exercise updated":"Custom exercise added");
  };
  $("#cancelCustomExercise").onclick=closeModal;
  const del=$("#deleteCustomExercise");
  if(del)del.onclick=async()=>{
   const usedInRoutine=db.routines.some(r=>(r.exercises||[]).includes(exerciseId)),usedInSession=db.sessions.some(s=>(s.exercises||[]).some(x=>x.exerciseId===exerciseId)),usedActive=db.active?.exercises?.some(x=>x.exerciseId===exerciseId);
   if(usedInRoutine||usedInSession||usedActive){toast("This exercise is in a routine or workout history. Keep it to preserve your records.");return;}
   if(!await window.forgeConfirm("Delete "+ex.name+" from your custom exercise library?",{title:"Delete custom exercise?",confirmLabel:"DELETE EXERCISE",danger:true}))return;
   db.exercises=db.exercises.filter(x=>x.id!==exerciseId);db.favourites=favourites().filter(x=>x!==exerciseId);save();closeModal();renderLibrary();toast("Custom exercise deleted");
  };
 }
 function routineActions(){
  const wrap=$("#routineList");if(!wrap)return;
  wrap.innerHTML=db.routines.map(r=>'<div class="item-card personal-routine-card"><div class="routine-card-main"><h3>'+esc(r.name)+'</h3><p>'+r.exercises.length+' exercises</p></div><div class="routine-card-actions"><button class="mini-btn" data-start="'+esc(r.id)+'">START</button><button class="mini-btn" data-edit="'+esc(r.id)+'">EDIT</button><button class="mini-btn" data-duplicate-routine="'+esc(r.id)+'">COPY</button><button class="mini-btn routine-delete" data-delete-routine="'+esc(r.id)+'">DELETE</button></div></div>').join("")||'<div class="empty">No routines yet. Create your first one.</div>';
  $$("[data-start]").forEach(b=>b.onclick=()=>startSession(db.routines.find(r=>r.id===b.dataset.start)));
  $$("[data-edit]").forEach(b=>b.onclick=()=>routineModal(b.dataset.edit));
  $$("[data-duplicate-routine]").forEach(b=>b.onclick=()=>duplicateRoutine(b.dataset.duplicateRoutine));
  $$("[data-delete-routine]").forEach(b=>b.onclick=()=>deleteRoutine(b.dataset.deleteRoutine));
 }
 function duplicateRoutine(routineId){
  const source=db.routines.find(x=>x.id===routineId);if(!source)return;
  modal('<div class="eyebrow">WORKOUT TEMPLATES</div><h2>Duplicate routine</h2><label class="field-label" for="duplicateRoutineName">NEW ROUTINE NAME</label><input id="duplicateRoutineName" maxlength="50" value="Copy of '+esc(source.name)+'"><p class="muted">This creates a separate template. Your original routine stays unchanged.</p><button class="primary full" id="createRoutineCopy">CREATE COPY</button><button class="secondary full" id="cancelRoutineCopy">CANCEL</button>');
  $("#createRoutineCopy").onclick=()=>{const name=$("#duplicateRoutineName").value.trim();if(!name)return toast("Enter a routine name");if(db.routines.some(r=>r.name.toLowerCase()===name.toLowerCase()))return toast("A routine with that name already exists");db.routines.push({id:id(),name,exercises:[...source.exercises]});save();closeModal();toast("Routine copied");};
  $("#cancelRoutineCopy").onclick=closeModal;
 }
 async function deleteRoutine(routineId){
  const r=db.routines.find(x=>x.id===routineId);if(!r)return;
  const scheduled=db.schedule.filter(x=>x.routineId===routineId).length;
  const suffix=scheduled?" "+scheduled+" scheduled planner entr"+(scheduled===1?"y":"ies")+" will also be removed.":"";
  if(!await window.forgeConfirm("Delete the "+r.name+" template?"+suffix,{title:"Delete workout template?",confirmLabel:"DELETE TEMPLATE",danger:true}))return;
  db.routines=db.routines.filter(x=>x.id!==routineId);db.schedule=db.schedule.filter(x=>x.routineId!==routineId);save();toast("Routine deleted");
 }
 function saveLatestAsTemplate(){
  const latest=[...(db.sessions||[])].sort((a,b)=>(b.ended||0)-(a.ended||0))[0];
  if(!latest){toast("Complete a workout first");return;}
  const exercises=(latest.exercises||[]).map(x=>x.exerciseId).filter(x=>db.exercises.some(e=>e.id===x));
  if(!exercises.length){toast("This workout has no saved exercises");return;}
  modal('<div class="eyebrow">WORKOUT TEMPLATES</div><h2>Save completed workout</h2><p class="muted">Create a reusable routine based on '+esc(latest.name)+'. Your workout history will stay unchanged.</p><label class="field-label" for="latestTemplateName">TEMPLATE NAME</label><input id="latestTemplateName" maxlength="50" value="'+esc(latest.name)+'"><button class="primary full" id="saveLatestTemplate">SAVE AS TEMPLATE</button><button class="secondary full" id="cancelLatestTemplate">CANCEL</button>');
  $("#saveLatestTemplate").onclick=()=>{const name=$("#latestTemplateName").value.trim();if(!name)return toast("Enter a template name");if(db.routines.some(r=>r.name.toLowerCase()===name.toLowerCase()))return toast("A routine with that name already exists");db.routines.push({id:id(),name,exercises:[...exercises]});save();closeModal();toast("Workout saved as a template");};
  $("#cancelLatestTemplate").onclick=closeModal;
 }
 function safetySnapshot(reason){
  try{localStorage.setItem(SAFETY_KEY,JSON.stringify({createdAt:new Date().toISOString(),reason,data:db}));return true;}
  catch(e){toast("Safety backup could not be saved — device storage may be full");return false;}
 }
 function readSafetySnapshot(){try{return JSON.parse(localStorage.getItem(SAFETY_KEY)||"null");}catch{return null;}}
 function dateTime(iso){if(!iso)return"Not created";const d=new Date(iso);return Number.isNaN(d.getTime())?"Unknown":d.toLocaleString();}
 function renderDataProtection(){
  const page=$("#profilePage");if(!page)return;
  const dataHeading=[...page.querySelectorAll(".section-heading")].find(x=>x.textContent.includes("Your data"));
  if(!dataHeading)return;
  let panel=$("#dataProtectionPanel");
  if(!panel){panel=document.createElement("section");panel.id="dataProtectionPanel";panel.className="panel data-protection-panel";dataHeading.insertAdjacentElement("beforebegin",panel);}
  const snapshot=readSafetySnapshot(),lastExport=db.profile.lastExportedAt;
  panel.innerHTML='<div class="section-heading"><h2>Backup protection</h2><span>ON THIS DEVICE</span></div><div class="backup-status-grid"><div><small>LAST FILE EXPORT</small><b>'+esc(lastExport?dateTime(lastExport):"Not exported yet")+'</b></div><div><small>SAFETY SNAPSHOT</small><b>'+esc(snapshot?dateTime(snapshot.createdAt):"Not created yet")+'</b></div></div><p class="muted">FORGE keeps a separate local safety snapshot before restoring a backup or resetting app data. It stays on this device and is not a replacement for downloading a backup file.</p><button class="secondary full" id="createSafetySnapshot">CREATE SAFETY SNAPSHOT NOW</button>'+(snapshot?'<button class="secondary full" id="restoreSafetySnapshot">RESTORE LAST SAFETY SNAPSHOT</button>':'');
  $("#createSafetySnapshot").onclick=()=>{if(safetySnapshot("manual")){renderDataProtection();toast("Safety snapshot created");}};
  const restore=$("#restoreSafetySnapshot");
  if(restore)restore.onclick=async()=>{
   const latest=readSafetySnapshot();if(!latest?.data)return toast("No valid safety snapshot found");
   if(!await window.forgeConfirm("Restore the safety snapshot from "+dateTime(latest.createdAt)+"? Current app data will be replaced.",{title:"Restore safety snapshot?",confirmLabel:"RESTORE SNAPSHOT",danger:true}))return;
   db={...fresh(),...latest.data,profile:{...fresh().profile,...(latest.data.profile||{})}};
   db.favourites=Array.isArray(db.favourites)?db.favourites:[];
   save();toast("Safety snapshot restored");
  };
 }
 function patchBackupActions(){
  const exportButton=$("#exportBtn");
  if(exportButton&&!exportButton.dataset.personalBackup){
   const original=exportButton.onclick;exportButton.dataset.personalBackup="1";
   exportButton.onclick=()=>{db.profile.lastExportedAt=new Date().toISOString();save();if(original)original();};
  }
  const importInput=$("#importFile");
  if(importInput&&!importInput.dataset.personalBackup){
   const original=importInput.onchange;importInput.dataset.personalBackup="1";
   importInput.onchange=async event=>{if(event.target.files?.[0])safetySnapshot("before-import");if(original)await original.call(importInput,event);renderDataProtection();};
  }
  const resetButton=$("#resetBtn");
  if(resetButton&&!resetButton.dataset.personalBackup){
   const original=resetButton.onclick;resetButton.dataset.personalBackup="1";
   resetButton.onclick=async()=>{safetySnapshot("before-reset");if(original)await original();renderDataProtection();};
  }
 }
 function syncNavigation(){
  const tabs=$(".tab");
  tabs.forEach(tab=>{
   const active=tab.classList.contains("active");
   if(active)tab.setAttribute("aria-current","page");else tab.removeAttribute("aria-current");
  });
 }
 function renderPersonalisation(){
  renderLibrary();routineActions();renderDataProtection();patchBackupActions();syncNavigation();
 }
 const oldGo=go;go=function(tab){oldGo(tab);syncNavigation();};
 const oldRender=render;
 render=function(){oldRender();renderPersonalisation();};
 renderPersonalisation();
 const oldExerciseRender=renderExercises;
 renderExercises=function(){renderLibrary();};
 $("#exerciseSearch").oninput=renderLibrary;
 const saveLast=document.createElement("button");saveLast.type="button";saveLast.id="saveLastSessionTemplate";saveLast.className="secondary full";saveLast.textContent="SAVE LAST WORKOUT AS TEMPLATE";
 const routineHeading=[...$("#workoutPage").querySelectorAll(".section-heading")].find(x=>x.textContent.includes("Saved routines"));
 if(routineHeading)routineHeading.insertAdjacentElement("beforebegin",saveLast);
 saveLast.onclick=saveLatestAsTemplate;
})();