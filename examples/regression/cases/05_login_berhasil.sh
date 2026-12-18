. "$(dirname "$0")/../lib.sh"
buka index.html
masuk_sebagai "admin@contoh.id" "Rahasia123"
kirim_form
browser expect --text "Selamat datang, admin@contoh.id"
browser expect --title "Beranda"
browser expect --url "*#beranda"
browser expect --selector "#halaman-masuk" --visible --not
browser expect --selector "#keluar" --visible --enabled
