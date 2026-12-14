#!/usr/bin/env bash
# Release the APK for the current version: after a push to main, the "Build APK" workflow puts unsigned APKs on the
# release build-<version>. This downloads them, signs them with SIC's key (never on GitHub), checks the signature, and
# force-pushes them to the branch "apk"; the "Release signed APK" workflow checks them again with Google's apksigner and
# puts them on the release v<version> (https://github.com/clebedzinski/sic/releases).
#   bash tools/release_apk.sh [notes.md]
# The key: /mnt/user-data/outputs/sic-signing/sic-release.p12 + .pass (kept across workspace resets). Cert SHA-256
# f0f22765d22e288284c685e02bca03a026f7c3bdc8afdf59b1208e025beea43c. Without it, no APK can update the installed app.
set -euo pipefail
cd "$(dirname "$0")/.."
KEY="${SIC_KEY_DIR:-/mnt/user-data/outputs/sic-signing}"
[ -f "$KEY/sic-release.p12" ] || { echo "No signing key in $KEY. Stop: don't make a new one without asking Corey (a new key means reinstalling)."; exit 1; }
VER="$(grep -o "SIC.version = '[0-9.]*'" src/app/sic/sic-core.js | grep -o "[0-9][0-9.]*[0-9]")"
W="$(mktemp -d)"; trap 'rm -rf "$W"' EXIT
SHA="$(git log -1 --format=%H -- android src .github/workflows/android.yml)"   # (the last commit that changes the APK)
BUILT="$(curl -sSL "$(gh api "repos/clebedzinski/sic/releases/tags/build-$VER" --jq '.assets[]|select(.name=="built-from.txt")|.browser_download_url')" || true)"
[ "$BUILT" = "$SHA" ] || { echo "build-$VER was made from ${BUILT:-nothing}, not $SHA. Wait for the Build APK workflow (gh run list --workflow android.yml)."; exit 1; }
for n in "SIC-$VER" "SIC-$VER-compat"; do
  curl -sSL -o "$W/$n-unsigned.apk" "$(gh api "repos/clebedzinski/sic/releases/tags/build-$VER" --jq ".assets[]|select(.name==\"$n-unsigned.apk\")|.browser_download_url")"
  python3 tools/apksign.py sign "$KEY/sic-release.p12" "$KEY/sic-release.pass" "$W/$n-unsigned.apk" "$W/$n.apk"
  python3 tools/apksign.py verify "$W/$n.apk"
  rm "$W/$n-unsigned.apk"
done
mkdir -p "$W/b/.github/workflows" && cd "$W/b" && git init -q -b apk
mv ../*.apk . && echo "$VER" > version.txt && cp "$OLDPWD/.github/workflows/apk-release.yml" .github/workflows/
if [ -n "${1:-}" ]; then cp "$OLDPWD/$1" notes.md; else printf 'SIC %s for Android (com.sicksstars.sic). Install SIC-%s.apk; the -compat one only if a phone refuses it.\n\nSigning certificate SHA-256: f0f22765d22e288284c685e02bca03a026f7c3bdc8afdf59b1208e025beea43c\n' "$VER" "$VER" > notes.md; fi
git add -A && git -c user.name=Claude -c user.email=noreply@anthropic.com commit -q -m "SIC $VER signed APKs (from $SHA)

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01GKqewmqUGEfYpTSBS3SLfE"
git remote add origin "$(cd "$OLDPWD" && git remote get-url origin)"
git push -q -f origin apk
echo "pushed SIC $VER to the apk branch; the Release signed APK workflow puts it on v$VER"
