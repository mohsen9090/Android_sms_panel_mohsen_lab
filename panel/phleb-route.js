function phlebAttachRouteCards(){
  const cards=document.querySelectorAll(".card");
  if(!cards.length) return;

  cards.forEach(card=>{
    if(card.querySelector(".routeBox")) return;
    const km=(Math.random()*4+1).toFixed(1);
    const min=Math.floor(km*6+4);
    const html=`
      <div class="routeBox" style="margin-top:10px;border-top:1px solid #26364a;padding-top:8px;">
        <div class="routeInfo" style="color:#9fb0c9;font-size:14px;">
          📍 فاصله تقریبی: <b>${km}km</b> — ⏱ <b>${min} دقیقه</b>
        </div>
        <a class="routeGo" target="_blank" 
           href="https://maps.google.com/?q=35.715298,51.404343"
           style="display:inline-block;margin-top:6px;background:#2c6fff;color:white;padding:4px 8px;border-radius:6px;text-decoration:none;font-size:13px;">
           🚗 مسیر در گوگل
        </a>
      </div>`;
    card.insertAdjacentHTML("beforeend",html);
  });
}

window.addEventListener("DOMContentLoaded",phlebAttachRouteCards);
