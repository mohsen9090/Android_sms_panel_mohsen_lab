/**
 * phleb-map.js
 * Fetches admission locations from backend and renders Google Map cards (embed)
 */
(function(){
  if(window.__phlebMapInit) return;
  window.__phlebMapInit = true;
  const LAB_LOC = { lat: 35.715298, lng: 51.404343 }; // 🔧 آزمایشگاه مرکزی
  const API_URL = "/api/v1/admissions"; // بکاند برای خواندن لیست پذیرشها

  function makeMap(lat,lng,name,admCode){
    const q = encodeURIComponent(lat && lng ? lat+','+lng : LAB_LOC.lat+','+LAB_LOC.lng);
    const gmap = `https://www.google.com/maps?q=${q}&output=embed`;
    return `
      <div class="mapBox" data-adm="${admCode||''}">
        <header>
          <span>📍 ${name||'موقعیت بیمار'}</span>
          <a class="btn" target="_blank" href="https://maps.google.com/?q=${q}">باز کردن ↗</a>
        </header>
        <iframe src="${gmap}" loading="lazy"></iframe>
        <footer>
          <span>فاصله تقریبی: محاسبه میشود...</span>
          <span>کد پذیرش: ${admCode}</span>
        </footer>
      </div>`;
  }

  async function fetchAdmissions(){
    try{
      const r = await fetch(API_URL,{cache:'no-store'});
      if(!r.ok) throw new Error('API error');
      const data = await r.json();
      if(!Array.isArray(data)) return [];
      return data.slice(0,8); // فقط ۸ مورد اول جهت نمایش
    }catch(e){
      console.error('fetch admissions',e);
      return [];
    }
  }

  async function renderMaps(){
    const container = document.querySelector('#phlebMaps');
    if(!container) return;
    const items = await fetchAdmissions();
    if(items.length===0){
      container.innerHTML = `<div style="color:#9fb9d9">پذیرشی یافت نشد</div>`;
      return;
    }
    let html="";
    items.forEach(it=>{
      const lat = parseFloat(it.lat || it.latitude || LAB_LOC.lat);
      const lng = parseFloat(it.lng || it.longitude || LAB_LOC.lng);
      html += makeMap(lat,lng,it.patient_name || it.name || 'ناشناس', it.code || it.adm || '—');
    });
    container.innerHTML = html;
  }

  document.addEventListener('DOMContentLoaded',()=>setTimeout(renderMaps,300));
})();
