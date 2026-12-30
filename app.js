const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const KEY="forge-local-v1";
const seedExercises=[
["Barbell Bench Press","Chest","Barbell"],["Incline Dumbbell Press","Chest","Dumbbell"],["Cable Fly","Chest","Cable"],["Push-Up","Chest","Bodyweight"],
["Lat Pulldown","Back","Cable"],["Seated Cable Row","Back","Cable"],["Pull-Up","Back","Bodyweight"],["One-Arm Dumbbell Row","Back","Dumbbell"],
["Dumbbell Shoulder Press","Shoulders","Dumbbell"],["Lateral Raise","Shoulders","Dumbbell"],["Face Pull","Shoulders","Cable"],
["Barbell Curl","Biceps","Barbell"],["Hammer Curl","Biceps","Dumbbell"],["Triceps Pushdown","Triceps","Cable"],["Overhead Triceps Extension","Triceps","Dumbbell"],
["Goblet Squat","Legs","Dumbbell"],["Leg Press","Legs","Machine"],["Romanian Deadlift","Legs","Barbell"],["Calf Raise","Legs","Machine"],
["Plank","Core","Bodyweight"],["Hanging Knee Raise","Core","Bodyweight"]
].map((x,i)=>({id:"ex"+(i+1),name:x[0],muscle:x[1],equipment:x[2],instructions:`Perform ${x[0]} with controlled movement. Use a comfortable range of motion, maintain good technique and stop if you feel pain.`,custom:false}));
const builtInExtras=[
["coach-ex-1","Leg Extension","Legs","Machine"],["coach-ex-2","Leg Curl","Legs","Machine"],["coach-ex-3","Leg Raises","Core","Bodyweight"],
["coach-ex-4","Push-Up Plus","Shoulders","Bodyweight"],["coach-ex-5","Y-T-W","Shoulders","Bodyweight"],["coach-ex-6","Dead Bug","Core","Bodyweight"],
["coach-ex-7","Bird Dog","Core","Bodyweight"],["coach-ex-8","Preacher Curl","Biceps","Machine"],["coach-ex-9","Wrist Curl","Forearms","Dumbbell"],
["coach-ex-10","Sit-Up","Core","Bodyweight"],["coach-ex-11","Vertical Jump","Legs","Bodyweight"],["coach-ex-12","Lateral Hop","Legs","Bodyweight"],
["coach-ex-13","Bear Crawl","Core","Bodyweight"],["coach-ex-14","Side Plank","Core","Bodyweight"],["coach-ex-15","Split Squat","Legs","Bodyweight"],
["coach-ex-16","Single-Leg Romanian Deadlift","Legs","Dumbbell"],["coach-ex-17","Elbow Plank","Core","Bodyweight"],
["adaptive-ex-1","Dumbbell Bench Press","Chest","Dumbbell"],["adaptive-ex-2","Glute Bridge","Glutes","Bodyweight"],
["adaptive-ex-3","Squat","Legs","Bodyweight"],["adaptive-ex-4","Reverse Lunge","Legs","Bodyweight"],["adaptive-ex-5","Incline Push-Up","Chest","Bodyweight"],
["library-101","Incline Barbell Bench Press","Chest","Barbell"],
["library-102","Decline Barbell Bench Press","Chest","Barbell"],
["library-103","Incline Smith Machine Press","Chest","Smith Machine"],
["library-104","Flat Dumbbell Bench Press","Chest","Dumbbell"],
["library-105","Incline Dumbbell Fly","Chest","Dumbbell"],
["library-106","Pec Deck Fly","Chest","Machine"],
["library-107","Machine Chest Press","Chest","Machine"],
["library-108","Low-to-High Cable Fly","Chest","Cable"],
["library-109","High-to-Low Cable Fly","Chest","Cable"],
["library-110","Close-Grip Bench Press","Chest","Barbell"],
["library-111","Chest Dip","Chest","Bodyweight"],
["library-112","Straight-Arm Pulldown","Back","Cable"],
["library-113","Chest-Supported Row","Back","Machine"],
["library-114","T-Bar Row","Back","Machine"],
["library-115","Barbell Bent-Over Row","Back","Barbell"],
["library-116","Dumbbell Pullover","Back","Dumbbell"],
["library-117","Assisted Pull-Up","Back","Machine"],
["library-118","Neutral-Grip Lat Pulldown","Back","Cable"],
["library-119","Single-Arm Cable Row","Back","Cable"],
["library-120","Reverse Pec Deck","Back","Machine"],
["library-121","Arnold Press","Shoulders","Dumbbell"],
["library-122","Front Raise","Shoulders","Dumbbell"],
["library-123","Cable Lateral Raise","Shoulders","Cable"],
["library-124","Rear Delt Dumbbell Fly","Shoulders","Dumbbell"],
["library-125","Machine Shoulder Press","Shoulders","Machine"],
["library-126","Barbell Overhead Press","Shoulders","Barbell"],
["library-127","EZ-Bar Curl","Biceps","EZ Bar"],
["library-128","Incline Dumbbell Curl","Biceps","Dumbbell"],
["library-129","Cable Biceps Curl","Biceps","Cable"],
["library-130","Concentration Curl","Biceps","Dumbbell"],
["library-131","Rope Hammer Curl","Biceps","Cable"],
["library-132","EZ-Bar Preacher Curl","Biceps","EZ Bar"],
["library-133","Skull Crusher","Triceps","EZ Bar"],
["library-134","Cable Overhead Triceps Extension","Triceps","Cable"],
["library-135","Single-Arm Triceps Pushdown","Triceps","Cable"],
["library-136","Dumbbell Kickback","Triceps","Dumbbell"],
["library-137","Assisted Dip","Triceps","Machine"],
["library-138","Smith Machine Squat","Legs","Smith Machine"],
["library-139","Barbell Back Squat","Legs","Barbell"],
["library-140","Barbell Front Squat","Legs","Barbell"],
["library-141","Dumbbell Romanian Deadlift","Legs","Dumbbell"],
["library-142","Hip Thrust","Glutes","Barbell"],
["library-143","Machine Hip Thrust","Glutes","Machine"],
["library-144","Bulgarian Split Squat","Legs","Dumbbell"],
["library-145","Walking Lunge","Legs","Dumbbell"],
["library-146","Step-Up","Legs","Dumbbell"],
["library-147","Hack Squat","Legs","Machine"],
["library-148","Seated Leg Curl","Legs","Machine"],
["library-149","Lying Leg Curl","Legs","Machine"],
["library-150","Seated Calf Raise","Calves","Machine"],
["library-151","Standing Calf Raise","Calves","Machine"],
["library-152","Hip Abduction","Glutes","Machine"],
["library-153","Hip Adduction","Legs","Machine"],
["library-154","Glute Kickback","Glutes","Cable"],
["library-155","Cable Crunch","Core","Cable"],
["library-156","Reverse Crunch","Core","Bodyweight"],
["library-157","Bicycle Crunch","Core","Bodyweight"],
["library-158","Russian Twist","Core","Bodyweight"],
["library-159","Ab Wheel Rollout","Core","Ab Wheel"],
["library-160","Pallof Press","Core","Cable"],
["library-161","Back Extension","Lower Back","Machine"],
["library-162","Farmer's Carry","Full Body","Dumbbell"],
["library-163","Wrist Extension","Forearms","Dumbbell"],
["library-164","Reverse Wrist Curl","Forearms","Dumbbell"],
["library-165","Wrist Roller","Forearms","Equipment"],
["library-166","Trap Bar Deadlift","Legs","Trap Bar"],
["library-167","Conventional Deadlift","Full Body","Barbell"],
["library-168","Sumo Deadlift","Full Body","Barbell"],
["library-169","Cable Wood Chop","Core","Cable"],
["library-170","Machine Ab Crunch","Core","Machine"]
];
function defaultExercises(){
 const list=seedExercises.map(ex=>({...ex}));
 builtInExtras.forEach(([exerciseId,name,muscle,equipment])=>{
  if(!list.some(ex=>ex.name.toLowerCase()===name.toLowerCase()))list.push({id:exerciseId,name,muscle,equipment,instructions:"Use controlled technique and follow your coach's guidance. Stop if you feel pain.",custom:false});
 });
 return list;
}
function fresh(){return {profile:{name:"",unit:"kg",autoTimer:true,restDuration:90,unavailableEquipment:[],lastExportedAt:null},exercises:defaultExercises(),routines:[],sessions:[],schedule:[],achievements:[],favourites:[],coachProgram:{active:false,startDate:null,cycle:0,history:[],reviewHistory:[],plan:null},active:null}}
function normalizeDatabase(data){
 const base=fresh(),incoming=data&&typeof data==="object"?data:{},library=base.exercises.map(ex=>({...ex}));
 (Array.isArray(incoming.exercises)?incoming.exercises:[]).forEach(ex=>{
  if(!ex||!ex.id||!ex.name)return;
  const index=library.findIndex(item=>item.id===ex.id||item.name.toLowerCase()===String(ex.name).toLowerCase());
  if(index>=0)library[index]={...library[index],...ex};else library.push(ex);
 });
 const incomingProgram=incoming.coachProgram&&typeof incoming.coachProgram==="object"?incoming.coachProgram:{};
 return {...base,...incoming,
  profile:{...base.profile,...(incoming.profile||{})},
  exercises:library,
  routines:Array.isArray(incoming.routines)?incoming.routines:[],
  sessions:Array.isArray(incoming.sessions)?incoming.sessions:[],
  schedule:Array.isArray(incoming.schedule)?incoming.schedule:[],
  achievements:Array.isArray(incoming.achievements)?incoming.achievements:[],
  favourites:Array.isArray(incoming.favourites)?incoming.favourites:[],
  coachProgram:{...base.coachProgram,...incomingProgram,history:Array.isArray(incomingProgram.history)?incomingProgram.history:[],reviewHistory:Array.isArray(incomingProgram.reviewHistory)?incomingProgram.reviewHistory:[]}
 };
}
function load(){try{const stored=JSON.parse(localStorage.getItem(KEY));return stored?normalizeDatabase(stored):fresh()}catch{return fresh()}}
// One route for every workout write, including offline edits and restores.
// Reject a stale tab before it can overwrite the active tab's newer snapshot.
const forgeStore=(()=>{
 let previous, blocked=false, unsaved=false;
 try{
  previous=localStorage.getItem(KEY);
  if(previous!==null){
   const data=JSON.parse(previous);
   blocked=!Array.isArray(data?.sessions)||!Array.isArray(data?.exercises);
  }
 }catch{blocked=true;}
 function current(){return !blocked && localStorage.getItem(KEY)===previous;}
 function write(value,notify=true){
  try{
   if(!current())throw Error("Device data changed. Reopen FORGE to load the latest copy.");
   if(value===null)localStorage.removeItem(KEY);
   else localStorage.setItem(KEY,value);
  }catch(error){
   if(notify){
    unsaved=true;
    setSyncNote("Changes not saved · Export a backup before leaving", "error");
    window.dispatchEvent(new Event("forge-save-failed"));
    toast("Could not save. Keep FORGE open and export a backup.");
   }
   throw error;
  }
  const recovered=unsaved;
  unsaved=false;
  previous=value;
  if(recovered)setSyncNote("Saved on this device","waiting");
  if(notify)window.dispatchEvent(new Event("forge-save"));
 }
 return {current,write,get unsaved(){return unsaved;},canReset:false};
})();
let db=load();
function save(){forgeStore.write(JSON.stringify(db));render()}
function id(){return crypto.randomUUID?crypto.randomUUID():"id"+Date.now()+Math.random()}
function dateKey(d=new Date()){let x=new Date(d.getFullYear(),d.getMonth(),d.getDate());return `${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,"0")}-${String(x.getDate()).padStart(2,"0")}`}
function toast(msg){let t=$("#toast");t.textContent=msg;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),1800)}
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function go(tab){$$(".page").forEach(p=>p.classList.toggle("active",p.id===tab+"Page"));$$(".tab").forEach(b=>b.classList.toggle("active",b.dataset.tab===tab));window.scrollTo(0,0);render()}
$$(".tab").forEach(b=>b.addEventListener("click",()=>go(b.dataset.tab)));
$$("[data-go]").forEach(b=>b.addEventListener("click",()=>go(b.dataset.go)));
$("#profileBtn").onclick=()=>go("profile");
$("#homeSync").onclick=()=>{
 go("profile");
 const target=$("#forgeCloudContent h2")||$("#forgeCloudPanel");
 target.tabIndex=-1;
 target.focus();
};
function setSyncNote(text,state){
 if(forgeStore.unsaved){text="Changes not saved · Export a backup before leaving";state="error";}
 $$("[data-sync-note]").forEach(note=>{
  if(note.textContent!==text)note.textContent=text;
  note.dataset.state=state;
 });
}
if(navigator.onLine===false)setSyncNote("Offline · Saved on this device","waiting");
function weekDates(){let now=new Date(),day=(now.getDay()+6)%7,m=new Date(now);m.setDate(now.getDate()-day);return Array.from({length:7},(_,i)=>{let d=new Date(m);d.setDate(m.getDate()+i);return d})}
function weekHTML(){let dates=weekDates();return dates.map(d=>{let k=dateKey(d),done=db.sessions.some(s=>s.date===k);return `<div class="day ${done?"done":""} ${k===dateKey()?"today":""}">${d.toLocaleDateString(undefined,{weekday:"short"})}<b>${d.getDate()}</b>${done?"●":""}</div>`}).join("")}
function render(){
 $("#todayLabel").textContent=new Date().toLocaleDateString(undefined,{weekday:"long",month:"long",day:"numeric"}).toUpperCase();
 $("#weekStrip").innerHTML=weekHTML();$("#plannerWeek").innerHTML=weekHTML();$("#plannerMonth").textContent=new Date().toLocaleDateString(undefined,{month:"long",year:"numeric"});
 let scheduled=db.schedule.find(x=>x.date===dateKey());let routine=db.routines.find(r=>r.id===scheduled?.routineId);
 $("#todayWorkoutName").textContent=db.active?"Workout in progress":routine?.name||"No workout scheduled";
 $("#todayWorkoutMeta").textContent=db.active?"Your session is saved. Pick up where you left off.":routine?`${routine.exercises.length} exercises · Ready when you are`:"Start a quick session or create a routine in Workout.";
 $("#homeStartBtn").textContent=db.active?"↗ RESUME WORKOUT":routine?"▶ START TODAY'S WORKOUT":"＋ QUICK START";
 $("#homeStartBtn").onclick=()=>db.active?openSession():routine?startSession(routine):quickStart();
 let count=db.sessions.filter(s=>weekDates().some(d=>dateKey(d)===s.date)).length;$("#weekCount").textContent=`${count} session${count===1?"":"s"}`;
 $("#recentHome").innerHTML=db.sessions.slice().reverse().slice(0,2).map(sessionCard).join("")||'<div class="empty">Your completed workouts will show here.</div>';
 $("#routineCount").textContent=`${db.routines.length} routines`;
 $("#routineList").innerHTML=db.routines.map(r=>`<div class="item-card"><div><h3>${esc(r.name)}</h3><p>${r.exercises.length} exercises</p></div><div class="item-actions"><button class="mini-btn" data-start="${r.id}">START</button><button class="mini-btn" data-edit="${r.id}">EDIT</button></div></div>`).join("")||'<div class="empty">No routines yet. Create your first one.</div>';
 $$("[data-start]").forEach(b=>b.onclick=()=>startSession(db.routines.find(r=>r.id===b.dataset.start)));$$("[data-edit]").forEach(b=>b.onclick=()=>routineModal(b.dataset.edit));
 renderExercises();
 $("#totalWorkouts").textContent=db.sessions.length;$("#totalSets").textContent=db.sessions.reduce((n,s)=>n+s.exercises.reduce((a,e)=>a+e.sets.filter(x=>x.done).length,0),0);$("#thisWeek").textContent=count;
 updateAchievements();$("#achievementCount").textContent=db.achievements.length;
 $("#achievementList").innerHTML=achievementDefs.map(a=>`<div class="item-card"><div><h3>${a.icon} ${a.name}</h3><p>${a.desc}</p></div><span>${db.achievements.includes(a.id)?"<span style='color:var(--green)'>UNLOCKED</span>":"🔒"}</span></div>`).join("");
 $("#historyCount").textContent=`${db.sessions.length} RECORDS`;$("#historyList").innerHTML=db.sessions.slice().reverse().map(sessionCard).join("")||'<div class="empty">Completed workouts will appear here.</div>';
 $("#scheduleList").innerHTML=db.schedule.slice().sort((a,b)=>a.date.localeCompare(b.date)).map(s=>{let r=db.routines.find(x=>x.id===s.routineId);return `<div class="item-card"><div><h3>${esc(r?.name||"Deleted routine")}</h3><p>${s.date}</p></div><button class="mini-btn" data-unschedule="${s.id}">REMOVE</button></div>`}).join("")||'<div class="empty">No workouts scheduled yet.</div>';
 $$("[data-unschedule]").forEach(b=>b.onclick=()=>{db.schedule=db.schedule.filter(s=>s.id!==b.dataset.unschedule);save()});
 $("#userName").value=db.profile.name;$("#unitSelect").value=db.profile.unit;$("#autoTimer").checked=db.profile.autoTimer;$("#restDuration").value=db.profile.restDuration;
 renderHomeInsights(count);
}
function renderHomeInsights(weekCount){
 const totalSets=db.sessions.reduce((n,s)=>n+s.exercises.reduce((a,e)=>a+e.sets.filter(x=>x.done).length,0),0);
 $("#dashWorkouts").textContent=db.sessions.length;
 $("#dashWeek").textContent=weekCount;
 $("#dashSets").textContent=totalSets;
 const days=weekDates();
 const counts=days.map(d=>db.sessions.filter(s=>s.date===dateKey(d)).length);
 const max=Math.max(1,...counts);
 $("#activityChart").innerHTML=days.map((d,i)=>{
   const height=Math.max(5,Math.round(counts[i]/max*100));
   return `<div class="activity-day"><div class="activity-bar-wrap"><div class="activity-bar ${counts[i]?"has-workout":""}" style="height:${height}%"></div></div><b>${counts[i]||""}</b><small>${d.toLocaleDateString(undefined,{weekday:"short"}).slice(0,1)}</small></div>`;
 }).join("");
 $("#activitySummary").textContent=`${counts.reduce((a,b)=>a+b,0)} SESSIONS THIS WEEK`;
}
function sessionCard(s){let sets=s.exercises.reduce((n,e)=>n+e.sets.filter(x=>x.done).length,0);return `<div class="item-card"><div><h3>${esc(s.name)}</h3><p>${s.date} · ${s.exercises.length} exercises · ${sets} sets</p></div><button class="mini-btn" data-session="${s.id}">VIEW</button></div>`}
function renderExercises(){let q=($("#exerciseSearch")?.value||"").toLowerCase();let list=db.exercises.filter(e=>(e.name+" "+e.muscle+" "+e.equipment).toLowerCase().includes(q));$("#exerciseList").innerHTML=list.map(e=>`<div class="exercise-card" data-ex="${e.id}"><b>${esc(e.name)}</b><small>${e.muscle} · ${e.equipment}</small></div>`).join("");$$("[data-ex]").forEach(el=>el.onclick=()=>exerciseInfo(el.dataset.ex))}
$("#exerciseSearch").oninput=renderExercises;
let workoutOpener=null;
function modal(html){
 const root=$("#modalContent"), backdrop=$("#modalBackdrop");
 if(backdrop.classList.contains("hidden"))workoutOpener=document.activeElement;
 const previousId=root.contains(document.activeElement)?document.activeElement.id:null;
 root.innerHTML=html;
 backdrop.classList.remove("hidden");
 const title=root.querySelector("#activeWorkoutTitle, #workoutSummaryTitle");
 $(".app-shell").inert=!!title;
 if(!title)return clearWorkoutDialog(root);
 root.setAttribute("role","dialog");
 root.setAttribute("aria-modal","true");
 root.setAttribute("aria-labelledby","workoutStage "+title.id);
 // Extensions rebuild the workout controls synchronously, including the round switch.
 const focusWorkout=()=>{
  if(!root.contains(title)||root.inert||backdrop.inert)return;
  const previous=previousId&&document.getElementById(previousId);
  const target=previous&&root.contains(previous)&&!previous.disabled?previous:title;
  target.focus({preventScroll:true});
 };
 if(previousId&&title.id==="activeWorkoutTitle")queueMicrotask(focusWorkout);
 else focusWorkout();
}
function clearWorkoutDialog(root){
 root.removeAttribute("role");
 root.removeAttribute("aria-modal");
 root.removeAttribute("aria-labelledby");
}
function closeModal(){
 if(timerInterval){clearInterval(timerInterval);timerInterval=null;}
 const root=$("#modalContent"), workout=root.hasAttribute("aria-modal");
 $("#modalBackdrop").classList.add("hidden");
 $(".app-shell").inert=false;
 root.innerHTML="";
 if(workout){
  clearWorkoutDialog(root);
  if(workoutOpener?.isConnected)workoutOpener.focus({preventScroll:true});
  if(document.activeElement===document.body)$(".tab.active")?.focus({preventScroll:true});
 }
 workoutOpener=null;
}
$("#modalContent").addEventListener("keydown",event=>{
 const root=event.currentTarget;
 if(!root.hasAttribute("aria-modal")||event.defaultPrevented||event.isComposing)return;
 if(event.key==="Escape"){
  event.preventDefault();
  closeModal();
 }else if(event.key==="Tab"){
  const controls=[...root.querySelectorAll("button,input,select,textarea,a[href],[tabindex]")].filter(
   el=>el.tabIndex>=0&&!el.disabled&&el.getClientRects().length);
  const first=controls[0],last=controls.at(-1);
  if(!first)return;
  if(event.shiftKey&&(document.activeElement===first||document.activeElement.tabIndex<0)){
   event.preventDefault();last.focus();
  }else if(!event.shiftKey&&document.activeElement===last){
   event.preventDefault();first.focus();
  }
 }
});
$("#modalBackdrop").addEventListener("click",e=>{if(e.target.id==="modalBackdrop")closeModal()});
function routineModal(rid){let r=db.routines.find(x=>x.id===rid),chosen=r?[...r.exercises]:[];modal(`<h2>${r?"Edit routine":"New routine"}</h2><label>ROUTINE NAME</label><input id="routineName" maxlength="50" value="${esc(r?.name||"")} " placeholder="e.g. Upper body"><label>ADD EXERCISES</label><input id="routineSearch" placeholder="Search exercise library"><div id="routineChoices" class="stack"></div><div class="section-heading"><h2>Selected (${chosen.length})</h2></div><div id="chosenExercises" class="stack"></div><button class="primary full" id="saveRoutine">SAVE ROUTINE</button><button class="secondary full" id="cancelModal">CANCEL</button>`);
 const update=()=>{$("#routineChoices").innerHTML=db.exercises.filter(e=>e.name.toLowerCase().includes($("#routineSearch").value.toLowerCase())&&!chosen.includes(e.id)).slice(0,8).map(e=>`<div class="item-card"><div><h3>${esc(e.name)}</h3><p>${e.muscle}</p></div><button class="mini-btn" data-addex="${e.id}">ADD</button></div>`).join("");$$("[data-addex]").forEach(b=>b.onclick=()=>{chosen.push(b.dataset.addex);update()});$("#chosenExercises").innerHTML=chosen.map((x,i)=>{let e=db.exercises.find(z=>z.id===x);return `<div class="item-card"><div><h3>${esc(e?.name||"Exercise")}</h3></div><button class="mini-btn" data-rmex="${i}">REMOVE</button></div>`}).join("")||'<div class="empty">Add exercises to your routine.</div>';$$("[data-rmex]").forEach(b=>b.onclick=()=>{chosen.splice(+b.dataset.rmex,1);update()})};$("#routineSearch").oninput=update;update();
 $("#saveRoutine").onclick=()=>{let name=$("#routineName").value.trim();if(!name)return toast("Enter a routine name");if(!chosen.length)return toast("Add at least one exercise");if(r){r.name=name;r.exercises=chosen}else db.routines.push({id:id(),name,exercises:chosen});save();closeModal();toast("Routine saved")};$("#cancelModal").onclick=closeModal;
}
$("#newRoutineBtn").onclick=()=>routineModal();$("#quickStartBtn").onclick=quickStart;
function quickStart(){startSession({id:null,name:"Quick workout",exercises:[]})}
function startSession(r){if(db.active){openSession();return}db.active={id:id(),name:r.name,started:Date.now(),routineId:r.id||null,exercises:r.exercises.map((exid,index)=>({exerciseId:exid,routineExerciseIndex:index,sets:[{weight:"",reps:"",done:false,type:"Working"}]}))};save();openSession()}
function openSession(restoreScrollTop){let s=db.active;if(!s)return;renderSessionModal(restoreScrollTop)}
function openSessionExercisePicker(){
 const sessionScrollTop=$("#modalContent")?.scrollTop||0;
 const active=db.active;
 if(!active){toast("Start a workout before adding exercises");return;}
 if(active.pausedAt){toast("Resume your workout before adding exercises");return;}
 modal(
  '<div class="eyebrow">BUILD YOUR WORKOUT</div>'+
  '<div class="section-heading"><h2>Add an exercise</h2><button type="button" class="text-btn" id="quickAddBack">BACK TO WORKOUT</button></div>'+
  '<p class="muted">Search the library and add an exercise to this session.</p>'+
  '<input class="search" id="quickAddExerciseSearch" type="search" placeholder="Search exercises, muscle groups or equipment" autocomplete="off">'+
  '<div class="quick-picker-count" id="quickAddExerciseCount"></div>'+
  '<div class="stack quick-picker-results" id="quickAddExerciseResults"></div>'
 );
 const search=$("#quickAddExerciseSearch"),results=$("#quickAddExerciseResults"),count=$("#quickAddExerciseCount"),back=$("#quickAddBack");
 if(!search||!results||!count||!back){toast("Exercise picker could not open");return;}
 back.onclick=()=>renderSessionModal(sessionScrollTop);
 const draw=()=>{
  const query=search.value.trim().toLowerCase();
  const exercises=(db.exercises||[]).filter(ex=>(String(ex.name||"")+" "+String(ex.muscle||"")+" "+String(ex.equipment||"")).toLowerCase().includes(query)).sort((a,b)=>String(a.name||"").localeCompare(String(b.name||"")));
  count.textContent=exercises.length+" EXERCISE"+(exercises.length===1?"":"S")+" FOUND";
  results.innerHTML=exercises.map(ex=>{
   const already=(db.active?.exercises||[]).some(item=>item.exerciseId===ex.id);
   return '<div class="item-card quick-picker-result"><div class="quick-picker-exercise"><h3>'+esc(ex.name||"Exercise")+'</h3><p>'+esc(ex.muscle||"Other")+' · '+esc(ex.equipment||"Other")+(ex.custom?' · CUSTOM':'')+'</p></div><button type="button" class="mini-btn" data-quick-add="'+esc(ex.id)+'" '+(already?'disabled':'')+'>'+(already?'ADDED':'ADD')+'</button></div>';
  }).join("")||'<div class="empty">No matching exercises. Try another search.</div>';
  results.querySelectorAll("[data-quick-add]").forEach(button=>{
   button.onclick=()=>{
    const current=db.active;
    if(!current||current.id!==active.id){toast("This workout is no longer active");return;}
    if(current.pausedAt){toast("Resume your workout before adding exercises");return;}
    const exercise=db.exercises.find(item=>item.id===button.dataset.quickAdd);
    if(!exercise)return;
    if(current.exercises.some(item=>item.exerciseId===exercise.id)){toast("That exercise is already in this workout");return;}
    const entry={exerciseId:exercise.id,sets:[{weight:"",reps:"",target:"",unit:"reps",perSide:false,note:"",done:false,type:"Working"}]};
    current.exercises.push(entry);
    try{forgeStore.write(JSON.stringify(db));}
    catch(error){current.exercises.pop();toast("Could not save the exercise. Check device storage.");return;}
    toast(exercise.name+" added");
    renderSessionModal(sessionScrollTop);
   };
  });
 };
 search.oninput=draw;
 draw();
}
function openChangeExercisePicker(exerciseIndex){
 const sessionScrollTop=$("#modalContent")?.scrollTop||0;
 const active=db.active;
 const entry=active?.exercises?.[exerciseIndex];
 if(!active||!entry){toast("Exercise could not be found");return;}
 if(active.pausedAt){toast("Resume your workout before changing exercises");return;}
 const currentExerciseId=entry.exerciseId;
 modal('<div class="eyebrow">UPDATE YOUR SESSION</div>'+
  '<div class="section-heading"><h2>Change exercise</h2><button type="button" class="text-btn" id="changeExerciseBack">BACK</button></div>'+
  '<p class="muted">Your existing sets, weights, reps and completion marks will stay with this exercise entry.</p>'+
  '<input class="search" id="changeExerciseSearch" type="search" placeholder="Search exercise library" autocomplete="off">'+
  '<div class="quick-picker-count" id="changeExerciseCount"></div>'+
  '<div class="stack quick-picker-results" id="changeExerciseResults"></div>');
 const search=$("#changeExerciseSearch"),results=$("#changeExerciseResults"),count=$("#changeExerciseCount"),back=$("#changeExerciseBack");
 if(!search||!results||!count||!back){toast("Exercise picker could not open");return;}
 back.onclick=()=>renderSessionModal(sessionScrollTop);
 const draw=()=>{
  const query=search.value.trim().toLowerCase();
  const exercises=(db.exercises||[]).filter(ex=>ex.id!==currentExerciseId&&(String(ex.name||"")+" "+String(ex.muscle||"")+" "+String(ex.equipment||"")).toLowerCase().includes(query)).sort((a,b)=>String(a.name||"").localeCompare(String(b.name||"")));
  count.textContent=exercises.length+" EXERCISE"+(exercises.length===1?"":"S")+" FOUND";
  results.innerHTML=exercises.map(ex=>{
   const already=(db.active?.exercises||[]).some((item,index)=>index!==exerciseIndex&&item.exerciseId===ex.id);
   return '<div class="item-card quick-picker-result"><div class="quick-picker-exercise"><h3>'+esc(ex.name||"Exercise")+'</h3><p>'+esc(ex.muscle||"Other")+' · '+esc(ex.equipment||"Other")+'</p></div><button type="button" class="mini-btn" data-replace-exercise="'+esc(ex.id)+'" '+(already?'disabled':'')+'>'+(already?'IN WORKOUT':'SELECT')+'</button></div>';
  }).join("")||'<div class="empty">No matching exercises. Try another search.</div>';
  results.querySelectorAll("[data-replace-exercise]").forEach(button=>button.onclick=()=>{
   const current=db.active;
   if(!current||current.id!==active.id||!current.exercises[exerciseIndex]){toast("This workout is no longer active");return;}
   if(current.pausedAt){toast("Resume your workout before changing exercises");return;}
   const replacement=db.exercises.find(item=>item.id===button.dataset.replaceExercise);
   if(!replacement)return;
   if(current.exercises.some((item,index)=>index!==exerciseIndex&&item.exerciseId===replacement.id)){toast("That exercise is already in this workout");return;}
   const previousId=current.exercises[exerciseIndex].exerciseId;
   current.exercises[exerciseIndex].exerciseId=replacement.id;
   try{forgeStore.write(JSON.stringify(db));}
   catch(error){current.exercises[exerciseIndex].exerciseId=previousId;toast("Could not save the change. Check device storage.");return;}
   toast("Exercise changed to "+replacement.name);
   renderSessionModal(sessionScrollTop);
  });
 };
 search.oninput=draw;
 draw();
}
function renderSessionModal(restoreScrollTop){let s=db.active;if(!s)return;const sessionScrollTop=Number.isFinite(restoreScrollTop)?restoreScrollTop:($("#modalContent")?.scrollTop||0);modal(`<div class="eyebrow" id="workoutStage">ACTIVE SESSION</div><h2 id="activeWorkoutTitle" tabindex="-1">${esc(s.name)}</h2><p class="muted">Started ${new Date(s.started).toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"})}. Your changes save automatically.</p><div id="activeExercises"></div><button class="secondary full" id="addSessionExercise">＋ ADD EXERCISE</button><button class="primary full" id="finishSession">FINISH WORKOUT</button><button class="danger full" id="cancelSession">CANCEL WORKOUT</button>`);
 const draw=()=>{let wrap=$("#activeExercises");wrap.innerHTML=s.exercises.map((e,i)=>{let ex=db.exercises.find(x=>x.id===e.exerciseId);return `<div class="panel" style="margin:12px 0"><div class="section-heading"><h2>${esc(ex?.name||"Exercise")}</h2><div class="row" style="gap:8px;align-items:center"><button class="text-btn" data-change-exercise="${i}">CHANGE</button><button class="text-btn" data-addset="${i}">＋ SET</button></div></div><div class="set-row"><small>SET</small><small>WEIGHT (${db.profile.unit})</small><small>REPS</small><small>✓</small></div>${e.sets.map((set,j)=>`<div class="set-row"><span>${j+1}</span><input type="number" min="0" step="0.5" placeholder="0" value="${esc(set.weight)}" data-weight="${i}-${j}"><input type="number" min="0" step="1" placeholder="0" value="${esc(set.reps)}" data-reps="${i}-${j}"><input type="checkbox" ${set.done?"checked":""} data-done="${i}-${j}" aria-label="Set completed"></div>`).join("")}<p class="muted" style="font-size:10px">Previous: ${previousFor(e.exerciseId)}</p></div>`}).join("")||'<div class="empty workout-empty-state"><b>Your workout is empty</b><span>Add exercises to build this session.</span></div>';$$("[data-weight]").forEach(x=>{const saveValue=()=>{let [i,j]=x.dataset.weight.split("-").map(Number);if(s.exercises[i]?.sets[j]){s.exercises[i].sets[j].weight=x.value;persistActive()}};x.oninput=saveValue;x.onchange=saveValue});$$("[data-reps]").forEach(x=>{const saveValue=()=>{let [i,j]=x.dataset.reps.split("-").map(Number);if(s.exercises[i]?.sets[j]){s.exercises[i].sets[j].reps=x.value;persistActive()}};x.oninput=saveValue;x.onchange=saveValue});$$("[data-done]").forEach(x=>x.onchange=()=>{let [i,j]=x.dataset.done.split("-").map(Number);s.exercises[i].sets[j].done=x.checked;persistActive();if(x.checked&&db.profile.autoTimer)startRestTimer()});$$("[data-addset]").forEach(x=>x.onclick=()=>{const sets=s.exercises[+x.dataset.addset].sets,previous=sets[sets.length-1]||{};sets.push({weight:"",reps:"",target:previous.target||"",unit:previous.unit||"reps",perSide:!!previous.perSide,note:previous.note||"",done:false,type:"Working"});persistActive();renderSessionModal()});$$("[data-change-exercise]").forEach(x=>x.onclick=()=>openChangeExercisePicker(+x.dataset.changeExercise))};draw();
 // Restore only once the extension panels have been inserted.
 const currentWrap=$("#activeExercises");
 queueMicrotask(()=>{
  if(currentWrap===$("#activeExercises"))$("#modalContent").scrollTop=sessionScrollTop;
 });
 $("#addSessionExercise").onclick=()=>openSessionExercisePicker();
 $("#finishSession").onclick=()=>window.forgeFinishWorkout(s);
 $("#cancelSession").onclick=async()=>{if(await window.forgeConfirm("This session and its unsaved entries will be discarded. This cannot be undone.",{title:"Cancel this workout?",confirmLabel:"DISCARD WORKOUT",danger:true})){db.active=null;save();closeModal()}};
}
function persistActive(){forgeStore.write(JSON.stringify(db))}
function previousFor(exid){let old=[...db.sessions].reverse().flatMap(s=>s.exercises).find(e=>e.exerciseId===exid);if(!old)return"No previous record";let done=old.sets.filter(x=>x.done);return done.length?done.map(x=>`${x.weight||0}${db.profile.unit} × ${x.reps||0}`).join(", "):"No completed sets"}
let timerInterval=null;
function startRestTimer(){
 const sessionScrollTop=$("#modalContent")?.scrollTop||0;
 if(timerInterval)clearInterval(timerInterval);
 let end=Date.now()+db.profile.restDuration*1000;
 modal(`<div class="eyebrow">REST TIMER</div><h2>Recover. Then go again.</h2><div id="timerDisplay" style="font-size:64px;text-align:center;color:var(--green);font-weight:900;padding:25px 0">--:--</div><div class="row"><button class="secondary" id="add15">+15 SEC</button><button class="secondary" id="add30">+30 SEC</button></div><button class="primary full" id="skipTimer">SKIP REST</button>`);
 const finishRest=()=>{if(timerInterval){clearInterval(timerInterval);timerInterval=null;}closeModal();if(db.active)openSession(sessionScrollTop);};
 const update=()=>{
  const rem=Math.max(0,Math.ceil((end-Date.now())/1000));
  const display=$("#timerDisplay");if(display)display.textContent=`${String(Math.floor(rem/60)).padStart(2,"0")}:${String(rem%60).padStart(2,"0")}`;
  if(!rem){if(navigator.vibrate)navigator.vibrate([150,80,150]);toast("Rest complete");finishRest();}
 };
 update();
 if(end>Date.now())timerInterval=setInterval(update,250);
 $("#add15").onclick=()=>{end+=15000;update()};
 $("#add30").onclick=()=>{end+=30000;update()};
 $("#skipTimer").onclick=finishRest;
}
function exerciseInfo(exid){let e=db.exercises.find(x=>x.id===exid);if(!e)return;modal(`<div class="eyebrow">${esc(e.muscle.toUpperCase())}</div><h2>${esc(e.name)}</h2><p class="muted">Equipment: ${esc(e.equipment)}</p><div class="panel"><b>HOW TO PERFORM</b><p class="muted">${esc(e.instructions)}</p></div><button class="primary full" id="addToQuick">ADD TO QUICK SESSION</button><button class="secondary full" id="closeInfo">CLOSE</button>`);$("#addToQuick").onclick=()=>{if(!db.active)db.active={id:id(),name:"Quick workout",started:Date.now(),exercises:[]};db.active.exercises.push({exerciseId:e.id,sets:[{weight:"",reps:"",done:false,type:"Working"}]});persistActive();closeModal();openSession()};$("#closeInfo").onclick=closeModal}
const achievementDefs=[{id:"first",name:"First Forge",desc:"Complete your first workout.",icon:"⚡",test:()=>db.sessions.length>=1},{id:"five",name:"Building Momentum",desc:"Complete five workouts.",icon:"🔥",test:()=>db.sessions.length>=5},{id:"ten",name:"In The Groove",desc:"Complete ten workouts.",icon:"🏆",test:()=>db.sessions.length>=10},{id:"twentyfive",name:"Forged",desc:"Complete twenty-five workouts.",icon:"💎",test:()=>db.sessions.length>=25},{id:"pr",name:"Personal Best",desc:"Record a completed set.",icon:"🎯",test:()=>db.sessions.some(s=>s.exercises.some(e=>e.sets.some(x=>x.done)))}];
function updateAchievements(){achievementDefs.forEach(a=>{if(a.test()&&!db.achievements.includes(a.id))db.achievements.push(a.id)})}
$("#scheduleBtn").onclick=()=>{if(!db.routines.length)return toast("Create a routine first");modal(`<h2>Schedule workout</h2><label>ROUTINE</label><select id="scheduleRoutine">${db.routines.map(r=>`<option value="${r.id}">${esc(r.name)}</option>`).join("")}</select><label>DATE</label><input type="date" id="scheduleDate" value="${dateKey()}"><button class="primary full" id="saveSchedule">ADD TO PLANNER</button>`);$("#saveSchedule").onclick=()=>{db.schedule.push({id:id(),routineId:$("#scheduleRoutine").value,date:$("#scheduleDate").value});save();closeModal();toast("Workout scheduled")}};
$("#saveProfile").onclick=()=>{db.profile.name=$("#userName").value.trim();db.profile.unit=$("#unitSelect").value;db.profile.autoTimer=$("#autoTimer").checked;db.profile.restDuration=Math.min(600,Math.max(15,Number($("#restDuration").value)||90));save();toast("Preferences saved")};
// Backup, restore and reset actions are bound in forge-upgrades.js.
function openSavedSession(sessionId){
 const s=db.sessions.find(x=>x.id===sessionId);
 if(!s){toast("Workout not found");return;}
 const exercises=Array.isArray(s.exercises)?s.exercises:[];
 const detailHTML=exercises.map(entry=>{
  const exercise=db.exercises.find(x=>x.id===entry.exerciseId);
  const sets=Array.isArray(entry.sets)?entry.sets:[];
  const summary=sets.map(set=>`${set.weight||0}${db.profile.unit} × ${set.reps||0}${set.unit==="seconds"?" sec":""}${set.done?" ✓":""}`).join(" · ");
  return `<div class="panel"><b>${esc(exercise?.name||"Exercise")}</b><p class="muted">${summary||"No sets recorded"}</p></div>`;
 }).join("");
 modal(`<h2>${esc(s.name||"Workout")}</h2><p class="muted">${esc(s.date||"Date not recorded")} · ${exercises.length} exercises</p>${detailHTML}<button type="button" class="secondary full" id="closeHistory">CLOSE</button>`);
 const close=$("#closeHistory");if(close)close.onclick=closeModal;
}
// Workout cards are regenerated by render(), so delegate clicks from the document.
document.addEventListener("click",event=>{
 const target=event.target;
 const button=target&&typeof target.closest==="function"?target.closest("[data-session]"):null;
 if(!button)return;
 event.preventDefault();
 openSavedSession(button.dataset.session);
});
$("#profileBtn").textContent=(db.profile.name||"F").slice(0,1).toUpperCase();
if("serviceWorker"in navigator&&location.protocol.startsWith("http")){
 let hadController=!!navigator.serviceWorker.controller;
 let userHasInteracted=false;
 const markInteraction=()=>{userHasInteracted=true;};
 document.addEventListener("pointerdown",markInteraction,{once:true,capture:true});
 document.addEventListener("keydown",markInteraction,{once:true,capture:true});
 function flushVisibleWorkout(){
  if(!db.active)return !forgeStore.unsaved;
  const apply=(selector,attribute,field)=>{
   document.querySelectorAll(selector).forEach(input=>{
    const parts=String(input.dataset[attribute]||"").split("-").map(Number),i=parts[0],j=parts[1];
    const set=db.active?.exercises?.[i]?.sets?.[j];if(set)set[field]=input.value;
   });
  };
  // In round view the hidden list contains stale inputs from other rounds.
  // The live model already includes all edits from their input handlers.
  if(!db.active.roundView){
   apply("[data-weight]","weight","weight");
   apply("[data-reps]","reps","reps");
  }
  apply("[data-circuit-weight]","circuitWeight","weight");
  apply("[data-circuit-quantity]","circuitQuantity","reps");
  if(!db.active.roundView)document.querySelectorAll("[data-done]").forEach(input=>{
   const [i,j]=input.dataset.done.split("-").map(Number),set=db.active?.exercises?.[i]?.sets?.[j];if(set)set.done=input.checked;
  });
  document.querySelectorAll("[data-circuit-done]").forEach(input=>{
   const [i,j]=input.dataset.circuitDone.split("-").map(Number),set=db.active?.exercises?.[i]?.sets?.[j];if(set)set.done=input.checked;
  });
  const feedback=$("#forgeSessionFeedback"),notes=$("#forgeSessionNote"),warmup=$("#forgeWarmup"),cooldown=$("#forgeCooldown");
  if(feedback)db.active.feedback=feedback.value;
  if(notes)db.active.notes=notes.value;
  if(warmup)db.active.warmupDone=warmup.checked;
  if(cooldown)db.active.cooldownDone=cooldown.checked;
  document.querySelectorAll(".exercise-session-note textarea").forEach((input,index)=>{const entry=db.active?.exercises?.[index];if(entry)entry.exerciseNote=input.value;});
  try{forgeStore.write(JSON.stringify(db));return true;}catch(error){return false;}
 }
 function showUpdateNotice(){
  if($("#forgeUpdateNotice"))return;
  const notice=document.createElement("aside");
  notice.id="forgeUpdateNotice";notice.setAttribute("role","status");
  notice.innerHTML='<div class="forge-update-copy"><b>FORGE UPDATE READY</b><small>Your saved workouts stay on this device.</small></div><div class="forge-update-actions"><button type="button" id="forgeUpdateNow">UPDATE NOW</button><button type="button" id="forgeUpdateLater" aria-label="Dismiss update notice">×</button></div>';
  document.body.appendChild(notice);
  $("#forgeUpdateNow").onclick=()=>{if(!flushVisibleWorkout()){toast("Could not save this workout. Keep FORGE open and try again.");return;}window.location.reload();};
  $("#forgeUpdateLater").onclick=()=>notice.remove();
 }
 navigator.serviceWorker.addEventListener("controllerchange",()=>{
  if(!hadController){hadController=true;return;}
  if(!userHasInteracted||document.visibilityState==="hidden"){
   if(flushVisibleWorkout())window.location.reload();else showUpdateNotice();
   return;
  }
  showUpdateNotice();
 });
 function checkForUpdate(){
  if(document.visibilityState!=="visible")return;
  navigator.serviceWorker.getRegistration().then(reg=>{if(reg)reg.update().catch(()=>{});}).catch(()=>{});
 }
 window.addEventListener("load",()=>{
  navigator.serviceWorker.register("./sw.js",{updateViaCache:"none"}).then(reg=>reg.update().catch(()=>{})).catch(()=>{});
 });
 window.addEventListener("pageshow",checkForUpdate);
 document.addEventListener("visibilitychange",checkForUpdate);
}
render();
