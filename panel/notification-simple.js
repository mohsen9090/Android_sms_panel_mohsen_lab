/* Simple Notification System */
(function() {
  // ایجاد دکمه نوتیفیکیشن ساده
  var btn = document.createElement('button');
  btn.textContent = '🔔';
  btn.style.cssText = 'position:fixed;top:15px;right:15px;z-index:9999;width:40px;height:40px;border-radius:50%;background:#213149;border:none;color:white;font-size:20px;cursor:pointer;box-shadow:0 2px 5px rgba(0,0,0,0.2);';
  
  // اضافه کردن به صفحه
  document.body.appendChild(btn);
  
  // پنل نوتیفیکیشن
  var panel = document.createElement('div');
  panel.style.cssText = 'display:none;position:fixed;top:60px;right:15px;width:300px;background:#152238;border:1px solid #2e4053;border-radius:8px;z-index:9999;color:white;padding:10px;box-shadow:0 3px 10px rgba(0,0,0,0.3);';
  
  // محتوای پنل
  panel.innerHTML = '<div style="border-bottom:1px solid #2e4053;padding-bottom:8px;margin-bottom:8px;font-weight:bold;">اعلانها</div><div style="color:#aaa;text-align:center;">اعلانی وجود ندارد</div>';
  
  // اضافه کردن پنل به صفحه
  document.body.appendChild(panel);
  
  // رویداد کلیک
  btn.onclick = function() {
    panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
  };
  
  // بستن پنل با کلیک خارج از آن
  document.addEventListener('click', function(e) {
    if (e.target !== btn && !panel.contains(e.target)) {
      panel.style.display = 'none';
    }
  });
})();
