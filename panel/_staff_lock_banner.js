(function(){
  const API='/api/v1';
  const $$=(s,r=document)=>Array.from(r.querySelectorAll(s));
  const lockCache=new Map();
  const hardLockSet=new Set();

  const CSS=`
  .thin-red{height:6px;background:#b91c1c;border-radius:6px;margin:8px 0}
  .lock-hint{background:#4a1b1b;color:#fff;padding:10px;border-radius:8px;
             font-size:13px;font-weight:600;margin-bottom:8px;line-height:1.7}
  .btn-locked{opacity:.35!important;pointer-events:none!important;filter:grayscale(1)!important}
  .card-locked{position:relative!important;opacity:0.92!important}
  .card-locked::after{content:'';position:absolute;inset:0;background:rgba(0,0,0,.15);z-index:30;pointer-events:none}
  `;
  const st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);

  function findAdm(c){
    const t=c.innerText||''; const m=t.match(/ADM\d{3,6}/);
    return m?m[0]:null;
  }

  function paintLock(c,code,msg='پذیرش بسته شد'){
    if(c.dataset.staffLocked==='1') return;
    c.dataset.staffLocked='1';

    c.classList.add('card-locked');

    if(!c.querySelector('.thin-red')){
      const bar=document.createElement('div');
      bar.className='thin-red';
      c.prepend(bar);
    }
    if(!c.querySelector('.lock-hint')){
      const hint=document.createElement('div');
      hint.className='lock-hint';
      hint.innerHTML=`🔒 <b>${code}</b> ${msg}<br>آپلود فایل، کارت و نتیجه غیرفعال شد ✔️`;
      c.insertBefore(hint,c.children[1]||null);
    }

    $$('input,button,label,textarea,select',c).forEach(el=>{
      const t=(el.innerText||el.value||'').toLowerCase();
      if(/upload|آپلود|file|result|نتیجه|submit|ارسال|ثبت|card|کارت/.test(t)){
        el.disabled=true;
        el.classList.add('btn-locked');
        el.style.pointerEvents='none';
      }
    });

    $$('a',c).forEach(a=>{
      const t=a.innerText.toLowerCase();
      if(/فایل|to_|result|card/.test(t)){
        a.style.pointerEvents='auto';
        a.style.opacity='1';
        a.style.filter='none';
      }
    });
  }

  async function apiLocked(code){
    if(hardLockSet.has(code)) return true;
    if(lockCache.has(code) && Date.now()-lockCache.get(code).t<10000)
      return lockCache.get(code).v;

    try{
      const r=await fetch(`${API}/staff/locked?admission_code=${encodeURIComponent(code)}`,{cache:'no-store'});
      const j=await r.json();
      const v=String(j.locked)==='1';
      lockCache.set(code,{v,t:Date.now()});
      return v;
    }catch{
      return false;
    }
  }

  async function fullEnforce(){
    const cards=$$('.card,[class*="card"],[data-adm]');
    for(const c of cards){
      const code=findAdm(c); if(!code) continue;
      const locked=await apiLocked(code);

      if(locked){
        paintLock(c,code);
      } else {
        const t=(c.innerText||'').toLowerCase();
        if(/completed|returned/.test(t)){
          hardLockSet.add(code);
          paintLock(c,code,'completed — قفل مرکزی فعال شد');
        }
      }
    }
  }

  async function deepSync(){
    try{
      const r=await fetch(`${API}/admissions?limit=200`,{cache:'no-store'});
      const j=await r.json();
      (j.admissions||[]).forEach(a=>{
        if(/completed|returned/.test(a.status)){
          const code=a.admission_code||a.adm_code;
          hardLockSet.add(code);
          const el=$$(`.card:contains(${code})`)[0];
          if(el) paintLock(el,code,'از سرور مرکزی');
        }
      });
    }catch{}
  }

  const _fetch=window.fetch;
  window.fetch=async function(...args){
    const res=await _fetch.apply(this,args);
    const u=String(args[0]);
    if(/upload|lab\/complete|result/i.test(u)){
      setTimeout(()=>{fullEnforce();deepSync();},1200);
    }
    return res;
  };

  const _send=XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.send=function(...args){
    this.addEventListener('load',()=>{setTimeout(fullEnforce,1200);});
    return _send.apply(this,args);
  };

  function start(){
    console.log('🔒 Staff Lock Banner – FIXED & RESTORED');
    fullEnforce();
    deepSync();
    setInterval(()=>{fullEnforce();deepSync();},15000);
  }

  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',start);
  else start();
})();
