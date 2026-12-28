// FORGE coach programme + logging extension
(function(){
  const $=s=>document.querySelector(s);
  const dayNames=["Day 1","Day 2","Day 3","Day 4","Day 5","Day 6","Day 7"];
  const coachDays=[
    {name:"Legs",type:"GYM",items:[["Leg Press",3,[12,10,8]],["Leg Extension",3,[12,10,8]],["Leg Curl",3,[12,10,8]],["Calf Raise",3,[12,10,8]],["Leg Raises",3,[12,10,8]]]},
    {name:"Stability",type:"COACH",items:[["Push-Up Plus",2,[7,7],"6–8 reps"],["Y-T-W",2,[10,10]],["Dead Bug",2,[6,6],"each side"],["Bird Dog",2,[6,6],"each side"]]},
    {name:"Back and Arms",type:"GYM",items:[["Lat Pulldown",3,[12,10,8]],["Seated Cable Row",3,[12,10,8]],["Barbell Curl",2,[8,6]],["Preacher Curl",2,[8,6]],["Hammer Curl",2,[8,6]],["Wrist Curl",3,[12,12,12]],["Sit-Up",3,[15,15,15]]]},
    {name:"Rest",type:"REST",items:[]},
    {name:"Power",type:"COACH",items:[["Vertical Jump",2,[4,4]],["Lateral Hop",2,[6,6],"each side"],["Bear Crawl",2,[15,15],"seconds"],["Side Plank",2,[20,20],"seconds each side"]]},
    {name:"Single Leg",type:"COACH",items:[["Split Squat",2,[5,5],"each leg"],["Single-Leg Romanian Deadlift",2,[5,5],"each leg"],["Elbow Plank",2,[50,50],"seconds"],["Side Plank",2,[20,20],"seconds each side"]]},
    {name:"Rest",type:"REST",items:[]}
  ];
  const additions=[
    ["Leg Extension","Legs","Machine"],["Leg Curl","Legs","Machine"],["Leg Raises","Core","Bodyweight"],
    ["Push-Up Plus","Shoulders","Bodyweight"],["Y-T-W","Shoulders","Bodyweight"],["Dead Bug","Core","Bodyweight"],
    ["Bird Dog","Core","Bodyweight"],["Preacher Curl","Biceps","Machine"],["Wrist Curl","Forearms","Dumbbell"],
    ["Sit-Up","Core","Bodyweight"],["Vertical Jump","Legs","Bodyweight"],["Lateral Hop","Legs","Bodyweight"],
    ["Bear Crawl","Core","Bodyweight"],["Side Plank","Core","Bodyweight"],["Split Squat","Legs","Bodyweight"],
    ["Single-Leg Romanian Deadlift","Legs","Dumbbell"],["Elbow Plank","Core","Bodyweight"]
  ];
  additions.forEach((x,i)=>{
    if(!db.exercises.some(e=>e.name.toLowerCase()===x[0].toLowerCase()))
      db.exercises.push({id:"coach-ex-"+(i+1),name:x[0],muscle:x[1],equipment:x[2],instructions:"Use controlled technique and follow your coach's demonstrations. Stop if you feel pain.",custom:false});
  });
  db.coachProgram=db.coachProgram||{active:false,startDate:null,cycle:0,history:[]};
  const localKey=d=>{const x=new Date(d.getFullYear(),d.getMonth(),d.getDate());return x.getFullYear()+"-"+String(x.getMonth()+1).padStart(2,"0")+"-"+String(x.getDate()).padStart(2,"0")};
  function elapsedDays(){if(!db.coachProgram.active||!db.coachProgram.startDate)return -1;return Math.floor((new Date(localKey(new Date())+"T12:00:00")-new Date(db.coachProgram.startDate+"T12:00:00"))/86400000)}
  function currentDay(){const n=elapsedDays();const plan=db.coachProgram.plan||coachDays;return n>=0&&n<14?plan[n%7]:null}
  function renderPanel(){
    let planner=$("#plannerPage");if(!planner)return;
    let panel=$("#coachProgramPanel");
    if(!panel){
      panel=document.createElement("div");panel.id="coachProgramPanel";panel.className="panel coach-program-panel";
      const anchor=planner.querySelector("#scheduleList");planner.insertBefore(panel,anchor);
    }
    const p=db.coachProgram,n=elapsedDays(),due=p.active&&n>=14;
    const activePlan=p.plan||coachDays;let status=!p.active?"NOT STARTED":due?"REVIEW DUE":"WEEK "+(Math.floor(n/7)+1)+" · DAY "+(n%7+1);
    let description=!p.active?"Your coach's five-session schedule with two rest days. Activate it when you are ready to begin the 14-day block.":due?"Your two-week block is complete. Repeat it or build a new programme for the next block.":(p.programName||"Your coach's schedule")+" is active from "+p.startDate;
    panel.innerHTML='<div class="section-heading"><h2>Coach programme</h2><span>'+status+'</span></div><p class="muted">'+description+'</p><div class="coach-week-preview">'+activePlan.map((d,i)=>'<div class="coach-day-chip '+(d.type==="REST"?"rest":"")+'"><b>'+dayNames[i]+'</b><span>'+d.name+'</span></div>').join("")+'</div>'+
      (!p.active?'<button class="primary full" id="activateCoachPlan">ACTIVATE 2-WEEK PROGRAMME</button>':due?'<button class="primary full" id="buildNewProgramme">BUILD A NEW PROGRAMME</button><button class="secondary full" id="repeatCoachPlan">REPEAT THIS PROGRAMME</button><button class="secondary full" id="laterCoachPlan">DECIDE LATER</button>':'<p class="tiny muted">Programme cycle '+p.cycle+' · 14-day block</p>')+
      (p.history&&p.history.length?'<div class="adaptive-history"><b>PREVIOUS BLOCKS</b>'+p.history.slice().reverse().map(h=>'<p class="muted">Cycle '+h.cycle+' · '+(h.programName||"Coach programme")+' · '+h.startDate+'</p>').join("")+'</div>':'');
    const activate=async()=>{if(!await window.forgeConfirm("Start your coach’s exact seven-day schedule as a 14-day training block?",{title:"Activate coach programme",confirmLabel:"ACTIVATE PROGRAMME"}))return;db.coachProgram.active=true;db.coachProgram.startDate=localKey(new Date());db.coachProgram.cycle=(db.coachProgram.cycle||0)+1;save();};
    const repeat=()=>{db.coachProgram.history.push({startDate:db.coachProgram.startDate,cycle:db.coachProgram.cycle});activateWithoutConfirm();};
    const activateWithoutConfirm=()=>{db.coachProgram.startDate=localKey(new Date());db.coachProgram.cycle=(db.coachProgram.cycle||0)+1;db.coachProgram.active=true;delete db.coachProgram.reviewSnoozedUntil;save();};
    if($("#activateCoachPlan"))$("#activateCoachPlan").onclick=activate;
    if($("#repeatCoachPlan"))$("#repeatCoachPlan").onclick=()=>{db.coachProgram.history.push({startDate:db.coachProgram.startDate,endDate:localKey(new Date()),cycle:db.coachProgram.cycle,programName:db.coachProgram.programName||"Coach programme",plan:db.coachProgram.plan||null,review:db.coachProgram.latestReview||null});activateWithoutConfirm();};
    if($("#laterCoachPlan"))$("#laterCoachPlan").onclick=()=>toast("Programme review postponed");
    if($("#buildNewProgramme"))$("#buildNewProgramme").onclick=()=>window.openAdaptiveBuilder();
  }
  function startCoachDay(day){
    const exercises=day.items.map(item=>{
      const ex=db.exercises.find(e=>e.name.toLowerCase()===item[0].toLowerCase());
      return {exerciseId:ex.id,sets:Array.from({length:item[1]},(_,i)=>({weight:"",reps:String(item[2][i]??item[2][item[2].length-1]),done:false,type:"Working",note:item[3]||"",unit:/seconds/i.test(item[3]||"")?"seconds":"reps",perSide:/side|leg/i.test(item[3]||""),target:String(item[2][i]??item[2][item[2].length-1])}))};
    });
    db.active={id:crypto.randomUUID?crypto.randomUUID():"coach-"+Date.now(),name:day.name+" · "+(db.coachProgram.programName||"Coach programme"),started:Date.now(),exercises};
    save();openSession();
  }
  const baseRender=render;
  render=function(){baseRender();renderPanel();const day=currentDay(),button=$("#homeStartBtn");if(button&&!db.active&&!db.schedule.some(s=>s.date===localKey(new Date()))&&day){$("#todayWorkoutName").textContent=day.name;$("#todayWorkoutMeta").textContent=day.type==="REST"?"Planned recovery day":day.items.length+" exercises · "+(db.coachProgram.programName||"Coach programme");button.textContent=day.type==="REST"?"TODAY IS A REST DAY":"▶ START "+day.name.toUpperCase();button.onclick=()=>day.type==="REST"?toast("Today is a planned rest day."):startCoachDay(day);}};
  const basePrevious=previousFor;
  previousFor=function(exid){
    const text=basePrevious(exid);
    let best=null;
    db.sessions.forEach(s=>s.exercises.filter(e=>e.exerciseId===exid).forEach(e=>e.sets.filter(x=>x.done&&x.type!=="Warm-up"&&Number(x.weight)>0).forEach(x=>{if(!best||Number(x.weight)>best.weight)best={weight:Number(x.weight),date:s.date};})));
    return best?text+" · PB "+best.weight+db.profile.unit+" ("+best.date+")":text;
  };
  const baseSessionModal=renderSessionModal;
  renderSessionModal=function(){
    baseSessionModal();
    const finish=$("#finishSession");if(!finish)return;
    finish.onclick=async()=>{
      const s=db.active;if(!s)return;
      const hasCompletedSets=s.exercises.some(e=>e.sets.some(set=>set.done));
      if(!hasCompletedSets){
        if(typeof window.forgeConfirm!=="function"){toast("Confirmation dialog unavailable. Reopen FORGE before finishing this empty workout.");return;}
        if(!await window.forgeConfirm("You have not marked any sets as complete. Do you still want to save this workout?",{title:"Finish without completed sets?",confirmLabel:"FINISH ANYWAY"}))return;
      }
      const ended=Date.now(),completed=s.exercises.reduce((n,e)=>n+e.sets.filter(x=>x.done).length,0),duration=Math.max(0,Math.round((ended-s.started)/60000));
      const records=[];
      s.exercises.forEach(e=>{
        let priorWeight=0,priorQuantity=0;
        db.sessions.forEach(old=>old.exercises.filter(x=>x.exerciseId===e.exerciseId).forEach(x=>x.sets.filter(z=>z.done&&z.type!=="Warm-up").forEach(z=>{
          const weight=Number(z.weight)||0,quantity=Number(z.reps)||0;
          if(weight>priorWeight||(weight===priorWeight&&quantity>priorQuantity)){priorWeight=weight;priorQuantity=quantity;}
        })));
        const logged=e.sets.filter(x=>x.done&&x.type!=="Warm-up");
        const best=logged.reduce((a,z)=>{const weight=Number(z.weight)||0,quantity=Number(z.reps)||0;return !a||weight>a.weight||(weight===a.weight&&quantity>a.quantity)?{weight,quantity,unit:z.unit||"reps",perSide:!!z.perSide}:a;},null);
        if(best&&(best.weight>priorWeight||(best.weight===priorWeight&&best.quantity>priorQuantity))){
          const ex=db.exercises.find(x=>x.id===e.exerciseId);
          records.push({name:ex?ex.name:"Exercise",weight:best.weight,quantity:best.quantity,unit:best.unit,perSide:best.perSide});
        }
      });
      db.sessions.push({id:s.id,name:s.name,date:localKey(new Date()),started:s.started,ended,duration,exercises:JSON.parse(JSON.stringify(s.exercises)),notes:s.notes||"",feedback:s.feedback||"",warmupDone:!!s.warmupDone,cooldownDone:!!s.cooldownDone});
      db.active=null;save();closeModal();
      const summary=document.createElement("div");summary.className="modal";
      summary.innerHTML='<div class="eyebrow">SESSION COMPLETE</div><h2>'+s.name.replace(/[&<>]/g,"")+'</h2><div class="stats-grid"><div class="stat-card"><div class="stat-label">DURATION</div><strong>'+duration+'</strong><small>minutes</small></div><div class="stat-card"><div class="stat-label">COMPLETED SETS</div><strong>'+completed+'</strong><small>sets</small></div><div class="stat-card"><div class="stat-label">EXERCISES</div><strong>'+s.exercises.length+'</strong><small>logged</small></div><div class="stat-card"><div class="stat-label">NEW BESTS</div><strong>'+records.length+'</strong><small>personal records</small></div></div>'+
        (records.length?'<div class="panel"><b>PERSONAL RECORDS</b>'+records.map(r=>'<p class="muted">'+r.name.replace(/[&<>]/g,"")+' — '+(r.weight>0?r.weight+db.profile.unit+' · ':'Bodyweight · ')+r.quantity+' '+(r.unit==='seconds'?(r.perSide?'sec/side':'sec'):(r.perSide?'reps/side':'reps'))+'</p>').join("")+'</div>':'')+'<button class="primary full" id="closeWorkoutSummary">DONE</button>';
      const syncNote=document.createElement("p");
      syncNote.className="forge-sync-note";syncNote.dataset.syncNote="";
      syncNote.setAttribute("role","status");
      syncNote.textContent=$("#homeSync").textContent;
      syncNote.dataset.state=$("#homeSync").dataset.state||"";
      summary.querySelector("#closeWorkoutSummary").before(syncNote);
      $("#modalContent").appendChild(summary);$("#modalBackdrop").classList.remove("hidden");$("#closeWorkoutSummary").onclick=closeModal;
    };
  };
  render();
})();