#!/usr/bin/env bash
# Export the checked-in Breakwing master at each target device density.
# Requires ImageMagick 7. Run with bash scripts/build-launcher-icons.sh.
set -euo pipefail
cd "$(dirname "$0")/.."
icon=public/pwa-512x512.png
[[ "$(magick identify -format '%wx%h' "$icon")" == 512x512 ]]
export_png() {
  magick "$icon" -resize "$1" -strip "PNG24:$2"
}
export_png 192 public/pwa-192x192.png
export_png 180 public/apple-touch-icon.png
for spec in mdpi:48 hdpi:72 xhdpi:96 xxhdpi:144 xxxhdpi:192; do
  dir="android/app/src/main/res/mipmap-${spec%:*}"
  side=${spec#*:}
  frame=$((side * 9 / 4))
  # Android's adaptive mask shows the inner 72dp of a 108dp foreground.
  art=$((side * 11 / 8))
  export_png "$side" "$dir/ic_launcher.png"
  magick "$icon" \( +clone -fill black -colorize 100 -fill white -draw 'circle 255.5,255.5 255.5,0' \) \
    -alpha off -compose CopyOpacity -composite -resize "$side" -strip "PNG32:$dir/ic_launcher_round.png"
  magick "$icon" -resize "$art" -gravity center -background none -extent "${frame}x${frame}" \
    -strip "PNG32:$dir/ic_launcher_foreground.png"
done
