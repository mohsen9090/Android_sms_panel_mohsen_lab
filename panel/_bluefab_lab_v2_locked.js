// =============== BlueFab LAB v2 (LOCKED MODE) =====================
// آپلود فقط اگر پذیرش completed نباشد
// روی پذیرش‌های قفل‌شده → خطا + جلوگیری کامل

(function(){
  const API = '/api/v1';

  function toast(msg, color){
    const d = document.createElement('div');
    d.textContent = msg;
    Object.assign(d.style,{
      position:'fixed',top:'18px',left:'50%',
      transform:'translateX(-50%)',
      background:color||'#1f6feb',color:'#fff',
      padding:'10px 18px',borderRadius:'10px',
      zIndex:9999999,fontSize:'13px',fontWeight:'600',
      boxShadow:'0 4px 12px rgba(0,0,0,.35)'
    });
    document.body.appendChild(d);
    setTimeout(()=>d.remove(),2500);
  }

  function findActiveAdm(){
    const el=document.querySelector('[data-adm],[data-admission-code]');
    if(el){
      return el.getAttribute('data-adm') || el.getAttribute('data-admission-code');
    }
    const vh=window.innerHeight; let best=null;
    const all=[...document.body.querySelectorAll('*')];
    all.forEach(x=>{
      const t=(x.innerText||'').trim(); if(!t) return;
      const m=t.match(/ADM\d{3,6}/); if(!m) return;
      const r=x.getBoundingClientRect();
      if(r.bottom<0||r.top>vh) return;
      const c=r.top+r.height/2;
      const d=Math.abs(c-vh/2);
      if(!best||d<best.dist) best={code:m[0],dist:d};
    });
    return best?best.code:null;
  }

  async function fetchAdmission(adm){
    const r=await fetch(API+'/admissions?'+new URLSearchParams({code:adm,limit:1}),{cache:'no-store'});
    const j=await r.json().catch(()=>({}));
    return (j.admissions||[])[0]||null;
  }

  async function handleFab(){
    const adm=findActiveAdm();
    if(!adm) return toast('هیچ پذیرشی روی صفحه نیست','#ef4444');

    toast('پذیرش: '+adm,'#0ea5e9');

    const info=await fetchAdmission(adm);
    if(!info) return toast('پذیرش یافت نشد','#ef4444');

    // قفل‌شده
    if(info.status==='completed'){
      return toast('🔒 این پذیرش قبلاً قفل شده – امکان آپلود نیست','#ef4444');
    }

    const id=info.id;
    if(!id) return toast('شناسه داخلی یافت نشد','#ef4444');

    const inp=document.createElement('input');
    inp.type='file';
    inp.accept='.pdf,.png,.jpg,.jpeg,.webp,.heic,.heif';
    inp.style.display='none';
    document.body.appendChild(inp);

    inp.onchange=async()=>{
      const f=inp.files[0]||null; inp.remove();

      let note='';
      try{ note=prompt('یادداشت نتیجه:','')||''; }catch(e){}

      const fd=new FormData();
      fd.append('admission_id',id);
      fd.append('operator_id','L-FAB');
      fd.append('result_note',note);
      if(f) fd.append('result_pdf',f);

      toast('در حال ثبت نتیجه...','#0ea5e9');

      try{
        const r=await fetch(API+'/lab/complete',{method:'POST',body:fd});
        const j=await r.json().catch(()=>({}));
        if(r.ok && j.status==='success'){
          toast('✔ نتیجه ثبت و قفل شد','#10b981');
          setTimeout(()=>location.reload(),1200);
        } else {
          toast('خطا در ثبت نتیجه','#ef4444');
        }
      }catch(e){
        toast('مشکل شبکه','#ef4444');
      }
    };

    setTimeout(()=>inp.click(),120);
  }

  function makeFab(){
    if(document.getElementById('lab_fab_lock')) return;
    const b=document.createElement('button');
    b.id='lab_fab_lock';
    b.textContent='📎 ثبت نتیجه همین پذیرش (قفل‌دار)';
    Object.assign(b.style,{
      position:'fixed',bottom:'20px',right:'20px',
      background:'#1f6feb',color:'#fff',
      border:'none',borderRadius:'999px',
      padding:'12px 18px',fontSize:'13px',
      fontWeight:'600',zIndex:999999,
      boxShadow:'0 4px 12px rgba(0,0,0,.4)'
    });
    b.onclick=handleFab;
    document.body.appendChild(b);
  }

  if(document.readyState==='loading')
    document.addEventListener('DOMContentLoaded', makeFab);
  else makeFab();

})();
