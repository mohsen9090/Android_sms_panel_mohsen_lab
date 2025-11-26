// اسکریپت ریدایرکت مستقیم
document.addEventListener('DOMContentLoaded', function() {
  console.log("🔍 نصب ریدایرکت مستقیم...");
  
  // پیدا کردن دکمه نمایش
  var goButton = document.getElementById('go');
  var admInput = document.getElementById('adm');
  var nidInput = document.getElementById('nid');
  
  if (goButton && admInput && nidInput) {
    console.log("✅ دکمه نمایش یافت شد. نصب رویداد کلیک...");
    
    // اضافه کردن رویداد کلیک
    goButton.addEventListener('click', function() {
      var admValue = admInput.value.trim();
      var nidValue = nidInput.value.trim();
      
      if (admValue && nidValue) {
        console.log("✅ ریدایرکت به:", "/panel/patient.html?adm=" + admValue + "&nid=" + nidValue);
        window.location.href = "/panel/patient.html?adm=" + admValue + "&nid=" + nidValue;
      }
    });
    
    console.log("✅ رویداد کلیک با موفقیت نصب شد.");
  } else {
    console.log("❌ دکمه نمایش یا فیلدهای ورودی یافت نشدند.");
  }
});
// اسکریپت ریدایرکت مستقیم
document.addEventListener('DOMContentLoaded', function() {
  console.log("🔍 نصب ریدایرکت مستقیم...");
  
  // پیدا کردن دکمه نمایش
  var goButton = document.getElementById('go');
  var admInput = document.getElementById('adm');
  var nidInput = document.getElementById('nid');
  
  if (goButton && admInput && nidInput) {
    console.log("✅ دکمه نمایش یافت شد. نصب رویداد کلیک...");
    
    // اضافه کردن رویداد کلیک
    goButton.addEventListener('click', function() {
      var admValue = admInput.value.trim();
      var nidValue = nidInput.value.trim();
      
      if (admValue && nidValue) {
        console.log("✅ ریدایرکت به:", "/panel/patient.html?adm=" + admValue + "&nid=" + nidValue);
        window.location.href = "/panel/patient.html?adm=" + admValue + "&nid=" + nidValue;
      }
    });
    
    console.log("✅ رویداد کلیک با موفقیت نصب شد.");
  } else {
    console.log("❌ دکمه نمایش یا فیلدهای ورودی یافت نشدند.");
  }
});
