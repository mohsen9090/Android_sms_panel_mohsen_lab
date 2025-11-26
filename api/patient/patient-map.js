/**
 * پنل بیمار - سیستم نقشه و مسیریابی
 * نمایش مسیریابی در صفحه پنل بیمار
 */
(function() {
  // جلوگیری از اجرای چندباره
  if (window.__patientMapInitialized) return;
  window.__patientMapInitialized = true;
  
  // تشخیص صفحه پنل بیمار
  function isPatientPanel() {
    // بررسی آدرس صفحه
    return window.location.pathname.includes('/panel/patient.html');
  }
  
  // اگر در صفحه پنل بیمار نیستیم، اجرا نشود
  if (!isPatientPanel()) {
    console.log("🔒 امنیت: خارج از صفحه پنل بیمار، مسیریابی غیرفعال است");
    return;
  }
  
  console.log("✅ در صفحه پنل بیمار هستیم - فعالسازی مسیریابی");
  
  // تنظیمات پایه
  const settings = {
    // مختصات پیشفرض آزمایشگاه (تهران)
    labLocation: { lat: 35.715298, lng: 51.404343 },
    // انتخاب تصادفی مختصات برای مکانهای مختلف
    locations: [
      { lat: 35.722, lng: 51.423 },  // تجریش
      { lat: 35.699, lng: 51.338 },  // میدان آزادی
      { lat: 35.688, lng: 51.389 },  // میدان ولیعصر
      { lat: 35.735, lng: 51.422 },  // قیطریه
      { lat: 35.752, lng: 51.410 },  // شمیران
      { lat: 35.706, lng: 51.408 }   // مرکز شهر
    ],
    // آدرسهای نمونه
    addresses: [
      'خیابان ولیعصر، تقاطع میرداماد',
      'خیابان شریعتی، خیابان ظفر',
      'بلوار کشاورز، خیابان فلسطین',
      'خیابان پاسداران، خیابان گلستان',
      'سعادتآباد، میدان کاج',
      'خیابان جمهوری، خیابان حافظ'
    ],
    // فاصلهها و زمانهای تخمینی
    distances: [
      { distance: '2.3 کیلومتر', duration: '8 دقیقه' },
      { distance: '3.5 کیلومتر', duration: '12 دقیقه' },
      { distance: '4.7 کیلومتر', duration: '15 دقیقه' },
      { distance: '1.8 کیلومتر', duration: '6 دقیقه' },
      { distance: '5.2 کیلومتر', duration: '18 دقیقه' },
      { distance: '3.1 کیلومتر', duration: '10 دقیقه' }
    ]
  };
  
  // ایجاد یک هش پایدار برای کد پذیرش
  function hashCode(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32bit integer
    }
    return Math.abs(hash);
  }
  
  // یافتن کد پذیرش از صفحه
  function findAdmissionCode() {
    // بررسی پارامتر URL
    const urlParams = new URLSearchParams(window.location.search);
    const admParam = urlParams.get('adm');
    
    if (admParam) {
      return admParam;
    }
    
    // جستجو در متن صفحه
    const pageText = document.body.innerText;
    const admMatch = pageText.match(/ADM\d+/);
    
    if (admMatch) {
      return admMatch[0];
    }
    
    // استفاده از مقدار پیشفرض
    return 'ADM' + Math.floor(1000 + Math.random() * 9000);
  }
  
  // دریافت داده بر اساس کد پذیرش
  function getDataForAdmissionCode(code) {
    if (!code) return null;
    
    const hash = hashCode(code);
    const locIndex = hash % settings.locations.length;
    const addrIndex = hash % settings.addresses.length;
    const distIndex = hash % settings.distances.length;
    
    return {
      location: settings.locations[locIndex],
      address: settings.addresses[addrIndex],
      distance: settings.distances[distIndex].distance,
      duration: settings.distances[distIndex].duration,
      admissionCode: code
    };
  }
  
  // ایجاد URL گوگل مپ برای مسیریابی
  function createGoogleMapsUrl(origin, destination) {
    const originStr = `${origin.lat},${origin.lng}`;
    const destStr = `${destination.lat},${destination.lng}`;
    return `https://www.google.com/maps/dir/${originStr}/${destStr}`;
  }
  
  // ایجاد URL استاتیک گوگل مپ
  function createStaticMapUrl(origin, destination) {
    const apiKey = ''; // اگر API Key دارید اینجا قرار دهید
    const originStr = `${origin.lat},${origin.lng}`;
    const destStr = `${destination.lat},${destination.lng}`;
    const markers = `markers=color:red%7C${originStr}&markers=color:blue%7C${destStr}`;
    const path = `path=color:0x2C6FFF%7Cweight:5%7C${originStr}%7C${destStr}`;
    const size = 'size=600x300';
    const zoom = 'zoom=13';
    const maptype = 'maptype=roadmap';
    const style = 'style=feature:all%7Celement:labels%7Cvisibility:on&style=feature:administrative.locality%7Celement:labels%7Cvisibility:on&style=feature:landscape%7Celement:geometry%7Ccolor:0x152238&style=feature:poi%7Celement:geometry%7Ccolor:0x1a2942&style=feature:road%7Celement:geometry%7Ccolor:0x2a3a56&style=feature:road%7Celement:labels%7Cvisibility:on&style=feature:transit%7Cvisibility:on&style=feature:water%7Celement:geometry%7Ccolor:0x0e1623';
    
    // اگر API Key نداریم، از سرویسهای جایگزین استفاده میکنیم
    if (!apiKey) {
      // استفاده از OpenStreetMap به عنوان جایگزین
      const zoom = 14;
      const width = 600;
      const height = 300;
      const center = destination;
      return `https://staticmap.openstreetmap.de/staticmap.php?center=${center.lat},${center.lng}&zoom=${zoom}&size=${width}x${height}&markers=${destination.lat},${destination.lng},blue-pushpin|${origin.lat},${origin.lng},red-pushpin`;
    }
    
    return `https://maps.googleapis.com/maps/api/staticmap?${size}&${zoom}&${maptype}&${markers}&${path}&${style}&key=${apiKey}`;
  }
  
  // ایجاد باکس نقشه و مسیریابی
  function createMapBox(data) {
    if (!data) return null;
    
    const container = document.createElement('div');
    container.className = 'map-container';
    container.innerHTML = `
      <div class="map-header">
        <div class="map-title">
          <span class="map-title-icon">📍</span>
          <span>مسیریابی تا آزمایشگاه</span>
        </div>
        <div class="map-controls">
          <button class="map-btn secondary toggle-map">
            <span class="map-btn-icon">🗺️</span>
            <span class="map-btn-text">نمایش/پنهان</span>
          </button>
        </div>
      </div>
      <div class="map-content" style="display:none;">
        <img src="${createStaticMapUrl(settings.labLocation, data.location)}" class="map-frame" alt="نقشه مسیر" />
        <div class="route-info">
          <div class="route-details">
            <div class="route-detail">
              <span class="route-detail-icon">📍</span>
              <span class="route-detail-text">${data.address}</span>
            </div>
            <div class="route-detail">
              <span class="route-detail-icon">🚶</span>
              <span class="route-detail-text">${data.distance}</span>
            </div>
            <div class="route-detail">
              <span class="route-detail-icon">⏱️</span>
              <span class="route-detail-text">${data.duration}</span>
            </div>
          </div>
          <div class="route-actions">
            <a href="${createGoogleMapsUrl(data.location, settings.labLocation)}" target="_blank" class="map-btn">
              <span class="map-btn-icon">🚗</span>
              <span class="map-btn-text">مسیریابی</span>
            </a>
          </div>
        </div>
      </div>
    `;
    
    // اضافه کردن رویدادها
    const toggleButton = container.querySelector('.toggle-map');
    const mapContent = container.querySelector('.map-content');
    
    toggleButton.addEventListener('click', function() {
      if (mapContent.style.display === 'none') {
        mapContent.style.display = 'block';
        this.innerHTML = `<span class="map-btn-icon">🗺️</span><span class="map-btn-text">پنهان کردن</span>`;
      } else {
        mapContent.style.display = 'none';
        this.innerHTML = `<span class="map-btn-icon">🗺️</span><span class="map-btn-text">نمایش نقشه</span>`;
      }
    });
    
    return container;
  }
  
  // اضافه کردن نقشه به کارت پذیرش
  function attachMapToAdmissionCard() {
    // یافتن کد پذیرش
    const admissionCode = findAdmissionCode();
    console.log("🔍 کد پذیرش یافت شد:", admissionCode);
    
    // پیدا کردن کارت پذیرش
    const admissionCard = document.querySelector('.card');
    if (!admissionCard) {
      console.log("❌ کارت پذیرش یافت نشد");
      return;
    }
    
    // حذف نقشه قبلی (اگر وجود داشته باشد)
    const existingMap = admissionCard.querySelector('.map-container');
    if (existingMap) existingMap.remove();
    
    // حذف باکس مسیریابی قبلی (اگر وجود داشته باشد)
    const existingRouteBox = admissionCard.querySelector('.routeBox');
    if (existingRouteBox) existingRouteBox.remove();
    
    // دریافت داده بر اساس کد پذیرش
    const data = getDataForAdmissionCode(admissionCode);
    
    // ایجاد باکس نقشه
    const mapBox = createMapBox(data);
    
    // اضافه کردن به کارت
    if (mapBox) {
      console.log("✅ نقشه با موفقیت به کارت اضافه شد");
      admissionCard.appendChild(mapBox);
    }
  }
  
  // اجرای اصلی
  function init() {
    console.log("🚀 شروع سیستم مسیریابی...");
    
    // منتظر لود شدن صفحه میمانیم
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function() {
        setTimeout(attachMapToAdmissionCard, 100);
      });
    } else {
      setTimeout(attachMapToAdmissionCard, 100);
    }
    
    // اجرای مجدد بعد از مدتی (برای محتوای پویا)
    setTimeout(attachMapToAdmissionCard, 1000);
    setTimeout(attachMapToAdmissionCard, 2000);
  }
  
  // نمایش باکس مسیریابی به صورت دستی
  window.showPatientMap = function() {
    attachMapToAdmissionCard();
  };
  
  // شروع اجرا
  init();
})();
