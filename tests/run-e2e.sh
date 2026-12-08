#!/bin/sh
# End-to-end test on a fresh Ubuntu 24.04 container, as a normal user, against a local dist/ (or HERDR_FG_BASE).
#   tests/run-e2e.sh [path/to/opencode/auth.json]
# Only the OpenRouter entry of auth.json is copied, to a temp dir deleted afterwards.
set -eu
HERE=$(cd "$(dirname "$0")/.." && pwd)
AUTH=${1:-$HOME/.local/share/opencode/auth.json}
work=$(mktemp -d); chmod 700 "$work"; srv=""
trap 'rm -rf "$work"; [ -n "$srv" ] && kill "$srv" 2>/dev/null || true' EXIT
python3 -c "import json,sys;d=json.load(open(sys.argv[1]));json.dump({'openrouter':d['openrouter']},open(sys.argv[2],'w'))" "$AUTH" "$work/auth.json"
printf '{"model":"openrouter/z-ai/glm-5.3-flash","small_model":"openrouter/z-ai/glm-5.3-flash"}\n' > "$work/opencode.json"
cp "$HERE/tests/e2e-linux.sh" "$work/test.sh"; chmod 600 "$work"/*.json
[ -f "$HERE/dist/version" ] || "$HERE/build.sh"
( cd "$HERE/dist" && exec python3 -m http.server 5799 --bind 127.0.0.1 >/dev/null 2>&1 ) & srv=$!
sleep 1
docker run --rm --network host -v "$work:/e2e" ubuntu:24.04 bash -c "apt-get update -qq && DEBIAN_FRONTEND=noninteractive apt-get install -y -qq curl ca-certificates git zsh >/dev/null 2>&1 && su - ubuntu -c 'HERDR_FG_BASE=${HERDR_FG_BASE:-http://127.0.0.1:5799} sh /e2e/test.sh'"
