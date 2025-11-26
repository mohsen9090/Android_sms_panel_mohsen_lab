(function() {
  // ایجاد دکمه نوتیفیکیشن ساده
  var btn = document.createElement('button');
  btn.textContent = '🔔';
  btn.style.position = 'fixed';
  btn.style.top = '15px';
  btn.style.right = '15px';
  btn.style.zIndex = '9999';
  btn.style.width = '40px';
  btn.style.height = '40px';
  btn.style.borderRadius = '50%';
  btn.style.background = '#213149';
  btn.style.border = 'none';
  btn.style.color = 'white';
  btn.style.fontSize = '20px';
  btn.style.cursor = 'pointer';
  
  // اضافه کردن به صفحه
  document.body.appendChild(btn);
  
  // رویداد کلیک
  btn.onclick = function() {
    alert('سیستم نوتیفیکیشن فعال است!');
  };
})();
