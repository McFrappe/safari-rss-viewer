#!/bin/bash
# Builds "build/Safari RSS Viewer.app" (ad-hoc signed).
# Usage: ./build.sh [install]
set -euo pipefail
cd "$(dirname "$0")"

NAME="Safari RSS Viewer"
DERIVED="build/DerivedData"
PRODUCT="$DERIVED/Build/Products/Release/$NAME.app"
APP="build/$NAME.app"

if ! xcodebuild -version >/dev/null 2>&1; then
  export DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer
fi
LSREGISTER=/System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister

xcodebuild -project "$NAME.xcodeproj" -scheme "$NAME" -configuration Release -quiet \
  -derivedDataPath "$DERIVED" \
  CODE_SIGN_STYLE=Manual CODE_SIGN_IDENTITY=- DEVELOPMENT_TEAM= \
  ${VERSION:+MARKETING_VERSION="$VERSION"} \
  build

# macOS registers every copy of the app, and Safari then lists the extension once per copy.
"$LSREGISTER" -u "$PRODUCT" 2>/dev/null || true
rm -rf "$APP"
ditto "$PRODUCT" "$APP"
echo "Built $APP"

# `./build.sh install` also replaces the copy in /Applications and opens it.
if [ "${1:-}" = "install" ]; then
  DEST="/Applications/$NAME.app"
  pkill -x "$NAME" || true
  rm -rf "$DEST"
  ditto "$APP" "$DEST"
  "$LSREGISTER" -u "$APP" 2>/dev/null || true
  open "$DEST"
  echo "Installed $DEST"
fi
