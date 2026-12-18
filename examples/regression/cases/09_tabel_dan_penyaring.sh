. "$(dirname "$0")/../lib.sh"
buka tabel.html
browser expect --selector "#isi tr" --count 5
browser expect --text "Total: 5 laporan"
browser type "Cari" "Januari" >/dev/null
browser expect --text "Total: 2 laporan"
browser expect --selector "#isi tr:not([hidden])" --count 2
browser expect --matches "Penjualan\s+Januari 2026"
browser type "Cari" "zzz-tidak-ada" >/dev/null
browser expect --selector "#kosong" --visible --has-text "Tidak ada data"
browser expect --selector "#isi tr:not([hidden])" --count 0
browser expect --matches "Total: \d+ laporan"
