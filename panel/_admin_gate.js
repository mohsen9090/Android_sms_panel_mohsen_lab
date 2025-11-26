(function(){
  const Q=new URLSearchParams(location.search);
  const API='/api/v1/admin';
  const getTok=()=>sessionStorage.getItem('admin_token')||'';
  const setTok=t=>{ if(t) sessionStorage.setItem('admin_token',t); };
  async function who(){ try{const r=await fetch(API+'/whoami',{headers:{authorization:'Bearer '+getTok()},cache:'no-store'}); if(r.ok) return await r.json(); }catch(e){} return null; }

  async function trySSO(){
    const s=Q.get('sso'); if(!s) return false;
    try{
      const fd=new FormData(); fd.append('sso', s);
      const r=await fetch(API+'/sso/exchange',{method:'POST',body:fd,cache:'no-store'});
      const j=await r.json(); if(j && j.access_token){ setTok(j.access_token); return true; }
    }catch(e){}
    return false;
  }

  function overlay(){
    const box=document.createElement('div');
    box.style="position:fixed;inset:0;background:#000a;display:flex;align-items:center;justify-content:center;z-index:99999";
    box.innerHTML=`<div style="background:#142235;color:#fff;padding:20px;border-radius:14px;width:320px;font-family:system-ui">
      <h3 style="margin:0 0 10px">ورود ادمین</h3>
      <label>نام کاربری</label><input id="auser" style="width:100%;padding:10px;border-radius:8px;margin:6px 0;background:#0b1422;color:#fff">
      <label>رمز عبور</label><input id="apass" type="password" style="width:100%;padding:10px;border-radius:8px;margin:6px 0;background:#0b1422;color:#fff">
      <button id="alogin" style="width:100%;background:#2c6fff;border:0;padding:10px;border-radius:8px;color:white;cursor:pointer">ورود</button>
      <div id="amsg" style="margin-top:8px;font-size:13px;color:#f66"></div>
    </div>`;
    document.body.appendChild(box);
    box.querySelector('#alogin').onclick=async()=>{
      const u=box.querySelector('#auser').value.trim(), p=box.querySelector('#apass').value.trim();
      if(!u||!p){ box.querySelector('#amsg').textContent='نام کاربری و رمز لازم است'; return; }
      try{
        const fd=new FormData(); fd.append('username',u); fd.append('password',p);
        const r=await fetch(API+'/login',{method:'POST',body:fd,cache:'no-store'});
        const j=await r.json(); if(j && j.access_token){ setTok(j.access_token); location.reload(); }
        else box.querySelector('#amsg').textContent='ورود نامعتبر';
      }catch(e){ box.querySelector('#amsg').textContent='خطای شبکه'; }
    };
  }

  (async function boot(){
    if(await who()) return;             // already authed
    if(await trySSO() && await who()) return; // sso ok
    overlay();                           // ask for admin login
  })();

  // expose helper: attach token to fetches if page scripts want
  window.getAdminBearer = ()=>('Bearer '+getTok());
})();
