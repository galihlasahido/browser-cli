. "$(dirname "$0")/../lib.sh"
buka index.html
masuk_sebagai "valid@contoh.id" "cukupPanjang1"
browser expect --selector "#kirim" --enabled
browser type "Email" "" --clear >/dev/null
browser expect --selector "#galat-email" --visible --has-text "wajib diisi"
browser expect --selector "#kirim" --disabled
