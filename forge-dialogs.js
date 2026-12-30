// FORGE custom confirmation and alert dialogs
(function(){
  const backdrop=document.createElement("div");
  backdrop.id="forgeDialogBackdrop";
  backdrop.className="forge-dialog-backdrop hidden";
  backdrop.innerHTML='<section class="forge-dialog-card" role="alertdialog" aria-modal="true" aria-labelledby="forgeDialogTitle" aria-describedby="forgeDialogMessage"><div class="forge-dialog-mark" id="forgeDialogMark" aria-hidden="true">!</div><div class="forge-dialog-eyebrow" id="forgeDialogEyebrow">FORGE CONFIRMATION</div><h2 id="forgeDialogTitle">Are you sure?</h2><p id="forgeDialogMessage"></p><div class="forge-dialog-actions"><button type="button" class="forge-dialog-cancel" id="forgeDialogCancel">GO BACK</button><button type="button" class="forge-dialog-confirm" id="forgeDialogConfirm">CONFIRM</button></div></section>';
  document.body.appendChild(backdrop);
  const title=backdrop.querySelector("#forgeDialogTitle");
  const message=backdrop.querySelector("#forgeDialogMessage");
  const eyebrow=backdrop.querySelector("#forgeDialogEyebrow");
  const mark=backdrop.querySelector("#forgeDialogMark");
  const cancelButton=backdrop.querySelector("#forgeDialogCancel");
  const confirmButton=backdrop.querySelector("#forgeDialogConfirm");
  let settle=null,restoreFocus=null,background=[];

  function finish(value){
    if(!settle)return;
    const done=settle;settle=null;
    backdrop.classList.add("hidden");
    document.removeEventListener("keydown",onKeyDown);
    for(const node of background)node.inert=false;
    background=[];
    if(restoreFocus&&document.contains(restoreFocus))restoreFocus.focus();
    restoreFocus=null;
    done(value);
  }
  function onKeyDown(event){
    if(event.isComposing||event.defaultPrevented)return;
    if(event.key==="Escape"){
      event.preventDefault();
      finish(false);
      return;
    }
    if(event.key==="Tab"){
      const buttons=[cancelButton,confirmButton].filter(x=>!x.hidden);
      if(buttons.length===1||!buttons.includes(document.activeElement)){
        event.preventDefault();
        (event.shiftKey?buttons.at(-1):buttons[0]).focus();
        return;
      }
      const first=buttons[0],last=buttons[buttons.length-1];
      if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}
      else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}
    }
  }
  function show(text,options={},isAlert=false){
    if(settle)finish(false);
    return new Promise(resolve=>{
      restoreFocus=document.activeElement;
      settle=resolve;
      // Leave a parent workout's already-inert background alone on dismissal.
      background=[...document.querySelectorAll(".app-shell,#modalBackdrop,#forgeUpdateNotice")].filter(node=>!node.inert);
      for(const node of background)node.inert=true;
      const danger=!!options.danger&&!isAlert;
      eyebrow.textContent=isAlert?"FORGE MESSAGE":(danger?"IMPORTANT CONFIRMATION":"FORGE CONFIRMATION");
      title.textContent=options.title||(isAlert?"A quick message":danger?"Are you sure?":"Confirm action");
      message.textContent=String(text??"");
      mark.textContent=isAlert?"i":danger?"!":"✓";
      mark.className="forge-dialog-mark"+(danger?" is-danger":isAlert?" is-info":"");
      confirmButton.textContent=options.confirmLabel||(isAlert?"GOT IT":danger?"YES, CONTINUE":"CONFIRM");
      confirmButton.className="forge-dialog-confirm"+(danger?" is-danger":"");
      cancelButton.textContent=options.cancelLabel||"GO BACK";
      cancelButton.hidden=isAlert||options.showCancel===false;
      backdrop.classList.remove("hidden");
      document.addEventListener("keydown",onKeyDown);
      (cancelButton.hidden?confirmButton:cancelButton).focus();
    });
  }
  cancelButton.addEventListener("click",()=>finish(false));
  confirmButton.addEventListener("click",()=>finish(true));
  backdrop.addEventListener("click",event=>{if(event.target===backdrop)finish(false);});
  window.forgeConfirm=(text,options={})=>show(text,options,false);
  window.forgeAlert=(text,options={})=>show(text,options,true);
})();