// FORGE Upgrade 6 — active workout controls
(function(){
  const $=s=>document.querySelector(s);
  const baseRenderSessionModal=renderSessionModal;

  function refresh(){persistActive();renderSessionModal();}

  renderSessionModal=function(){
    baseRenderSessionModal();
    const s=db.active, modalRoot=$("#modalContent"), wrap=$("#activeExercises");
    if(!s||!wrap)return;

    const paused=!!s.pausedAt;
    const status=document.createElement("div");
    status.className="session-control-status"+(paused?" is-paused":"");
    status.innerHTML=paused
      ? "<b>WORKOUT PAUSED</b><span>Resume when you're ready. Paused time won't count.</span>"
      : "<b>SESSION CONTROLS</b><span>Reorder exercises, adjust sets, or pause your session.</span>";
    modalRoot.insertBefore(status,wrap);

    const pause=document.createElement("button");
    pause.className=paused?"primary full":"secondary full";
    pause.id="toggleWorkoutPause";
    pause.textContent=paused?"▶ RESUME WORKOUT":"Ⅱ PAUSE WORKOUT";
    modalRoot.insertBefore(pause,wrap);
    pause.onclick=()=>{
      if(!db.active)return;
      if(db.active.pausedAt){
        db.active.started+=Date.now()-db.active.pausedAt;
        delete db.active.pausedAt;
        toast("Workout resumed");
      }else{
        db.active.pausedAt=Date.now();
        toast("Workout paused");
      }
      refresh();
    };

    [...wrap.querySelectorAll(".panel")].forEach((card,i)=>{
      const item=s.exercises[i];if(!item)return;
      const heading=card.querySelector(".section-heading");
      if(heading){
        const actions=document.createElement("div");
        actions.className="session-exercise-actions";
        actions.innerHTML=
          '<button class="mini-btn" data-move-up="'+i+'" aria-label="Move exercise up" '+(i===0||paused?'disabled':'')+'>↑</button>'+
          '<button class="mini-btn" data-move-down="'+i+'" aria-label="Move exercise down" '+(i===s.exercises.length-1||paused?'disabled':'')+'>↓</button>'+
          '<button class="mini-btn session-remove-btn" data-remove-ex="'+i+'" '+(paused?'disabled':'')+'>REMOVE</button>';
        heading.appendChild(actions);
      }

      const rows=card.querySelectorAll(".set-row");
      if(rows.length){
        const header=rows[0];
        const extra=document.createElement("small");extra.textContent="EDIT";
        header.appendChild(extra);
        rows.forEach((row,j)=>{
          if(j===0)return;
          const remove=document.createElement("button");
          remove.className="set-remove-btn";
          remove.textContent="×";
          remove.title="Remove set "+j;
          remove.dataset.removeSet=i+"-"+(j-1);
          remove.disabled=paused;
          row.appendChild(remove);
        });
      }
    });

    wrap.querySelectorAll("[data-move-up]").forEach(b=>b.onclick=()=>{
      const i=Number(b.dataset.moveUp);if(i<1||!db.active)return;
      [db.active.exercises[i-1],db.active.exercises[i]]=[db.active.exercises[i],db.active.exercises[i-1]];
      refresh();
    });
    wrap.querySelectorAll("[data-move-down]").forEach(b=>b.onclick=()=>{
      const i=Number(b.dataset.moveDown);if(i>=db.active.exercises.length-1||!db.active)return;
      [db.active.exercises[i+1],db.active.exercises[i]]=[db.active.exercises[i],db.active.exercises[i+1]];
      refresh();
    });
    wrap.querySelectorAll("[data-remove-ex]").forEach(b=>b.onclick=async()=>{
      const i=Number(b.dataset.removeEx);
      const name=db.exercises.find(x=>x.id===db.active?.exercises[i]?.exerciseId)?.name||"this exercise";
      if(!await window.forgeConfirm("Remove "+name+" from this workout? Its logged sets will not be included when you save the session.",{title:"Remove this exercise?",confirmLabel:"REMOVE EXERCISE",danger:true}))return;
      db.active.exercises.splice(i,1);refresh();
    });
    wrap.querySelectorAll("[data-remove-set]").forEach(b=>b.onclick=()=>{
      const [i,j]=b.dataset.removeSet.split("-").map(Number);
      const exercise=db.active?.exercises[i];if(!exercise)return;
      if(exercise.sets.length<=1){toast("Keep at least one set for this exercise");return;}
      exercise.sets.splice(j,1);refresh();
    });

    if(paused){
      modalRoot.querySelectorAll("input, #addSessionExercise, #finishSession, #cancelSession, [data-addset], [data-move-up], [data-move-down], [data-remove-ex], [data-remove-set]").forEach(el=>el.disabled=true);
      pause.disabled=false;
    }
  };

  render();
})();
