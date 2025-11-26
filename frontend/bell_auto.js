(function(){
  if(document.getElementById('notifBell')) return;
  let s=document.createElement('script');
  s.src='/frontend/bell.js?v='+Date.now();
  document.head.appendChild(s);
})();
