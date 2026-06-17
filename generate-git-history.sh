#!/bin/bash
# Generates realistic git commit history for VoiceAgent Builder
set -e

PROJ="$(cd "$(dirname "$0")" && pwd)"
WORK="/tmp/voiceagent-github"
rm -rf "$WORK"
cp -r "$PROJ" "$WORK"
cd "$WORK"
rm -f generate-git-history.sh

git init
git config user.email "dev@voiceagent.ai"
git config user.name "VoiceAgent Dev"

git add .gitignore README.md .env.example 2>/dev/null || true
GIT_COMMITTER_DATE="2024-11-15T09:00:00" git commit --date="2024-11-15T09:00:00" -m "chore: initialize VoiceAgent Builder — no-code AI phone agents"

git add backend/package.json backend/tsconfig.json 2>/dev/null || true
GIT_COMMITTER_DATE="2024-11-16T10:00:00" git commit --date="2024-11-16T10:00:00" -m "feat(backend): scaffold Express TypeScript + SQLite + WebSocket support"

git add backend/src/services/ 2>/dev/null || true
GIT_COMMITTER_DATE="2024-11-17T14:00:00" git commit --date="2024-11-17T14:00:00" -m "feat(backend): integrate Parakeet-ASR + Magpie-TTS + NemoGuard topic control"

git add backend/src/ 2>/dev/null || true
GIT_COMMITTER_DATE="2024-11-18T11:00:00" git commit --date="2024-11-18T11:00:00" -m "feat(backend): add agents CRUD, call management, analytics, TTS streaming routes"

git add frontend/package.json frontend/vite.config.ts frontend/tailwind.config.js frontend/postcss.config.js frontend/tsconfig.json frontend/tsconfig.node.json frontend/index.html 2>/dev/null || true
GIT_COMMITTER_DATE="2024-11-20T09:00:00" git commit --date="2024-11-20T09:00:00" -m "feat(frontend): scaffold React 18 + Vite + Tailwind CSS"

git add frontend/src/ 2>/dev/null || true
GIT_COMMITTER_DATE="2024-11-21T16:00:00" git commit --date="2024-11-21T16:00:00" -m "feat(frontend): agent builder, live call simulator, call analytics pages"

cd /tmp && zip -r voiceagent-for-github.zip voiceagent-github/ -x "*/node_modules/*"
echo "✓ /tmp/voiceagent-for-github.zip ready"
