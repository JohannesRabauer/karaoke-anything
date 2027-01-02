#!/usr/bin/env bash
# Builds dist/Karaoke-Anything.exe and the zip. Runs in Git Bash on Windows and needs Go.
set -euo pipefail
cd "$(dirname "$0")/.."
UV_VERSION=0.14.0
VERSION=$(sed -n 's/^version = "\(.*\)"/\1/p' pyproject.toml)
base="https://github.com/astral-sh/uv/releases/download/$UV_VERSION"
dir=dist/Karaoke-Anything

rm -rf dist
mkdir -p "$dir"
git archive HEAD -- app.py pipeline.py lyrics.py align.py mend.py beats.py notes.py picture.py turns.py work.py static pyproject.toml uv.lock start.bat start-party.bat README.md LICENSE | tar -x -C "$dir"
(
  cd dist
  curl -sSfLO "$base/uv-x86_64-pc-windows-msvc.zip"
  curl -sSfLO "$base/uv-x86_64-pc-windows-msvc.zip.sha256"
  sha256sum -c uv-x86_64-pc-windows-msvc.zip.sha256
  "$SYSTEMROOT/System32/tar.exe" -xf uv-x86_64-pc-windows-msvc.zip -C Karaoke-Anything uv.exe
  rm uv-x86_64-pc-windows-msvc.zip*
)
curl -sSfL "https://raw.githubusercontent.com/astral-sh/uv/$UV_VERSION/LICENSE-MIT" -o "$dir/uv-LICENSE.txt"

# The .exe carries the same files and unpacks them when it starts.
cd launcher
go run ./pack ../dist/Karaoke-Anything payload.zip ""
go run github.com/tc-hib/go-winres@v0.3.3 simply --arch amd64 --icon ../site/icon.png --manifest cli \
  --product-name "Karaoke Anything" --file-description "Karaoke Anything" --original-filename Karaoke-Anything.exe \
  --copyright "Johannes Rabauer, MIT licence" --product-version "$VERSION" --file-version "$VERSION"
GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o ../dist/Karaoke-Anything.exe .
go run ./pack ../dist/Karaoke-Anything "../dist/Karaoke-Anything-v$VERSION-windows.zip" Karaoke-Anything/
rm -r ../dist/Karaoke-Anything
ls -l ../dist
