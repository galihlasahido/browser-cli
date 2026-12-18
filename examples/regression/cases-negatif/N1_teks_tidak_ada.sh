. "$(dirname "$0")/../lib.sh"
buka index.html
browser expect --text "Teks yang sengaja tidak ada" --timeout 600
