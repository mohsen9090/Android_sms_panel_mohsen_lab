(function(){
  function $$(q,r){return Array.from((r||document).querySelectorAll(q))}
  function testsSelected(){
    return $$('input[name="tests"]:checked,.tests input[name="tests"]:checked')
            .map(i=>i.value.trim()).filter(Boolean);
  }
  document.addEventListener('click', function(ev){
    const a = ev.target.closest('a[href*="receipt"],a[href*="full_receipt"]');
    if(!a) return;
    const picked = testsSelected(); if(!picked.length) return;
    try{
      const u = new URL(a.getAttribute('href'), location.origin);
      u.pathname = u.pathname.replace(/(receipt_fa2|receipt_fa|receipt|full_receipt)/,'full_receipt');
      u.searchParams.set('tests', picked.join(','));
      a.setAttribute('href', u.toString());
    }catch(e){}
  }, true);
})();
