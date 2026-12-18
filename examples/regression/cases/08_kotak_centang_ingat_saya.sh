. "$(dirname "$0")/../lib.sh"
buka index.html
browser expect --selector "#ingat" --attr type=checkbox
browser expect --selector "#ingat" --checked --not
browser click --text "Ingat saya" >/dev/null
browser expect --selector "#ingat" --checked
browser click --text "Ingat saya" >/dev/null
browser expect --selector "#ingat" --checked --not
