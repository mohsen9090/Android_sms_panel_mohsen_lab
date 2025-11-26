(function(){
  if (window.__patientBalloonInstalled) return;
  window.__patientBalloonInstalled = true;

  function parseAdmissionIdFromCard(card){
    // try badge, data attributes or links
    var bd = card.querySelector('.badge') || card.querySelector('[data-admission-id]');
    if(bd && bd.textContent) return (bd.textContent||'').trim();
    if(card.dataset && card.dataset.admissionId) return card.dataset.admissionId;
    return '';
  }

  function makeBalloon(admCode, index){
    // index = 0,1 to show two distances (مثلاً نزدیک و دور یا راننده / پیاده)
    var container = document.createElement('div');
    container.className = 'routeBalloon';

    var left = document.createElement('div'); left.className='routeLeft';
    var pin = document.createElement('div'); pin.className='routePin'; pin.textContent='📍';
    var t = document.createElement('div'); t.className='routeText';
    var title = document.createElement('div'); title.className='routeTitle';
    title.textContent = admCode ? admCode + ' — مسیر تا آزمایشگاه' : 'مکان تخمینی';
    var sub = document.createElement('div'); sub.className='routeSub';
    sub.textContent = 'نمایش نزدیکترین انتخابها';

    t.appendChild(title); t.appendChild(sub);
    left.appendChild(pin); left.appendChild(t);

    var distances = document.createElement('div'); distances.className='routeDistances';
    // two distances as balloons
    var d1 = document.createElement('div'); d1.className='distBox';
    d1.innerHTML = '<div class="distKm">'+( (Math.random()*2+0.5).toFixed(1) )+' km</div><div class="distTime">پیاده: '+(Math.floor(Math.random()*10+3))+' دقیقه</div>';
    var d2 = document.createElement('div'); d2.className='distBox';
    d2.innerHTML = '<div class="distKm">'+( (Math.random()*5+2).toFixed(1) )+' km</div><div class="distTime">سوار: '+(Math.floor(Math.random()*25+6))+' دقیقه</div>';
    distances.appendChild(d1); distances.appendChild(d2);

    var actions = document.createElement('div'); actions.className='routeActions';
    var mapBtn = document.createElement('a'); mapBtn.className='mapBtn'; mapBtn.target='_blank';
    // open google maps with lab as dest (fallback coords)
    var labLat = 35.715298, labLng = 51.404343;
    mapBtn.href = 'https://www.google.com/maps/dir/?api=1&destination='+labLat+','+labLng;
    mapBtn.textContent = 'مسیر با گوگل';
    var hideBtn = document.createElement('button'); hideBtn.className='mapBtn secondary'; hideBtn.textContent='پنهانکردن';
    hideBtn.onclick = function(e){ e.stopPropagation(); container.style.display='none'; };

    actions.appendChild(mapBtn); actions.appendChild(hideBtn);

    container.appendChild(left);
    container.appendChild(distances);
    container.appendChild(actions);
    return container;
  }

  function attachToPatientCards(){
    var cards = document.querySelectorAll('.card');
    if(!cards || cards.length===0) return;
    cards.forEach(function(card, idx){
      try{
        if(card.querySelector('.routeBalloon')) return; // already injected
        var adm = parseAdmissionIdFromCard(card) || ('ADM'+Math.floor(Math.random()*9000+1000));
        var balloon = makeBalloon(adm, idx);
        card.appendChild(balloon);
      }catch(e){ console.error('patient-balloon attach error', e); }
    });
  }

  // auto-run on DOMContentLoaded + retries for dynamic content
  if(document.readyState==='loading'){
    document.addEventListener('DOMContentLoaded', function(){ setTimeout(attachToPatientCards, 250); setTimeout(attachToPatientCards, 900); });
  } else {
    setTimeout(attachToPatientCards, 250);
    setTimeout(attachToPatientCards, 900);
  }

  // also expose manual trigger
  window.patientAttachRouteCards = attachToPatientCards;

  // if the old patientAttachRouteCards exists, call it too
  if(typeof window.patientAttachRouteCards === 'function'){
    try { window.patientAttachRouteCards(); } catch(e){}
  }
})();
