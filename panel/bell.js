/**
 * سیستم نوتیفیکیشن نهایی و یکپارچه
 */
(function() {
  // تشخیص نوع نقش از URL
  function detectRole() {
    const hostname = window.location.hostname;
    if (hostname.includes('clerk')) return 'clerk';
    if (hostname.includes('phleb')) return 'phleb';
    if (hostname.includes('lab')) return 'lab';
    // اگر نتوانستیم از hostname تشخیص دهیم، از URL استفاده میکنیم
    const path = window.location.pathname;
    if (path.includes('clerk')) return 'clerk';
    if (path.includes('phleb')) return 'phleb';
    if (path.includes('lab')) return 'lab';
    // مقدار پیشفرض
    return 'clerk';
  }

  const role = detectRole();
  
  // ساختار دادهها بر اساس نقش
  let notifications = [];
  
  // تنظیم دادههای نمونه بر اساس نقش
  if (role === 'clerk') {
    notifications = [
      { id: 3, text: 'پذیرش جدید: مریم احمدی (ADM0012)', time: 'امروز 09:15', unread: true },
      { id: 2, text: 'پذیرش جدید: علی رضایی (ADM0011)', time: 'دیروز 14:45', unread: true }
    ];
  } else if (role === 'phleb') {
    notifications = [
      { id: 3, text: 'نمونه جدید: ADM0012 (مریم احمدی)', time: 'امروز 09:15', unread: true },
      { id: 2, text: 'نمونه آماده: ADM0010 (رضا محمدی)', time: 'دیروز 14:45', unread: true }
    ];
  } else if (role === 'lab') {
    notifications = [
      { id: 3, text: 'نمونه دریافتی: ADM0012 (مریم احمدی)', time: 'امروز 09:15', unread: true },
      { id: 2, text: 'نتیجه آزمایش آماده: ADM0008', time: 'دیروز 10:30', unread: true }
    ];
  }
  
  // ایجاد المانهای UI
  const container = document.createElement('div');
  container.className = 'bell-container';
  
  const bell = document.createElement('button');
  bell.className = 'bell-button';
  bell.innerHTML = '🔔';
  bell.title = 'اعلانها';
  container.appendChild(bell);
  
  const badge = document.createElement('span');
  badge.className = 'bell-badge';
  badge.textContent = '3';
  bell.appendChild(badge);
  
  const panel = document.createElement('div');
  panel.className = 'bell-panel';
  container.appendChild(panel);
  
  document.body.appendChild(container);
  
  // ایجاد محتوای پنل
  function renderPanel() {
    panel.innerHTML = `
      <div class="bell-header">
        <div class="bell-title">اعلانها</div>
        <div class="bell-controls">
          <button class="bell-control-btn bell-read-all">خواندن همه</button>
          <button class="bell-control-btn bell-refresh">🔄</button>
        </div>
      </div>
      <div class="bell-items"></div>
      <div class="bell-footer">نقش: ${role}</div>
    `;
    
    const itemsContainer = panel.querySelector('.bell-items');
    
    if (notifications.length === 0) {
      itemsContainer.innerHTML = '<div class="bell-empty">اعلانی وجود ندارد</div>';
    } else {
      notifications.forEach(notif => {
        const item = document.createElement('div');
        item.className = 'bell-item' + (notif.unread ? ' unread' : '');
        item.innerHTML = `
          <div class="bell-message">${notif.text}</div>
          <div class="bell-time">${notif.time}</div>
        `;
        
        item.addEventListener('click', () => {
          markAsRead(notif.id);
        });
        
        itemsContainer.appendChild(item);
      });
    }
    
    // اضافه کردن رویدادها به دکمهها
    panel.querySelector('.bell-read-all').addEventListener('click', (e) => {
      e.stopPropagation();
      markAllAsRead();
    });
    
    panel.querySelector('.bell-refresh').addEventListener('click', (e) => {
      e.stopPropagation();
      fetchNotifications();
    });
  }
  
  // بروزرسانی نشانگر تعداد
  function updateBadge() {
    const count = notifications.filter(n => n.unread).length;
    badge.textContent = count;
    badge.style.display = count > 0 ? 'flex' : 'none';
  }
  
  // علامتگذاری یک نوتیفیکیشن به عنوان خواندهشده
  function markAsRead(id) {
    const notif = notifications.find(n => n.id === id);
    if (notif) {
      notif.unread = false;
      updateBadge();
      renderPanel();
    }
  }
  
  // علامتگذاری همه نوتیفیکیشنها به عنوان خواندهشده
  function markAllAsRead() {
    notifications.forEach(n => {
      n.unread = false;
    });
    updateBadge();
    renderPanel();
  }
  
  // دریافت نوتیفیکیشنها از سرور (شبیهسازی شده)
  function fetchNotifications() {
    // در نسخه واقعی، اینجا API call انجام میشود
    // برای مثال:
    // fetch('/api/v1/notifications?role=' + role)
    //   .then(response => response.json())
    //   .then(data => {
    //     notifications = data.notifications;
    //     updateBadge();
    //     renderPanel();
    //   });
    
    // فعلاً فقط نمایش toast
    showToast('نوتیفیکیشنها بروزرسانی شد');
  }
  
  // نمایش toast
  function showToast(message) {
    // اگر تابع toast از قبل وجود دارد، از آن استفاده میکنیم
    if (typeof window.toast === 'function') {
      window.toast(message, true);
      return;
    }
    
    // در غیر این صورت، یک toast ساده ایجاد میکنیم
    const toast = document.createElement('div');
    toast.textContent = message;
    toast.style.cssText = 'position:fixed;bottom:20px;left:20px;background:#4CAF50;color:white;padding:10px 15px;border-radius:4px;box-shadow:0 2px 5px rgba(0,0,0,0.2);z-index:100000;';
    document.body.appendChild(toast);
    
    setTimeout(() => {
      document.body.removeChild(toast);
    }, 3000);
  }
  
  // رویداد کلیک روی دکمه زنگوله
  bell.addEventListener('click', (e) => {
    e.stopPropagation();
    panel.style.display = panel.style.display === 'block' ? 'none' : 'block';
    if (panel.style.display === 'block') {
      renderPanel();
    }
  });
  
  // بستن پنل با کلیک خارج از آن
  document.addEventListener('click', (e) => {
    if (!container.contains(e.target)) {
      panel.style.display = 'none';
    }
  });
  
  // اجرای اولیه
  updateBadge();
})();
