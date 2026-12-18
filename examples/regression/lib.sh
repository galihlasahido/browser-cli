set -euo pipefail

BASE="${BASE_URL:?run through run.sh, or set BASE_URL}"
PROFIL="${REG_PROFILE:?run through run.sh, or set REG_PROFILE}"

buka() {
  browser start --profile "$PROFIL" --url "$BASE/$1" >/dev/null 2>&1
}

selesai() {
  browser done >/dev/null 2>&1 || true
}
trap selesai EXIT

masuk_sebagai() {
  browser type "Email" "$1" --clear >/dev/null
  browser type "Password" "$2" --clear >/dev/null
}

kirim_form() {
  browser click --text "Masuk" --no-wait >/dev/null
}

konsol_bersih() {
  local konsol galat
  konsol="$(browser console --level error 2>&1)"
  galat="$(browser errors 2>&1)"
  [ "$konsol" = "No console logs" ] || { echo "Console errors: $konsol" >&2; return 1; }
  [ "$galat" = "No errors" ] || { echo "Page errors: $galat" >&2; return 1; }
}
