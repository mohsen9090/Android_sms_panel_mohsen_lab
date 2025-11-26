document.addEventListener('DOMContentLoaded',()=>{
  const btnLoc = document.createElement('button');
  btnLoc.textContent = '📍 ارسال موقعیت فعلی';
  btnLoc.className = 'btn';
  btnLoc.style.marginTop = '10px';
  btnLoc.onclick = ()=>{
    if(!navigator.geolocation){
      alert('مرورگر شما از موقعیتیاب پشتیبانی نمیکند!');
      return;
    }
    btnLoc.disabled = true;
    btnLoc.textContent = '📡 در حال دریافت موقعیت...';
    navigator.geolocation.getCurrentPosition(async pos=>{
      const lat = pos.coords.latitude.toFixed(6);
      const lng = pos.coords.longitude.toFixed(6);
      const adm = document.querySelector('input[placeholder*="ADM"]')?.value?.trim() || '';
      if(!adm){ alert('کد پذیرش مشخص نیست!'); btnLoc.disabled=false; return; }

      try {
        const fd = new FormData();
        fd.append('admission_id', adm.replace(/\D/g,''));
        fd.append('lat', lat);
        fd.append('lng', lng);

        const res = await fetch('/api/v1/phleb/location',{method:'POST',body:fd});
        const j = await res.json();
        if(j.status==='success'){
          alert(`✅ موقعیت ارسال شد (${lat},${lng})`);
          // اضافه به تایملاین بدون reload
          const chat=document.querySelector('#chat')||document.body;
          const el=document.createElement('div');
          el.innerHTML=`<div class="msg sys">📍 ${lat}, ${lng} ثبت شد.</div>`;
          chat.appendChild(el);
        } else {
          alert('خطا در ارسال: '+(j.error||'ناشناخته'));
        }
      }catch(e){
        alert('⚠️ خطا در ارتباط با سرور: '+e.message);
      }
      btnLoc.disabled=false;
      btnLoc.textContent='📍 ارسال موقعیت فعلی';
    }, err=>{
      alert('⚠️ خطا در موقعیتیابی: '+err.message);
      btnLoc.disabled=false;
      btnLoc.textContent='📍 ارسال موقعیت فعلی';
    });
  };

  // درج دکمه در کنار بخش ثبت خونگیری
  const area=document.querySelector('button:contains("ثبت خونگیری")')?.parentElement;
  if(area) area.appendChild(btnLoc);
  else document.body.appendChild(btnLoc);
});
