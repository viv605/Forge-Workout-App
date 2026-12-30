// Exercise the real finish, record, storage and backup handlers with synthetic sessions.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import vm from "node:vm";
import { webcrypto } from "node:crypto";

const path = name => new URL("../" + name, import.meta.url);
const source = name => readFileSync(path(name), "utf8");
const app = source("app.js");
const upgrades = source("forge-upgrades.js");
const key = "forge-local-v1";
const set = (changes = {}) => ({ weight:"30", reps:"10", done:true, type:"Working", ...changes });
const exercise = sets => ({ exerciseId:"press", exerciseNote:"Seat 3", sets });

function setup(sets = [set()]) {
  const active = {
    id:"new", name:"Quick workout", started:Date.now()-12*60000, notes:"Notes",
    exercises:[exercise(sets)], warmupDone:true, cooldownDone:true, intensity:8
  };
  const prior = { id:"prior", name:"Earlier", date:"2026-01-01", exercises:[exercise([set({reps:"8"})])] };
  const db = { active, sessions:[prior], exercises:[{id:"press",name:"Chest press"}], profile:{unit:"kg"} };
  const store = new Map([[key,JSON.stringify(db)]]);
  const t = { active, store, prompts:[], messages:[], accept:true, writes:0, scroll:[], html:"" };
  const localStorage = {
    getItem:k=>store.get(k) ?? null,
    setItem(k,v) {
      if (t.full) throw Error("quota");
      if (k===key) t.writes++;
      store.set(k,v);
    }
  };
  const elements = new Map();
  function find(id) {
    if (id==="#progressPage") return null;
    if (!elements.has(id)) elements.set(id,{
      dataset:{}, focus(){t.focused=id;}, scrollIntoView(){t.scroll.push(id);}
    });
    return elements.get(id);
  }
  const window = {
    TextEncoder, crypto:webcrypto, dispatchEvent(){},
    forgeAlert:async(msg,opts)=>{t.messages.push(msg);t.alert=opts;},
    forgeConfirm:async(msg,opts)=>{t.prompts.push({msg,opts});return t.accept;}
  };
  const ctx=vm.createContext({
    window,document:{querySelector:find,createElement:()=>({click(){t.downloaded=true;}})},
    localStorage,db,Event,TextEncoder,Blob,crypto:webcrypto,
    URL:{createObjectURL(file){t.file=file;return "blob:mock";}},
    setTimeout(){},$:find,render(){},renderSessionModal(){t.redrawn=true;},
    closeModal(){t.closed=true;}, modal(html){t.html=html;},toast(){},setSyncNote(){},
    normalizeDatabase:data=>data,makeDateKey:()=>"2026-01-01",
    KEY:key,STORAGE_KEY:key,SAFETY_KEY:"safety"
  });
  vm.runInContext(app.slice(app.indexOf("const forgeStore="),app.indexOf("let db=load();"))+
    app.slice(app.indexOf("function dateKey("),app.indexOf("function toast("))+
    app.slice(app.indexOf("function esc("),app.indexOf("function go(")),ctx);
  vm.runInContext(source("performance.js"),ctx);
  vm.runInContext(source("workout-finish.js"),ctx);
  vm.runInContext(upgrades.slice(upgrades.indexOf("async function sha256"),upgrades.indexOf("function bindSafetyRestore")),ctx);
  return Object.assign(t,{
    ctx,find,finish:()=>window.forgeFinishWorkout(active), saved:()=>JSON.parse(store.get(key)),
    exportFile:()=>find("#exportBtn").onclick(),
    importFile:file=>find("#importFile").onchange({target:{files:[file]}})
  });
}

test("finish saves intensity, notes and warm-up/cool-down without changing earlier history",async()=>{
  const t=setup();
  const prior=t.saved().sessions[0];
  await t.finish();
  const {sessions,active}=t.saved();
  assert.equal(active,null);
  assert.equal(sessions.length,2);
  assert.deepEqual(sessions[0],prior);
  const current=sessions[1];
  assert.equal(current.intensity,8);
  assert.ok(current.warmupDone && current.cooldownDone);
  assert.equal(current.notes,"Notes");
  assert.equal(current.exercises[0].exerciseNote,"Seat 3");
  assert.equal(current.duration,12);
  assert.equal(t.closed,undefined,"do not return focus to the page between workout and summary");
  assert.match(t.html,/8\/10/);
  assert.match(t.html,/id="workoutStage">SESSION COMPLETE/);
  assert.match(t.html,/id="workoutSummaryTitle" tabindex="-1">Quick workout/);
  assert.match(t.html,/aria-label="Done, close workout summary"/);
  assert.match(t.html,/data-sync-note role="status" aria-atomic="true"/);
  assert.match(t.html,/PERSONAL RECORDS/);
  assert.equal(t.prompts.length,0);
});
test("review scrolls to an unchecked set, then explicit finish preserves unchecked values",async()=>{
  const t=setup([set(),set({done:false,weight:"0"}),set({done:false,weight:"",reps:""})]);
  t.accept=false;
  await t.finish();
  assert.match(t.prompts[0].msg,/1 unchecked set has/);
  assert.deepEqual(t.scroll,['[data-done="0-1"]']);
  assert.equal(t.focused,'[data-done="0-1"]');
  assert.equal(t.writes,0);
  assert.equal(t.ctx.db.active,t.active);
  t.accept=true;
  await t.finish();
  assert.deepEqual(t.saved().sessions[1].exercises[0].sets,t.active.exercises[0].sets);
  assert.match(t.html,/1\/3/);
});
test("round review opens the correct round without completing a coach target",async()=>{
  const t=setup([set(),set({done:false,weight:"",target:"10"})]);
  t.active.roundView=true;
  t.accept=false;
  await t.finish();
  assert.equal(t.active.roundIndex,1);
  assert.equal(t.redrawn,true);
  assert.deepEqual(t.scroll,['[data-circuit-done="0-1"]']);
  assert.equal(t.focused,'[data-circuit-done="0-1"]');
  assert.equal(t.active.exercises[0].sets[1].done,false);
});
test("unfilled rows do not trigger partial review and unrated stays null",async()=>{
  const t=setup([set(),set({done:false,weight:"",reps:""})]);
  delete t.active.intensity;
  await t.finish();
  assert.equal(t.prompts.length,0);
  assert.equal(t.saved().sessions[1].intensity,null);
  assert.match(t.html,/Not rated/);
});
test("empty, paused and duplicate workouts cannot silently enter history",async()=>{
  const t=setup([]);
  t.accept=false;
  await t.finish();
  assert.match(t.prompts[0].msg,/No sets/);
  t.active.pausedAt=Date.now();
  await t.finish();
  assert.equal(t.prompts.length,1);
  delete t.active.pausedAt;
  t.active.id="prior";
  t.accept=true;
  await t.finish();
  assert.equal(t.writes,0);
  assert.equal(t.messages.length,1);
});
test("double-tap commits once, and a superseded session cannot be committed",async()=>{
  const t=setup();
  await Promise.all([t.finish(),t.finish()]);
  await t.finish();
  assert.equal(t.writes,1);
  const other=setup([set({done:false})]);
  const finishing=other.finish();
  other.ctx.db.active={id:"replacement"};
  await finishing;
  assert.equal(other.writes,0);
});
test("storage failure keeps the draft open for retry and allows an emergency export",async()=>{
  const t=setup();
  t.full=true;
  t.active.notes="Last edit";
  await t.finish();
  assert.equal(t.saved().sessions.length,1);
  assert.equal(t.ctx.db.active,t.active);
  assert.ok(!t.closed && t.messages.length);
  assert.equal(t.alert.title,"Workout could not be saved");
  assert.match(t.messages[0],/Keep this tab open/);
  await t.exportFile();
  assert.equal(t.downloaded,true);
  const data=JSON.parse(await t.file.text()).data;
  assert.equal(data.active.notes,"Last edit");
  t.full=false;
  await t.finish();
  assert.equal(t.saved().sessions[1].notes,"Last edit");
  assert.equal(t.writes,1);
});
test("progress comparisons distinguish seconds and sides, ignore warm-ups and incomplete sets",async()=>{
  const t=setup([set({weight:"99",type:"Warm-up"}),set({weight:"100",done:false}),
    set({weight:"",unit:"seconds",perSide:true,reps:"20"}),set({reps:"6"})]);
  await t.finish();
  assert.match(t.html,/PERSONAL RECORDS · 1/);
  assert.match(t.html,/20 sec\/side/);
  assert.doesNotMatch(t.html,/99 kg|100 kg/);
});
test("export does not rewrite history, restore creates a snapshot, and damaged files fail closed",async()=>{
  const t=setup();
  const original=t.saved();
  await t.exportFile();
  const backup=JSON.parse(await t.file.text());
  assert.deepEqual(backup.data,original);
  assert.equal(t.writes,0);
  await t.finish();
  const completed=t.saved();
  backup.data.sessions=[];
  await t.importFile(new Blob([JSON.stringify(backup)]));
  assert.deepEqual(t.saved(),completed);
  delete backup.checksum;
  await t.importFile(new Blob([JSON.stringify(backup)]));
  assert.deepEqual(t.saved(),completed);
  assert.equal(t.messages.length,2);
  await t.importFile(t.file);
  assert.deepEqual(t.saved(),original);
  assert.deepEqual(JSON.parse(t.store.get("safety")).data,completed);
});
test("worker update ignores the hidden exercise list in round view",()=>{
  const t=setup([set(),set()]);
  t.active.roundView=true;
  t.ctx.document.querySelectorAll=selector=>({
    "[data-weight]":[{dataset:{weight:"0-0"},value:"1"}],
    "[data-done]":[{dataset:{done:"0-0"},checked:false}],
    "[data-circuit-weight]":[{dataset:{circuitWeight:"0-1"},value:"35"}]
  })[selector]||[];
  for (const id of ["#forgeSessionFeedback","#forgeSessionNote","#forgeWarmup","#forgeCooldown"]) t.find(id).value="";
  vm.runInContext(app.slice(app.indexOf("function flushVisibleWorkout"),app.indexOf("function showUpdateNotice"))+"flushVisibleWorkout();",t.ctx);
  const sets=t.saved().active.exercises[0].sets;
  assert.equal(sets[0].done,true);
  assert.equal(sets[0].weight,"30");
  assert.equal(sets[1].weight,"35");
});
test("PWA caches each script and all shell files exist",()=>{
  const files=JSON.parse(source("sw.js").match(/const FILES=(\[.*?\]);/)[1]);
  const scripts=[...source("index.html").matchAll(/src="([^"]+\.js)"/g)].map(m=>m[1]);
  assert.ok(scripts.includes("workout-finish.js"));
  assert.equal(scripts.length,new Set(scripts).size);
  for (const script of scripts) assert.ok(files.includes("./"+script),script);
  for (const file of files) assert.ok(existsSync(path(file)),file);
});

test("review falls back to the visible list when there is no round panel",async()=>{
  const t=setup([set({done:false})]);
  t.active.roundView=true;
  t.accept=false;
  t.ctx.document.querySelector=id=>id.startsWith("[data-circuit-")?null:t.find(id);
  await t.finish();
  assert.equal(t.focused,'[data-done="0-0"]');
  assert.equal(t.writes,0);
});
