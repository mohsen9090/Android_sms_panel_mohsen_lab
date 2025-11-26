// Simple Notification System
(function(w, d) {
  function NotificationSystem(role) {
    // ایجاد المانهای UI
    const btn = d.createElement('button');
    btn.textContent = '🔔';
    btn.style.position = 'fixed';
    btn.style.top = '15px';
    btn.style.right = '15px';
    btn.style.zIndex = '9999';
    btn.style.background = '#213149';
    btn.style.color = 'white';
    btn.style.border = 'none';
    btn.style.borderRadius = '50%';
    btn.style.width = '40px';
    btn.style.height = '40px';
    btn.style.cursor = 'pointer';
    d.body.appendChild(btn);
    
    // نشانگر تعداد
    const badge = d.createElement('span');
    badge.style.position = 'absolute';
    badge.style.top = '-5px';
    badge.style.right = '-5px';
    badge.style.background = '#e74c3c';
    badge.style.color = 'white';
    badge.style.borderRadius = '50%';
    badge.style.width = '20px';
    badge.style.height = '20px';
    badge.style.fontSize = '12px';
    badge.style.display = 'none';
    badge.style.alignItems = 'center';
    badge.style.justifyContent = 'center';
    btn.appendChild(badge);
    
    // پنل نوتیفیکیشن
    const panel = d.createElement('div');
    panel.style.position = 'fixed';
    panel.style.top = '60px';
    panel.style.right = '15px';
    panel.style.width = '300px';
    panel.style.maxHeight = '400px';
    panel.style.background = '#152238';
    panel.style.border = '1px solid #2e4053';
    panel.style.borderRadius = '8px';
    panel.style.zIndex = '9999';
    panel.style.overflow = 'auto';
    panel.style.display = 'none';
    panel.style.color = 'white';
    panel.style.boxShadow = '0 4px 12px rgba(0,0,0,0.3)';
    d.body.appendChild(panel);
    
    // متغیرهای وضعیت
    let lastId = 0;
    let notifications = [];
    
    // تبدیل تاریخ به فرمت فارسی
    function formatDate(dateStr) {
      try {
        const date = new Date(dateStr);
        return new Intl.DateTimeFormat('fa-IR', {
          year: 'numeric',
          month: 'numeric',
          day: 'numeric',
          hour: 'numeric',
          minute: 'numeric'
        }).format(date);
      } catch (e) {
        return dateStr;
      }
    }
    
    // نمایش نوتیفیکیشنها
    function renderNotifications() {
      // پاک کردن پنل
      panel.innerHTML = '';
      
      // هدر پنل
      const header = d.createElement('div');
      header.style.padding = '10px';
      header.style.borderBottom = '1px solid #2e4053';
      header.style.fontWeight = 'bold';
      header.style.display = 'flex';
      header.style.justifyContent = 'space-between';
      
      const title = d.createElement('span');
      title.textContent = 'اعلانها';
      
      const readAllBtn = d.createElement('button');
      readAllBtn.textContent = 'خواندن همه';
      readAllBtn.style.background = 'transparent';
      readAllBtn.style.border = 'none';
      readAllBtn.style.color = '#aaa';
      readAllBtn.style.cursor = 'pointer';
      readAllBtn.style.fontSize = '12px';
      
      readAllBtn.addEventListener('click', function(e) {
        e.stopPropagation();
        markAllAsRead();
      });
      
      header.appendChild(title);
      header.appendChild(readAllBtn);
      panel.appendChild(header);
      
      // لیست نوتیفیکیشنها
      if (notifications.length === 0) {
        const empty = d.createElement('div');
        empty.style.padding = '15px';
        empty.style.textAlign = 'center';
        empty.style.color = '#aaa';
        empty.textContent = 'اعلانی وجود ندارد';
        panel.appendChild(empty);
        return;
      }
      
      // نمایش نوتیفیکیشنها
      notifications.slice(0, 20).forEach(function(notif) {
        const item = d.createElement('div');
        item.style.padding = '10px';
        item.style.borderBottom = '1px solid #2e4053';
        item.style.cursor = 'pointer';
        
        if (notif.is_read === 0) {
          item.style.background = '#1b2e4a';
        }
        
        // انتخاب آیکون بر اساس نوع نوتیفیکیشن
        let icon = '🔔';
        if (notif.type === 'message') icon = '💬';
        if (notif.type === 'file') icon = '📎';
        if (notif.type === 'status_change') icon = '🔄';
        if (notif.type === 'new_admission') icon = '📋';
        
        const content = d.createElement('div');
        content.innerHTML = `${icon} <b>${notif.from_role || 'سیستم'}</b>: ${notif.content}`;
        
        const time = d.createElement('div');
        time.style.fontSize = '12px';
        time.style.color = '#aaa';
        time.style.marginTop = '4px';
        time.textContent = formatDate(notif.created_at);
        
        item.appendChild(content);
        item.appendChild(time);
        
        // رویداد کلیک روی نوتیفیکیشن
        item.addEventListener('click', function() {
          // علامتگذاری به عنوان خواندهشده
          markAsRead(notif.id);
          
          // بستن پنل
          panel.style.display = 'none';
          
          // نویگیشن به پذیرش مربوطه
          if (notif.admission_id) {
            navigateToAdmission(notif.admission_id);
          }
        });
        
        panel.appendChild(item);
      });
    }
    
    // علامتگذاری یک نوتیفیکیشن به عنوان خواندهشده
    function markAsRead(id) {
      const formData = new FormData();
      formData.append('id', id);
      formData.append('role', role);
      
      fetch('/api/v1/notifications/read', {
        method: 'POST',
        body: formData
      })
      .then(function() {
        // بروزرسانی وضعیت نوتیفیکیشن در لیست محلی
        const index = notifications.findIndex(n => n.id === id);
        if (index !== -1) {
          notifications[index].is_read = 1;
          updateBadge();
          renderNotifications();
        }
      })
      .catch(function(err) {
        console.error('Error marking notification as read:', err);
      });
    }
    
    // علامتگذاری همه نوتیفیکیشنها به عنوان خواندهشده
    function markAllAsRead() {
      const formData = new FormData();
      formData.append('role', role);
      
      fetch('/api/v1/notifications/read_all', {
        method: 'POST',
        body: formData
      })
      .then(function() {
        // بروزرسانی همه نوتیفیکیشنها در لیست محلی
        notifications.forEach(function(notif) {
          notif.is_read = 1;
        });
        
        updateBadge();
        renderNotifications();
      })
      .catch(function(err) {
        console.error('Error marking all notifications as read:', err);
      });
    }
    
    // بروزرسانی نشانگر تعداد
    function updateBadge() {
      const unreadCount = notifications.filter(n => n.is_read === 0).length;
      
      if (unreadCount > 0) {
        badge.textContent = unreadCount;
        badge.style.display = 'flex';
      } else {
        badge.style.display = 'none';
      }
    }
    
    // دریافت نوتیفیکیشنهای جدید
    function fetchNotifications() {
      fetch(`/api/v1/notifications?role=${encodeURIComponent(role)}&since=${lastId}`)
        .then(response => response.json())
        .then(function(data) {
          if (data.notifications && data.notifications.length > 0) {
            // اضافه کردن نوتیفیکیشنهای جدید به لیست
            notifications = [...data.notifications, ...notifications];
            
            // بروزرسانی آخرین ID
            const maxId = Math.max(...data.notifications.map(n => n.id));
            lastId = Math.max(lastId, maxId);
            
            // بروزرسانی UI
            updateBadge();
            renderNotifications();
            
            // نمایش toast اگر در دسترس باشد
            if (typeof w.toast === 'function') {
              w.toast(`${data.notifications.length} اعلان جدید`, 'okmsg');
            }
          }
        })
        .catch(function(err) {
          console.error('Error fetching notifications:', err);
        });
    }
    
    // نویگیشن به پذیرش
    function navigateToAdmission(id) {
      const code = 'ADM' + String(id).padStart(4, '0');
      
      // پیدا کردن المانهای جستجو در پنلهای مختلف
      const qInput = d.getElementById('q');
      const codeInput = d.getElementById('code');
      
      if (qInput) {
        qInput.value = code;
        if (typeof w.render === 'function') {
          w.render();
        }
      } else if (codeInput) {
        codeInput.value = code;
        if (typeof w.search === 'function') {
          w.search();
        }
      }
    }
    
    // رویداد کلیک روی دکمه نوتیفیکیشن
    btn.addEventListener('click', function() {
      panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
      if (panel.style.display === 'block') {
        renderNotifications();
      }
    });
    
    // بستن پنل با کلیک خارج از آن
    d.addEventListener('click', function(e) {
      if (e.target !== btn && !panel.contains(e.target)) {
        panel.style.display = 'none';
      }
    });
    
    // دریافت اولیه و راهاندازی polling
    fetchNotifications();
    setInterval(fetchNotifications, 30000);
    
    // ایجاد یک نوتیفیکیشن تست
    setTimeout(function() {
      fetch('/api/v1/notifications?role=' + role)
        .then(response => response.json())
        .then(data => {
          if (!data.notifications || data.notifications.length === 0) {
            // ایجاد نوتیفیکیشن تست با استفاده از SQL
            const testNotif = {
              to_role: role,
              from_role: 'system',
              admission_id: 1,
              content: 'سیستم نوتیفیکیشن فعال شد',
              type: 'message',
              is_read: 0
            };
            
            // اضافه کردن به لیست محلی
            notifications.push(testNotif);
            updateBadge();
          }
        });
    }, 2000);
  }
  
  // افزودن به window
  w.startNotifications = function(role) {
    new NotificationSystem(role);
  };
})(window, document);
