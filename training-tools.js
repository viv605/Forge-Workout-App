// FORGE Upgrade 11 — faster logging, session tools, equipment alternatives and programme reviews
(function(){
 const $=s=>document.querySelector(s);
 const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const today=()=>{const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");};
 const unavailable=()=>db.profile.unavailableEquipment||[];
 const alternatives={
  "Barbell Bench Press":["Dumbbell Bench Press","Push-Up"],
  "Incline Dumbbell Press":["Dumbbell Bench Press","Incline Push-Up"],
  "Dumbbell Bench Press":["Push-Up","Incline Push-Up"],
  "Cable Fly":["Push-Up","Dumbbell Bench Press"],
  "Leg Press":["Goblet Squat","Split Squat","Squat"],
  "Leg Extension":["Split Squat","Squat"],
  "Leg Curl":["Single-Leg Romanian Deadlift","Glute Bridge"],
  "Romanian Deadlift":["Single-Leg Romanian Deadlift","Glute Bridge"],
  "Lat Pulldown":["Pull-Up"],
  "Seated Cable Row":["One-Arm Dumbbell Row"],
  "One-Arm Dumbbell Row":["Seated Cable Row"],
  "Barbell Curl":["Hammer Curl"],
  "Preacher Curl":["Hammer Curl","Barbell Curl"],
  "Triceps Pushdown":["Overhead Triceps Extension"],
  "Pull-Up":["Lat Pulldown"]
 };
 function alternativesFor(exercise){
  const names=alternatives[exercise?.name]||[];
  return names.map(name=>db.exercises.find(x=>x.name===name)).filter(Boolean);
 }
 function saveActive(){try{forgeStore.write(JSON.stringify(db));}catch(e){toast("Could not save this change");}}
 function renderEquipmentSettings(){
  const page=$("#profilePage");if(!page)return;
  let panel=$("#equipmentSettings");
  if(!panel){
   panel=document.createElement("section");panel.id="equipmentSettings";panel.className="panel equipment-settings";
   const headings=[...page.querySelectorAll(".section-heading")],dataHeading=headings.find(x=>x.textContent.includes("Your data"));
   if(dataHeading)dataHeading.insertAdjacentElement("beforebegin",panel);else page.appendChild(panel);
  }
  const choices=["Machine","Cable","Barbell","Dumbbell","Bench"];
  panel.innerHTML='<div class="section-heading"><h2>Equipment access</h2><span>YOUR SETUP</span></div><p class="muted">Mark equipment you cannot currently access. FORGE will show possible alternatives, but it will never change your coach programme automatically.</p><div class="equipment-choice-grid">'+choices.map(x=>'<label class="equipment-choice"><input type="checkbox" value="'+x+'" '+(unavailable().includes(x)?"checked":"")+'><span>'+x+'</span></label>').join("")+'</div><button class="secondary full" id="saveEquipmentAccess">SAVE EQUIPMENT SETTINGS</button>';
  $("#saveEquipmentAccess").onclick=()=>{db.profile.unavailableEquipment=[...panel.querySelectorAll("input:checked")].map(x=>x.value);save();toast("Equipment settings saved");};
 }
 function unitLabel(set){return set.unit==="seconds"?(set.perSide?"SEC / SIDE":"SECONDS"):(set.perSide?"REPS / SIDE":"REPS");}
 function targetLabel(set){const n=set.target||set.reps||"";return n?(n+" "+(set.unit==="seconds"?(set.perSide?"sec each side":"sec"):(set.perSide?"reps each side":"reps"))):"Coach's target not set";}
 function previousSet(exerciseId){
  for(let i=(db.sessions||[]).length-1;i>=0;i--){
   const entry=(db.sessions[i].exercises||[]).find(x=>x.exerciseId===exerciseId);
   if(entry){const done=(entry.sets||[]).filter(x=>x.done&&x.type!=="Warm-up");if(done.length)return done[done.length-1];}
  }
  return null;
 }
 let activeCountdown=null;
 function startTargetTimer(button,seconds,perSide){
  if(activeCountdown){clearInterval(activeCountdown);activeCountdown=null;}
  const end=Date.now()+seconds*1000;button.disabled=true;
  const tick=()=>{
   if(!button.isConnected){clearInterval(activeCountdown);activeCountdown=null;return;}
   const left=Math.max(0,Math.ceil((end-Date.now())/1000));button.textContent=left+"s";
   if(left<=0){clearInterval(activeCountdown);activeCountdown=null;button.disabled=false;button.textContent="REPEAT TIMER";toast(perSide?"Time complete — repeat on the other side if prescribed":"Target time complete");if(navigator.vibrate)navigator.vibrate([120,70,120]);}
  };
  tick();activeCountdown=setInterval(tick,250);
 }
 function addSessionTools(root,wrap,session){
  const checklist=document.createElement("section");checklist.className="session-prep-tools";
  checklist.innerHTML='<div class="section-heading"><h2>Session prep & rating</h2><span>OPTIONAL</span></div><div class="session-check-grid"><label><input type="checkbox" id="forgeWarmup" '+(session.warmupDone?"checked":"")+'><span><b>Warm-up</b><small>Complete your coach-recommended warm-up</small></span></label><label><input type="checkbox" id="forgeCooldown" '+(session.cooldownDone?"checked":"")+'><span><b>Cool-down</b><small>Complete your usual cool-down</small></span></label></div><div class="session-intensity"><div class="session-intensity-heading"><label class="field-label" for="forgeSessionIntensity">SESSION INTENSITY (RPE)</label><b id="forgeIntensityValue">'+(Number.isFinite(Number(session.intensity))&&session.intensity!==null?Number(session.intensity)+"/10":"Not rated")+'</b></div><input id="forgeSessionIntensity" type="range" min="1" max="10" step="1" value="'+(Number.isFinite(Number(session.intensity))&&session.intensity!==null?Number(session.intensity):5)+'" aria-describedby="forgeIntensityScale"><div class="session-intensity-scale" id="forgeIntensityScale"><span>1 · Very easy</span><span>5 · Moderate</span><span>10 · Extremely hard</span></div><small class="muted">Rate how demanding the whole session felt. This is effort, not pain — stop and tell your coach if something hurts.</small></div><label class="field-label" for="forgeSessionNote">SESSION NOTES</label><textarea id="forgeSessionNote" rows="2" placeholder="Anything useful to remember?">'+esc(session.notes||"")+'</textarea>';
  root.insertBefore(checklist,wrap);
  const intensity=$("#forgeSessionIntensity"),intensityValue=$("#forgeIntensityValue");
  if(intensity){
   intensity.setAttribute("aria-valuetext",intensityValue.textContent);
   intensity.oninput=()=>{
    session.intensity=Number(intensity.value);
    intensityValue.textContent=session.intensity+"/10";
    intensity.setAttribute("aria-valuetext",intensityValue.textContent);
    saveActive();
   };
  }
  $("#forgeWarmup").onchange=e=>{session.warmupDone=e.target.checked;saveActive();};
  $("#forgeCooldown").onchange=e=>{session.cooldownDone=e.target.checked;saveActive();};
  $("#forgeSessionNote").oninput=e=>{session.notes=e.target.value;saveActive();};
  [...wrap.querySelectorAll(".panel")].forEach((card,i)=>{
   const entry=session.exercises[i];if(!entry)return;
   const ex=db.exercises.find(x=>x.id===entry.exerciseId),sets=entry.sets||[],sample=sets[0]||{};
   const head=card.querySelector(".set-row");
   if(head){
    const labels=head.querySelectorAll("small");
    if(labels[2])labels[2].textContent=unitLabel(sample);
    if(labels.length<6){const type=document.createElement("small");type.textContent="TYPE";head.appendChild(type);}
   }
   const target=document.createElement("p");target.className="session-target-hint";
   target.textContent="TARGET · "+(sample.note&&/\d/.test(sample.note)?sample.note:targetLabel(sample));
   const heading=card.querySelector(".section-heading");
   if(heading)heading.insertAdjacentElement("afterend",target);
   const actions=card.querySelector(".session-exercise-actions")||heading;
   if(actions){
    const copy=document.createElement("button");copy.type="button";copy.className="mini-btn";copy.textContent="COPY LAST SET";
    copy.onclick=()=>{
     const current=session.exercises[i];if(!current||!current.sets.length)return;
     const lastIndex=current.sets.length-1,last=current.sets[lastIndex]||{};
     const lastIsBlank=!String(last.weight||"").trim()&&!String(last.reps||"").trim()&&!last.done;
     let source=null;
     if(!lastIsBlank)source=last;
     else if(lastIndex>0){
      for(let j=lastIndex-1;j>=0;j--){const candidate=current.sets[j];if(candidate&&(String(candidate.weight||"").trim()||String(candidate.reps||"").trim()||candidate.done)){source=candidate;break;}}
     }
     if(!source)source=previousSet(current.exerciseId);
     if(!source){toast("No previous set to copy yet");return;}
     const copied={...source,weight:source.weight||"",reps:source.reps||"",target:last.target||source.target||"",unit:last.unit||source.unit||"reps",perSide:last.perSide??source.perSide??false,note:last.note||source.note||"",done:false,type:"Working"};
     if(lastIsBlank)current.sets[lastIndex]=copied;else current.sets.push(copied);
     saveActive();renderSessionModal();
    };
    actions.appendChild(copy);
   }
   const note=document.createElement("div");note.className="exercise-session-note";
   note.innerHTML='<label class="field-label">EXERCISE NOTES</label><textarea rows="1" placeholder="Technique cue or something to remember">'+esc(entry.exerciseNote||"")+'</textarea>';
   const noteInput=note.querySelector("textarea");
   noteInput.setAttribute("aria-label","Exercise notes, "+(ex?.name||"Exercise "+(i+1)));
   noteInput.oninput=()=>{entry.exerciseNote=noteInput.value;saveActive();};
   card.appendChild(note);
   card.querySelectorAll(".set-row").forEach((row,j)=>{
    if(j===0)return;
    const input=row.querySelector("[data-weight]");if(!input)return;
    const set=sets[j-1]||{},name=ex?.name||"Exercise "+(i+1);
    const context=", "+name+", set "+j;
    const quantity=row.querySelector("[data-reps]");
    quantity.placeholder=set.target||set.reps||"0";
    input.setAttribute("aria-label","Weight ("+db.profile.unit+")"+context);
    quantity.setAttribute("aria-label",unitLabel(set)+context);
    row.querySelector("[data-done]").setAttribute("aria-label","Set completed"+context);
    row.querySelector(".set-remove-btn")?.setAttribute("aria-label","Remove set "+j+", "+name);
    if(!row.querySelector(".set-kind-btn")){
     const kind=document.createElement("button");kind.type="button";kind.className="set-kind-btn"+(set.type==="Warm-up"?" is-warmup":"");kind.textContent=set.type==="Warm-up"?"WARM-UP":"WORKING";
     kind.setAttribute("aria-label",kind.textContent+" set type"+context);
     kind.onclick=()=>{set.type=set.type==="Warm-up"?"Working":"Warm-up";saveActive();renderSessionModal();};
     row.appendChild(kind);
    }
   });
   if(sample.unit==="seconds"&&heading){
    const timer=document.createElement("button");timer.type="button";timer.className="mini-btn target-timer";
    const seconds=Math.max(1,Number(sample.target||sample.reps)||1);timer.textContent="START "+seconds+"s TIMER";
    timer.onclick=()=>startTargetTimer(timer,seconds,!!sample.perSide);actions?.appendChild(timer);
   }
   if(ex&&unavailable().includes(ex.equipment)){
    const options=alternativesFor(ex);
    const substitute=document.createElement("div");substitute.className="session-substitution";
    substitute.innerHTML='<b>'+esc(ex.equipment)+' UNAVAILABLE</b><p>Possible alternatives — check with your coach before changing the prescribed movement.</p>'+(options.length?'<select class="search">'+options.map(a=>'<option value="'+esc(a.id)+'">'+esc(a.name)+'</option>').join("")+'</select><button type="button" class="secondary full">SWAP FOR THIS SESSION ONLY</button>':'<small>No built-in alternative is listed for this exercise.</small>');
    if(options.length)substitute.querySelector("button").onclick=async()=>{
     const choice=options.find(a=>a.id===substitute.querySelector("select").value);if(!choice)return;
     if(!await window.forgeConfirm("Temporarily replace "+ex.name+" with "+choice.name+" for this session? Existing set entries for this exercise will be cleared. Your saved coach programme will not change.",{title:"Replace exercise for this session?",confirmLabel:"REPLACE EXERCISE",danger:true}))return;
     entry.substitutedFrom=ex.id;entry.substitutionScope="session";entry.exerciseId=choice.id;entry.sets=entry.sets.map(()=>({weight:"",reps:"",target:"",done:false,type:"Working",unit:"reps",perSide:false}));
     saveActive();renderSessionModal();toast("Temporary substitution applied");
    };
    card.appendChild(substitute);
   }
  });
  if(session.pausedAt)root.querySelectorAll(".set-kind-btn,.target-timer,.session-exercise-actions button,.session-substitution button,.session-substitution select,.exercise-session-note textarea,.session-prep-tools input,.session-prep-tools select,.session-prep-tools textarea").forEach(el=>el.disabled=true);
 }
 const baseSessionModal=renderSessionModal;
 renderSessionModal=function(...args){baseSessionModal(...args);const root=$("#modalContent"),wrap=$("#activeExercises");if(db.active&&root&&wrap)addSessionTools(root,wrap,db.active);};
 function renderReview(){
  const p=db.coachProgram,page=$("#coachProgramPanel");if(!p||!page||!p.active||!p.startDate)return;
  const now=today(),start=new Date(p.startDate+"T12:00:00"),current=new Date(now+"T12:00:00"),days=Math.floor((current-start)/86400000);
  if(days<14)return;
  const postponed=!!p.reviewSnoozedUntil&&p.reviewSnoozedUntil>now;
  const status=page.querySelector(".section-heading span"),description=page.querySelector("p.muted");
  if(postponed){
   if(status)status.textContent="REVIEW POSTPONED";
   if(description)description.textContent="Your review is postponed until "+p.reviewSnoozedUntil+". Your current programme remains unchanged.";
   ["#buildNewProgramme","#repeatCoachPlan","#laterCoachPlan"].forEach(sel=>{const el=$(sel);if(el)el.hidden=true;});
   if(!$("#reopenProgrammeReview")){
    const b=document.createElement("button");b.id="reopenProgrammeReview";b.className="secondary full";b.textContent="REOPEN PROGRAMME REVIEW";
    b.onclick=()=>{delete p.reviewSnoozedUntil;save();};page.appendChild(b);
   }
   return;
  }
  let review=$("#programmeReviewForm");
  if(!review){
   const blockSessions=(db.sessions||[]).filter(s=>s.date>=p.startDate&&s.date<=now);
   const completed=blockSessions.reduce((n,s)=>n+(s.exercises||[]).reduce((a,e)=>a+(e.sets||[]).filter(x=>x.done).length,0),0);
   review=document.createElement("div");review.id="programmeReviewForm";review.className="programme-review-form";
   review.innerHTML='<div class="section-heading"><h2>Two-week check-in</h2><span>REVIEW YOUR BLOCK</span></div><div class="programme-review-stats"><b>'+blockSessions.length+' sessions</b><b>'+completed+' sets logged</b></div><label class="field-label" for="programmeFeel">HOW DID THE PROGRAMME FEEL OVERALL?</label><select id="programmeFeel" class="search"><option value="">Choose an answer</option><option>Comfortable</option><option>Challenging</option><option>Unusually difficult</option><option>Mixed</option></select><label class="field-label" for="programmeEquipment">ANY EQUIPMENT OR EXERCISES THAT WERE UNAVAILABLE?</label><textarea id="programmeEquipment" rows="2" placeholder="Mention the equipment or exercise"></textarea><label class="field-label" for="programmeNotes">ANYTHING TO DISCUSS WITH YOUR COACH?</label><textarea id="programmeNotes" rows="2" placeholder="Optional notes"></textarea><button class="secondary full" id="saveProgrammeReview">SAVE REVIEW NOTES</button>';
   const preview=page.querySelector(".coach-week-preview");if(preview)preview.insertAdjacentElement("afterend",review);else page.appendChild(review);
   $("#programmeFeel").value=p.latestReview?.feel||"";
   $("#programmeEquipment").value=p.latestReview?.equipment||"";
   $("#programmeNotes").value=p.latestReview?.notes||"";
   $("#saveProgrammeReview").onclick=()=>saveReview(true);
  }
  const wrapButton=(selector,afterSave)=>{const b=$(selector);if(!b||b.dataset.reviewBound)return;const original=b.onclick;b.dataset.reviewBound="1";b.onclick=()=>{saveReview(false);if(afterSave&&original)original();};};
  wrapButton("#buildNewProgramme",true);wrapButton("#repeatCoachPlan",true);
  const later=$("#laterCoachPlan");
  if(later&&!later.dataset.reviewBound){later.dataset.reviewBound="1";later.onclick=()=>{const d=new Date();d.setDate(d.getDate()+2);p.reviewSnoozedUntil=d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");save();toast("Review postponed for two days");};}
 }
 function saveReview(showToast=true){
  const p=db.coachProgram;if(!p)return;
  const review={date:today(),cycle:p.cycle||0,feel:$("#programmeFeel")?.value||"",equipment:$("#programmeEquipment")?.value.trim()||"",notes:$("#programmeNotes")?.value.trim()||""};
  if(!review.feel&&!review.equipment&&!review.notes){if(showToast)toast("Add some review feedback first");return;}
  p.reviewHistory=p.reviewHistory||[];p.latestReview=review;const oldIndex=p.reviewHistory.findIndex(x=>x.cycle===review.cycle);if(oldIndex>=0)p.reviewHistory[oldIndex]=review;else p.reviewHistory.push(review);
  try{forgeStore.write(JSON.stringify(db));}catch(e){if(showToast)toast("Could not save programme review. Check device storage.");return false;}
  if(showToast)toast("Programme review saved");
  return true;
 }
 function renderSmartInsights(){
  const home=$("#homePage"),chart=$("#activityChart");if(!home||!chart)return;
  let panel=$("#forgeSmartInsights");
  if(!panel){panel=document.createElement("section");panel.id="forgeSmartInsights";panel.className="forge-smart-insights";const anchor=chart.closest(".activity-panel");if(anchor)anchor.insertAdjacentElement("afterend",panel);}
  const cutoff=new Date();cutoff.setDate(cutoff.getDate()-13);const cutoffKey=cutoff.getFullYear()+"-"+String(cutoff.getMonth()+1).padStart(2,"0")+"-"+String(cutoff.getDate()).padStart(2,"0");
  const recent=(db.sessions||[]).filter(s=>s.date>=cutoffKey&&s.date<=today());
  const difficult=recent.filter(s=>s.feedback==="Unusually difficult").length;
  const notes=recent.filter(s=>String(s.notes||"").trim()).length;
  let message=recent.length?recent.length+" saved sessions in the last 14 days. Keep recording how sessions feel so your programme review is based on useful patterns.":"No saved sessions in the last 14 days. Follow the planned schedule and keep its recovery days.";
  if(difficult)message=difficult+" recent session"+(difficult===1?" was":"s were")+" marked unusually difficult. Consider discussing the pattern with your coach before changing your programme.";
  const gear=unavailable();
  panel.innerHTML='<div class="section-heading"><h2>FORGE insights</h2><span>LAST 14 DAYS</span></div><div class="panel"><b class="forge-insight-label">TRAINING PATTERN</b><p>'+esc(message)+'</p><div class="forge-insight-meta">'+(notes?notes+" session notes saved · ":"")+(gear.length?"Alternatives enabled for: "+gear.map(esc).join(", "):"No equipment restrictions saved")+'</div><small>These are simple observations from your own logs, not medical or recovery measurements. Your coach remains the guide for programme changes.</small></div>';
 }
 function renderAll(){renderEquipmentSettings();renderReview();renderSmartInsights();}
 const baseRender=render;render=function(){baseRender();renderAll();};
 renderAll();
 const baseAdaptiveBuilder=window.openAdaptiveBuilder;
 if(typeof baseAdaptiveBuilder==="function")window.openAdaptiveBuilder=function(){
  baseAdaptiveBuilder();
  const select=$("#adaptiveEquipment"),blocked=unavailable();
  if(select){
   if(blocked.includes("Dumbbell")&&blocked.includes("Machine")&&blocked.includes("Cable")&&blocked.includes("Barbell"))select.value="body";
   else if(blocked.some(x=>["Machine","Cable","Barbell"].includes(x)))select.value="basic";
  }
 };
 const baseInfo=exerciseInfo;
 exerciseInfo=function(exid){
  baseInfo(exid);
  const ex=db.exercises.find(x=>x.id===exid);if(!ex||!unavailable().includes(ex.equipment))return;
  const options=alternativesFor(ex),target=$("#addToQuick");
  if(!target)return;
  const panel=document.createElement("div");panel.className="session-substitution";
  panel.innerHTML='<b>'+esc(ex.equipment)+' UNAVAILABLE</b><p>Possible alternatives to discuss with your coach:</p>'+(options.length?'<p>'+options.map(x=>esc(x.name)).join(" · ")+'</p>':'<small>No built-in alternative is listed for this exercise.</small>');
  target.insertAdjacentElement("beforebegin",panel);
 };
})();
