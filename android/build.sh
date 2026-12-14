#!/usr/bin/env bash
# Builds SIC's APKs (unsigned, zip-aligned) with the Android SDK: aapt2 + javac + d8 + zipalign. Runs in GitHub Actions (.github/workflows/android.yml),
# or anywhere with ANDROID_HOME set. Signing happens afterwards (tools/apksign.py, with the key kept outside the repo).
#   bash android/build.sh                -> out/apk/SIC-<version>-unsigned.apk  and  SIC-<version>-compat-unsigned.apk (targets Android 9, for phones that refuse the main one)
set -euo pipefail
cd "$(dirname "$0")/.."
SDK="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}"
[ -n "$SDK" ] || { echo "ANDROID_HOME is not set"; exit 1; }
BT="$(ls -d "$SDK"/build-tools/* | sort -V | tail -1)"
PLAT="$SDK/platforms/android-34/android.jar"
[ -f "$PLAT" ] || PLAT="$(ls "$SDK"/platforms/android-3[4-9]/android.jar | sort -V | tail -1)"
VER="$(grep -o "SIC.version = '[0-9.]*'" src/app/sic/sic-core.js | grep -o "[0-9][0-9.]*[0-9]")"
IFS=. read -r MA MI PA <<< "$VER"
CODE=$(( MA * 10000 + MI * 100 + PA ))
PKG="${SIC_PACKAGE:-com.sicksstars.sic}"
LABEL="${SIC_LABEL:-SIC}"
echo "SIC $VER (code $CODE), package $PKG, build-tools $(basename "$BT"), $(basename "$(dirname "$PLAT")")"
rm -rf build out/apk && mkdir -p build/classes build/dex build/stage/assets out/apk
# the app's web side + Sics's clips -> assets/
cp -a src/app/. build/stage/assets/
mkdir -p build/stage/assets/sic/anim && cp -a src/anim/. build/stage/assets/sic/anim/
# code
javac -nowarn -encoding UTF-8 -source 8 -target 8 -bootclasspath "$PLAT" -classpath "$PLAT" -d build/classes $(find android/java -name '*.java') 2>&1 | grep -v "^warning\|bootstrap class path\|^1 warning\|^[0-9]* warnings" || true
[ -n "$(find build/classes -name '*.class')" ] || { echo "javac failed"; exit 1; }
echo "d8..."
find build/classes -name '*.class' > build/classes.txt
"$BT/d8" --release --min-api 24 --lib "$PLAT" --output build/dex @build/classes.txt || { echo "d8 failed ($?)"; exit 1; }
ls -la build/dex
echo "aapt2..."
# resources
"$BT/aapt2" compile --dir android/res -o build/res.zip || { echo "aapt2 compile failed"; exit 1; }
for T in 34 28; do
  NAME="SIC-$VER"; if [ "$T" = 28 ]; then NAME="SIC-$VER-compat"; fi
  sed -e "s/@PACKAGE@/$PKG/" -e "s/@LABEL@/$LABEL/" -e "s/@VERSION_CODE@/$CODE/" -e "s/@VERSION_NAME@/$VER/" -e "s/@TARGET@/$T/" android/AndroidManifest.xml > build/AndroidManifest.xml
  "$BT/aapt2" link -o build/base.apk -I "$PLAT" --manifest build/AndroidManifest.xml build/res.zip \
     --min-sdk-version 24 --target-sdk-version $T --version-code $CODE --version-name "$VER"
  cp build/base.apk build/u.apk
  (cd build/dex && zip -q -X ../u.apk classes.dex)
  (cd build/stage && zip -q -X -r -n .avif:.webp:.png:.jpg:.jpeg:.mp3:.ogg:.woff2 ../u.apk assets)
  "$BT/zipalign" -f -p 4 build/u.apk "out/apk/$NAME-unsigned.apk"
  rm -f build/u.apk
  ls -la "out/apk/$NAME-unsigned.apk"
done
