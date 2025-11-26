#!/usr/bin/env bash
set -euo pipefail

# ===========================
# Android Release Build Script
# - می‌سازه: AAB + APK ریلیز
# - از ./.env.android می‌خوانَد (در صورت وجود)
# - خروجی: dist/android/<timestamp>/
# ===========================

# بارگذاری .env.android (اختیاری)
if [[ -f ".env.android" ]]; then
  set -a
  # shellcheck disable=SC1091
  source ".env.android"
  set +a
fi

MODULE_NAME="${MODULE_NAME:-app}"
OUT_BASE="dist/android"
TS="$(date +%Y%m%d-%H%M)"
OUT_DIR="$OUT_BASE/$TS"
GRADLEW="./gradlew"

# نمایش خلاصه
echo "🚀  Android Release Build"
echo "📦  Module: $MODULE_NAME"
echo "📂  Out:    $OUT_DIR"

# پیش‌نیازها
command -v java >/dev/null 2>&1 || { echo "❌ Java not found"; exit 1; }
[[ -x "$GRADLEW" ]] || { echo "❌ gradlew not found. Run from project root."; exit 1; }

# متغیرهای امضا
: "${RELEASE_STORE_FILE:?Set RELEASE_STORE_FILE (or put in .env.android)}"
: "${RELEASE_STORE_PASSWORD:?Set RELEASE_STORE_PASSWORD (or put in .env.android)}"
: "${RELEASE_KEY_ALIAS:?Set RELEASE_KEY_ALIAS (or put in .env.android)}"
: "${RELEASE_KEY_PASSWORD:?Set RELEASE_KEY_PASSWORD (or put in .env.android)}"

[[ -f "$RELEASE_STORE_FILE" ]] || { echo "❌ keystore not found: $RELEASE_STORE_FILE"; exit 1; }

mkdir -p "$OUT_DIR"

# پاک‌سازی
echo "🧹  gradle clean..."
"$GRADLEW" clean --no-daemon

# ساخت AAB
echo "🧱  bundleRelease (AAB)..."
"$GRADLEW" ":$MODULE_NAME:bundleRelease" --no-daemon \
  -Porg.gradle.jvmargs="-Xmx2g" \
  -Pandroid.injected.signing.store.file="$RELEASE_STORE_FILE" \
  -Pandroid.injected.signing.store.password="$RELEASE_STORE_PASSWORD" \
  -Pandroid.injected.signing.key.alias="$RELEASE_KEY_ALIAS" \
  -Pandroid.injected.signing.key.password="$RELEASE_KEY_PASSWORD"

# ساخت APK
echo "📦  assembleRelease (APK)..."
"$GRADLEW" ":$MODULE_NAME:assembleRelease" --no-daemon \
  -Porg.gradle.jvmargs="-Xmx2g" \
  -Pandroid.injected.signing.store.file="$RELEASE_STORE_FILE" \
  -Pandroid.injected.signing.store.password="$RELEASE_STORE_PASSWORD" \
  -Pandroid.injected.signing.key.alias="$RELEASE_KEY_ALIAS" \
  -Pandroid.injected.signing.key.password="$RELEASE_KEY_PASSWORD"

# کپی خروجی‌ها
AAB_PATH="$(find "$MODULE_NAME/build/outputs/bundle/release" -type f -name '*.aab' | head -n1 || true)"
APK_PATH="$(find "$MODULE_NAME/build/outputs/apk/release"   -type f -name '*.apk' | head -n1 || true)"

if [[ -n "${AAB_PATH:-}" ]]; then
  cp -f "$AAB_PATH" "$OUT_DIR/app-release.aab"
fi
if [[ -n "${APK_PATH:-}" ]]; then
  cp -f "$APK_PATH" "$OUT_DIR/app-release.apk"
fi

echo "🧾  Outputs:"
[[ -f "$OUT_DIR/app-release.aab" ]] && { echo " • $OUT_DIR/app-release.aab"; sha256sum "$OUT_DIR/app-release.aab" | awk '{print "   SHA256:",$1}'; ls -lh "$OUT_DIR/app-release.aab" | awk '{print "   Size:",$5}'; }
[[ -f "$OUT_DIR/app-release.apk" ]] && { echo " • $OUT_DIR/app-release.apk"; sha256sum "$OUT_DIR/app-release.apk" | awk '{print "   SHA256:",$1}'; ls -lh "$OUT_DIR/app-release.apk" | awk '{print "   Size:",$5}'; }

# verify (اختیاری)
if command -v apksigner >/dev/null 2>&1 && [[ -f "$OUT_DIR/app-release.apk" ]]; then
  echo "🔐  apksigner verify:"
  apksigner verify --print-certs "$OUT_DIR/app-release.apk" || true
fi

echo "✅  Done. Artifacts in: $OUT_DIR"
