// node --test tests/sync.test.mjs (Node 22.12+). No network or real accounts.
import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFileSync } from "node:fs";
import * as engine from "../sync-engine.js";

const source = name => readFileSync(new URL("../" + name, import.meta.url), "utf8");
const key = "forge-local-v1", owner = "forge-sync-owner-v1";
const fixture = (...ids) => ({
  sessions: ids.map(id => ({id, exercises: []})), active: null, exercises: [],
  profile: {unit:"kg"}, schedule: [], routines: [], achievements: [], favourites: [], coachProgram: {}
});
const ids = data => Array.from(data.sessions, s => s.id);
const version = i => new Date(1700000000000 + i).toISOString();
const row = data => data && ({ data, user_id: "test", schema_version: 1, updated_at: version(1) });
const backup = "forge-sync-recovery-v1:test";

// Run the actual browser storage, validation and account code. Only the DOM,
// timers and Supabase transport are fakes. Control the exact point of an edit.
async function setup(local, remote, binding, signed = true, offlineBoot = false, sessionFailures = 0) {
  const state = {row:row(remote), writes:[], reloads:0, attempts:0, sessionFailures, sessionReads:0};
  const store = new Map();
  if (local) store.set(key, JSON.stringify(local));
  if (binding) store.set(owner, JSON.stringify(binding));
  const storage = {
    getItem:k => store.get(k) ?? null, removeItem:k => store.delete(k),
    setItem(k,v) {
      if (state.full === k) throw Error("Storage full");
      store.set(k,v);
    }
  };
  const timers = new Map(), nodes = new Map(), events = {};
  const element = () => ({
    dataset:{}, children:[], textContent:"", querySelectorAll:()=>[],
    querySelector(id){const child=find(id);child.parent=this;return child;},
    contains(node){return node?.parent===this;},
    focus(){state.focused=this;},
    addEventListener(event,fn) {this["on" + event] = fn;},
    appendChild(child) {this.children.push(child);}
  });
  function find(id) {
    if (!nodes.has(id)) nodes.set(id,element());
    return nodes.get(id);
  }
  const session = signed ? {user:{id:"test", email:"test@example.invalid"}} : null;
  const auth = {
    onAuthStateChange(fn) {state.authEvent=fn;},
    getSession:async()=>{
      state.sessionReads++;
      if(state.sessionFailures>0){
        state.sessionFailures--;
        return {data:{session:null},error:Error("Offline")};
      }
      return {data:{session}};
    },
    signOut:async()=>{state.authEvent("SIGNED_OUT");return {};}
  };
  const client = {auth,from:()=>({
    filters:{},select(){return this;},
    eq(k,v){this.filters[k]=v;return this;},
    update(values){this.payload=values;return this;},
    insert(values){this.payload=values;this.creating=true;return this;},
    single(){return this.maybeSingle();},
    async maybeSingle(){
      if (!this.creating) assert.equal(this.filters.user_id,"test");
      if (!this.payload) {
        state.attempts++;
        if (state.fail) throw Error("Offline");
        state.onRead?.();
        return {data:structuredClone(state.row)};
      }
      state.onWrite?.();
      if (!this.creating && this.filters.updated_at !== state.row.updated_at) return {data:null};
      state.writes.push(this.payload.data);
      state.row={...row(this.payload.data),updated_at:version(state.writes.length+1)};
      return {data:state.row};
    }
  })};
  const window = {
    addEventListener:(name,fn)=>events[name]=fn,
    dispatchEvent:event=>events[event.type]?.(event),
    location:{reload:()=>state.reloads++},
    forgeConfirm:async(msg,opts)=>{state.prompt=opts;return !state.cancel;},forgeAlert:async()=>state.alerted=true
  };
  const ctx=vm.createContext({
    offlineBoot,localStorage:storage, navigator:{onLine:true},window,Event,engine,client,
    document:{get activeElement(){return state.focused;},getElementById:find,createElement:element,addEventListener(){},visibilityState:"visible"},
    setTimeout(fn){timers.set(fn,fn);return fn;},clearTimeout:id=>timers.delete(id),
    setInterval(){},clearInterval(){},toast(){},$:find,
    setSyncNote:(message,status)=>Object.assign(state,{message,status})
  });
  const app=source("app.js"), upgrades=source("forge-upgrades.js");
  vm.runInContext('const KEY="forge-local-v1";'+app.slice(app.indexOf("const forgeStore="),app.indexOf("let db=load();")),ctx);
  vm.runInContext(upgrades.slice(upgrades.indexOf("function validateBackupFile"),upgrades.indexOf("function createSnapshot")),ctx);
  vm.runInContext(upgrades.slice(upgrades.indexOf('$("#resetBtn").onclick'),upgrades.indexOf("function renderEnhancements")),ctx);
  const script=source("cloud-auth.js")
    .replace(/import \{([^}]+)\} from ".\/sync-engine.js";/, "const {$1}=engine;")
    .replace(/await import\(retry [^;]+source\)/, "(offlineBoot && !retry ? await Promise.reject(Error('offline')) : {createClient:()=>client})");
  await vm.runInContext("(async()=>{"+script+"\nreturn {syncNow,signOut,onSignedIn,forgeStore};})()",ctx).then(api=>Object.assign(state,api));
  return Object.assign(state,{
    find,store,events,local:()=>JSON.parse(storage.getItem(key)),
    click:id=>find("#"+id).onclick(), save:data=>state.forgeStore.write(JSON.stringify(data)),
    async tick(){for (const [id,fn] of [...timers]) {timers.delete(id);await fn();}}
  });
}

test("JSONB key order is harmless, but set order matters",async()=>{
  const a=fixture("a","b");
  const t=await setup(a,Object.fromEntries(Object.entries(a).reverse()));
  assert.equal(t.status,"ok");
  assert.equal(t.writes.length,0);
  assert.notEqual(engine.canonical(a),engine.canonical(fixture("b","a")));
});
test("finishing a workout with the review open refreshes the decision",async()=>{
  const t=await setup(fixture("a"),fixture("b"));
  t.save(fixture("a","new"));
  await t.click("forgeMergeData");
  assert.equal(t.status,"review");
  assert.equal(t.writes.length,0);
  await t.click("forgeMergeData");
  assert.deepEqual(ids(t.local()),["a","new","b"]);
  assert.deepEqual(ids(t.row.data),["a","new","b"]);
  const copies=JSON.parse(t.store.get(backup));
  assert.deepEqual(ids(copies.device),["a","new"]);
  assert.deepEqual(ids(copies.cloud),["b"]);
});
test("edits arriving during a merge cannot be overwritten",async()=>{
  const t=await setup(fixture("a"),fixture("b"));
  t.onWrite=()=>t.save(fixture("a","new"));
  await t.click("forgeMergeData");
  assert.deepEqual(ids(t.local()),["a","new"]);
  assert.equal(t.status,"review");
  assert.equal(t.reloads,0);
  t.onWrite=null;
  await t.click("forgeMergeData");
  assert.deepEqual(ids(t.row.data),["a","new","b"]);
});
test("edits during ordinary upload trigger a second upload",async()=>{
  const t=await setup(fixture("a"),fixture("a"));
  t.save(fixture("a","b"));
  t.onWrite=()=>t.save(fixture("a","b","c"));
  await t.tick();
  assert.equal(t.status,"waiting");
  t.onWrite=null;
  await t.tick();
  assert.deepEqual(t.writes.map(ids),[["a","b"],["a","b","c"]]);
  assert.equal(t.status,"ok");
});
test("an edit during a remote fetch prevents automatic replacement",async()=>{
  const t=await setup(fixture("a"),fixture("a"));
  t.row={...row(fixture("a","cloud")),updated_at:version(2)};
  t.onRead=()=>t.save(fixture("a","new"));
  await t.syncNow();
  assert.equal(t.status,"review");
  assert.deepEqual(ids(t.local()),["a","new"]);
});
test("remote change invalidates the old replacement prompt",async()=>{
  const t=await setup(fixture("a"),fixture("b"));
  t.row={...row(fixture("b","c")),updated_at:version(2)};
  await t.click("forgeUseDevice");
  assert.equal(t.writes.length,0);
  assert.equal(t.status,"review");
});
test("failed compare-and-swap never replaces the phone",async()=>{
  const t=await setup(fixture("a"),fixture("b"));
  t.onWrite=()=>t.row.updated_at=version(2);
  await t.click("forgeMergeData");
  assert.equal(t.status,"error");
  assert.deepEqual(ids(t.local()),["a"]);
  assert.equal(t.writes.length,0);
});
test("no backup space means neither copy is replaced",async()=>{
  const t=await setup(fixture("a"),fixture("b"));
  t.full=backup;
  await t.click("forgeUseCloud");
  assert.deepEqual(ids(t.local()),["a"]);
  assert.equal(t.status,"error");
  assert.equal(t.writes.length,0);
});
test("reset is blocked for linked devices, history removal needs confirmation",async()=>{
  const t=await setup(fixture("a"),fixture("a"));
  await t.click("resetBtn");
  assert.ok(t.alerted);
  t.save(fixture());
  await t.tick();
  assert.equal(t.status,"review");
  assert.equal(t.writes.length,0);
  await t.click("forgeUseDevice");
  assert.deepEqual(ids(t.row.data),[]);
  assert.deepEqual(ids(JSON.parse(t.store.get(backup)).cloud),["a"]);
});
test("failed sync retries after reconnect and offline edits survive restart",async()=>{
  const t=await setup(fixture("a"),fixture("a"));
  t.fail=true;
  t.save(fixture("a","b"));
  await t.tick();
  assert.equal(t.status,"error");
  t.fail=false;
  await t.events.online();
  await new Promise(resolve=>setImmediate(resolve));
  assert.deepEqual(ids(t.row.data),["a","b"]);
  const next=await setup(fixture("a","new"),fixture("a"),{id:"test",revision:version(1)});
  assert.deepEqual(ids(next.row.data),["a","new"]);
});
test("new device downloads history, existing data needs first upload consent",async()=>{
  const t=await setup(null,fixture("a"));
  assert.deepEqual(ids(t.local()),["a"]);
  const other=await setup(fixture("local"),null);
  assert.equal(other.status,"review");
  assert.equal(other.writes.length,0);
  await other.click("forgeMergeData");
  assert.deepEqual(ids(other.row.data),["local"]);
});
test("no sync to another account or after sign-out during an async read",async()=>{
  const t=await setup(fixture("a"),null,{id:"other",revision:version(1)});
  assert.equal(t.attempts,0);
  const next=await setup(fixture("a"),fixture("a"));
  next.save(fixture("a","new"));
  next.onRead=()=>next.authEvent("SIGNED_OUT");
  await next.tick();
  assert.equal(next.writes.length,0);
  assert.equal(next.forgeStore.canReset,false);
});
test("stale tab cannot replace the newer device snapshot",async()=>{
  const t=await setup(fixture("a"),fixture("a"));
  t.store.set(key,JSON.stringify(fixture("newer")));
  assert.throws(()=>t.save(fixture("stale")),/Device data changed/);
  assert.deepEqual(ids(t.local()),["newer"]);
});
test("active conflicts include same ID edits and completed workouts stay complete",()=>{
  const device={...fixture(),active:{id:"x",notes:"1"}};
  const cloud={...fixture(),active:{id:"x",notes:"2"}};
  assert.ok(engine.activeConflict(device,cloud));
  assert.equal(engine.merge(device,cloud,"cloud").active.notes,"2");
  assert.equal(engine.merge(fixture("x"),cloud).active,null);
});

test("history differences are explicit and merge does not silently apply deletions",()=>{
  const device=fixture("shared");
  const cloud=fixture("shared","cloud-only");
  assert.equal(engine.removesHistory(cloud,device),true);
  assert.equal(engine.removesHistory(device,cloud),false);
  assert.deepEqual(ids(engine.merge(device,cloud)),["shared","cloud-only"]);
});

test("coach programme histories merge by cycle with the preferred copy winning conflicts",()=>{
  const device={...fixture(),coachProgram:{
    history:[{cycle:1,note:"device"},{cycle:2}],
    reviewHistory:[{cycle:2,feel:"Device"}]
  }};
  const cloud={...fixture(),coachProgram:{
    history:[{cycle:1,note:"cloud"},{cycle:3}],
    reviewHistory:[{cycle:2,feel:"Cloud"},{cycle:3,feel:"Cloud"}]
  }};
  const devicePreferred=engine.merge(device,cloud,"device").coachProgram;
  assert.deepEqual(devicePreferred.history,[{cycle:1,note:"device"},{cycle:2},{cycle:3}]);
  assert.deepEqual(devicePreferred.reviewHistory,[{cycle:2,feel:"Device"},{cycle:3,feel:"Cloud"}]);
  const cloudPreferred=engine.merge(device,cloud,"cloud").coachProgram;
  assert.equal(cloudPreferred.history[0].note,"cloud");
  assert.equal(cloudPreferred.reviewHistory[0].feel,"Cloud");
});
test("worker only serves static assets under the installed app path",async()=>{
  const events={}, scope="https://example.invalid/forge/";
  const self={registration:{scope},addEventListener:(name,fn)=>events[name]=fn};
  const cache={match:async url=>url};
  vm.runInNewContext(source("sw.js"),{self,URL,caches:{open:async()=>cache}});
  const check=async(url,headers={})=>{
    let response;
    events.fetch({request:new Request(url,{headers}),respondWith:r=>response=r});
    return response;
  };
  assert.equal(await check("https://example.invalid/api"),undefined);
  assert.equal(await check("https://cloud.invalid/rest/v1/forge_user_data"),undefined);
  assert.equal(await check(scope+"app.js",{Authorization:"Bearer fake"}),undefined);
  assert.equal(await check(scope+"sync-engine.js"),scope+"sync-engine.js");
  assert.equal(await check(scope+"?code=fake"),scope);
});
test("starting on an empty connected device syncs the first workout",async()=>{
  const t=await setup(null,null);
  t.save(fixture("first"));
  await t.tick();
  assert.deepEqual(ids(t.row.data),["first"]);
});
test("offline module startup retries without discarding local edits",async()=>{
  const t=await setup(fixture("a"),fixture("a"),{id:"test",revision:version(1)},true,true);
  assert.equal(t.status,"waiting");
  t.save(fixture("a","b"));
  await t.events.online();
  assert.deepEqual(ids(t.row.data),["a","b"]);
  assert.equal(t.status,"ok");
});

test("online retry restores an initialized client after session lookup failed",async()=>{
  const t=await setup(null,null,null,true,false,1);
  assert.equal(t.sessionReads,1);
  assert.equal(t.status,"waiting");
  await t.events.online();
  assert.equal(t.sessionReads,2);
  assert.equal(t.status,"ok");
  assert.equal(t.writes.length,0);
});
test("explicit sign-out archives manual recovery and removes the shared copy",async()=>{
  const t=await setup(fixture("a"),fixture("a"));
  const safety="forge-local-safety-backup-v1";
  t.store.set(safety,JSON.stringify({data:fixture("backup"),createdAt:version(1)}));
  await t.signOut();
  assert.equal(t.local(),null);
  assert.equal(t.store.has(owner),false);
  assert.equal(t.store.has(safety),false);
  assert.deepEqual(ids(JSON.parse(t.store.get("forge-signed-out-safety-v1:test")).data),["backup"]);
});
test("signed out users can reset only unbound devices",async()=>{
  const local=await setup(fixture("a"),null,null,false);
  assert.equal(local.forgeStore.canReset,true);
  const bound=await setup(fixture("a"),null,{id:"test",revision:version(1)},false);
  await bound.click("resetBtn");
  assert.equal(bound.alerted,true);
  assert.equal(bound.writes.length,0);
});
test("malformed or unsupported cloud copies never overwrite a device",async()=>{
  const t=await setup(fixture("a"),{});
  assert.equal(t.status,"error");
  t.row={...row(fixture("b")),schema_version:99};
  await t.syncNow();
  assert.equal(t.status,"error");
  assert.deepEqual(ids(t.local()),["a"]);
  assert.equal(t.writes.length,0);
});
test("a damaged local copy is preserved instead of syncing a fresh database",async()=>{
  const t=await setup({damaged:true},fixture("a"));
  assert.equal(t.status,"error");
  assert.throws(()=>t.save(fixture()),/Device data changed/);
  assert.deepEqual(t.local(),{damaged:true});
  assert.equal(t.writes.length,0);
});
test("full storage cannot report success, sign out, or discard unsaved changes",async()=>{
  const t=await setup(fixture("a"),fixture("a"));
  t.full=key;
  assert.throws(()=>t.save(fixture("a","b")),/Storage full/);
  assert.equal(t.status,"error");
  await t.syncNow();
  assert.equal(t.status,"error");
  await t.signOut();
  assert.ok(t.forgeStore.unsaved);
  assert.equal(t.store.has(owner),true);
  assert.equal(t.reloads,0);
  t.full=null;
  t.save(fixture("a","b"));
  await t.tick();
  assert.equal(t.status,"ok");
  assert.deepEqual(ids(t.row.data),["a","b"]);
});
test("review distinguishes histories with equal counts and escapes names",async()=>{
  const local=fixture("a","b"),remote=fixture("a","c");
  local.sessions[1].name="My <press> workout";
  remote.sessions[1].name="Cloud session";
  const t=await setup(local,remote);
  const html=t.find("forgeCloudContent").innerHTML;
  assert.match(html,/My &lt;press&gt; workout/);
  assert.match(html,/Cloud session/);
  assert.doesNotMatch(html,/<press>/);
  assert.equal(t.writes.length,0);
});
test("sync review uses singular and plural labels for checked sets",async()=>{
  const local=fixture("a"),remote=fixture("b");
  local.sessions[0].exercises=[{exerciseId:"press",sets:[{done:true},{done:false}]}];
  remote.sessions[0].exercises=[{exerciseId:"curl",sets:[{done:true},{done:true}]}];
  const t=await setup(local,remote);
  const html=t.find("forgeCloudContent").innerHTML;
  assert.match(html,/\b1 set checked\b/);
  assert.match(html,/\b2 sets checked\b/);
  assert.equal(t.writes.length,0);
});
test("invalid sets in a remote active workout do not replace local history",async()=>{
  const broken={...fixture("a"),active:{id:"draft",exercises:[{exerciseId:"press",sets:[null]}]}};
  const t=await setup(fixture("a"),broken);
  assert.equal(t.status,"error");
  assert.equal(t.writes.length,0);
  assert.equal(t.local().active,null);
});

test("sync choices describe the risk and name the destination before replacing either copy",async()=>{
  const local=fixture("a"),remote=fixture("b");
  local.active={id:"device",exercises:[]};
  remote.active={id:"cloud",exercises:[]};
  const t=await setup(local,remote);
  const html=t.find("forgeCloudContent").innerHTML;
  assert.match(html,/id="forgeMergeHelp">[^<]*Both copies have an active workout/);
  assert.match(html,/id="forgeReplaceHelp">Only use this to discard/);
  assert.equal(html.match(/aria-describedby="forgeMergeHelp"/g).length,2);
  assert.equal(html.match(/aria-describedby="forgeReplaceHelp"/g).length,2);
  t.cancel=true;
  await t.click("forgeUseCloud");
  assert.equal(t.prompt.confirmLabel,"REPLACE DEVICE COPY");
  await t.click("forgeUseDevice");
  assert.equal(t.prompt.confirmLabel,"REPLACE CLOUD COPY");
  assert.equal(t.writes.length,0);
  assert.deepEqual(t.local(),local);
});
test("refresh restores focus inside review but leaves a workout alone",async()=>{
  const t=await setup(fixture("a"),fixture("b"));
  assert.equal(t.focused,undefined);
  t.find("#forgeRefresh").focus();
  await t.click("forgeRefresh");
  assert.equal(t.focused,t.find("h2"));
  assert.equal(t.focused.tabIndex,-1);
  const outside=t.find("#finishSession");
  outside.focus();
  await t.events.online();
  assert.equal(t.focused,outside);
  t.find("#forgeUseDevice").focus();
  t.row={...row(fixture("c")),updated_at:version(2)};
  await t.click("forgeUseDevice");
  assert.equal(t.focused,t.find("h2"));
  assert.match(t.find("forgeCloudStatus").textContent,/Data changed/);
  assert.equal(t.writes.length,0);
});
test("sync errors use a dedicated alert and clear after retry",async()=>{
  const page=source("index.html");
  assert.match(page,/id="forgeCloudStatus" role="status" aria-atomic="true"/);
  assert.match(page,/id="forgeCloudError" role="alert" aria-atomic="true"/);
  assert.doesNotMatch(page,/<div[^>]*id="forgeCloudPanel"[^>]*aria-live/);
  const t=await setup(fixture("a"),fixture("b"));
  const status=t.find("forgeCloudStatus"),error=t.find("forgeCloudError");
  assert.match(status.textContent,/Review copies/);
  const choice=t.find("#forgeUseDevice");
  choice.focus();
  t.full=backup;
  await t.click("forgeUseDevice");
  assert.equal(status.textContent,"");
  assert.equal(error.textContent,"Storage full");
  assert.equal(t.focused,choice);
  assert.equal(t.writes.length,0);
  t.full=null;
  await t.click("forgeUseDevice");
  assert.equal(error.textContent,"");
  assert.match(status.textContent,/Synced/);
  assert.equal(t.focused,t.find("h2"));
});

test("a write acknowledgement without matching cloud workouts cannot report Synced",async()=>{
  const t=await setup(fixture("a"),fixture("a"));
  const prior=t.store.get(owner);
  t.save(fixture("a","new"));
  t.onRead=()=>{if (t.writes.length) t.row.data=fixture("a");};
  await t.tick();
  assert.equal(t.status,"error");
  assert.match(t.find("forgeCloudError").textContent,/verify/i);
  assert.equal(t.store.get(owner),prior);
  assert.deepEqual(ids(t.local()),["a","new"]);
  assert.equal(t.reloads,0);
  await t.click("forgeSyncNow");
  assert.equal(t.status,"review");
  assert.match(t.find("forgeCloudContent").innerHTML,/Workout history differs/);
  assert.equal(t.writes.length,1);
});
test("a completed workout saved during verification is queued and counted on the next sync",async()=>{
  const t=await setup(fixture("a"),fixture("a"));
  t.save(fixture("a","b"));
  t.onRead=()=>{
    if (!t.writes.length) return;
    t.onRead=null;
    const newer=fixture("a","b","c");
    newer.sessions[2].date="2026-12-29";
    t.save(newer);
  };
  await t.tick();
  assert.equal(t.status,"waiting");
  assert.deepEqual(ids(t.local()),["a","b","c"]);
  await t.tick();
  assert.deepEqual(ids(t.row.data),["a","b","c"]);
  assert.equal(t.status,"ok");
  assert.match(t.message,/3 workouts/);
  assert.match(t.message,/2026-12-29/);
});
test("verification interrupted by sign-out leaves both device history and binding intact",async()=>{
  const t=await setup(fixture("a"),fixture("b"));
  const before=t.store.get(owner);
  t.onRead=()=>{if(t.writes.length)t.authEvent("SIGNED_OUT");};
  await t.click("forgeMergeData");
  assert.deepEqual(ids(t.local()),["a"]);
  assert.equal(t.store.get(owner),before);
  assert.equal(t.reloads,0);
  assert.notEqual(t.status,"ok");
});
test("upgrading with an extra phone workout keeps it until the user merges and verifies both copies",async()=>{
  const t=await setup(fixture("a","b","c"),fixture("a","b"));
  assert.equal(t.status,"review");
  const html=t.find("forgeCloudContent").innerHTML;
  assert.match(html,/Check this device first/);
  assert.match(html,/Workout history differs/);
  assert.match(html,/Device · 1 new or different/);
  assert.equal(t.writes.length,0);
  await t.click("forgeMergeData");
  assert.deepEqual(ids(t.row.data),["a","b","c"]);
  assert.deepEqual(ids(t.local()),["a","b","c"]);
  assert.equal(t.status,"ok");
  assert.match(t.message,/3 workouts/);
  assert.deepEqual(ids(JSON.parse(t.store.get(backup)).cloud),["a","b"]);
});
