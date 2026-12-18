. "$(dirname "$0")/../lib.sh"
buka index.html
masuk_sebagai "admin@contoh.id" "Rahasia123"
kirim_form
browser expect --text "Selamat datang"
browser click --text "Keluar" >/dev/null
browser expect --selector "#halaman-masuk" --visible
browser expect --selector "#sandi" --value ""
browser expect --selector "#kirim" --disabled
browser expect --url "*#masuk"
