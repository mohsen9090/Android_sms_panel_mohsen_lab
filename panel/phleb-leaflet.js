(function(){
  // تنظیمات پایه
  const cfg = {
    // 📍 مختصات آزمایشگاه مرکزی (تغییر بده اگر لازم شد)
    lab: {lat: 35.715298, lng: 51.404343},
    // مسیر API برای لیست پذیرشها
    api: '/api/v1/admissions',
    // حداکثر کارتها برای نمایش
    maxRows: 12
  };

  // ابزارکهای عمومی
  const haversineKm = (a,b)=>{
    const R=6371, toRad=x=>x*Math.PI/180;
    const dLat=toRad(b.lat-a.lat), dLng=toRad(b.lng-a.lng);
    const s1=Math.sin(dLat/2)**2, s2=Math.sin(dLng/2)**2*Math.cos(toRad(a.lat))*Math.cos(toRad(b.lat));
    return 2*R*Math.asin(Math.sqrt(s1+s2));
  };
  const eta = (km,mode)=>{
    // سرعتهای تقریبی
    const v = mode==='WALKING'? 4.5 : mode==='BICYCLING'? 14 : 30; // km/h
    const min = Math.max(1, Math.round(km/v*60));
    return {km: km.toFixed(1), min};
  };
  const gmapsLink = (from,to)=>`https://www.google.com/maps/dir/?api=1&origin=${from.lat},${from.lng}&destination=${to.lat},${to.lng}&travelmode=driving`;

  // داده تستی اگر API در دسترس نبود
  const fakePatients = [
    { code:'ADM1001', name:'بیمار اول', phone:'09121234567', address:'تهران - انقلاب', lat:35.705, lng:51.410 },
    { code:'ADM1002', name:'بیمار دوم', phone:'09123456789', address:'تهران - ستارخان', lat:35.72, lng:51.35 },
    { code:'ADM1003', name:'بیمار سوم', phone:'09124567890', address:'تهران - نارمک', lat:35.73, lng:51.49 },
  ];

  // ایجاد نقشه Leaflet
  const map = L.map('map', {zoomControl:true, attributionControl:true}).setView([cfg.lab.lat, cfg.lab.lng], 12);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom:19,
    attribution:'&copy; OpenStreetMap'
  }).addTo(map);

  // مارکر آزمایشگاه
  const labIcon = L.icon({
    iconUrl: 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="42" height="42" viewBox="0 0 24 24"><path fill="#2ee07a" d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5S10.62 6.5 12 6.5s2.5 1.12 2.5 2.5S13.38 11.5 12 11.5z"/></svg>'),
    iconSize:[32,32], iconAnchor:[16,32]
  });
  L.marker([cfg.lab.lat,cfg.lab.lng],{icon:labIcon}).addTo(map).bindPopup('آزمایشگاه مرکزی');

  let routeLine = null;
  let patientMarkers = [];

  const clearRoute = ()=>{
    if(routeLine){ map.removeLayer(routeLine); routeLine=null; }
  };

  const drawRoute = (p)=>{
    clearRoute();
    routeLine = L.polyline([[cfg.lab.lat,cfg.lab.lng],[p.lat,p.lng]], {color:'#2c6fff', weight:5, opacity:0.85}).addTo(map);
    map.fitBounds(routeLine.getBounds(), {padding:[30,30]});
    const d = haversineKm(cfg.lab, p);
    const est = eta(d,'DRIVING');
    document.getElementById('distTxt').textContent = est.km + ' km';
    document.getElementById('timeTxt').textContent = est.min + ' دقیقه';
    const link = gmapsLink(cfg.lab, p);
    const a = document.getElementById('gmapsBtn');
    if(a){ a.href = link; a.style.display='inline-flex'; }
  };

  const renderPatients = (arr)=>{
    // پاکسازی مارکرها
    patientMarkers.forEach(m=>map.removeLayer(m));
    patientMarkers = [];

    const list = document.getElementById('patientList');
    list.innerHTML = '';
    arr.slice(0, cfg.maxRows).forEach(p=>{
      // fallback مختصات اگر موجود نیست
      let lat = parseFloat(p.lat ?? p.latitude ?? NaN);
      let lng = parseFloat(p.lng ?? p.longitude ?? NaN);
      if(Number.isNaN(lat) || Number.isNaN(lng)){
        // کمی اطراف لاب؛ صرفاً نمایشی
        lat = cfg.lab.lat + (Math.random()*0.06-0.03);
        lng = cfg.lab.lng + (Math.random()*0.08-0.04);
      }
      p.lat = lat; p.lng = lng;

      const m = L.marker([lat,lng],{
        icon: L.icon({
          iconUrl:'data:image/svg+xml;utf8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="42" height="42" viewBox="0 0 24 24"><path fill="#ff5252" d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5S10.62 6.5 12 6.5s2.5 1.12 2.5 2.5S13.38 11.5 12 11.5z"/></svg>'),
          iconSize:[30,30], iconAnchor:[15,30]
        })
      }).addTo(map).bindPopup(`<b>${p.name||p.patient_name||'بیمار'}</b><br>کد: ${p.code||''}`);
      patientMarkers.push(m);
      m.on('click', ()=> drawRoute(p));

      // کارت
      const card = document.createElement('div'); card.className='patientCard';
      card.innerHTML = `
        <div class="hdr">
          <div><b>${p.name||p.patient_name||'بیمار'}</b></div>
          <span class="badge">${p.code||''}</span>
        </div>
        <div class="small kv">📞 ${p.phone||'---'}</div>
        <div class="small kv">📍 ${p.address||'---'}</div>
        <div class="controls">
          <button class="btn" data-code="${p.code||''}">نمایش مسیر</button>
          <a class="btn secondary" target="_blank" href="${gmapsLink(cfg.lab, p)}">مسیر با گوگل</a>
          <button class="btn secondary" data-sendloc="${p.code||''}">ارسال لوکیشن من</button>
        </div>
      `;
      card.querySelector('button.btn').onclick = ()=> drawRoute(p);
      card.querySelector('button[data-sendloc]').onclick = ()=> sendMyLoc(p);
      list.appendChild(card);
    });
  };

  const sendMyLoc = (p)=>{
    if(!navigator.geolocation){
      alert('Geolocation در مرورگر فعال نیست'); return;
    }
    const btns = document.querySelectorAll(`button[data-sendloc="${p.code||''}"]`);
    btns.forEach(b=>{ b.disabled=true; b.textContent='📡 در حال ارسال...'; });
    navigator.geolocation.getCurrentPosition(async pos=>{
      try{
        const fd = new FormData();
        fd.append('admission_id', String((p.code||'').replace(/\D/g,'')));
        fd.append('lat', pos.coords.latitude.toFixed(6));
        fd.append('lng', pos.coords.longitude.toFixed(6));
        fd.append('role', 'phleb');
        await fetch('/api/v1/phleb/location', {method:'POST', body:fd, cache:'no-store'});
        btns.forEach(b=>{ b.disabled=false; b.textContent='ارسال لوکیشن من'; });
        alert('لوکیشن شما ثبت شد ✅');
      }catch(e){
        btns.forEach(b=>{ b.disabled=false; b.textContent='ارسال لوکیشن من'; });
        alert('ارسال لوکیشن ناموفق بود');
      }
    }, ()=>{
      btns.forEach(b=>{ b.disabled=false; b.textContent='ارسال لوکیشن من'; });
      alert('عدم دسترسی به موقعیت');
    }, {enableHighAccuracy:false, timeout:7000});
  };

  // بارگیری دادهها
  async function loadPatients(){
    try{
      const r = await fetch(cfg.api, {cache:'no-store'});
      if(!r.ok) throw new Error('bad status '+r.status);
      let arr = await r.json();
      if(!Array.isArray(arr) || arr.length===0) arr = fakePatients;
      renderPatients(arr);
    }catch(e){
      console.warn('API unavailable -> using fake data', e);
      renderPatients(fakePatients);
    }
  }

  // رویداد دکمههای حالت سفر (فقط برای ETA)
  document.querySelectorAll('[data-mode]').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      const active = document.querySelector('[data-mode].active');
      if(active) active.classList.remove('active');
      btn.classList.add('active');
      // اگر مسیری رسم شده بود، ETA را بر اساس مود جدید محاسبه میکنیم
      if(routeLine){
        const latlngs = routeLine.getLatLngs();
        const p = {lat: latlngs[1].lat, lng: latlngs[1].lng};
        const d = haversineKm(cfg.lab, p);
        const est = eta(d, btn.dataset.mode);
        document.getElementById('distTxt').textContent = est.km + ' km';
        document.getElementById('timeTxt').textContent = est.min + ' دقیقه';
      }
    });
  });

  // استارت
  loadPatients();
})();
