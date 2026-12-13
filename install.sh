#!/bin/bash
# Installs this repo's video skills and the tools they need into a Claude Code cloud session.
# Safe to run repeatedly. Usage: bash install.sh   (run from anywhere)
set -u
HERE="$(cd "$(dirname "$0")" && pwd)"
K=/root/.claude/skills
mkdir -p "$K"

# 1. Skills from this repo (each folder in skills/ becomes a Claude skill)
for d in "$HERE"/skills/*/; do
  n=$(basename "$d"); rm -rf "$K/$n"; cp -r "$d" "$K/$n"
done

# 2. Tools
pip install -q yt-dlp opencv-python-headless || true

# 3. Fonts (Google Fonts, open licence)
F=/usr/local/share/fonts/video; mkdir -p "$F"
G=https://raw.githubusercontent.com/google/fonts/97b86ff6f36da243cc5de16185f9e82eebec2970/ofl
for p in bebasneue/BebasNeue-Regular.ttf anton/Anton-Regular.ttf 'oswald/Oswald%5Bwght%5D.ttf' \
         'inter/Inter%5Bopsz,wght%5D.ttf' youngserif/YoungSerif-Regular.ttf \
         'fraunces/Fraunces%5BSOFT,WONK,opsz,wght%5D.ttf'; do
  out="$F/$(basename "$p" | sed 's/%5B/[/;s/%5D/]/')"
  [ -s "$out" ] || curl -sfL "$G/$p" -o "$out" || true
done
fc-cache -f >/dev/null 2>&1 || true

# 4. Face model for the bobblehead effect (OpenCV YuNet, pinned revision)
M=~/.cache/video-models; mkdir -p "$M"
[ -s "$M/face_detection_yunet_2023mar.onnx" ] || curl -sfL -o "$M/face_detection_yunet_2023mar.onnx" \
  https://huggingface.co/opencv/face_detection_yunet/resolve/3cc26e7f1014a5ee5d74a42acee58bafc9d0a310/face_detection_yunet_2023mar.onnx || true

# 5. HyperFrames caption model (Parakeet) and background-removal model
H="node $K/hyperframes/scripts/plugin-cli.mjs"
if [ -f "$K/hyperframes/scripts/plugin-cli.mjs" ]; then
  (cd /tmp && NODE_USE_ENV_PROXY=1 $H models install parakeet >/dev/null 2>&1) || true
  (cd /tmp && ffmpeg -y -v error -f lavfi -i color=gray:s=64x64 -frames:v 1 w.png \
    && $H remove-background w.png -o w2.png >/dev/null 2>&1; rm -f w.png w2.png) || true
fi
echo "video skills installed: $(ls "$HERE/skills" | tr '\n' ' ')"
