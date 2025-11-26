package com.labclaude24.hubinstaller;

import android.app.Activity;
import android.os.Bundle;
import android.webkit.*;
import android.view.*;
import android.net.Uri;
import android.content.Intent;
import android.Manifest;
import android.os.Build;
import android.provider.Settings;
import android.content.pm.PackageManager;
import android.app.DownloadManager;
import android.os.Environment;
import android.database.Cursor;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.IntentFilter;
import android.widget.Toast;

public class MainActivity extends Activity {
  private WebView w;

  private static final int REQ_UNKNOWN_SOURCES = 7001;
  private static final int REQ_READ_STORAGE   = 7002;

  private String pendingApkUrl = null;
  private long   lastDownloadId = -1L;

  @Override protected void onCreate(Bundle b){
    super.onCreate(b);
    setContentView(R.layout.activity_main);
    w = findViewById(R.id.webview);

    WebSettings s = w.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setUseWideViewPort(true);
    s.setLoadWithOverviewMode(true);
    s.setAllowFileAccess(true);
    s.setAllowContentAccess(true);
    try { s.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW); } catch (Throwable ignored){}

    // File chooser (برای فرم‌های آپلود)
    w.setWebChromeClient(new WebChromeClient(){
      @Override
      public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams params){
        String mime = "*/*";
        try {
          String[] acc = params.getAcceptTypes();
          if (acc != null) for (String t: acc) if (t!=null && t.trim().length()>0){ mime=t; break; }
        } catch (Throwable ignored){}
        Intent pick = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType(mime);
        pick.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
        startActivityForResult(Intent.createChooser(pick,"Select"), 1001);
        fileCb = cb;
        return true;
      }
    });
    w.setDownloadListener((url,userAgent,contentDisposition,mimeType,contentLength) -> {
      if (url!=null && url.toLowerCase().endsWith(".apk")) {
        downloadAndInstall(url);
      } else {
        // دانلود‌های عادی را به دانلود منیجر بده
        try {
          DownloadManager dm = (DownloadManager)getSystemService(DOWNLOAD_SERVICE);
          DownloadManager.Request req = new DownloadManager.Request(Uri.parse(url));
          req.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
          dm.enqueue(req);
          Toast.makeText(this,"دانلود شروع شد",Toast.LENGTH_SHORT).show();
        } catch (Exception e) {
          Toast.makeText(this,"دانلود ناموفق",Toast.LENGTH_SHORT).show();
        }
      }
    });

    // ناوبری و گرفتن .apk
    w.setWebViewClient(new WebViewClient(){
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r){
        String url = r.getUrl().toString();
        if (url.toLowerCase().endsWith(".apk")) { downloadAndInstall(url); return true; }
        v.loadUrl(url); return true;
      }
      @Override public boolean shouldOverrideUrlLoading(WebView v, String url){
        if (url.toLowerCase().endsWith(".apk")) { downloadAndInstall(url); return true; }
        v.loadUrl(url); return true;
      }
    });

    // گوش‌دادن به اتمام دانلود
    registerReceiver(doneReceiver, new IntentFilter(DownloadManager.ACTION_DOWNLOAD_COMPLETE));

    // پرمیشن Storage (برای بعضی دیوایس‌های قدیمی امن‌تره)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M &&
        checkSelfPermission(Manifest.permission.READ_EXTERNAL_STORAGE) != PackageManager.PERMISSION_GRANTED){
      requestPermissions(new String[]{Manifest.permission.READ_EXTERNAL_STORAGE}, REQ_READ_STORAGE);
    }

    w.loadUrl("file:///android_asset/hub.html");
  }

  private ValueCallback<Uri[]> fileCb;
  @Override protected void onActivityResult(int code, int result, Intent data){
    super.onActivityResult(code,result,data);
    if (code==REQ_UNKNOWN_SOURCES){
      if (canInstallFromUnknown()) {
        if (pendingApkUrl != null) downloadAndInstall(pendingApkUrl);
      } else {
        Toast.makeText(this,"اجازه نصب از این منبع داده نشد",Toast.LENGTH_LONG).show();
      }
      return;
    }
    if (fileCb != null && code==1001){
      Uri[] res=null;
      if (result==RESULT_OK && data!=null){
        if (data.getClipData()!=null){
          int c=data.getClipData().getItemCount(); res=new Uri[c];
          for(int i=0;i<c;i++) res[i]=data.getClipData().getItemAt(i).getUri();
        } else if (data.getData()!=null){ res=new Uri[]{data.getData()}; }
      }
      fileCb.onReceiveValue(res); fileCb=null;
    }
  }

  private boolean canInstallFromUnknown(){
    return Build.VERSION.SDK_INT < Build.VERSION_CODES.O
      || getPackageManager().canRequestPackageInstalls();
  }

  private void ensureUnknownSourcesThen(String url){
    if (canInstallFromUnknown()) { downloadApk(url); return; }
    pendingApkUrl = url;
    Intent i = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
            Uri.parse("package:"+getPackageName()));
    startActivityForResult(i, REQ_UNKNOWN_SOURCES);
  }

  private void downloadAndInstall(String url){
    Toast.makeText(this,"در حال آماده‌سازی نصب…",Toast.LENGTH_SHORT).show();
    ensureUnknownSourcesThen(url);
  }

  private void downloadApk(String url){
    try {
      DownloadManager dm = (DownloadManager)getSystemService(DOWNLOAD_SERVICE);
      DownloadManager.Request req = new DownloadManager.Request(Uri.parse(url));
      req.setAllowedNetworkTypes(DownloadManager.Request.NETWORK_WIFI | DownloadManager.Request.NETWORK_MOBILE);
      req.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
      req.setTitle("Downloading update");
      req.setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, "labhub-latest.apk");
      lastDownloadId = dm.enqueue(req);
      Toast.makeText(this,"دانلود شروع شد…",Toast.LENGTH_SHORT).show();
    } catch (Exception e){
      Toast.makeText(this,"دانلود ناموفق بود",Toast.LENGTH_LONG).show();
    }
  }

  private final BroadcastReceiver doneReceiver = new BroadcastReceiver(){
    @Override public void onReceive(Context ctx, Intent i){
      long id = i.getLongExtra(DownloadManager.EXTRA_DOWNLOAD_ID, -1L);
      if (id != lastDownloadId || id==-1L) return;
      try {
        DownloadManager dm = (DownloadManager)getSystemService(DOWNLOAD_SERVICE);
        Uri fileUri = dm.getUriForDownloadedFile(id); // content:// URI امن
        if (fileUri == null){ Toast.makeText(ctx,"فایل در دسترس نیست",Toast.LENGTH_LONG).show(); return; }
        Intent install = new Intent(Intent.ACTION_VIEW);
        install.setDataAndType(fileUri, "application/vnd.android.package-archive");
        install.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
        startActivity(install);
      } catch (Exception e){
        Toast.makeText(ctx,"باز کردن نصب ناموفق بود",Toast.LENGTH_LONG).show();
      }
    }
  };

  @Override protected void onDestroy(){
    try { unregisterReceiver(doneReceiver); } catch (Throwable ignored){}
    super.onDestroy();
  }
}
