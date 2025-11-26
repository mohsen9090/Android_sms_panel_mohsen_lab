function patientAttachRouteCards(){
 const card=document.querySelector("#box .card");
 if(!card || card.querySelector(".routeBox")) return;

 const km = (Math.random()*4+1).toFixed(1);
 const min = Math.floor(km*6+4);
 const html = `
 <div class="routeBox">
   <div class="routeInfo">📍 فاصله تقریبی: ${km}km — ⏱ ${min} دقیقه</div>
   <a class="routeGo" target="_blank" href="https://maps.google.com/?q=35.715298,51.404343">مسیر</a>
 </div>`;
 card.insertAdjacentHTML("beforeend",html);
}
