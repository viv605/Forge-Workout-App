// FORGE Build 28.2 — optional exercise grouping for active workouts.
(function(){
 const selected=new Set();
 let lastSessionId=null;
 const escText=value=>String(value??"").replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
 const persist=()=>{try{persistActive();}catch(error){toast("Could not save exercise groups. Check device storage.");}};
 const groupedEntries=()=>new Map((db.active?.exercises||[]).filter(entry=>entry.groupId).map(entry=>[entry.groupId,entry.groupName||"Superset"]));
 const clearSelection=()=>selected.clear();
 const baseRenderSessionModal=renderSessionModal;
 renderSessionModal=function(...args){
  baseRenderSessionModal(...args);
  const session=db.active,root=$("#modalContent"),wrap=$("#activeExercises");
  if(!session||!root||!wrap)return;
  if(lastSessionId!==session.id){selected.clear();lastSessionId=session.id;}
  const entries=session.exercises||[];
  const groupCounts=new Map();
  entries.forEach(entry=>{if(entry.groupId)groupCounts.set(entry.groupId,(groupCounts.get(entry.groupId)||0)+1);});
  entries.forEach(entry=>{if(entry.groupId&&groupCounts.get(entry.groupId)<2){delete entry.groupId;delete entry.groupName;}});
  const groups=groupedEntries();
  const paused=!!session.pausedAt;
  const toolbar=document.createElement("section");
  toolbar.className="forge-group-toolbar";
  toolbar.innerHTML='<div><b>EXERCISE GROUPING</b><p>Pair exercises together if you want to organise them as a superset. This will not change their order or automatically alternate sets.</p></div><div class="forge-group-actions"><button type="button" class="mini-btn" data-forge-group-create>GROUP SELECTED</button><button type="button" class="text-btn" data-forge-group-clear>CLEAR</button></div><small class="forge-group-selection" aria-live="polite">Select 2 or more ungrouped exercises.</small>';
  wrap.insertAdjacentElement("beforebegin",toolbar);
  const create=toolbar.querySelector("[data-forge-group-create]");
  const clear=toolbar.querySelector("[data-forge-group-clear]");
  const selectionLabel=toolbar.querySelector(".forge-group-selection");
  const refreshSelection=()=>{
   const valid=[...selected].filter(id=>entries.some(entry=>entry.exerciseId===id&&!entry.groupId));
   selectionLabel.textContent=valid.length?valid.length+" exercise"+(valid.length===1?"":"s")+" selected":"Select 2 or more ungrouped exercises.";
   create.disabled=paused||valid.length<2;
  };
  clear.onclick=()=>{clearSelection();renderSessionModal();};
  create.onclick=()=>{
   const chosen=entries.filter(entry=>selected.has(entry.exerciseId)&&!entry.groupId);
   if(chosen.length<2){toast("Select at least 2 ungrouped exercises");return;}
   const existingNames=[...groups.values()];
   const used=new Set(existingNames.map(name=>Number((name.match(/(\d+)$/)||[])[1])).filter(Number.isFinite));
   let number=1;while(used.has(number))number++;
   const groupId="forge-group-"+Date.now()+"-"+Math.random().toString(36).slice(2,7);
   chosen.forEach(entry=>{entry.groupId=groupId;entry.groupName="Superset "+number;});
   clearSelection();persist();renderSessionModal();toast("Superset "+number+" created");
  };
  entries.forEach((entry,index)=>{
   const card=wrap.querySelectorAll(".panel")[index];if(!card)return;
   const heading=card.querySelector(".section-heading");
   const exercise=db.exercises.find(item=>item.id===entry.exerciseId);
   const groupId=entry.groupId;
   if(groupId){
    const groupName=groups.get(groupId)||"Superset";
    const badge=document.createElement("div");
    badge.className="forge-group-badge";
    badge.innerHTML='<span>'+escText(groupName)+'</span><small>GROUPED EXERCISE</small>';
    card.insertBefore(badge,card.firstChild);
    const ungroup=document.createElement("button");
    ungroup.type="button";ungroup.className="mini-btn forge-ungroup-btn";ungroup.textContent="UNGROUP";
    ungroup.disabled=paused;
    ungroup.onclick=()=>{
     entries.filter(item=>item.groupId===groupId).forEach(item=>{delete item.groupId;delete item.groupName;});
     clearSelection();persist();renderSessionModal();toast(groupName+" removed");
    };
    if(heading)heading.appendChild(ungroup);
   }else{
    const label=document.createElement("label");
    label.className="forge-group-select";
    label.innerHTML='<input type="checkbox" data-forge-group-select aria-label="Select '+escText(exercise?.name||"exercise")+' to group" '+(selected.has(entry.exerciseId)?"checked":"")+(paused?" disabled":"")+'> <span>SELECT TO GROUP</span>';
    label.querySelector("input").onchange=event=>{
     if(event.target.checked)selected.add(entry.exerciseId);else selected.delete(entry.exerciseId);
     refreshSelection();
    };
    if(heading)heading.appendChild(label);
   }
  });
  refreshSelection();
 };
})();
