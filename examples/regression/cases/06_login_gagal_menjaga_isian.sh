. "$(dirname "$0")/../lib.sh"
buka index.html
masuk_sebagai "admin@contoh.id" "SalahSandi99"
kirim_form
browser expect --selector "#galat-form" --visible --has-text "Email atau password salah"
browser expect --title "Masuk"
browser expect --selector "#email" --value "admin@contoh.id"
browser expect --url "#beranda" --not
