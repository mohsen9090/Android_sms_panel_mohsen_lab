<?php
header('Content-Type: application/json');

try {
    // مسیرهای فایل‌ها
    $panelDir = '/var/www/lab.claude24/panel';
    $notifJs = '/var/www/lab.claude24/modules/notification/notification.js';
    $version = time();
    
    // بررسی وجود فایل‌های لازم
    if (!file_exists($panelDir)) {
        throw new Exception("مسیر پنل یافت نشد: $panelDir");
    }
    
    if (!file_exists($notifJs)) {
        throw new Exception("فایل notification.js یافت نشد");
    }
    
    // کپی فایل notification.js به پوشه panel
    copy($notifJs, "$panelDir/notification-simple.js");
    
    // تعداد فایل‌های بروزرسانی شده
    $updatedFiles = 0;
    
    // پنل‌ها
    $panels = ['admin', 'clerk', 'phleb', 'lab', 'patient'];
    
    foreach ($panels as $panel) {
        $file = "$panelDir/$panel.html";
        
        if (file_exists($file)) {
            // خواندن محتوای فایل
            $content = file_get_contents($file);
            
            // حذف اسکریپت‌های نوتیفیکیشن قبلی
            $content = preg_replace('/<script.*?notification.*?<\/script>/s', '', $content);
            $content = preg_replace('/<script.*?startNotifications.*?<\/script>/s', '', $content);
            
            // اضافه کردن اسکریپت جدید
            $script = "<script src=\"/panel/notification-simple.js?v=$version\"></script>";
            $content = str_replace('</body>', "$script\n</body>", $content);
            
            // ذخیره فایل
            file_put_contents($file, $content);
            $updatedFiles++;
        }
    }
    
    echo json_encode([
        'success' => true,
        'message' => "نوتیفیکیشن در $updatedFiles پنل نصب شد."
    ]);
} catch (Exception $e) {
    echo json_encode([
        'success' => false,
        'message' => $e->getMessage()
    ]);
}
