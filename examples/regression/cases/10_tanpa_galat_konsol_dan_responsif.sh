. "$(dirname "$0")/../lib.sh"
buka index.html
browser expect --no-console-errors
browser expect --selector "#menu" --visible --not
browser set device "iPhone 14" >/dev/null
browser expect --selector "#menu" --visible
browser expect --selector "nav.utama" --visible --not
mkdir -p "${REG_OUT:-.}/tangkapan"
browser screenshot -o "${REG_OUT:-.}/tangkapan/ponsel.png" >/dev/null
test -s "${REG_OUT:-.}/tangkapan/ponsel.png"
