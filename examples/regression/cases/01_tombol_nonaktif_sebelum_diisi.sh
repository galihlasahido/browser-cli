. "$(dirname "$0")/../lib.sh"
buka index.html
browser expect --title "Masuk"
browser expect --selector "#kirim" --disabled
browser expect --selector "#email" --value "" --attr required
browser expect --selector "#galat-email" --visible --not
browser expect --selector "#halaman-beranda" --visible --not
