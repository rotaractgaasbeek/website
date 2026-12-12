#!/bin/zsh
# Dubbelklik in Finder om de lokale website in je standaardbrowser te openen.
cd -- "${0:A:h}" || exit 1
url='http://127.0.0.1:4173/'

rotaract_bereikbaar() {
  /usr/bin/curl --noproxy '*' -fs --max-time 2 "$url" |
    /usr/bin/grep -Fq '<link rel="canonical" href="https://www.rotaractgaasbeek.be/">'
}

if ! rotaract_bereikbaar; then
  # Finder start met een beperkt zoekpad. Gebruik zo nodig de meegeleverde Node.
  export PATH="$PATH:/opt/homebrew/bin:/usr/local/bin:/Applications/ChatGPT.app/Contents/Resources/cua_node/bin"
  if command -v node >/dev/null; then
    # Zonder de sleutels voor echte boekingen, betalingen of contactberichten.
    /usr/bin/env -i PATH="$PATH" PORT=4173 node scripts/preview.cjs </dev/null >/dev/null 2>&1 &!
    for poging in {1..30}; do
      sleep 0.1
      rotaract_bereikbaar && break
    done
  fi
fi

if rotaract_bereikbaar; then
  open "$url"
else
  if command -v node >/dev/null && node scripts/preview-offline.cjs; then
    open "$PWD/Preview/index.html"
  elif [[ -f "$PWD/Preview/index.html" ]]; then
    open "$PWD/Preview/index.html"
  else
    open "$PWD/index.html"
  fi
fi
