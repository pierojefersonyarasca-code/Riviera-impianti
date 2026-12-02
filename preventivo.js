'use strict';

(() => {
  const panel = document.querySelector('#preventivo');
  const trigger = document.querySelector('.quote-link');
  const form = panel?.querySelector('form');
  if (!trigger || !form || typeof panel.showModal !== 'function') return;
  const status = form.querySelector('[role="status"]');
  const fields = form.querySelector('fieldset');
  const button = form.querySelector('button[type="submit"]');
  const file = form.elements.document;
  const message = (s) => {status.textContent=s;};
  let ready=false,busy=false;
  const sync = () => {fields.disabled=!ready;button.disabled=!ready||busy;form.setAttribute('aria-busy',String(busy));};
  const availability = async () => {
    try {
      const r=await fetch(form.action,{cache:'no-store',signal:AbortSignal.timeout(6000)});
      ready=r.ok && (await r.json()).ready===true;
    } catch {ready=false;}
    message(ready?'':'L’invio online non è disponibile al momento.');
    sync();
  };

  trigger.addEventListener('click',e=>{e.preventDefault();panel.showModal();if(!busy&&!ready)availability();});
  panel.querySelector('.qp-close').addEventListener('click',()=>panel.close());
  panel.addEventListener('click',e=>{if(e.target===panel)panel.close();});
  file.addEventListener('change',()=>file.setCustomValidity(''));
  form.addEventListener('submit',async e=>{
    e.preventDefault();
    if(!ready||busy) return;
    const f=file.files[0];
    if(f && (f.size>2*1024*1024||!f.name.toLowerCase().endsWith('.pdf'))){
      file.setCustomValidity('Scegli un file PDF di massimo 2 MB.');
      file.reportValidity();
      return;
    }
    const data=Object.fromEntries(new FormData(form));
    delete data.document;
    busy=true;sync();message('Invio in corso…');
    try {
      if(f){
        const bytes=new Uint8Array(await f.arrayBuffer());
        let binary='';
        for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
        data.document={name:f.name,data:btoa(binary)};
      }
      const r=await fetch(form.action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(25000)});
      if(r.ok&&(await r.json()).ok===true){
        form.reset();
        message('Richiesta di preventivo inviata.');
      } else {
        message(r.status===429?'Troppi tentativi. Riprova tra qualche minuto.':
          r.status===400?'Controlla i dati e l’eventuale PDF, poi riprova.':
          'Non siamo riusciti a inviare la richiesta. I dati sono ancora nel modulo.');
      }
    } catch {message('Non è stato possibile confermare l’invio. I dati sono ancora nel modulo.');}
    finally {busy=false;sync();}
  });
})();
