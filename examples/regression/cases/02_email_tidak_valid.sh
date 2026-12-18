. "$(dirname "$0")/../lib.sh"
buka index.html
browser type "Email" "bukan-email" >/dev/null
browser type "Password" "RahasiaPanjang1" >/dev/null
browser expect --selector "#galat-email" --visible --has-text "Format email tidak valid"
browser expect --selector "#kirim" --enabled
browser type "Email" "valid@contoh.id" --clear >/dev/null
browser expect --selector "#galat-email" --visible --not
browser expect --selector "#email" --value "valid@contoh.id"
