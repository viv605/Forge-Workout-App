// FORGE Upgrade 11 — shareable coach reports from locally saved training data
(function(){
 const $=s=>document.querySelector(s);
 const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const pad=n=>String(n).padStart(2,"0");
 const today=()=>{const d=new Date();return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());};
 const dateMinus=n=>{const d=new Date();d.setDate(d.getDate()-n+1);return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());};
 const done=e=>(e.sets||[]).filter(x=>x.done);
 function build(days){
  const start=dateMinus(days),end=today();
  const sessions=(db.sessions||[]).filter(s=>s.date>=start&&s.date<=end).slice().sort((a,b)=>a.date.localeCompare(b.date));
  const totalSets=sessions.reduce((n,s)=>n+(s.exercises||[]).reduce((a,e)=>a+done(e).length,0),0);
  const exerciseTotals={};
  const bests={};
  const detail=sessions.map(s=>{
   const exercises=(s.exercises||[]).map(entry=>{
    const ex=db.exercises.find(x=>x.id===entry.exerciseId),name=ex?.name||"Exercise";
    const sets=done(entry),work=sets.filter(x=>x.type!=="Warm-up"),warm=sets.length-work.length;
    exerciseTotals[name]=(exerciseTotals[name]||0)+sets.length;
    work.forEach(set=>{
     const weight=Number(set.weight)||0,quantity=Number(set.reps)||0;
     if(quantity>0&&(!bests[name]||weight>bests[name].weight||(weight===bests[name].weight&&quantity>bests[name].quantity)))bests[name]={weight,quantity,unit:set.unit||"reps",perSide:!!set.perSide,date:s.date};
    });
    return "  - "+name+": "+work.length+" working sets"+(warm?", "+warm+" warm-up":"")+(sets.length?" ("+sets.map(x=>(x.weight?x.weight+" "+(db.profile.unit||"kg")+" · ":"")+(x.reps||"—")+" "+(x.unit==="seconds"?(x.perSide?"sec/side":"sec"):(x.perSide?"reps/side":"reps"))).join(", ")+")":"")+(entry.exerciseNote?"\n    Note: "+entry.exerciseNote:"");
   }).join("\n");
   return s.date+" — "+s.name+(s.duration?" · "+s.duration+" min":"")+"\n"+exercises+(Number.isFinite(Number(s.intensity))&&s.intensity!==null?"\n  Session intensity (RPE): "+s.intensity+"/10":(s.feedback?"\n  Session feel: "+s.feedback:""))+(s.warmupDone?"\n  Warm-up checklist: completed":"")+(s.cooldownDone?"\n  Cool-down checklist: completed":"")+(s.notes?"\n  Notes: "+s.notes:"");
  });
  const recordLines=Object.entries(bests).sort((a,b)=>b[1].date.localeCompare(a[1].date)).slice(0,8).map(([name,r])=>"  - "+name+": "+(r.weight?r.weight+" "+(db.profile.unit||"kg")+" · ":"")+(r.quantity+" "+(r.unit==="seconds"?(r.perSide?"sec/side":"sec"):(r.perSide?"reps/side":"reps")))+" · "+r.date);
  const reviews=(db.coachProgram?.reviewHistory||[]).filter(r=>r.date>=start&&r.date<=end);
  const reviewLines=reviews.map(r=>"- Programme review ("+r.date+", cycle "+r.cycle+"): "+(r.feel||"No overall rating")+(r.equipment?"\n  Equipment/exercise issues: "+r.equipment:"")+(r.notes?"\n  Coach discussion notes: "+r.notes:""));
  return [
   "FORGE — TRAINING SUMMARY",
   "Period: "+start+" to "+end+" ("+days+" days)",
   "",
   "OVERVIEW",
   "Completed sessions: "+sessions.length,
   "Completed sets: "+totalSets,
   "Exercises logged: "+Object.keys(exerciseTotals).length,
   "",
   "SESSION DETAILS",
   sessions.length?detail.join("\n\n"):"No completed sessions were saved in this period.",
   "",
   "MOST RECENT BEST LOGGED RESULTS",
   recordLines.length?recordLines.join("\n"):"No working-set records with reps or time logged.",
   "",
   "PROGRAMME REVIEWS",
   reviewLines.length?reviewLines.join("\n\n"):"No programme review notes saved in this period.",
   "",
   "Note: This report reflects information entered into FORGE. It is intended to support a discussion with your coach, not to prescribe changes."
  ].join("\n");
 }
 function renderPanel(){
  const page=$("#progressPage");if(!page)return;
  let panel=$("#coachReportPanel");
  if(!panel){panel=document.createElement("section");panel.id="coachReportPanel";panel.className="coach-report-panel";const anchor=$("#performanceCentre")||$("#progressInsights")||page.querySelector(".stats-grid");anchor.insertAdjacentElement("afterend",panel);}
  const days=Number(panel.querySelector("#coachReportRange")?.value||14);
  panel.innerHTML='<div class="section-heading"><h2>Coach report</h2><span>SHARE YOUR PROGRESS</span></div><div class="panel"><p class="muted">Create a summary of your sessions, completed sets, logged results and programme feedback. Review it before sharing with your coach.</p><label class="field-label" for="coachReportRange">REPORT PERIOD</label><select id="coachReportRange" class="search"><option value="7">Last 7 days</option><option value="14">Last 14 days</option><option value="30">Last 30 days</option></select><div class="coach-report-preview" id="coachReportPreview"></div><div class="row"><button class="primary" id="copyCoachReport">COPY REPORT</button><button class="secondary" id="downloadCoachReport">DOWNLOAD .TXT</button></div></div>';
  $("#coachReportRange").value=String(days);
  const preview=()=>{const report=build(Number($("#coachReportRange").value));const lines=report.split("\n");$("#coachReportPreview").textContent=lines.slice(0,9).join("\n")+"\n…";};
  preview();
  $("#coachReportRange").onchange=preview;
  $("#copyCoachReport").onclick=async()=>{
   const report=build(Number($("#coachReportRange").value));
   try{await navigator.clipboard.writeText(report);toast("Coach report copied");}
   catch(e){const area=document.createElement("textarea");area.value=report;panel.appendChild(area);area.focus();area.select();const ok=document.execCommand("copy");area.remove();toast(ok?"Coach report copied":"Copy unavailable — use Download .txt");}
  };
  $("#downloadCoachReport").onclick=()=>{
   const report=build(Number($("#coachReportRange").value)),blob=new Blob([report],{type:"text/plain;charset=utf-8"}),url=URL.createObjectURL(blob),a=document.createElement("a");
   a.href=url;a.download="forge-coach-report-"+today()+".txt";a.click();URL.revokeObjectURL(url);toast("Coach report downloaded");
  };
 }
 const baseRender=render;render=function(){baseRender();renderPanel();};
 renderPanel();
})();