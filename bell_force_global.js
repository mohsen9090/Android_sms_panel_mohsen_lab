(function(){
  function spawnBell(){
    if (document.getElementById("notifBell")) return;

    const div = document.createElement("div");
    div.id = "notifBell";
    div.style = "position:fixed;top:12px;right:15px;font-size:28px;cursor:pointer;z-index:999999;background:white;padding:6px;border-radius:50%;box-shadow:0 0 6px rgba(0,0,0,.2)";
    div.innerHTML = "🔔 <span id='notifCount' style='display:none;background:red;color:#fff;border-radius:50%;padding:2px 6px;font-size:12px;margin-left:3px'></span>";
    document.body.appendChild(div);

    const badge = document.getElementById("notifCount");
    const role = location.hostname.split(".")[0];
    const API = location.origin + "/api";

    async function pull(){
      try{
        const r=await fetch(API+"/v1/notifications/"+role);
        const j=await r.json();
        const c=j.count||0;
        badge.style.display=c>0?"inline-block":"none";
        if(c>0) badge.textContent=c;
      }catch(e){}
    }

    async function seen(){
      try{ await fetch(API+"/v1/notifications/seen/"+role,{method:"POST"}); }catch(e){}
      badge.style.display="none";
    }

    div.onclick=seen;
    pull();
    setInterval(pull,2500);
  }

  // force DOM
  const obs = new MutationObserver(()=>{
    if(document.body) spawnBell();
  });
  obs.observe(document.documentElement,{childList:true,subtree:true});
})();
