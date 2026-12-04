(function(){
  'use strict';
  const labels={ut:'Ultimate Team',dream:'AURA DREAM',career:'Carrera AURA'};
  const adapters=new Map();
  const dateFormat=new Intl.DateTimeFormat('es-EC',{timeZone:'America/Guayaquil',dateStyle:'medium',timeStyle:'short'});
  let modal,busy=false,cloud=null,downloaded=null;
  const element=selector=>modal.querySelector(selector);
  const status=message=>{element('[role="status"]').textContent=message;};
  const mode=()=>element('select').value;
  function lock(value){
    busy=value;
    for(const control of modal.querySelectorAll('input,select,button'))control.disabled=value;
    if(!value)controls();
  }
  function controls(){
    element('[data-cloud-write]').disabled=!cloud||!adapters.get(mode())?.export();
    element('[data-cloud-read]').disabled=!cloud?.revision;
    element('[data-cloud-confirm]').hidden=!downloaded;
  }
  function description(){
    return cloud?.updatedAt?'Copia en la nube del '+dateFormat.format(new Date(cloud.updatedAt))+' · Ecuador.':'Todavía no hay una copia en la nube para este modo.';
  }
  async function refresh(){
    downloaded=null;cloud=null;
    const selected=mode();
    lock(true);
    try{
      cloud=await AuraProfiles.cloud({action:'status',mode:selected});
      status(description());
    }catch(error){status(error.message);}
    finally{lock(false);}
  }
  function build(){
    modal=document.createElement('dialog');
    modal.className='aura-profile-gate aura-cloud-dialog';
    modal.setAttribute('aria-labelledby','aura-cloud-title');
    modal.innerHTML='<h2 id="aura-cloud-title">Cuenta y guardados</h2><p data-account-name></p><details><summary>Acceso desde otro dispositivo</summary><p>Configura una clave para iniciar sesión con este usuario en otro dispositivo.</p><form id="aura-cloud-password"><label for="aura-cloud-key">Clave de la cuenta</label><input id="aura-cloud-key" type="password" minlength="12" maxlength="120" autocomplete="new-password" required><button type="submit">Guardar clave</button></form></details><label for="aura-cloud-slot">Partida</label><select id="aura-cloud-slot"></select><button type="button" data-cloud-write>Guardar copia en la nube</button><button type="button" data-cloud-read>Ver copia para restaurar</button><button type="button" data-cloud-confirm hidden>Restaurar y reemplazar partida local</button><p role="status"></p><button type="button" data-cloud-close>Cerrar</button>';
    document.body.append(modal);
    element('[data-cloud-close]').onclick=()=>modal.close();
    element('select').onchange=refresh;
    element('form').onsubmit=async event=>{
      event.preventDefault();
      if(busy)return;
      lock(true);
      try{await AuraProfiles.setPassword(element('input').value);element('input').value='';status('Clave guardada. Ya puedes iniciar sesión en otro dispositivo.');}
      catch(error){status(error.message);}
      finally{lock(false);}
    };
    element('[data-cloud-write]').onclick=async()=>{
      if(busy||!cloud)return;
      const selected=mode(),data=adapters.get(selected).export();
      if(!data){status('Crea o abre una partida antes de guardar una copia.');return;}
      downloaded=null;lock(true);
      try{cloud=await AuraProfiles.cloud({action:'write',mode:selected,data,revision:cloud.revision});status(description());}
      catch(error){status(error.message);}
      finally{lock(false);}
    };
    element('[data-cloud-read]').onclick=async()=>{
      if(busy)return;
      lock(true);
      try{
        downloaded=await AuraProfiles.cloud({action:'read',mode:mode()});
        status(downloaded?.data?'Copia del '+dateFormat.format(new Date(downloaded.updatedAt))+'. Restaurarla reemplazará tu partida local.':'No hay una copia para restaurar.');
        if(!downloaded.data)downloaded=null;
      }catch(error){status(error.message);}
      finally{lock(false);}
    };
    element('[data-cloud-confirm]').onclick=()=>{
      if(busy||!downloaded)return;
      try{
        adapters.get(mode()).import(downloaded.data);
        status('Partida restaurada en este navegador.');
        downloaded=null;controls();
      }catch(error){status(error.message);}
    };
    modal.addEventListener('cancel',event=>{if(busy)event.preventDefault();});
  }
  async function open(){
    await AuraProfiles.ready();
    if(!adapters.size)return;
    if(!modal)build();
    element('[data-account-name]').textContent='@'+AuraProfiles.username();
    element('select').replaceChildren(...[...adapters.keys()].map(mode=>{
      const option=document.createElement('option');option.value=mode;option.textContent=labels[mode];return option;
    }));
    if(!modal.open)modal.showModal();
    await refresh();
  }
  document.addEventListener('click',event=>{if(event.target.closest('[data-aura-account]'))void open();});
  globalThis.AuraProfileCloud={register(mode,adapter){if(Object.hasOwn(labels,mode))adapters.set(mode,adapter);},open};
  if(typeof AuraUTUI!=='undefined')AuraProfileCloud.register('ut',{export:AuraUTUI.exportProfileBackup,import:AuraUTUI.importProfileBackup});
  if(typeof auraCareerCloud!=='undefined')AuraProfileCloud.register('career',auraCareerCloud);
})();
