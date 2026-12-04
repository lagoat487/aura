/* A profile links local club saves to the creator panel. The browser key stays private. */
(function(){
  'use strict';
  const storageKey='aura-profile-v1',pendingKey=storageKey+'-pending';
  const namePattern=/^[a-z0-9_]{3,20}$/,keyPattern=/^[a-f0-9]{64}$/;
  let identity=null,dialog,finish;
  const ready=new Promise(resolve=>{finish=resolve;});

  function stored(){
    try{
      const value=JSON.parse(localStorage.getItem(storageKey));
      return typeof value?.username==='string'&&namePattern.test(value.username)&&keyPattern.test(value.key)?value:null;
    }catch{return null;}
  }

  function useIdentity(value){
    if(identity||!value)return;
    identity=value;
    dialog?.close();
    document.querySelectorAll('[data-aura-username]').forEach(el=>{el.textContent='@'+value.username;el.hidden=false;});
    finish();
  }

  async function request(action,payload){
    const url=new URL('/api/profile/'+action,AuraLiveService.feed);
    const response=await fetch(url,{method:'POST',credentials:'omit',redirect:'error',cache:'no-store',
      headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(12000),
    });
    if(!response.ok){
      const value=await response.json().catch(()=>null);
      throw Error(value?.error||'El perfil no respondió. Comprueba tu conexión.');
    }
    return response.json();
  }

  function requireUsername(){
    dialog=document.createElement('dialog');
    dialog.className='aura-profile-gate';
    dialog.setAttribute('aria-labelledby','aura-profile-title');
    dialog.innerHTML='<h2 id="aura-profile-title">Elige tu usuario de AURA</h2><p>Usa un apodo de 3 a 20 caracteres con letras, números o guiones bajos. Tu partida de este navegador se vinculará a ese usuario.</p><form><label for="aura-profile-name">Nombre de usuario</label><input id="aura-profile-name" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="20" required autofocus><button type="submit">Entrar a AURA</button><p role="status"></p></form>';
    const form=dialog.querySelector('form'),field=form.querySelector('input'),button=form.querySelector('button'),status=form.querySelector('[role="status"]');
    dialog.addEventListener('cancel',event=>event.preventDefault());
    form.addEventListener('submit',async event=>{
      event.preventDefault();
      if(button.disabled)return;
      const username=field.value.trim().toLowerCase();
      if(!namePattern.test(username)){status.textContent='Usa de 3 a 20 letras, números o guiones bajos.';return;}
      button.disabled=true;status.textContent='Guardando tu usuario…';
      try{
        let key=localStorage.getItem(pendingKey);
        if(!keyPattern.test(key)){
          key=Array.from(crypto.getRandomValues(new Uint8Array(32)),byte=>byte.toString(16).padStart(2,'0')).join('');
          localStorage.setItem(pendingKey,key);
        }
        const result=await request('register',{username,key});
        if(typeof result.username!=='string'||!namePattern.test(result.username))throw Error('No se pudo confirmar tu usuario.');
        const saved={username:result.username,key};
        localStorage.setItem(storageKey,JSON.stringify(saved));
        localStorage.removeItem(pendingKey);
        useIdentity(saved);
      }catch(error){
        status.textContent=error.message==='Failed to fetch'?'Conéctate a internet para guardar tu usuario.':error.message;
      }finally{button.disabled=false;}
    });
    document.body.append(dialog);
    dialog.showModal();
    window.addEventListener('storage',event=>{if(event.key===storageKey)useIdentity(stored());});
  }

  function watch(mode,read,apply){
    let busy=false,lastInventory='',acknowledged=-1;
    async function sync(){
      if(!identity||busy||document.hidden)return;
      busy=true;
      let changed=false;
      try{
        const state=read();
        if(!state)return;
        const signature=JSON.stringify(state.inventory);
        const result=await request('sync',{...identity,mode,after:state.after,
          ...(signature!==lastInventory||state.after!==acknowledged?{inventory:state.inventory}:{}),
        });
        lastInventory=signature;
        acknowledged=state.after;
        if(Array.isArray(result.commands)&&result.commands.length)changed=apply(result.commands);
      }catch{
        // Local play continues through interruptions. Pending commands remain on the server.
      }finally{busy=false;}
      if(changed)void sync();
    }
    ready.then(sync);
    window.addEventListener('online',sync);
    document.addEventListener('visibilitychange',sync);
    setInterval(sync,7000);
    return sync;
  }

  const initial=stored();
  if(initial)useIdentity(initial);
  else requireUsername();
  globalThis.AuraProfiles={ready:()=>ready,watch,username:()=>identity?.username??''};
  if(typeof AuraUTUI!=='undefined')watch('ut',AuraUTUI.profileSnapshot,AuraUTUI.applyProfileCommands);
})();
