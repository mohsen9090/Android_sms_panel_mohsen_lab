(function(){
  let _cache = {admissions:[]};
  function patch(){
    if(typeof window.fetchList!=='function') return; // هنوز صفحه لود نشده
    const oldFetch = window.fetchList;
    window.fetchList = async function(){
      try{
        const url = API + '/admissions?' + new URLSearchParams({q:(window.q&&q.value||'').trim()}) + '&_=' + Date.now();
        const r = await fetch(url, {cache:'no-store'});
        const j = await r.json();
        if(j && Array.isArray(j.admissions)){ _cache=j; }
        return j;
      }catch(e){
        // روی خطا: دادهی قبلی را برگردان (لیست صفر نشود)
        return _cache;
      }
    };
  }
  // تزریق بعد از load
  window.addEventListener('load', ()=>{ try{patch();}catch(_){ } });
})();
