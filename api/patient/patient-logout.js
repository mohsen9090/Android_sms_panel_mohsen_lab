/**
 * اسکریپت اضافه کردن دکمه خروج و بهبود رابط کاربری
 */
document.addEventListener('DOMContentLoaded', function() {
  // بررسی وجود پارامترهای URL
  const urlParams = new URLSearchParams(window.location.search);
  const admParam = urlParams.get('adm');
  
  // فقط در صفحه پنل بیمار (با پارامتر adm) اجرا شود
  if (admParam) {
    console.log("✅ پنل بیمار با پارامتر adm باز شده است. اضافه کردن دکمه خروج...");
    
    // اضافه کردن دکمه خروج
    const logoutBtn = document.createElement('button');
    logoutBtn.className = 'logout-btn';
    logoutBtn.innerHTML = '<span>🚪</span> خروج';
    logoutBtn.title = 'خروج از پنل بیمار';
    
    // اضافه کردن رویداد کلیک
    logoutBtn.addEventListener('click', function() {
      // پاکسازی پارامترهای URL
      window.location.href = '/panel/patient.html';
    });
    
    // اضافه کردن به صفحه
    document.body.appendChild(logoutBtn);
    
    // بهبود نمایش کارتها
    const cards = document.querySelectorAll('.card');
    if (cards.length > 0) {
      console.log(`✅ ${cards.length} کارت یافت شد. بهبود نمایش...`);
      
      cards.forEach(card => {
        // اضافه کردن آیکون به عنوان کارت
        const heading = card.querySelector('h3');
        if (heading && !heading.querySelector('span')) {
          heading.innerHTML = '<span>📋</span> ' + heading.innerHTML;
        }
        
        // اضافه کردن آیکون به دکمه دانلود
        const downloadBtn = card.querySelector('.download-btn, .btn-download, button[data-download]');
        if (downloadBtn && !downloadBtn.querySelector('span')) {
          downloadBtn.innerHTML = '<span>📥</span> ' + downloadBtn.innerHTML;
        }
      });
    }
  }
});
