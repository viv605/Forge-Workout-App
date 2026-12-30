// Synthetic focus and key events exercise our handlers, not a browser's tab order
// or speech output. No network, real accounts or browser storage.
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";

const source=name=>readFileSync(new URL("../"+name,import.meta.url),"utf8");
function keyboard() {
  const nodes=new Map();
  const document={
    body:{appendChild(){}},contains:node=>node.isConnected,
    getElementById:id=>nodes.get("#"+id),
    addEventListener(type,fn){this[type]=fn;},
    removeEventListener(type,fn){if(this[type]===fn)delete this[type];},
    querySelectorAll:selectors=>selectors.split(",").map(find),
    createElement:()=>find("#backdrop")
  };
  function find(selector){
    if(!nodes.has(selector)){
      const classes=new Set();
      nodes.set(selector,{
        id:selector.slice(1),tabIndex:0,isConnected:true,inert:false,
        classList:{add:x=>classes.add(x),remove:x=>classes.delete(x),contains:x=>classes.has(x)},
        focus(){document.activeElement=this;},
        setAttribute(k,v){this[k]=v;},hasAttribute(k){return k in this;},
        removeAttribute(k){delete this[k];},
        addEventListener(type,fn){this[type]=fn;},
        querySelector:find,getClientRects:()=>[{}]
      });
    }
    return nodes.get(selector);
  }
  const press=(target,key,shiftKey=false)=>{
    const event={currentTarget:target,key,shiftKey,preventDefault(){this.defaultPrevented=true;}};
    target.keydown(event);
    assert.equal(event.defaultPrevented,true);
  };
  const window={};
  const ctx=vm.createContext({document,window,$:find,queueMicrotask,timerInterval:null});
  vm.runInContext(source("forge-dialogs.js"),ctx);
  return {document,window,ctx,find,press};
}

test("save error keeps both Tab directions on acknowledgement and restores Finish",async()=>{
  const {document,window,find,press}=keyboard();
  const shell=find(".app-shell"),parent=find("#modalBackdrop");
  shell.inert=true;
  const finish=find("#finishSession"),ok=find("#forgeDialogConfirm");
  finish.focus();
  const result=window.forgeAlert("Keep this tab open.",{title:"Workout could not be saved"});
  assert.match(find("#backdrop").innerHTML,/role="alertdialog" aria-modal="true" aria-labelledby="forgeDialogTitle" aria-describedby="forgeDialogMessage"/);
  assert.equal(find("#forgeDialogTitle").textContent,"Workout could not be saved");
  assert.equal(find("#forgeDialogMessage").textContent,"Keep this tab open.");
  assert.equal(parent.inert,true);
  assert.equal(document.activeElement,ok);
  for(const shift of [false,true]){
    press(document,"Tab",shift);
    assert.equal(document.activeElement,ok);
  }
  ok.click();
  await result;
  assert.equal(document.activeElement,finish);
  assert.equal(parent.inert,false);
  assert.equal(shell.inert,true);
  assert.equal(document.keydown,undefined);
});

test("replacement starts on cancel, wraps keyboard focus and Escape cancels",async()=>{
  const {document,window,find,press}=keyboard();
  const choice=find("#forgeUseDevice"),cancel=find("#forgeDialogCancel");
  choice.focus();
  const result=window.forgeConfirm("Replace the cloud copy?",{danger:true});
  assert.equal(document.activeElement,cancel);
  press(document,"Tab",true);
  assert.equal(document.activeElement,find("#forgeDialogConfirm"));
  press(document,"Tab");
  assert.equal(document.activeElement,cancel);
  press(document,"Escape");
  assert.equal(await result,false);
  assert.equal(document.activeElement,choice);
  assert.equal(find(".app-shell").inert,false);
});

test("workout and summary have named dialogs, keyboard boundaries and a return target",()=>{
  const {document,find,ctx,press}=keyboard();
  const app=source("app.js");
  vm.runInContext(app.slice(app.indexOf("let workoutOpener="),app.indexOf("function routineModal(")),ctx);
  const opener=find("#homeStartBtn"),root=find("#modalContent"),shell=find(".app-shell");
  opener.focus();
  for(const [titleId,buttons] of [
    ["activeWorkoutTitle",["#toggleWorkoutPause","#finishSession","#cancelSession"]],
    ["workoutSummaryTitle",["#closeWorkoutSummary"]]
  ]){
    const title=find("#"+titleId),controls=buttons.map(find);
    title.tabIndex=-1;
    root.contains=node=>node===title||controls.includes(node);
    root.querySelector=selector=>selector.includes("#"+titleId)?title:null;
    root.querySelectorAll=()=>[title,...controls];
    find("#modalBackdrop").classList.add("hidden");
    ctx.modal("mock content");
    assert.equal(root.role,"dialog");
    assert.equal(root["aria-modal"],"true");
    assert.equal(root["aria-labelledby"],"workoutStage "+titleId);
    assert.equal(document.activeElement,title);
    assert.equal(shell.inert,true);
    press(root,"Tab",true);
    assert.equal(document.activeElement,controls.at(-1));
    press(root,"Tab");
    assert.equal(document.activeElement,controls[0]);
    press(root,"Escape");
    assert.equal(shell.inert,false);
    assert.equal(document.activeElement,opener);
  }
});

test("exercise list names identify the exercise, set and units without rating a session",()=>{
  const {document,find,ctx}=keyboard();
  const tools=source("training-tools.js");
  const wrap=find("#activeExercises"),card=find(".panel"),row=find(".set-row");
  const session={exercises:[{exerciseId:"side",sets:[{unit:"seconds",perSide:true}]}]};
  ctx.db={profile:{unit:"kg"},exercises:[{id:"side",name:"Side plank"}]};
  document.querySelector=find;
  document.createElement=()=>({querySelector:find,setAttribute(){}});
  wrap.querySelectorAll=()=>[card];
  card.querySelector=()=>null;
  card.querySelectorAll=selector=>selector===".set-row"?[{},row]:[];
  card.appendChild=()=>{};
  find("[data-weight]").dataset={weight:"0-0"};
  find("#forgeIntensityValue").textContent="Not rated";
  vm.runInContext(tools.slice(0,tools.indexOf(" const baseSessionModal="))+
    "window.addTools=addSessionTools;})();",ctx);
  ctx.window.addTools({insertBefore(){}},wrap,session);
  assert.equal(find("[data-weight]")["aria-label"],"Weight (kg), Side plank, set 1");
  assert.equal(find("[data-reps]")["aria-label"],"SEC / SIDE, Side plank, set 1");
  assert.equal(find("[data-done]")["aria-label"],"Set completed, Side plank, set 1");
  assert.equal(find("#forgeSessionIntensity")["aria-valuetext"],"Not rated");
  assert.equal(session.intensity,undefined);
});

test("round controls name the round and escape custom exercise names",()=>{
  const {document,ctx}=keyboard();
  const session={exercises:[{exerciseId:"curl",sets:[{},{}]}]};
  ctx.db={active:session,profile:{unit:"kg"},exercises:[{id:"curl",name:'Curl "A"'}]};
  document.querySelector=()=>null;
  const panel={querySelector:()=>null,querySelectorAll:()=>[]};
  document.createElement=()=>panel;
  const circuit=source("circuit-mode.js");
  vm.runInContext(circuit.slice(0,circuit.indexOf(" const previousRender="))+
    "window.draw=renderCircuitPanel;})();",ctx);
  ctx.window.draw({}, {insertAdjacentElement(){}},session,2,1);
  for(const label of ["Load (kg)","REPS","Set completed"]){
    assert.ok(panel.innerHTML.includes('aria-label="'+label+', Curl &quot;A&quot;, round 2"'));
  }
});
