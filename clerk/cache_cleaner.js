(async ()=>{
  if ('caches' in window) {
    const keys = await caches.keys();
    for (const k of keys) await caches.delete(k);
  }
  if (navigator.serviceWorker) {
    const regs = await navigator.serviceWorker.getRegistrations();
    for (const r of regs) r.unregister();
  }
  localStorage.clear();
  sessionStorage.clear();
  alert("🧹 کشها و حافظه پاک شد. صفحه را مجدداً بارگذاری کنید!");
  location.reload(true);
})();
