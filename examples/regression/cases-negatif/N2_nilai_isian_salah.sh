. "$(dirname "$0")/../lib.sh"
buka index.html
browser type "Email" "a@contoh.id" >/dev/null
browser expect --selector "#email" --value "b@contoh.id" --timeout 600
