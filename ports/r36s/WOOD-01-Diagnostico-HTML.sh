#!/bin/sh
case "$0" in */*) PORTS=${0%/*} ;; *) PORTS=. ;; esac
LOG="$PORTS/WOOD-01-html-inicializacao.log"
if ! { printf 'WOOD-01 diagnostico HTML iniciado\n' > "$LOG"; } 2>/dev/null; then
  LOG=/tmp/WOOD-01-html-inicializacao.log
  printf 'WOOD-01: pasta ports sem escrita; usando /tmp\n' > "$LOG" 2>/dev/null || :
fi
exec >> "$LOG" 2>&1
printf 'arquivo=%s cwd=%s\n' "$0" "$PWD"
for candidate in "$PORTS" /roms/ports /roms2/ports /storage/roms/ports /storage/roms2/ports; do
  if [ -f "$candidate/wood01/launch.sh" ]; then
    /bin/sh "$candidate/wood01/launch.sh" htmlcheck "$LOG"
    status=$?; printf 'resultado=%s\n' "$status"; exit "$status"
  fi
done
printf 'ERRO: wood01/launch.sh nao encontrado.\n'; exit 1
