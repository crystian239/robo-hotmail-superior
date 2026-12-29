#!/bin/bash
set -e
cd "$(dirname "$0")"
export JAVA_HOME="$HOME/workspace/tools/jdk-17"
export PATH="$JAVA_HOME/bin:$PATH"
SDK="$HOME/workspace/tools/android-sdk"
BT="$SDK/build-tools/34.0.0"
ANDROID_JAR="$SDK/platforms/android-34/android.jar"
rm -rf build/classes build/dex build/res.zip build/unsigned.apk build/aligned.apk
mkdir -p build/classes build/dex
find src -name '*.java' > build/sources.txt
javac -encoding UTF-8 -source 8 -target 8 -cp "$ANDROID_JAR" -d build/classes @build/sources.txt
"$BT/d8" --lib "$ANDROID_JAR" --min-api 24 --output build/dex $(find build/classes -name '*.class')
"$BT/aapt2" compile --dir res -o build/res.zip
"$BT/aapt2" link -o build/unsigned.apk -I "$ANDROID_JAR" --manifest AndroidManifest.xml -A assets build/res.zip
(cd build/dex && zip -q ../unsigned.apk classes.dex)
"$BT/zipalign" -f 4 build/unsigned.apk build/aligned.apk
if [ ! -f robo.keystore ]; then
  keytool -genkeypair -keystore robo.keystore -alias robo -keyalg RSA -keysize 2048 -validity 10000 -storepass ${ROBO_KEYSTORE_PASS:?defina ROBO_KEYSTORE_PASS} -keypass ${ROBO_KEYSTORE_PASS:?defina ROBO_KEYSTORE_PASS} -dname "CN=Robo Hotmail Superior, O=Crystian, C=BR"
fi
mkdir -p "$HOME/workspace/your_files"
"$BT/apksigner" sign --ks robo.keystore --ks-pass pass:${ROBO_KEYSTORE_PASS:?defina ROBO_KEYSTORE_PASS} --key-pass pass:${ROBO_KEYSTORE_PASS:?defina ROBO_KEYSTORE_PASS} --out "$HOME/workspace/your_files/Robo-Hotmail-Superior.apk" build/aligned.apk
"$BT/apksigner" verify --verbose "$HOME/workspace/your_files/Robo-Hotmail-Superior.apk"
"$BT/aapt2" dump badging "$HOME/workspace/your_files/Robo-Hotmail-Superior.apk" | head -5
ls -lh "$HOME/workspace/your_files/Robo-Hotmail-Superior.apk"
