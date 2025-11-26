/**
 * سیستم نوتیفیکیشن بهینهشده
 * با پشتیبانی کامل از تمام مرورگرها و سازگاری با تمام پنلها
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
  
  // ساختار دادهها
  let notifications = [
    { id: 3, text: 'پذیرش جدید: مریم احمدی (ADM0012)', time: 'امروز 09:15', unread: true },
    { id: 2, text: 'نمونهگیری انجام شد: ADM0010', time: 'دیروز 14:45', unread: true },
    { id: 1, text: 'نتیجه آزمایش آماده شد: ADM0008', time: 'دیروز 10:30', unread: true }
  ];
  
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
      window.toast(message, 'okmsg');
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
  
  // افزودن استایلها به صفحه (برای اطمینان از کارکرد حتی اگر CSS لود نشود)
  const style = document.createElement('style');
  style.textContent = `
    .bell-container {
      position: fixed;
      top: 12px;
      right: 12px;
      z-index: 99999;
      font-family: inherit;
    }
    .bell-button {
      width: 44px;
      height: 44px;
      border: none;
      border-radius: 10px;
      background: linear-gradient(135deg, #1b2636, #223149);
      color: #ffd700;
      font-size: 22px;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 3px 8px rgba(0,0,0,0.3);
      cursor: pointer;
      transition: all 0.25s;
      position: relative;
    }
    .bell-button:hover {
      transform: scale(1.05);
      background: linear-gradient(135deg, #223149, #2d4363);
    }
    .bell-badge {
      position: absolute;
      top: -6px;
      right: -6px;
      background: #e74c3c;
      color: white;
      border-radius: 50%;
      width: 20px;
      height: 20px;
      font-size: 11px;
      font-weight: bold;
      display: flex;
      align-items: center;
      justify-content: center;
      border: 2px solid #1b2636;
    }
    .bell-panel {
      display: none;
      position: absolute;
      top: 52px;
      right: 0;
      width: 320px;
      max-height: 450px;
      background: #152238;
      border: 1px solid #2e4053;
      border-radius: 10px;
      color: #eaf2ff;
      box-shadow: 0 5px 15px rgba(0,0,0,0.3);
      overflow: auto;
      z-index: 99999;
    }
    .bell-header {
      padding: 12px;
      border-bottom: 1px solid #2e4053;
      display: flex;
      justify-content: space-between;
      align-items: center;
      background: #1a2942;
    }
    .bell-title {
      font-size: 15px;
      font-weight: bold;
    }
    .bell-controls {
      display: flex;
      gap: 8px;
    }
    .bell-control-btn {
      background: transparent;
      border: none;
      color: #8aa0bf;
      cursor: pointer;
      font-size: 12px;
      padding: 2px 5px;
      border-radius: 4px;
    }
    .bell-control-btn:hover {
      background: #243a5a;
      color: white;
    }
    .bell-items {
      max-height: 350px;
      overflow-y: auto;
    }
    .bell-item {
      padding: 12px;
      border-bottom: 1px solid #2e4053;
      cursor: pointer;
      transition: background 0.2s;
    }
    .bell-item:hover {
      background: #1b2e4a;
    }
    .bell-item.unread {
      background: #1b2e4a;
    }
    .bell-item.unread:hover {
      background: #243a5a;
    }
    .bell-message {
      line-height: 1.4;
    }
    .bell-time {
      font-size: 12px;
      color: #8aa0bf;
      margin-top: 5px;
    }
    .bell-empty {
      padding: 20px;
      text-align: center;
      color: #8aa0bf;
    }
    .bell-footer {
      padding: 10px;
      text-align: center;
      border-top: 1px solid #2e4053;
      font-size: 12px;
      color: #8aa0bf;
    }
    @media (max-width: 480px) {
      .bell-container {
        top: 10px;
        right: 10px;
      }
      .bell-panel {
        width: 90vw;
        right: -5px;
      }
    }
    .wrap h1 {
      padding-right: 60px;
    }
  `;
  document.head.appendChild(style);
})();
