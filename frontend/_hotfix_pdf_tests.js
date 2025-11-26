(function(){
  function $(q,r){return (r||document).querySelector(q)}
  function $$(q,r){return Array.from((r||document).querySelectorAll(q))}
  function testsSelected(){
    return $$('input[name="tests"]:checked').map(i=>i.value.trim()).filter(Boolean);
  }
  function ensureBtn(){
    let btn = $('#download-pdf-fa');
    if(!btn){
      const holder = $('form') || document.body;
      if(!holder) return null;
      btn = document.createElement('button');
      btn.id = 'download-pdf-fa';
      btn.type = 'button';
      btn.className = 'btn btn-success';
      btn.style.margin = '6px 0';
      btn.textContent = '📄 دانلود قبض فارسی (با آزمایشها)';
      holder.prepend(btn);
    }
    return btn;
  }
  function run(){
    const btn = ensureBtn(); if(!btn) return;
    const code = $('#admission-code') || $('#admission_code') || $('[name="admission_code"]');
    btn.addEventListener('click', async ()=>{
      const c = (code && code.value || '').trim();
      if(!c){ alert('کد پذیرش خالی است'); return; }
      const t = testsSelected().join(',');
      const url = `https://api.lab.claude24.com/api/v1/receipt_fa2/${encodeURIComponent(c)}?tests=${encodeURIComponent(t)}`;
      btn.disabled = true; btn.textContent = 'در حال ساخت PDF...';
      try{
        const res = await fetch(url);
        const blob = await res.blob();
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `${c}_fa.pdf`;
        a.click();
        URL.revokeObjectURL(a.href);
      }catch(e){
        console.error('PDF error', e); alert('خطا در ساخت PDF');
      }finally{
        btn.disabled = false; btn.textContent = '📄 دانلود قبض فارسی (با آزمایشها)';
      }
    });

    // اگر روی آیکون PDF لیست کلیک شد، همان تستهای تیکخورده فعلی را پاس بده
    document.addEventListener('click', (ev)=>{
      const a = ev.target.closest('a[href*="receipt"]');
      if(!a) return;
      const t = testsSelected().join(',');
      if(!t) return; // چیزی انتخاب نشده، دخالت نکن
      try{
        const u = new URL(a.href);
        u.pathname = u.pathname.replace(/receipt_fa\b|receipt\b/, 'receipt_fa2');
        u.searchParams.set('tests', t);
        a.href = u.toString();
      }catch{}
    });
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
})();
