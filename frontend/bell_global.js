(function(){
  function addBell(){
    if(document.getElementById('notifBell')) return;
    const bell=document.createElement('div');
    bell.id='notifBell';
    bell.innerHTML='🔔 <span id="notifCount" style="display:none;background:red;color:white;border-radius:50%;font-size:12px;padding:2px 6px;margin-left:4px"></span>';
    Object.assign(bell.style,{
      position:'fixed',top:'10px',right:'14px',
      fontSize:'26px',cursor:'pointer',zIndex:'99999'
    });
    document.body.appendChild(bell);
    const badge=document.getElementById('notifCount');
    const role=(location.hostname.split('.')[0]||'lab');
    const API_BASE=location.origin+'/api';
    async function pull(){
      try{
        const r=await fetch(API_BASE+'/v1/notifications/'+role);
        const j=await r.json();
        const c=j.count||0;
        badge.style.display=(c>0)?'inline-block':'none';
        badge.textContent=c>0?c:'';
      }catch(e){}
    }
    async function seen(){
      try{await fetch(API_BASE+'/v1/notifications/seen/'+role,{method:'POST'});}catch(e){}
      badge.style.display='none';
    }
    bell.onclick=seen;
    pull(); setInterval(pull,3000);
  }
  const obs=new MutationObserver(()=>{if(document.body)addBell();});
  obs.observe(document.documentElement,{childList:true,subtree:true});
})();
