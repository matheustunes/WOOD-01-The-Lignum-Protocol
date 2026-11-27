#!/bin/sh
# Start logging with shell built-ins before accessing PortMaster, Python or Qt.
case "$0" in */*) PORTS=${0%/*} ;; *) PORTS=. ;; esac
LOG="$PORTS/WOOD-01-inicializacao.log"
if ! { printf 'WOOD-01: inicializador game iniciado\n' > "$LOG"; } 2>/dev/null; then
  LOG=/tmp/WOOD-01-inicializacao.log
  printf 'WOOD-01: pasta ports sem escrita; usando /tmp\n' > "$LOG" 2>/dev/null || :
fi
exec >> "$LOG" 2>&1
printf '\nlauncher=%s\ncwd=%s\n' "$0" "$PWD"
for candidate in "$PORTS" /roms/ports /roms2/ports /storage/roms/ports /storage/roms2/ports; do
  if [ -f "$candidate/wood01/launch.sh" ]; then
    printf 'ports=%s\n' "$candidate"
    /bin/sh "$candidate/wood01/launch.sh" game "$LOG"
    status=$?; printf 'resultado=%s\n' "$status"; exit "$status"
  fi
done
printf 'ERRO: wood01/launch.sh nao encontrado ao lado deste arquivo ou nos caminhos conhecidos.\n'
exit 1
