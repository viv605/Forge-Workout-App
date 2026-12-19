// FORGE fix — reliable exercise picker for Quick Start and active workouts
(function(){
  const $=selector=>document.querySelector(selector);
  const KEY="forge-local-v1";
  const esc=value=>String(value??"").replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));

  function openExercisePicker(){
    if(!db.active)return;
    modal(
      '<div class="eyebrow">BUILD YOUR WORKOUT</div>'+
      '<div class="section-heading quick-picker-heading"><h2>Add an exercise</h2><button type="button" class="text-btn" id="quickPickerBack">BACK TO WORKOUT</button></div>'+
      '<p class="muted">Search the exercise library, then tap ADD. Your workout stays saved while you choose.</p>'+
      '<input class="search" id="quickPickerSearch" type="search" placeholder="Search by exercise, muscle or equipment" autocomplete="off">'+
      '<div class="quick-picker-count" id="quickPickerCount"></div>'+
      '<div class="stack quick-picker-results" id="quickPickerResults"></div>'
    );

    const search=$("#quickPickerSearch");
    const results=$("#quickPickerResults");
    const count=$("#quickPickerCount");
    const back=$("#quickPickerBack");
    if(!search||!results||!count||!back)return;

    function drawResults(){
      const query=search.value.trim().toLowerCase();
      const matches=(db.exercises||[])
        .filter(ex=>(String(ex.name||"")+" "+String(ex.muscle||"")+" "+String(ex.equipment||"")).toLowerCase().includes(query))
        .sort((a,b)=>String(a.name||"").localeCompare(String(b.name||"")));
      count.textContent=matches.length+" EXERCISE"+(matches.length===1?"":"S")+" FOUND";
      results.innerHTML=matches.map(ex=>
        '<div class="item-card quick-picker-result">'+
          '<div class="quick-picker-exercise"><h3>'+esc(ex.name||"Exercise")+'</h3>'+
          '<p>'+esc(ex.muscle||"Other")+' · '+esc(ex.equipment||"Other")+(ex.custom?" · CUSTOM":"")+'</p></div>'+
          '<button type="button" class="mini-btn" data-quick-picker-add="'+esc(ex.id)+'">ADD</button>'+
        '</div>'
      ).join("")||'<div class="empty">No matching exercises. Try another search.</div>';

      results.querySelectorAll("[data-quick-picker-add]").forEach(button=>{
        button.onclick=()=>addExercise(button.dataset.quickPickerAdd);
      });
    }

    search.addEventListener("input",drawResults);
    back.onclick=()=>renderSessionModal();
    drawResults();
    search.focus();
  }

  function addExercise(exerciseId){
    const active=db.active;
    if(!active)return toast("Your workout is no longer active");
    if(active.pausedAt)return toast("Resume the workout before adding exercises");
    const exercise=(db.exercises||[]).find(item=>item.id===exerciseId);
    if(!exercise)return toast("Exercise could not be found");
    if(!Array.isArray(active.exercises))active.exercises=[];
    active.exercises.push({
      exerciseId:exercise.id,
      sets:[{weight:"",reps:"",target:"",unit:"reps",perSide:false,note:"",done:false,type:"Working"}]
    });
    try{
      localStorage.setItem(KEY,JSON.stringify(db));
    }catch(error){
      active.exercises.pop();
      toast("Could not save this exercise. Check device storage.");
      return;
    }
    toast(exercise.name+" added");
    renderSessionModal();
  }

  const previousRenderSessionModal=renderSessionModal;
  renderSessionModal=function(){
    previousRenderSessionModal();
    const addButton=$("#addSessionExercise");
    if(addButton&&!addButton.disabled)addButton.onclick=openExercisePicker;
  };
})();