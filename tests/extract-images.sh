#!/bin/bash
# Uso: extract-images.sh archivo.docx directorio_destino
set -e
DOCX="$1"; OUT="$2"; TMP="$(mktemp -d)"
unzip -q -o "$DOCX" 'word/media/*' -d "$TMP"
mkdir -p "$OUT"
i=1
for n in portada ciclo g1 mitosis checkpoints regulacion; do
  cp "$TMP/word/media/image$i.png" "$OUT/$n.png"; i=$((i+1))
done
rm -rf "$TMP"
