#!/bin/sh
# Starts the karaoke server and opens the browser. "./start.sh --lan" lets phones on your Wi-Fi join.
cd "$(dirname "$0")" || exit 1
export KARAOKE_HOME="${KARAOKE_HOME:-$HOME/.karaoke}"
export UV_PROJECT_ENVIRONMENT="$KARAOKE_HOME/venv"
command -v uv >/dev/null || { echo "uv is missing, see https://docs.astral.sh/uv/"; exit 1; }
exec uv run --frozen python app.py --open "$@"
