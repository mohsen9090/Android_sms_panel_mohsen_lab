/* phleb-location.js
   Adds "Send my location" handler to buttons with class .send-loc
   Buttons should have data-adm attribute with admission_id (integer).
   Example: <button class="send-loc" data-adm="123">ارسال موقعیت من</button>
*/
(function(){
  if(window.__phlebLocationInstalled) return;
  window.__phlebLocationInstalled = true;

  async function sendLocation(admId){
    if(!navigator.geolocation){
      alert('مرورگر شما Geolocation را پشتیبانی نمیکند.');
      return;
    }
    if(!confirm('آیا میخواهید موقعیت فعلی شما برای پذیرش ارسال شود؟')) return;
    try{
      const pos = await new Promise((res, rej) => {
        navigator.geolocation.getCurrentPosition(res, rej, { enableHighAccuracy:true, timeout:10000 });
      });
      const lat = pos.coords.latitude;
      const lng = pos.coords.longitude;
      const fd = new FormData();
      fd.append('admission_id', String(admId));
      fd.append('lat', String(lat));
      fd.append('lng', String(lng));
      // optional phleb_id: try to read from window.phlebId or from button data-phleb
      if(window.phlebId) fd.append('phleb_id', String(window.phlebId));
      const r = await fetch('/api/v1/phleb/location', { method: 'POST', body: fd, cache: 'no-store' });
      const j = await r.json().catch(()=>({ok:false}));
      if(r.ok && j.status === 'success'){
        alert('موقعیت با موفقیت ارسال شد ✅');
        // refresh timeline or UI if function exists
        if(typeof window.refreshPhlebList === 'function') window.refreshPhlebList();
      } else {
        alert('خطا در ارسال موقعیت: ' + (j.error || r.status));
      }
    }catch(err){
      alert('خطا: ' + (err.message || err));
      console.error(err);
    }
  }

  // delegate clicks on body for .send-loc buttons
  document.addEventListener('click', function(e){
    const btn = e.target.closest && e.target.closest('.send-loc');
    if(!btn) return;
    const adm = btn.getAttribute('data-adm') || btn.dataset.adm;
    if(!adm){
      alert('شناسه پذیرش مشخص نیست.');
      return;
    }
    sendLocation(adm);
  });

  console.log('phleb-location.js loaded');
})();
