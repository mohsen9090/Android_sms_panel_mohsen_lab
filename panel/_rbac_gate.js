(function(){
  const qs=new URLSearchParams(location.search);
  const have=()=>sessionStorage.getItem('lab_staff_token');

  async function trySSO(){
    const s=qs.get('sso'); if(!s) return false;
    try{
      const fd=new FormData(); fd.append('sso', s);
      const r=await fetch('/api/v1/staff/sso/exchange',{method:'POST',body:fd,cache:'no-store'});
      const j=await r.json();
      if(r.ok && j.access_token){ sessionStorage.setItem('lab_staff_token', j.access_token); return true; }
    }catch(e){}
    return false;
  }

  function showGate(){
    const box=document.createElement('div');
    box.style="position:fixed;inset:0;background:#000a;display:flex;align-items:center;justify-content:center;z-index:999999";
    box.innerHTML=`
    <div style="background:#142235;padding:20px;border-radius:14px;width:320px;color:#fff;font-family:system-ui">
      <h3 style="margin:0 0 10px">ورود کارمند</h3>
      <label>نام کاربری</label>
      <input id="su" style="width:100%;padding:10px;border-radius:8px;margin:6px 0;background:#0b1422;color:#fff">
      <label>رمز عبور</label>
      <input id="sp" type="password" style="width:100%;padding:10px;border-radius:8px;margin:6px 0;background:#0b1422;color:#fff">
      <button id="sbtn" style="width:100%;background:#2c6fff;border:0;padding:10px;border-radius:8px;color:white;cursor:pointer">ورود</button>
      <div id="msg" style="margin-top:8px;font-size:13px;color:#f66"></div>
    </div>`;
    document.body.appendChild(box);
    const btn=box.querySelector('#sbtn'), msg=box.querySelector('#msg');
    btn.onclick=async()=>{
      const u=box.querySelector('#su').value.trim(), p=box.querySelector('#sp').value.trim();
      if(!u||!p){ msg.textContent="نام کاربری و رمز لازم است"; return; }
      try{
        const fd=new FormData(); fd.append('username',u); fd.append('password',p);
        const r=await fetch('/api/v1/staff/login',{method:'POST',body:fd,cache:'no-store'});
        const j=await r.json();
        if(r.ok && j.access_token){ sessionStorage.setItem('lab_staff_token', j.access_token); box.remove(); location.reload(); }
        else msg.textContent = "ورود نامعتبر";
      }catch(e){ msg.textContent="خطا در ارتباط"; }
    };
  }

  (async ()=>{
    if(have()) return;
    if(await trySSO()) return;
    showGate();
  })();
})();
