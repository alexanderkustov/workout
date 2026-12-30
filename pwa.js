// Workout's offline and screen-lock controls. No dependency or tracking.
(()=>{
  const version=document.querySelector('meta[name="workout-version"]').content;
  const offline=document.getElementById('offline-notice');
  const state=document.getElementById('offline-state');
  const refresh=document.getElementById('refresh-build');
  const savedCopy=document.documentElement.dataset.savedCopy==='true';
  let registration=null,checkId=0,updateTimer=null;
  function showOffline(){
    offline.hidden=!savedCopy&&navigator.onLine!==false;
  }
  function setState(text,offerRefresh=false){
    state.textContent=text;refresh.hidden=!offerRefresh;
  }
  async function checkPack(){
    const id=++checkId;
    const worker=navigator.serviceWorker?.controller||registration?.active;
    if(!worker){setState('Preparing offline pack…');return;}
    const report=await new Promise(resolve=>{
      const channel=new MessageChannel();
      const finish=data=>{clearTimeout(timer);channel.port1.close();resolve(data);};
      const timer=setTimeout(()=>finish(null),2000);
      channel.port1.onmessage=event=>finish(event.data);
      try{worker.postMessage({type:'WORKOUT_CACHE_STATUS'},[channel.port2]);}
      catch{finish(null);}
    });
    if(id!==checkId)return;
    if(report?.ready&&report.version===version){
      setState('Offline ready');return;
    }
    if(report?.ready&&report.version!==version){
      // Do not reload automatically during a workout or while a modal is open.
      setState('Offline pack differs from this version',true);return;
    }
    setState(navigator.onLine===false?'Offline pack not confirmed':'Preparing offline pack…');
  }
  function watch(worker){
    worker?.addEventListener('statechange',()=>{
      if(worker.state==='activated')checkPack();
      if(worker.state==='redundant'&&navigator.onLine!==false) setState('Offline update failed · reconnect and refresh',true);
    });
  }
  async function checkUpdate(){
    showOffline();checkPack();
    if(!registration||navigator.onLine===false)return;
    try{await registration.update();checkPack();}catch{}
  }
  refresh.addEventListener('click',()=>location.reload());
  window.addEventListener('online',checkUpdate);
  window.addEventListener('offline',()=>{showOffline();checkPack();});
  showOffline();
  if('serviceWorker' in navigator&&window.isSecureContext){
    navigator.serviceWorker.addEventListener('controllerchange',()=>{checkPack();});
    navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'}).then(reg=>{
      registration=reg;
      watch(reg.installing);
      reg.addEventListener('updatefound',()=>{watch(reg.installing);setState('Preparing offline update…')});
      checkPack();
      navigator.serviceWorker.ready.then(()=>checkPack());
    }).catch(()=>setState('Offline pack unavailable · try refreshing online',true));
    document.addEventListener('visibilitychange',()=>{
      if(document.visibilityState==='visible'){
        clearTimeout(updateTimer);updateTimer=setTimeout(checkUpdate,250);
      }
    });
  }else setState('Offline caching unavailable in this browser');

  const control=document.getElementById('wake-lock-toggle');
  const lockState=document.getElementById('wake-lock-state');
  let wanted=false,sentinel=null,pending=null,generation=0;
  const available=window.isSecureContext&&'wakeLock' in navigator;
  function wakeState(text){
    control.setAttribute('aria-pressed',String(wanted));
    lockState.textContent=text;
  }
  function invalidate(){
    generation++;pending=null;
    const old=sentinel;sentinel=null;
    if(old&&!old.released)old.release().catch(()=>{});
  }
  async function acquire(){
    if(!available||!wanted||document.visibilityState!=='visible'||sentinel||pending!==null)return;
    const token=++generation;pending=token;wakeState('Requesting…');
    try{
      const lock=await navigator.wakeLock.request('screen');
      if(token!==generation||!wanted||document.visibilityState!=='visible'){
        if(!lock.released)await lock.release().catch(()=>{});
        return;
      }
      if(lock.released){wanted=false;wakeState('Not active · try again');return;}
      sentinel=lock;wakeState('Screen lock active');
      lock.addEventListener('release',()=>{
        if(sentinel!==lock)return;
        sentinel=null;
        if(document.visibilityState!=='visible'){wakeState('Paused · resumes when visible');return;}
        wanted=false;wakeState('Released by device · tap to retry');
      },{once:true});
    }catch{
      if(token===generation&&wanted){wanted=false;wakeState('Not active · browser or power saving');}
    }finally{if(pending===token)pending=null;}
  }
  if(available){
    control.hidden=false;
    control.addEventListener('click',()=>{
      wanted=!wanted;
      if(wanted)acquire();
      else{invalidate();wakeState('Off');}
    });
    document.addEventListener('visibilitychange',()=>{
      if(document.visibilityState==='hidden'){
        invalidate();if(wanted)wakeState('Paused · resumes when visible');
      }else if(wanted)acquire();
    });
    window.addEventListener('pagehide',()=>{wanted=false;invalidate();wakeState('Off');});
  }else lockState.textContent='Screen wake lock not supported here';
})();
