(function(){
  function ui(){
    if(document.getElementById('notifBell')) return;
    const d=document.createElement('div');
    d.id='notifBell';
    d.style="position:fixed;top:10px;right:10px;font-size:24px;background:#fff;padding:6px 10px;border-radius:50%;box-shadow:0 0 6px rgba(0,0,0,.3);cursor:pointer;z-index:999999";
    d.innerHTML='🔔<span id="bellN" style="display:none;background:red;color:#fff;border-radius:50%;padding:2px 6px;font-size:12px;margin-left:3px"></span>';
    document.body.appendChild(d);
  }

  async function upd(){
    try{
      let r = await fetch('/api/v1/notifications/admin');
      let j = await r.json();
      let n = j.count||0;
      let b = document.getElementById('bellN');
      if(!b) return;
      b.style.display = n>0 ? 'inline-block':'none';
      b.textContent=n;
    }catch(_){}
  }

  async function seen(){
    try{await fetch('/api/v1/notifications/seen/admin',{method:'POST'});}catch(_){}
    document.getElementById('bellN').style.display='none';
  }

  ui();
  document.getElementById('notifBell').onclick=seen;
  upd(); setInterval(upd,3000);
})();
