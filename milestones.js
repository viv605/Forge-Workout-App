// FORGE Upgrade 9 — achievements and milestones
(function(){
 const $=s=>document.querySelector(s);
 const milestones=[
  {id:'sessions-3',group:'Training consistency',name:'Getting started',icon:'⚡',target:3,unit:'workouts',value:m=>m.sessions,desc:'Save three completed workouts.'},
  {id:'sessions-10',group:'Training consistency',name:'Finding your rhythm',icon:'🔥',target:10,unit:'workouts',value:m=>m.sessions,desc:'Save ten completed workouts.'},
  {id:'sessions-25',group:'Training consistency',name:'Committed',icon:'🏆',target:25,unit:'workouts',value:m=>m.sessions,desc:'Save twenty-five completed workouts.'},
  {id:'sessions-50',group:'Training consistency',name:'A regular habit',icon:'💎',target:50,unit:'workouts',value:m=>m.sessions,desc:'Save fifty completed workouts over time.'},
  {id:'sets-25',group:'Practice milestones',name:'First foundations',icon:'🎯',target:25,unit:'sets',value:m=>m.sets,desc:'Log twenty-five completed sets.'},
  {id:'sets-100',group:'Practice milestones',name:'Building experience',icon:'🧱',target:100,unit:'sets',value:m=>m.sets,desc:'Log one hundred completed sets.'},
  {id:'sets-250',group:'Practice milestones',name:'Well established',icon:'✨',target:250,unit:'sets',value:m=>m.sets,desc:'Log two hundred and fifty completed sets.'},
  {id:'weeks-2',group:'Long-term consistency',name:'Two-week rhythm',icon:'📅',target:2,unit:'active weeks',value:m=>m.weeks,desc:'Train in two different calendar weeks.'},
  {id:'weeks-4',group:'Long-term consistency',name:'Month of momentum',icon:'🌱',target:4,unit:'active weeks',value:m=>m.weeks,desc:'Train in four different calendar weeks.'},
  {id:'weeks-8',group:'Long-term consistency',name:'Long game',icon:'🌟',target:8,unit:'active weeks',value:m=>m.weeks,desc:'Train across eight different calendar weeks.'}
 ];
 function metrics(){
  const sessions=db.sessions||[];
  const sets=sessions.reduce((n,s)=>n+(s.exercises||[]).reduce((a,e)=>a+(e.sets||[]).filter(x=>x.done).length,0),0);
  const weeks=new Set(sessions.map(s=>{const d=new Date((s.date||'')+'T12:00:00');if(Number.isNaN(d.getTime()))return '';const start=new Date(d);start.setDate(d.getDate()-((d.getDay()+6)%7));return start.getFullYear()+'-'+String(start.getMonth()+1).padStart(2,'0')+'-'+String(start.getDate()).padStart(2,'0');}).filter(Boolean)).size;
  return {sessions:sessions.length,sets,weeks};
 }
 function renderMilestones(){
  const page=$('#progressPage'),list=$('#achievementList');if(!page||!list)return;
  let panel=$('#milestonePanel');
  if(!panel){panel=document.createElement('section');panel.id='milestonePanel';panel.className='milestone-panel';list.insertAdjacentElement('afterend',panel);}
  const m=metrics();
  const cards=milestones.map(x=>{const value=x.value(m),unlocked=value>=x.target,pct=Math.min(100,Math.round(value/x.target*100));return '<article class="milestone-card '+(unlocked?'is-unlocked':'')+'"><div class="milestone-icon">'+x.icon+'</div><div class="milestone-main"><div class="milestone-top"><b>'+x.name+'</b><span>'+(unlocked?'UNLOCKED':'IN PROGRESS')+'</span></div><p>'+x.desc+'</p><div class="milestone-track"><i style="width:'+pct+'%"></i></div><small>'+Math.min(value,x.target)+' / '+x.target+' '+x.unit+'</small></div></article>';}).join('');
  const unlocked=milestones.filter(x=>x.value(m)>=x.target).length;
  panel.innerHTML='<div class="section-heading"><h2>Milestones</h2><span>'+unlocked+' / '+milestones.length+' UNLOCKED</span></div><div class="milestone-summary"><b>'+unlocked+'</b><span>milestones earned · keep a steady, balanced routine</span></div><div class="milestone-groups">'+['Training consistency','Practice milestones','Long-term consistency'].map(group=>'<div class="milestone-group"><h3>'+group+'</h3><div class="stack">'+milestones.filter(x=>x.group===group).map(x=>{const value=x.value(m),ok=value>=x.target,pct=Math.min(100,Math.round(value/x.target*100));return '<article class="milestone-card '+(ok?'is-unlocked':'')+'"><div class="milestone-icon">'+x.icon+'</div><div class="milestone-main"><div class="milestone-top"><b>'+x.name+'</b><span>'+(ok?'UNLOCKED':'IN PROGRESS')+'</span></div><p>'+x.desc+'</p><div class="milestone-track"><i style="width:'+pct+'%"></i></div><small>'+Math.min(value,x.target)+' / '+x.target+' '+x.unit+'</small></div></article>';}).join('')+'</div></div>').join('')+'</div><p class="muted milestone-footnote">Milestones are calculated from saved workouts and completed sets on this device. They are a record of consistency, not a target to rush; recovery days remain part of a good programme.</p>';
  const baseUnlocked=(typeof achievementDefs!=='undefined'?achievementDefs.filter(x=>db.achievements.includes(x.id)).length:db.achievements.length);
  $('#achievementCount').textContent=baseUnlocked+unlocked;
 }
 const baseRender=render;
 render=function(){baseRender();renderMilestones();};
 renderMilestones();
})();