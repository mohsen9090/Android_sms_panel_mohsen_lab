/**
 * اسکریپت هوشمند ریدایرکت پنل بیمار
 * این اسکریپت پس از ورود موفق، وجود عناصر مهم را بررسی میکند
 * و در صورت یافتن آنها، ریدایرکت را انجام میدهد
 */
(function() {
  // بررسی وجود پارامترهای URL
  const urlParams = new URLSearchParams(window.location.search);
  const admParam = urlParams.get('adm');
  const nidParam = urlParams.get('nid');
  
  // اگر قبلاً ریدایرکت شدهایم، نیازی به بررسی مجدد نیست
  if (admParam && nidParam) {
    console.log("✅ صفحه با پارامترهای adm و nid باز شده است. نیازی به ریدایرکت نیست.");
    return;
  }
  
  console.log("🔍 شروع بررسی هوشمند برای ریدایرکت...");
  
  // تابع بررسی وجود عناصر مهم
  function checkImportantElements() {
    // عناصری که نشاندهنده ورود موفق هستند
    const indicators = [
      // نام آزمایشها
      document.querySelector('.test-name, .testName, [data-test], .tests h3, .card h3'),
      
      // تاریخ پذیرش
      document.querySelector('.admission-date, .admissionDate, .date, [data-date], .card .date'),
      
      // دکمه دانلود نتیجه
      document.querySelector('.download-btn, .downloadBtn, [data-download], a[href*="download"], button:contains("دانلود")')
    ];
    
    // شمارش عناصر یافت شده
    const foundCount = indicators.filter(el => el !== null).length;
    console.log(`🔍 ${foundCount} عنصر مهم از 3 عنصر یافت شد.`);
    
    // اگر حداقل 2 عنصر یافت شد، ورود موفق بوده است
    if (foundCount >= 2) {
      console.log("✅ ورود موفق تشخیص داده شد. انجام ریدایرکت...");
      
      // یافتن مقادیر adm و nid
      const admInput = document.getElementById('adm') || document.querySelector('[name="adm"]');
      const nidInput = document.getElementById('nid') || document.querySelector('[name="nid"]');
      
      if (admInput && nidInput) {
        const admValue = admInput.value.trim();
        const nidValue = nidInput.value.trim();
        
        if (admValue && nidValue) {
          console.log(`🚀 ریدایرکت به: /panel/patient.html?adm=${admValue}&nid=${nidValue}`);
          window.location.href = `/panel/patient.html?adm=${admValue}&nid=${nidValue}`;
        } else {
          console.log("⚠️ مقادیر adm یا nid خالی هستند.");
          
          // تلاش برای یافتن مقادیر از متن صفحه
          const pageText = document.body.innerText;
          const admMatch = pageText.match(/ADM\d+/);
          
          if (admMatch) {
            const extractedAdm = admMatch[0];
            console.log(`🔍 کد پذیرش از متن صفحه استخراج شد: ${extractedAdm}`);
            console.log(`🚀 ریدایرکت به: /panel/patient.html?adm=${extractedAdm}`);
            window.location.href = `/panel/patient.html?adm=${extractedAdm}`;
          }
        }
      } else {
        console.log("⚠️ فیلدهای ورودی adm یا nid یافت نشدند.");
        
        // تلاش برای یافتن مقادیر از متن صفحه
        const pageText = document.body.innerText;
        const admMatch = pageText.match(/ADM\d+/);
        
        if (admMatch) {
          const extractedAdm = admMatch[0];
          console.log(`🔍 کد پذیرش از متن صفحه استخراج شد: ${extractedAdm}`);
          console.log(`🚀 ریدایرکت به: /panel/patient.html?adm=${extractedAdm}`);
          window.location.href = `/panel/patient.html?adm=${extractedAdm}`;
        }
      }
    }
  }
  
  // اجرای بررسی پس از بارگذاری صفحه
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function() {
      // اجرای اولیه
      setTimeout(checkImportantElements, 500);
      
      // اجرای مجدد پس از مدتی (برای محتوای پویا)
      setTimeout(checkImportantElements, 1500);
      setTimeout(checkImportantElements, 3000);
    });
  } else {
    // اجرای اولیه
    setTimeout(checkImportantElements, 500);
    
    // اجرای مجدد پس از مدتی (برای محتوای پویا)
    setTimeout(checkImportantElements, 1500);
    setTimeout(checkImportantElements, 3000);
  }
  
  // نصب رویداد برای دکمه ورود
  document.addEventListener('DOMContentLoaded', function() {
    const goButton = document.getElementById('go');
    const admInput = document.getElementById('adm');
    const nidInput = document.getElementById('nid');
    
    if (goButton && admInput && nidInput) {
      console.log("✅ دکمه ورود یافت شد. نصب رویداد کلیک...");
      
      // نصب رویداد کلیک
      goButton.addEventListener('click', function() {
        console.log("👆 دکمه ورود کلیک شد. بررسی مجدد پس از مدتی...");
        
        // بررسی مجدد پس از مدتی
        setTimeout(checkImportantElements, 500);
        setTimeout(checkImportantElements, 1500);
        setTimeout(checkImportantElements, 3000);
      });
    }
  });
})();
