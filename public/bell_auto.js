(function(){
  const LOG = (...a)=>{ try{ console.log("[BELL]",...a);}catch(_){} };

  // کوچکنوار دیباگ 5 ثانیهای
  function banner(txt,bg){ 
    try{
      const b=document.createElement('div');
      b.id="bellDebugBar";
      b.textContent=txt;
      b.style="position:fixed;top:0;left:0;right:0;padding:6px 10px;font:14px sans-serif;color:#fff;z-index:999999;text-align:center;background:"+bg;
      document.body.appendChild(b);
      setTimeout(()=>b.remove(),5000);
    }catch(e){}
  }

  function ensureUI(){
    if(document.getElementById("notifBell")) return;
    const div = document.createElement("div");
    div.id = "notifBell";
    div.style = "position:fixed;top:12px;right:15px;font-size:28px;cursor:pointer;z-index:999999;background:white;padding:6px;border-radius:50%;box-shadow:0 0 6px rgba(0,0,0,.2)";
    div.innerHTML = "🔔 <span id='notifCount' style='display:none;background:red;color:#fff;border-radius:50%;padding:2px 6px;font-size:12px;margin-left:3px'></span>";
    document.body.appendChild(div);
  }

  async function tryApi(base){
    try{
      const r = await fetch(base+"/v1/ping", {method:"GET", credentials:"include"});
      if(!r.ok) return false;
      const j = await r.json().catch(()=>({}));
      return !!j.ok;
    }catch(e){ return false; }
  }

  async function detectAPI(){
    const cached = localStorage.getItem("BELL_API_BASE");
    if(cached){ LOG("cached API", cached); return cached; }

    const here = location.origin + "/api";
    const fallback = "https://lab.lab.khoongironline.com/api";
    const candidates = [here, fallback];

    for(const c of candidates){
      if(await tryApi(c)){
        localStorage.setItem("BELL_API_BASE", c);
        LOG("API OK:", c);
        return c;
      } else {
        LOG("API FAIL:", c);
      }
    }
    // آخرش همین here رو برگردون
    return here;
  }

  async function boot(){
    const role = (location.hostname.split('.')[0]||'lab');
    ensureUI();

    const badge = document.getElementById("notifCount");
    const bell  = document.getElementById("notifBell");

    const API = await detectAPI();
    window.bellDebug = { role, API_BASE: API };

    banner("🔔 Bell loader — role="+role+" | API="+API, "#2d8a34");

    async function pull(){
      try{
        const r = await fetch(API + "/v1/notifications/" + role, {credentials:"include"});
        if(!r.ok) return;
        const j = await r.json();
        const c = j.count || 0;
        badge.style.display = c>0 ? "inline-block" : "none";
        if(c>0) badge.textContent = c;
      }catch(e){ /* خاموش */ }
    }

    async function seen(){
      try{ await fetch(API + "/v1/notifications/seen/" + role, {method:"POST", credentials:"include"}); }catch(e){}
      badge.style.display="none";
    }

    bell.onclick = seen;
    pull();
    setInterval(pull, 2500);
  }

  // با هر وضعیتی زورکی لود شو
  const obs = new MutationObserver(()=>{
    if(document.body){
      obs.disconnect();
      boot().catch(()=>{});
    }
  });
  obs.observe(document.documentElement, {childList:true, subtree:true});
})();
