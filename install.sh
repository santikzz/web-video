#!/bin/sh
# Installs the web-video CLI from this folder and links the skill into Claude Code.
# Edits in this folder apply at once: nothing is copied.
set -e
cd "$(dirname "$0")"

for tool in node npm ffmpeg; do
  command -v "$tool" >/dev/null || { echo "$tool is missing. On macOS: brew install node ffmpeg"; exit 1; }
done

npm install
npm install --prefix remotion
npm link
npx playwright install chromium

mkdir -p "$HOME/.claude/skills"
ln -sfn "$PWD/skills/web-video" "$HOME/.claude/skills/web-video"

command -v uv >/dev/null || echo "Optional, for the natural voice (provider qwen3): brew install uv"
echo "Done. Try: cd examples/signup && web-video make flows/signup.mjs"
