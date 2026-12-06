/* A profile links local club saves to the creator panel. The browser key stays private. */
(function(){
  'use strict';
  const storageKey='aura-profile-v1',pendingKey=storageKey+'-pending';
  const namePattern=/^[a-z0-9_]{3,20}$/,keyPattern=/^[a-f0-9]{64}$/;
  const normalizeName=value=>value.trim().replace(/^@/,'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,'_');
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
  const randomHex=count=>Array.from(crypto.getRandomValues(new Uint8Array(count)),byte=>byte.toString(16).padStart(2,'0')).join('');
  function saveIdentity(value){
    localStorage.setItem(storageKey,JSON.stringify(value));
    localStorage.removeItem(pendingKey);
    useIdentity(value);
  }
  async function proof(password,salt){
    const source=new TextEncoder().encode(password.normalize('NFKC'));
    const key=await crypto.subtle.importKey('raw',source,{name:'PBKDF2'},false,['deriveBits']);
    const bytes=Uint8Array.from(salt.match(/../g),part=>parseInt(part,16));
    const bits=await crypto.subtle.deriveBits({name:'PBKDF2',salt:bytes,iterations:310000,hash:'SHA-256'},key,256);
    return Array.from(new Uint8Array(bits),byte=>byte.toString(16).padStart(2,'0')).join('');
  }

  async function request(action,payload){
    const url=new URL('/api/profile/'+action,AuraLiveService.feed);
    const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),action==='cloud'?30000:12000);
    try{
      const response=await fetch(url,{method:'POST',credentials:'omit',redirect:'error',cache:'no-store',
        headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:controller.signal,
      });
      if(!response.ok){
        const value=await response.json().catch(()=>null);
        throw Error(value?.error||'El perfil no respondió. Comprueba tu conexión.');
      }
      return await response.json();
    }finally{
      clearTimeout(timeout);
    }
  }

  function requireUsername(){
    dialog=document.createElement('dialog');
    dialog.className='aura-profile-gate';
    dialog.setAttribute('aria-labelledby','aura-profile-title');
    dialog.innerHTML='<h2 id="aura-profile-title">Elige tu usuario de AURA</h2><p>Usa un apodo de 3 a 20 caracteres. Los espacios se convierten en guiones bajos y las tildes se ajustan automáticamente.</p><form><label for="aura-profile-name">Nombre de usuario</label><input id="aura-profile-name" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="40" required autofocus><div data-profile-password hidden><label for="aura-profile-password">Clave de la cuenta</label><input id="aura-profile-password" type="password" autocomplete="current-password"></div><button type="submit">Entrar a AURA</button><p role="status"></p><button data-profile-toggle type="button">Ya tengo un usuario</button></form>';
    const form=dialog.querySelector('form'),field=form.querySelector('input'),button=form.querySelector('button'),status=form.querySelector('[role="status"]');
    const password=form.querySelector('#aura-profile-password'),passwordRow=form.querySelector('[data-profile-password]');
    const toggle=form.querySelector('[data-profile-toggle]');
    let signIn=false;
    toggle?.addEventListener('click',()=>{
      if(button.disabled)return;
      signIn=!signIn;
      passwordRow.hidden=!signIn;password.required=signIn;
      button.textContent=signIn?'Iniciar sesión':'Entrar a AURA';
      toggle.textContent=signIn?'Crear un usuario':'Ya tengo un usuario';
      status.textContent='';
    });
    dialog.addEventListener('cancel',event=>event.preventDefault());
    field.addEventListener('input',()=>{
      const username=normalizeName(field.value);
      status.textContent=namePattern.test(username)?'Tu usuario será @'+username:'';
    });
    form.addEventListener('submit',async event=>{
      event.preventDefault();
      if(button.disabled)return;
      const username=normalizeName(field.value);
      if(!namePattern.test(username)){status.textContent='Usa de 3 a 20 letras, números o guiones bajos.';return;}
      button.disabled=true;status.textContent='Guardando tu usuario…';
      try{
        if(signIn){
          const challenge=await request('account',{action:'challenge',username});
          if(typeof challenge.salt!=='string'||!/^[a-f0-9]{32}$/.test(challenge.salt))throw Error('No se pudo verificar la cuenta.');
          const key=randomHex(32),value=await proof(password.value,challenge.salt);
          const result=await request('account',{action:'login',username,key,proof:value});
          if(result.username!==username)throw Error('No se pudo abrir el usuario.');
          password.value='';saveIdentity({username,key});return;
        }
        let key=localStorage.getItem(pendingKey);
        if(!keyPattern.test(key)){
          key=randomHex(32);
          localStorage.setItem(pendingKey,key);
        }
        const result=await request('register',{username,key});
        if(typeof result.username!=='string'||!namePattern.test(result.username))throw Error('No se pudo confirmar tu usuario.');
        saveIdentity({username:result.username,key});
      }catch(error){
        if(error.name==='AbortError'||error instanceof TypeError)status.textContent='No pudimos conectar con el registro. Intenta de nuevo.';
        else if(error.name==='SecurityError'||error.name==='QuotaExceededError')status.textContent='Abre AURA directamente en tu navegador para que pueda guardar tu usuario.';
        else status.textContent=error.message;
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
  async function authenticated(action,payload){
    await ready;
    return request(action,{...payload,...identity});
  }
  let presenceAt=0;
  async function presence(){
    if(document.hidden||Date.now()-presenceAt<13000)return;
    presenceAt=Date.now();
    try{await authenticated('presence',{});}catch{}
  }
  ready.then(presence);
  document.addEventListener?.('visibilitychange',presence);
  setInterval(presence,20000);
  globalThis.AuraProfiles={ready:()=>ready,watch,username:()=>identity?.username??'',
    cloud:payload=>authenticated('cloud',payload),
    online:payload=>authenticated('online',payload),
    market:payload=>authenticated('market',payload),
    async setPassword(value){
      if(typeof value!=='string'||value.length<12||value.length>120)throw Error('Elige una clave de 12 a 120 caracteres.');
      const salt=randomHex(16);
      return authenticated('account',{action:'configure',salt,proof:await proof(value,salt)});
    },
  };
  if(typeof AuraUTUI!=='undefined')watch('ut',AuraUTUI.profileSnapshot,AuraUTUI.applyProfileCommands);
})();
