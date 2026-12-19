// FORGE Adaptive Training — local, rule-based programme builder.
(function(){
  const $=s=>document.querySelector(s);
  const dayLabels=["Day 1","Day 2","Day 3","Day 4","Day 5","Day 6","Day 7"];
  const templates={
    "General fitness":{
      gym:[
        [["Leg Press",2,[10,10]],["Lat Pulldown",2,[10,10]],["Barbell Bench Press",2,[10,10]],["Dead Bug",2,[6,6],"each side"]],
        [["Goblet Squat",2,[10,10]],["Seated Cable Row",2,[10,10]],["Dumbbell Shoulder Press",2,[10,10]],["Plank",2,[20,20],"seconds"]],
        [["Romanian Deadlift",2,[10,10]],["Push-Up",2,[8,8]],["Lateral Raise",2,[12,12]],["Bird Dog",2,[6,6],"each side"]]
      ],
      basic:[
        [["Goblet Squat",2,[10,10]],["One-Arm Dumbbell Row",2,[10,10]],["Push-Up",2,[8,8]],["Dead Bug",2,[6,6],"each side"]],
        [["Split Squat",2,[8,8],"each leg"],["Dumbbell Shoulder Press",2,[10,10]],["Hammer Curl",2,[10,10]],["Plank",2,[20,20],"seconds"]],
        [["Romanian Deadlift",2,[10,10]],["Push-Up",2,[8,8]],["Lateral Raise",2,[12,12]],["Bird Dog",2,[6,6],"each side"]]
      ],
      body:[
        [["Squat",2,[10,10]],["Push-Up",2,[8,8]],["Bird Dog",2,[6,6],"each side"],["Dead Bug",2,[6,6],"each side"]],
        [["Split Squat",2,[8,8],"each leg"],["Glute Bridge",2,[12,12]],["Plank",2,[20,20],"seconds"],["Y-T-W",2,[10,10]]],
        [["Reverse Lunge",2,[8,8],"each leg"],["Push-Up",2,[8,8]],["Side Plank",2,[15,15],"seconds each side"],["Bird Dog",2,[6,6],"each side"]]
      ]
    },
    "Strength fundamentals":{
      gym:[
        [["Leg Press",2,[8,8]],["Barbell Bench Press",2,[8,8]],["Seated Cable Row",2,[10,10]],["Plank",2,[20,20],"seconds"]],
        [["Goblet Squat",2,[8,8]],["Lat Pulldown",2,[10,10]],["Dumbbell Shoulder Press",2,[10,10]],["Dead Bug",2,[6,6],"each side"]],
        [["Romanian Deadlift",2,[8,8]],["Incline Dumbbell Press",2,[10,10]],["One-Arm Dumbbell Row",2,[10,10]],["Bird Dog",2,[6,6],"each side"]]
      ],
      basic:[
        [["Goblet Squat",2,[8,8]],["Dumbbell Bench Press",2,[10,10]],["One-Arm Dumbbell Row",2,[10,10]],["Plank",2,[20,20],"seconds"]],
        [["Split Squat",2,[8,8],"each leg"],["Dumbbell Shoulder Press",2,[10,10]],["Hammer Curl",2,[10,10]],["Dead Bug",2,[6,6],"each side"]],
        [["Romanian Deadlift",2,[8,8]],["Push-Up",2,[8,8]],["One-Arm Dumbbell Row",2,[10,10]],["Bird Dog",2,[6,6],"each side"]]
      ],
      body:[
        [["Squat",2,[10,10]],["Push-Up",2,[8,8]],["Split Squat",2,[8,8],"each leg"],["Plank",2,[20,20],"seconds"]],
        [["Reverse Lunge",2,[8,8],"each leg"],["Incline Push-Up",2,[8,8]],["Bird Dog",2,[6,6],"each side"],["Dead Bug",2,[6,6],"each side"]],
        [["Glute Bridge",2,[12,12]],["Push-Up",2,[8,8]],["Y-T-W",2,[10,10]],["Side Plank",2,[15,15],"seconds each side"]]
      ]
    },
    "Athletic performance":{
      gym:[
        [["Leg Press",2,[10,10]],["Lat Pulldown",2,[10,10]],["Push-Up",2,[8,8]],["Dead Bug",2,[6,6],"each side"]],
        [["Split Squat",2,[8,8],"each leg"],["Seated Cable Row",2,[10,10]],["Dumbbell Shoulder Press",2,[10,10]],["Side Plank",2,[15,15],"seconds each side"]],
        [["Romanian Deadlift",2,[10,10]],["Lateral Raise",2,[12,12]],["Hammer Curl",2,[10,10]],["Bird Dog",2,[6,6],"each side"]]
      ],
      basic:[
        [["Goblet Squat",2,[10,10]],["One-Arm Dumbbell Row",2,[10,10]],["Push-Up",2,[8,8]],["Dead Bug",2,[6,6],"each side"]],
        [["Split Squat",2,[8,8],"each leg"],["Dumbbell Shoulder Press",2,[10,10]],["Side Plank",2,[15,15],"seconds each side"],["Bird Dog",2,[6,6],"each side"]],
        [["Romanian Deadlift",2,[10,10]],["Hammer Curl",2,[10,10]],["Push-Up",2,[8,8]],["Plank",2,[20,20],"seconds"]]
      ],
      body:[
        [["Squat",2,[10,10]],["Push-Up",2,[8,8]],["Bird Dog",2,[6,6],"each side"],["Dead Bug",2,[6,6],"each side"]],
        [["Split Squat",2,[8,8],"each leg"],["Bear Crawl",2,[15,15],"seconds"],["Side Plank",2,[15,15],"seconds each side"],["Y-T-W",2,[10,10]]],
        [["Reverse Lunge",2,[8,8],"each leg"],["Incline Push-Up",2,[8,8]],["Glute Bridge",2,[12,12]],["Plank",2,[20,20],"seconds"]]
      ]
    }
  };
  const extra=[
    ["Goblet Squat","Legs","Dumbbell"],["Dumbbell Bench Press","Chest","Dumbbell"],["Glute Bridge","Glutes","Bodyweight"],
    ["Squat","Legs","Bodyweight"],["Reverse Lunge","Legs","Bodyweight"],["Incline Push-Up","Chest","Bodyweight"]
  ];
  extra.forEach((x,i)=>{if(!db.exercises.some(e=>e.name.toLowerCase()===x[0].toLowerCase()))db.exercises.push({id:"adaptive-ex-"+i,name:x[0],muscle:x[1],equipment:x[2],instructions:"Use a comfortable range and controlled technique. Ask your coach to check your form if you are unsure.",custom:false})});
  function safeName(s){return String(s).replace(/[&<>"]/g,"")}
  function buildPlan(goal,equipment,days){
    const source=templates[goal][equipment],sessionCount=Number(days);
    const positions=sessionCount===3?[0,2,4]:sessionCount===4?[0,1,3,5]:[0,1,2,4,5];
    const names=sessionCount===3?["Full Body A","Full Body B","Full Body C"]:sessionCount===4?["Full Body A","Upper Body","Lower Body","Full Body B"]:["Full Body A","Stability","Upper Body","Lower Body","Full Body B"];
    const plan=Array.from({length:7},()=>({name:"Rest",type:"REST",items:[]}));
    positions.forEach((dayIndex,i)=>{
      const items=source[i%source.length].map(item=>item.slice());
      plan[dayIndex]={name:names[i],type:"GENERATED",items};
    });
    return plan;
  }
  function planMarkup(plan){
    return '<div class="adaptive-preview">'+plan.map((day,i)=>'<div class="adaptive-day"><div class="adaptive-day-head"><b>'+dayLabels[i]+'</b><span>'+(day.type==="REST"?"RECOVERY":day.items.length+" EXERCISES")+'</span></div><strong>'+day.name+'</strong>'+(day.items.length?'<ul>'+day.items.map(item=>'<li>'+safeName(item[0])+' · '+item[1]+' sets × '+item[2].join("/")+(item[3]?" · "+item[3]:"")+'</li>').join("")+'</ul>':'<p class="muted">Rest and recovery</p>')+'</div>').join("")+'</div>';
  }
  window.openAdaptiveBuilder=function(){
    let previewPlan=null;
    modal('<div class="eyebrow">FORGE ADAPTIVE TRAINING</div><h2>Build your next two-week block</h2><p class="muted">Choose the setup that suits your current circumstances. FORGE will create a draft schedule for you to review before it becomes active.</p>'+
      '<label class="field-label">MAIN TRAINING GOAL</label><select id="adaptiveGoal" class="search"><option>General fitness</option><option>Strength fundamentals</option><option>Athletic performance</option></select>'+
      '<label class="field-label">AVAILABLE EQUIPMENT</label><select id="adaptiveEquipment" class="search"><option value="gym">Full gym</option><option value="basic">Dumbbells and basic equipment</option><option value="body">Bodyweight only</option></select>'+
      '<label class="field-label">TRAINING DAYS PER WEEK</label><select id="adaptiveDays" class="search"><option value="3">3 days</option><option value="4" selected>4 days</option><option value="5">5 days</option></select>'+
      '<p class="tiny muted">This is a general template, not a medical or AI coaching assessment. Keep effort comfortable, use good technique and ask your coach to review changes to your current plan.</p>'+
      '<button class="primary full" id="generateAdaptivePreview">GENERATE MY PREVIEW</button><div id="adaptivePreviewArea"></div>');
    $("#generateAdaptivePreview").onclick=()=>{
      const goal=$("#adaptiveGoal").value,equipment=$("#adaptiveEquipment").value,days=$("#adaptiveDays").value;
      previewPlan=buildPlan(goal,equipment,days);
      $("#adaptivePreviewArea").innerHTML='<div class="section-heading"><h2>Your proposed week</h2><span>14-DAY BLOCK</span></div>'+planMarkup(previewPlan)+
        '<p class="muted">Warm up before sessions and cool down afterwards. The schedule includes recovery days. Exercises use moderate, repeatable sets rather than maximum-effort testing.</p>'+
        '<button class="primary full" id="activateAdaptivePlan">USE THIS PROGRAMME FOR 2 WEEKS</button><button class="secondary full" id="editAdaptivePlan">CHANGE MY SETTINGS</button>';
      $("#activateAdaptivePlan").onclick=async()=>{
        if(!await window.forgeConfirm("This proposed programme will replace your currently active schedule for the next 14 days. Review the changes with your coach first.",{title:"Activate this programme?",confirmLabel:"USE THIS PROGRAMME"}))return;
        const p=db.coachProgram;
        if(p.active&&p.startDate)p.history.push({startDate:p.startDate,endDate:new Date(Date.now()-86400000).toISOString().slice(0,10),cycle:p.cycle||1,programName:p.programName||"Coach programme",plan:p.plan||null,review:p.latestReview||null});
        p.plan=previewPlan;p.programName="Adaptive · "+goal;p.preferences={goal,equipment,days:Number(days)};
        p.active=true;delete p.reviewSnoozedUntil;p.startDate=new Date().getFullYear()+"-"+String(new Date().getMonth()+1).padStart(2,"0")+"-"+String(new Date().getDate()).padStart(2,"0");
        p.cycle=(p.cycle||0)+1;
        save();closeModal();toast("Your new two-week programme is active");
      };
      $("#editAdaptivePlan").onclick=()=>window.openAdaptiveBuilder();
    };
  };
})();