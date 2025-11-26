window.selectPatientByCode = function(code) {
  const p = (window.__phlebPatients || []).find(x => x.code === code);
  if (p) window.__selectPatient(p);
};

(function(){
  let map, directionsService, directionsRenderer;
  let markers = [];
  let selectedPatient = null;
  const LAB = {lat:35.715298, lng:51.404343};
  const API = "/api/v1/admissions";
  window.__phlebPatients = [];

  window.initMap = async function(){
    map = new google.maps.Map(document.getElementById('map'), {
      center: LAB,
      zoom: 12,
      styles:[{elementType:'geometry',stylers:[{color:'#152238'}]}]
    });

    directionsService = new google.maps.DirectionsService();
    directionsRenderer = new google.maps.DirectionsRenderer({
      map, suppressMarkers:true, polylineOptions:{strokeColor:'#2c6fff',strokeWeight:5}
    });

    new google.maps.Marker({position:LAB,map,icon:{url:"https://maps.gstatic.com/mapfiles/ms2/micons/laboratory.png"},title:"آزمایشگاه مرکزی"});

    fetchPatients();
    setInterval(fetchPatients,60000);
  };

  async function fetchPatients(){
    const el=document.getElementById('patientList');
    el.innerHTML='<div style="text-align:center;padding:20px;color:#9fb0c9">در حال بارگذاری...</div>';
    try{
      const r=await fetch(API,{cache:'no-store'}); const data=await r.json();
      window.__phlebPatients=data.slice(0,10);
      renderPatients(data);
      renderMarkers(data);
    }catch(e){
      el.innerHTML='<div style="color:#ff5252">❌ خطا در بارگذاری دادهها</div>';
    }
  }

  function renderPatients(list){
    const el=document.getElementById('patientList'); el.innerHTML="";
    if(!list.length){el.innerHTML='<div style="color:#9fb0c9">هیچ پذیرشی نیست</div>';return;}
    list.forEach(p=>{
      const card=document.createElement('div');
      card.className="patientCard"; card.setAttribute('data-code',p.code);
      card.innerHTML=\`
        <div class="patientHeader"><div class="patientName">👤 \${p.patient_name||p.name||'بیمار'}</div>
        <div class="badge">\${p.status||'جدید'}</div></div>
        <div class="patientInfo">
          <div>📞 \${p.phone||'---'}</div>
          <div>📍 \${p.address||'---'}</div>
        </div>
        <div class="patientActions">
          <button class="mapBtn" onclick="selectPatientByCode('\${p.code}')">🗺 مسیر</button>
          <a target="_blank" class="mapBtn secondary" href="https://wa.me/\${(p.phone||'').replace(/[^0-9]/g,'')}">📞 تماس</a>
        </div>\`;
      el.appendChild(card);
    });
  }

  function renderMarkers(list){
    markers.forEach(m=>m.setMap(null)); markers=[];
    list.forEach(p=>{
      if(!p.lat||!p.lng) return;
      const pos={lat:+p.lat,lng:+p.lng};
      const m=new google.maps.Marker({position:pos,map,icon:{url:"https://maps.gstatic.com/mapfiles/ms2/micons/red-dot.png"}});
      const iw=new google.maps.InfoWindow({content:\`<div style="color:#eaf2ff"><b>\${p.patient_name||p.name}</b><br>📍 \${p.address||'---'}<br>📞 \${p.phone||'---'}</div>\`});
      m.addListener('click',()=>{markers.forEach(x=>x.iw&&x.iw.close()); iw.open(map,m); select(p);});
      m.iw=iw; m.p=p; markers.push(m);
    });
  }

  function select(p){
    selectedPatient=p;
    document.querySelectorAll('.patientCard').forEach(c=>c.classList.toggle('active',c.dataset.code===p.code));
    if(p.lat&&p.lng) {
      calculateRoute({lat:+p.lat,lng:+p.lng});
    }
  }
  window.__selectPatient = select;

  function calculateRoute(dest,mode='DRIVING'){
    directionsService.route({origin:LAB,destination:dest,travelMode:mode},(res,st)=>{
      if(st==='OK'){
        directionsRenderer.setDirections(res);
        const leg=res.routes[0].legs[0];
        document.getElementById('routeDistance').textContent=leg.distance.text;
        document.getElementById('routeDuration').textContent=leg.duration.text;
      }
    });
  }

  window.changeTravelMode=function(m){
    if(selectedPatient) calculateRoute({lat:+selectedPatient.lat,lng:+selectedPatient.lng},m);
  }
})();
