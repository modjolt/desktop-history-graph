#!/usr/bin/env bash
# Changes made only for the downloadable build, on top of the mod's patch. Run in GitHub Desktop's source folder.
#  - its own name and bundle id, so it installs next to GitHub Desktop and keeps its own settings
#  - a neutral icon instead of GitHub's logos (the MIT licence does not cover GitHub's trademarks)
#  - usage stats are never sent: this is not GitHub's build
# Updates stay off: the build uses the "development" release channel, which never checks for updates.
set -euo pipefail
icons=$1
node -e '
const fs = require("fs"), f = "app/package.json", p = JSON.parse(fs.readFileSync(f, "utf8"));
p.productName = "Desktop History Graph"; p.bundleID = "io.github.modjolt.desktop-history-graph";
fs.writeFileSync(f, JSON.stringify(p, null, 2) + "\n");'
sed -i.bak "s/return 'GitHubDesktop'/return 'DesktopHistoryGraph'/" script/dist-info.ts
grep -q "return 'DesktopHistoryGraph'" script/dist-info.ts
# never from a "development"-channel build, which this one is
sed -i.bak "s/if (__DEV__ || process.env.TEST_ENV) {/if (__DEV__ || process.env.TEST_ENV || __RELEASE_CHANNEL__ === 'development') {/" app/src/lib/stats/stats-store.ts
grep -q "__RELEASE_CHANNEL__ === 'development') {" app/src/lib/stats/stats-store.ts
rm -f script/dist-info.ts.bak app/src/lib/stats/stats-store.ts.bak
for d in app/static/logos/dev app/static/logos/prod; do
  rm -rf "$d/icon-logo.icon"
  cp "$icons/icon-logo.ico" "$icons/icon-logo-legacy.icns" "$d/"
  if [ "$(uname -s)" = Darwin ]; then
    t=$(mktemp -d)
    xcrun actool "$icons/Icons.xcassets" --compile "$t" --platform macosx --minimum-deployment-target 12.0 \
      --app-icon icon-logo --output-partial-info-plist "$t/partial.plist" --output-format human-readable-text
    test -s "$t/Assets.car" || { echo "actool made no Assets.car"; ls -la "$t"; exit 1; }
    cp "$t/Assets.car" "$d/Assets.car"
  else
    : > "$d/Assets.car"  # only macOS reads it; the build wants the file to exist
  fi
done
cp "$icons/logo-64x64@2x.png" app/static/common/logo-64x64@2x.png
cp "$icons/logo-64x64@2x.png" app/static/common/windows-logo-64x64@2x.png
cp "$icons/icon-logo.png" app/static/linux/icon-logo.png
rm -f app/static/logos/win32-installer-splash.gif
echo "release-only changes made"
