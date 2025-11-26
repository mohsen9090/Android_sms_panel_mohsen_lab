// phleb-location-wrapper.js
// Wrap existing .draw buttons: send geolocation to server, THEN call original handler.
(function(){
  function wrapOnce(){
    document.querySelectorAll('.card .draw').forEach(btn=>{
      if(btn.dataset.locWrapped) return;
      btn.dataset.locWrapped = '1';
      const orig = btn.onclick; // original handler is closure-bound to the admission a.id — good
      btn.onclick = function(){
        // attempt geolocation, then call original anyway
        if(!navigator.geolocation){
          try{ if(typeof orig === 'function') orig.apply(this, arguments); }catch(e){console.error(e);}
          return;
        }
        // show small temporary text
        const oldText = btn.textContent;
        btn.disabled = true; btn.textContent = '📡 دریافت موقعیت...';
        navigator.geolocation.getCurrentPosition(async (pos)=>{
          const lat = pos.coords.latitude.toFixed(6);
          const lng = pos.coords.longitude.toFixed(6);
          // try to extract admission_id from card badge (ADMxxxx -> digits -> id)
          let admission_id = '';
          try{
            const card = btn.closest('.card');
            const badge = card && card.querySelector('.badge') && card.querySelector('.badge').textContent;
            if(badge){
              const m = badge.match(/ADM0*([0-9]+)/i);
              if(m) admission_id = parseInt(m[1],10);
            }
          }catch(e){ console.warn('admission id parse failed',e); }

          // fallback: if not parsed, try to read attribute a.id if available in DOM
          if(!admission_id){
            // try data-admission-id attribute
            const card = btn.closest('.card');
            if(card && card.dataset && card.dataset.admissionId) admission_id = card.dataset.admissionId;
          }

          // send to API if we have id
          if(admission_id){
            try{
              const fd = new FormData();
              fd.append('admission_id', admission_id);
              fd.append('lat', lat);
              fd.append('lng', lng);
              fd.append('role', 'phleb');
              await fetch('/api/v1/phleb/location', { method: 'POST', body: fd, cache:'no-store' });
              // optional: small inline timeline note
              const box = btn.closest('.card');
              const tl = box && box.querySelector('.boxTl');
              if(tl){
                const d = new Date().toISOString().replace('T',' ').split('.')[0];
                const note = document.createElement('div');
                note.className = 'thread';
                note.innerHTML = `📍 موقعیت ثبت شد: ${lat}, ${lng} • ${d}`;
                tl.insertAdjacentElement('afterbegin', note);
              }
            }catch(e){ console.error('send location failed', e); }
          }
          // restore and call original
          btn.disabled = false; btn.textContent = oldText;
          try{ if(typeof orig === 'function') orig.apply(this, arguments); }catch(e){console.error(e);}
        }, (err)=>{
          console.warn('geolocation error', err);
          btn.disabled = false; btn.textContent = oldText;
          try{ if(typeof orig === 'function') orig.apply(this, arguments); }catch(e){console.error(e);}
        }, { enableHighAccuracy: false, timeout:7000 });
      };
    });
  }

  // run after page render and on repeated intervals (dynamic UI)
  document.addEventListener('DOMContentLoaded', ()=>{ setTimeout(wrapOnce,250); setTimeout(wrapOnce,900); setTimeout(wrapOnce,2000); });
  // also expose manual call
  window.wrapPhlebLocationButtons = wrapOnce;
})();
