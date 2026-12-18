. "$(dirname "$0")/../lib.sh"
buka index.html
masuk_sebagai "valid@contoh.id" "pendek"
browser expect --selector "#galat-sandi" --visible --has-text "minimal 8 karakter"
browser type "Password" "cukupPanjang1" --clear >/dev/null
browser expect --selector "#galat-sandi" --visible --not
