#!/usr/bin/env bash
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
font="$root/node_modules/@fontsource/bricolage-grotesque/files/bricolage-grotesque-latin-800-normal.woff"
work="$root/node_modules/.cache/marks"
size=46
sizes="16 32 48 180"
nudge_e="0.6 0"
nudge_g="0 0"
nudge_c="0.4 0"

rm -rf "$work"
mkdir -p "$work/fonts" "$root/marks"
cp "$font" "$work/fonts/"
cat > "$work/fonts.conf" <<CONF
<?xml version="1.0"?>
<!DOCTYPE fontconfig SYSTEM "fonts.dtd">
<fontconfig>
  <dir>$work/fonts</dir>
  <cachedir>$work/cache</cachedir>
</fontconfig>
CONF
export FONTCONFIG_FILE="$work/fonts.conf"

render() {
  sed "s/@ID@/$1/g;s/@LETTER@/$2/;s/@X@/$3/;s/@Y@/$4/;s/@SIZE@/$size/" \
    "$root/marks/source/mark.svg.template" > "$work/$1.svg"
  inkscape --export-text-to-path --export-plain-svg \
    --export-filename="$work/$1.out.svg" "$work/$1.svg"
}

for id in e g c; do
  letter="$(echo "$id" | tr a-z A-Z)"
  render "$id" "$letter" 32 46
  read -r _ bx by bw bh < <(inkscape --query-all "$work/$id.out.svg" | grep -E "^text" | tr ',' ' ')
  nudge="nudge_$id"
  read -r dx dy <<< "${!nudge}"
  x="$(awk -v bx="$bx" -v bw="$bw" -v dx="$dx" 'BEGIN { printf "%.3f", 32 + (32 - (bx + bw / 2)) + dx }')"
  y="$(awk -v by="$by" -v bh="$bh" -v dy="$dy" 'BEGIN { printf "%.3f", 46 + (32 - (by + bh / 2)) + dy }')"
  render "$id" "$letter" "$x" "$y"
  d="$(perl -0ne 'print $1 if /<path\s+d="([^"]+)"/' "$work/$id.out.svg")"
  [ -n "$d" ] || { echo "no letter path for $letter" >&2; exit 1; }
  cat > "$root/marks/$id.svg" <<SVG
<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">
  <defs>
    <linearGradient id="fire-$id" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#ff3d1f"/>
      <stop offset="0.55" stop-color="#ff8a1a"/>
      <stop offset="1" stop-color="#ffd23f"/>
    </linearGradient>
  </defs>
  <rect width="64" height="64" rx="14" fill="url(#fire-$id)"/>
  <path fill="#1a1206" d="$d"/>
</svg>
SVG
  for s in $sizes; do
    inkscape --export-type=png -w "$s" -h "$s" \
      --export-filename="$root/marks/$id-$s.png" "$root/marks/$id.svg"
  done
done
