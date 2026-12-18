#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

BROWSER_BIN="${BROWSER_BIN:-browser}"
PORT="${PORT:-8790}"
OUT="$PWD/keluaran"
mkdir -p "$OUT/home"

export AGENTS_HOME="$OUT/home" HOME="$OUT/home"
export BASE_URL="http://127.0.0.1:$PORT" REG_PROFILE="regresi" REG_OUT="$OUT"
BIN_DIR="$(dirname "$(command -v "$BROWSER_BIN")")"
export PATH="$BIN_DIR:$PATH"

python3 -m http.server "$PORT" --bind 127.0.0.1 --directory site >/dev/null 2>&1 &
SERVER_PID=$!
disown "$SERVER_PID"
trap 'kill "$SERVER_PID" 2>/dev/null || true; browser stop --profile "$REG_PROFILE" >/dev/null 2>&1 || true; browser stop --service >/dev/null 2>&1 || true' EXIT
browser stop --service >/dev/null 2>&1 || true
for _ in $(seq 1 50); do curl -fs "$BASE_URL/" >/dev/null 2>&1 && break; sleep 0.1; done

browser profiles view "$REG_PROFILE" >/dev/null 2>&1 || browser profiles add "$REG_PROFILE" --browser chrome --headless >/dev/null
browser start --profile "$REG_PROFILE" --task pemanas --url "$BASE_URL/" >/dev/null 2>&1
browser done --task pemanas >/dev/null 2>&1

echo "== Kasus yang harus lulus"
browser test cases --junit "$OUT/hasil.xml" --workers "${WORKERS:-2}" --retries "${RETRIES:-1}" --timeout 60000 || POSITIF_GAGAL=1

echo
echo "== Kasus negatif: setiap skrip harus gagal, membuktikan asersi benar-benar menangkap kesalahan"
NEGATIF="$(browser test cases-negatif --timeout 60000 || true)"
echo "$NEGATIF"
JUMLAH="$(find cases-negatif -name '*.sh' | wc -l | tr -d ' ')"
echo "$NEGATIF" | grep -q "^0 passed, $JUMLAH failed$" || { echo "Ada kasus negatif yang lulus: asersi tidak menangkap kesalahan." >&2; exit 2; }

[ -z "${POSITIF_GAGAL:-}" ] || exit 1
echo
echo "Semua kasus sesuai harapan. Laporan JUnit: $OUT/hasil.xml"
