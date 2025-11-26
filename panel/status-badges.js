(function(){
  function paint(){
    document.querySelectorAll('.card').forEach(card=>{
      const badges = card.querySelectorAll('.badge');
      if(badges && badges[1]){
        const t = (badges[1].textContent||'').trim().toLowerCase();
        if(t==='completed' || t==='returned'){ badges[1].style.background='#6a1b1b'; badges[1].style.color='#fff'; badges[1].title='بسته شد'; }
      }
    });
  }
  document.addEventListener('DOMContentLoaded', ()=>{ setTimeout(paint, 200); setTimeout(paint, 900); });
})();
