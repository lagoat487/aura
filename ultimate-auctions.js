/* Live auctions use a wallet separate from the existing Ultimate Team coin balance. */
(function(root){
  'use strict';
  const label=(data)=>escape(data.name)+' · '+escape(data.pos)+' · '+escape(data.overall)+' GRL';
  const escape=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const number=new Intl.NumberFormat('es-EC');
  let node=null,current=null,busy=false;
  const action=(text,kind,id='')=>'<button type="button" class="btn" data-auction="'+kind+'" data-item="'+escape(id)+'">'+text+'</button>';
  const form=(body,kind,id='')=>'<form data-auction-form="'+kind+'" data-item="'+escape(id)+'" class="auction-form">'+body+'</form>';
  const submit=text=>'<button class="btn primary">'+text+'</button>';
  const formatAmount=amount=>number.format(amount)+' créditos';
  const title=(card)=>'<h3>'+label(card)+'</h3><p>'+escape(card.edition)+'</p>';
  function appearance(){
    return '<section class="ut-panel auction-shell" id="aura-market-auctions"><header><h2>Subastas de Ultimate Team</h2><button type="button" class="btn" data-auction="state">Actualizar</button></header>'+
      '<p>Empiezas con 500 créditos de subasta y tres cartas ficticias. Suma 45 créditos por cada partido que puntúe en Dream Live. El mercado liquida los traspasos con un 5% de comisión.</p>'+
      '<p>Cuando envías una carta a tu club de AURA, se convierte en intransferible.</p>'+
      '<p role="status" data-auction-status>Cargando el mercado…</p><div data-auction-body></div></section>';
  }
  function view(data){
    const rows=data.listings.map(lot=>{
      const remaining=Math.max(0,Math.ceil((lot.expiresAt-data.now)/60000));
      const offer=lot.current?formatAmount(lot.current):'Sin pujas · Desde '+formatAmount(lot.minimum);
      return '<article class="auction-card">'+title(lot.card)+'<p>'+offer+' · '+remaining+' min</p>'+
        (lot.mine?'<p>Tienes la puja vigente.</p>':lot.owner?lot.bids?'<p>Tu carta tiene una puja.</p>':action('Retirar subasta','cancel',lot.id):
          lot.minimum<=2400?form('<label>Créditos <input type="number" name="amount" value="'+lot.minimum+'" min="'+lot.minimum+'" max="2400" step="1" required></label>'+submit('Pujar'),'bid',lot.id):'')+'</article>';
    }).join('');
    const inventory=data.items.map(item=>{
      const added=AuraUTUI.hasAuctionCard(item.id);
      const controls=item.listed?'<p>En subasta</p>':item.redeemed ?
        (added?'<p>Enviada al club</p>':action('Recuperar carta','recover',item.id)):
        form('<label>Desde <input type="number" name="price" min="50" max="2400" value="100" required></label>'+
        '<label>Duración <select name="minutes"><option value="10">10 min</option><option value="30">30 min</option><option value="60">1 h</option><option value="360">6 h</option></select></label>'+
        submit('Publicar'),'list',item.id)+'<details><summary>Enviar a mi club</summary>'+action('Confirmar carta intransferible','redeem',item.id)+'</details>';
      return '<article class="auction-card">'+title(item)+controls+'</article>';
    }).join('');
    const history=data.history.map(entry=>'<li>'+label(entry.card)+' · '+(entry.sold?'Vendida por ':'Comprada por ')+formatAmount(entry.amount)+'</li>').join('');
    return '<div class="auction-wallet"><b>'+formatAmount(data.credits-data.held)+' disponibles</b><span>'+formatAmount(data.held)+' reservados en pujas</span></div>'+
      '<h3>Subastas activas</h3><div class="auction-grid">'+(rows||'<p>Aún no hay cartas publicadas por otros clubes.</p>')+'</div>'+
      '<h3>Tus cartas de subasta</h3><div class="auction-grid">'+(inventory||'<p>Las cartas adjudicadas aparecerán aquí.</p>')+'</div>'+
      '<h3>Últimas ventas y compras</h3>'+(history?'<ul>'+history+'</ul>':'<p>Todavía no tienes adjudicaciones.</p>');
  }
  async function request(kind,data={}){
    if(busy||!node?.isConnected)return;
    busy=true;
    const target=node;
    const status=node.querySelector('[data-auction-status]');
    status.textContent='Consultando…';
    try{
      const value=await root.AuraProfiles.market({action:kind==='recover'?'state':kind,...data});
      if(kind==='redeem'||kind==='recover'){
        const card=value.items.find(item=>item.id===data.item&&item.redeemed);
        if(!card||!AuraUTUI.receiveAuctionCard(card))throw Error('La carta figura en tu cuenta. Pulsa Recuperar carta cuando puedas guardar.');
      }
      current=value;
      if(target===node&&target.isConnected){
        target.querySelector('[data-auction-body]').innerHTML=view(value);
        status.textContent={bid:'Puja registrada.',list:'Subasta publicada.',cancel:'Subasta retirada.',redeem:'Carta enviada a tu club.',recover:'Carta recuperada.'}[kind]??'';
      }
    }catch(error){status.textContent=error.message;}finally{busy=false;}
  }
  function mount(){
    const found=document.querySelector('#aura-market-auctions');
    if(!found||found===node)return;
    node=found;
    if(current)node.querySelector('[data-auction-body]').innerHTML=view(current);
    node.addEventListener('click',event=>{
      const button=event.target.closest('[data-auction]');
      if(!button)return;
      const {auction:kind,item}=button.dataset;
      void request(kind,kind==='cancel'?{id:item}:{item});
    });
    node.addEventListener('submit',event=>{
      const form=event.target;
      const method=form.dataset.auctionForm;
      if(!method)return;
      event.preventDefault();
      const data=Object.fromEntries(new FormData(form));
      if(method==='list')void request(method,{item:form.dataset.item,price:Number(data.price),minutes:Number(data.minutes)});
      if(method==='bid')void request(method,{id:form.dataset.item,amount:Number(data.amount)});
    });
    void request('state');
  }
  root.AuraAuctions={appearance};
  new MutationObserver(mount).observe(document.getElementById('app'),{childList:true});
})(globalThis);
