(async function(){
  function waitForBody(cb){if(document.body)cb();else setTimeout(()=>waitForBody(cb),100);}
  waitForBody(()=>{
    if(document.getElementById('notifBell')) return;
    const bell=document.createElement('div');
    bell.id='notifBell';
    bell.innerHTML='🔔<span id="notifCount" style="display:none;background:red;color:white;border-radius:50%;font-size:12px;padding:2px 5px;margin-left:4px"></span>';
    bell.style.position='fixed';
    bell.style.top='10px';
    bell.style.right='14px';
    bell.style.fontSize='26px';
    bell.style.cursor='pointer';
    bell.style.zIndex='99999';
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
      await fetch(API_BASE+'/v1/notifications/seen/'+role,{method:'POST'});
      badge.style.display='none';
    }
    bell.onclick=seen;
    pull(); setInterval(pull,4000);
  });
})();
