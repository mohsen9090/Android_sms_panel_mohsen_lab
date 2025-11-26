(function(){
  const $$=(q,r=document)=>Array.from(r.querySelectorAll(q));
  function chosen(){ return $$('input[name="tests"]:checked').map(i=>i.value); }
  document.addEventListener('click',ev=>{
    const a=ev.target.closest('a[href*="receipt"]'); if(!a) return;
    const list=chosen(); if(!list.length) return;
    try{
      const u=new URL(a.href, location.origin);
      u.pathname = u.pathname.replace(/receipt_fa\b|receipt\b/,'receipt_fa2'); // اگر fa2 داری
      u.searchParams.set('tests', list.join(','));
      a.href=u.toString();
    }catch(e){}
  });
})();
