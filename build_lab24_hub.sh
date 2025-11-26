#!/usr/bin/env bash
set -Eeuo pipefail

BASE="/var/www/lab.claude24"
BUILD="$BASE/.build_lab24hub"
APK_OUT="$BASE/LAB24-Hub.apk"

echo "[*] Building LAB24 • Hub ..."

mkdir -p "$BUILD"/{src/com/lab24hub/app,res/layout,res/values,mipmap-mdpi,bin,obj,gen}

# -------- Manifest ----------
cat > "$BUILD/AndroidManifest.xml" <<'MAN'
<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    package="com.lab24hub.app"
    android:versionCode="1"
    android:versionName="1.0">

  <uses-sdk android:minSdkVersion="21" android:targetSdkVersion="34"/>
  <uses-permission android:name="android.permission.INTERNET"/>
  <uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE"/>
  <uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE"/>
  <uses-permission android:name="android.permission.CAMERA"/>

  <application
      android:label="LAB24 • Hub"
      android:icon="@mipmap/ic_launcher"
      android:usesCleartextTraffic="true"
      android:theme="@android:style/Theme.Material.Light.NoActionBar.Fullscreen">
      <activity android:name=".MainActivity"
          android:exported="true"
          android:launchMode="singleTop">
          <intent-filter>
              <action android:name="android.intent.action.MAIN"/>
              <category android:name="android.intent.category.LAUNCHER"/>
          </intent-filter>
      </activity>
  </application>
</manifest>
MAN

# -------- Java code ----------
cat > "$BUILD/src/com/lab24hub/app/MainActivity.java" <<'JAVA'
package com.lab24hub.app;

import android.app.Activity;
import android.os.Bundle;
import android.webkit.*;
import android.widget.*;
import android.view.*;
import android.content.Intent;
import android.net.Uri;

public class MainActivity extends Activity {
    private WebView webView;
    private ValueCallback<Uri[]> uploadMessage;
    private static final int FILE_CHOOSER_RESULT_CODE = 1001;

    String[] urls = {
        "https://patient.khoongironline.com",
        "https://clerk.khoongironline.com",
        "https://phleb.khoongironline.com",
        "https://lab.khoongironline.com",
        "https://admin.khoongironline.com"
    };

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        showMenu();
    }

    private void showMenu() {
        LinearLayout layout = new LinearLayout(this);
        layout.setOrientation(LinearLayout.VERTICAL);
        layout.setBackgroundColor(0xFFFAFAFA);
        layout.setGravity(Gravity.CENTER);
        String[] names = {"Patient", "Clerk", "Phleb", "Lab", "Admin"};
        for (int i = 0; i < names.length; i++) {
            Button b = new Button(this);
            b.setText(names[i]);
            b.setTextSize(20);
            b.setBackgroundColor(0xFF1976D2);
            b.setTextColor(0xFFFFFFFF);
            int finalI = i;
            b.setOnClickListener(v -> openWeb(urls[finalI]));
            LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT);
            p.setMargins(40, 20, 40, 20);
            layout.addView(b, p);
        }
        setContentView(layout);
    }

    private void openWeb(String url) {
        webView = new WebView(this);
        setContentView(webView);
        WebSettings s = webView.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(true);
        s.setAllowContentAccess(true);
        s.setAllowFileAccessFromFileURLs(true);
        s.setAllowUniversalAccessFromFileURLs(true);

        webView.setWebViewClient(new WebViewClient());
        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView wv, ValueCallback<Uri[]> cb, FileChooserParams fp) {
                if (uploadMessage != null) uploadMessage.onReceiveValue(null);
                uploadMessage = cb;
                Intent intent = new Intent(Intent.ACTION_GET_CONTENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                intent.setType("*/*");
                startActivityForResult(Intent.createChooser(intent, "Select File"), FILE_CHOOSER_RESULT_CODE);
                return true;
            }
        });
        webView.loadUrl(url);
    }

    @Override
    public void onActivityResult(int requestCode, int resultCode, Intent data) {
        if (requestCode == FILE_CHOOSER_RESULT_CODE && uploadMessage != null) {
            Uri[] result = null;
            if (resultCode == RESULT_OK && data != null) {
                if (data.getData() != null) result = new Uri[]{data.getData()};
            }
            uploadMessage.onReceiveValue(result);
            uploadMessage = null;
        }
        super.onActivityResult(requestCode, resultCode, data);
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) webView.goBack();
        else showMenu();
    }
}
JAVA

# -------- آیکون --------
mkdir -p "$BUILD/res/mipmap-mdpi"; convert -size 96x96 xc:"#1976D2" -gravity center -fill white -pointsize 32 -annotate +0+10 "L24" "$BUILD/res/mipmap-mdpi/ic_launcher.png"
convert -size 96x96 xc:'#1976D2' -gravity center -fill white -pointsize 32 -annotate +0+10 'L24' "$BUILD/mipmap-mdpi/ic_launcher.png"

# -------- Java Compile --------
AAPT=$(find /opt/android-sdk/build-tools -name aapt | head -1)
D8=$(find /opt/android-sdk/build-tools -name d8 | head -1)
ZIPALIGN=$(find /opt/android-sdk/build-tools -name zipalign | head -1)
APKSIGNER=$(find /opt/android-sdk/build-tools -name apksigner | head -1)
ANDROID_JAR=$(find /opt/android-sdk/platforms -name android.jar | head -1)

"$AAPT" package -f -m -J "$BUILD/gen" -M "$BUILD/AndroidManifest.xml" -S "$BUILD/res" -I "$ANDROID_JAR"
javac -encoding UTF-8 -source 1.8 -target 1.8 \
  -cp "$ANDROID_JAR" -d "$BUILD/obj" \
  "$BUILD/src/com/lab24hub/app/MainActivity.java" "$BUILD/gen/com/lab24hub/app/R.java"

( cd "$BUILD/obj" && jar cf classes.jar . )
"$D8" --min-api 21 --lib "$ANDROID_JAR" --output "$BUILD/bin" "$BUILD/obj/classes.jar"

"$AAPT" package -f -M "$BUILD/AndroidManifest.xml" -S "$BUILD/res" -I "$ANDROID_JAR" -F "$BUILD/bin/app-unsigned.apk"
( cd "$BUILD/bin" && "$AAPT" add app-unsigned.apk classes.dex >/dev/null )

"$ZIPALIGN" -f 4 "$BUILD/bin/app-unsigned.apk" "$BUILD/bin/app-aligned.apk"

KS="$BASE/debug.keystore"
if [[ ! -f "$KS" ]]; then
  keytool -genkey -v -keystore "$KS" -alias androiddebugkey \
    -keyalg RSA -keysize 2048 -validity 10000 \
    -storepass android -keypass android \
    -dname "CN=LAB24,O=Enterprise,C=IR" >/dev/null 2>&1
fi

"$APKSIGNER" sign --v1-signing-enabled true --v2-signing-enabled true \
  --ks "$KS" --ks-pass pass:android --key-pass pass:android \
  --out "$APK_OUT" "$BUILD/bin/app-aligned.apk"

echo "✅ Build Complete!"
echo "📦 APK path: $APK_OUT"
