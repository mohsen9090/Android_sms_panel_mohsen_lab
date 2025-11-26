#!/usr/bin/env bash
set -euo pipefail

STORE_FILE="${1:-release-keystore.jks}"
ALIAS="${2:-lab_release}"
STORE_PASS="${3:-CHANGE_ME}"
KEY_PASS="${4:-CHANGE_ME}"

echo "🔐 Generating keystore → $STORE_FILE (alias=$ALIAS)"
keytool -genkeypair -v \
  -keystore "$STORE_FILE" \
  -alias "$ALIAS" \
  -keyalg RSA -keysize 2048 -validity 9125 \
  -storepass "$STORE_PASS" -keypass "$KEY_PASS" \
  -dname "CN=Lab,O=YourOrg,L=City,ST=State,C=IR"

echo "✅ Keystore created: $STORE_FILE"
echo "ℹ️  Update .env.android with:"
echo "RELEASE_STORE_FILE=$(realpath "$STORE_FILE")"
echo "RELEASE_STORE_PASSWORD=$STORE_PASS"
echo "RELEASE_KEY_ALIAS=$ALIAS"
echo "RELEASE_KEY_PASSWORD=$KEY_PASS"
