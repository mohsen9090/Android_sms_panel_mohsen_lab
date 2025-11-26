// مدیریت ارسال فرم
document.addEventListener('DOMContentLoaded', function() {
  const loginForm = document.getElementById('loginForm');
  if (loginForm) {
    loginForm.onsubmit = function(e) {
      e.preventDefault();
      const adm = document.getElementById('adm').value.trim();
      const nid = document.getElementById('nid').value.trim();
      if (adm && nid) {
        // کلیک روی دکمه نمایش
        document.getElementById('go').click();
      }
      return false;
    };
  }
});
