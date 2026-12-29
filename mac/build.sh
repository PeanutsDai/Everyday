#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
export COPYFILE_DISABLE=1
work=$(mktemp -d "$PWD/.mac-build.XXXXXX")
app="$work/Everyday.app"
res="$app/Contents/Resources"
bin="$app/Contents/MacOS"
icons="$work/Everyday.iconset"
mkdir -p "$bin" "$res/web/assets" "$icons" release
node_modules/.bin/tsc
node_modules/.bin/vite build --mode mac --base ./ --outDir "$work/site" >/dev/null
cp mac/Info.plist "$app/Contents/"
cp "$work/site/assets/"*.{css,js} "$res/web/assets/"
cp public/192.png "$res/web/"
sed -E 's/type="module" crossorigin/defer/;s/ crossorigin//g;s/<link rel="(manifest|apple-touch-icon|icon)"[^>]*>//g' "$work/site/index.html" > "$res/web/index.html"
for n in 16 32 128 256 512; do
 sips -z "$n" "$n" everyday-icon.png --out "$icons/icon_${n}x${n}.png" >/dev/null
 sips -z "$((2*n))" "$((2*n))" everyday-icon.png --out "$icons/icon_${n}x${n}@2x.png" >/dev/null
done
node mac/icon.mjs "$icons" "$res/Everyday.icns"
clang -arch x86_64 -arch arm64 -mmacosx-version-min=13.0 -fobjc-arc -Os -framework Cocoa -framework WebKit -lsqlite3 mac/main.m -o "$bin/Everyday"
codesign -s - --timestamp=none "$app"
codesign --verify --strict "$app"
if [ -e release/Everyday.app ]; then mv release/Everyday.app "$work/previous.app"; fi
mv "$app" release/
ditto -c -k --norsrc --noextattr --keepParent release/Everyday.app release/Everyday-Mac.zip
unzip -Z1 release/Everyday-Mac.zip
