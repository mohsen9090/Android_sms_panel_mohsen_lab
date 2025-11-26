(function(){
  const API = '/api/v1';
  const $ = s => document.querySelector(s);
  const msg = $('#msg');

  function show(t, ok=true){
    msg.className = 'toast ' + (ok?'ok':'err');
    msg.textContent = t;
  }

  $('#btnLoginStaff').onclick = async ()=>{
    const u = ($('#su').value||'').trim();
    const p = ($('#sp').value||'').trim();
    if(!u || !p){ show('نام کاربری و رمز را وارد کنید', false); return; }
    try{
      const r = await fetch(API + '/staff/login', {
        method:'POST',
        headers:{'Content-Type':'application/x-www-form-urlencoded'},
        body: new URLSearchParams({username:u, password:p}).toString(),
        cache:'no-store',
        credentials:'same-origin'
      });
      const j = await r.json().catch(()=>({}));
      if(r.ok && j.access_token){
        sessionStorage.setItem('lab_staff_token', j.access_token);
        show('ورود کارمند موفق ✅', true);
        setTimeout(()=> location.href='/panel/staff-portal.html?v='+(Date.now()), 500);
      }else{
        show('❌ ورود نامعتبر: ' + (j.detail||'خطای احراز هویت'), false);
      }
    }catch(e){
      show('⚠️ ارتباط با سرور برقرار نشد', false);
    }
  };
})();
