#!/bin/sh
MODE=${1:-diagnostic}
ulimit -c 0 2>/dev/null || :
PARENT_LOG=${2:-/tmp/WOOD-01-inicializacao.log}
case "$0" in */*) ROOT=${0%/*} ;; *) ROOT=. ;; esac
ROOT=$(CDPATH= cd -- "$ROOT" && pwd -P) || exit 1
RUN_ID="$(date +%Y%m%d-%H%M%S 2>/dev/null)-$$"
LOG="$ROOT/logs/wood01-$MODE-$RUN_ID.log"
if ! mkdir -p "$ROOT/logs" 2>/dev/null || ! { printf 'WOOD-01 launch.sh: inicio\n' > "$LOG"; } 2>/dev/null; then
  LOG="$PARENT_LOG"
  printf 'ERRO: nao foi possivel criar log individual; usando log inicial.\n' >> "$LOG" 2>/dev/null || exit 1
fi
printf 'log detalhado=%s\n' "$LOG" >> "$PARENT_LOG" 2>/dev/null || :
exec >> "$LOG" 2>&1
printf 'modo=%s script=%s cwd=%s PATH=%s\n' "$MODE" "$0" "$PWD" "$PATH"
printf '\n--- sistema ---\n'
date 2>&1 || :
uname -a 2>&1 || :
cat /etc/os-release 2>&1 || :
printf '\n--- arquitetura e libc ---\n'
uname -m 2>&1 || :
getconf GNU_LIBC_VERSION 2>&1 || :
printf '\n--- pontos de montagem ---\n'
cat /proc/mounts 2>&1 || :
printf '\n--- caminhos e permissoes ---\n'
id 2>&1 || :
ls -ld "$ROOT" "$ROOT/.." /roms/ports /roms2/ports /storage/roms/ports /storage/roms2/ports 2>&1 || :
ls -l "$ROOT/launch.sh" "$ROOT/browser.py" "$ROOT/game/index.html" "$ROOT/diagnostic/index.html" 2>&1 || :
printf '\n--- comandos e bibliotecas disponiveis ---\n'
for tool in sh bash python3 chromium chromium-browser qmake ldconfig; do command -v "$tool" 2>&1 || printf 'AUSENTE: %s\n' "$tool"; done
if command -v ldconfig >/dev/null 2>&1; then ldconfig -p 2>&1 | grep -Ei 'Qt5WebEngine|Qt5Core|libEGL|libGLES|libpulse|libasound|libc\.so' || :; fi
for dir in /usr/lib/aarch64-linux-gnu /usr/lib /lib/aarch64-linux-gnu; do
  for lib in "$dir"/libQt5WebEngineCore.so* "$dir"/libEGL.so* "$dir"/libGLESv2.so*; do [ ! -e "$lib" ] || ls -l "$lib" 2>&1; done
done
printf '\n--- verificacao de runtime ---\n'
if [ "$(uname -m 2>/dev/null)" != "aarch64" ]; then printf 'ERRO: arquitetura esperada aarch64.\n'; exit 1; fi
if ! command -v python3 >/dev/null 2>&1; then printf 'ERRO: interpretador python3 do sistema nao encontrado.\n'; exit 1; fi
python3 -V 2>&1 || :
RUNTIME="$ROOT/runtime"
if [ ! -d "$RUNTIME/usr/lib/python3/dist-packages/PyQt5" ]; then
  printf 'ERRO: runtime PyQt5 local ausente ou incompleto.\n'; exit 1
fi
export PYTHONPATH="$RUNTIME/usr/lib/python3/dist-packages${PYTHONPATH:+:$PYTHONPATH}"
export LD_LIBRARY_PATH="$RUNTIME/usr/lib/aarch64-linux-gnu${LD_LIBRARY_PATH:+:$LD_LIBRARY_PATH}"
export QT_PLUGIN_PATH="$RUNTIME/usr/lib/aarch64-linux-gnu/qt5/plugins"
export QTWEBENGINE_RESOURCES_PATH="$RUNTIME/usr/share/qt5/resources"
export QTWEBENGINE_LOCALES_PATH="$RUNTIME/usr/share/qt5/translations/qtwebengine_locales"
ORIGINAL_WEBENGINE="$RUNTIME/usr/lib/aarch64-linux-gnu/qt5/libexec/QtWebEngineProcess"
XDG_PRIVATE=
child=
cleanup() {
  case "$child" in
    ''|*[!0-9]*) : ;;
    *) if [ -x /bin/kill ]; then
         if /bin/kill -TERM -- "-$child" 2>/dev/null; then sleep 1; /bin/kill -KILL -- "-$child" 2>/dev/null || :; fi
       else kill -TERM "-$child" 2>/dev/null || :; fi ;;
  esac
  case "$XDG_PRIVATE" in /tmp/wood01-xdg.*) rm -rf "$XDG_PRIVATE" ;; esac
}
trap cleanup 0
trap 'exit 143' TERM
trap 'exit 130' INT
XDG_PRIVATE=$(mktemp -d /tmp/wood01-xdg.XXXXXX) || { printf 'ERRO: mktemp falhou para XDG_RUNTIME_DIR.\n'; exit 1; }
chmod 700 "$XDG_PRIVATE" || { printf 'ERRO: nao foi possivel definir permissoes 0700 em %s.\n' "$XDG_PRIVATE"; exit 1; }
export XDG_RUNTIME_DIR="$XDG_PRIVATE"
MALI=
for candidate in "${WOOD01_MALI_LIBRARY:-}" /usr/lib/aarch64-linux-gnu/libMali.so /lib/aarch64-linux-gnu/libMali.so; do
  if [ -n "$candidate" ] && [ -f "$candidate" ]; then MALI=$candidate; break; fi
done
if [ -z "$MALI" ]; then
  printf 'ERRO: libMali.so do firmware nao encontrada; nenhum driver foi substituido.\n'; exit 1
fi
GPU_DIR="$XDG_PRIVATE/gpu"
mkdir -p "$GPU_DIR" || exit 1
for lib in libEGL.so libEGL.so.1 libGLESv2.so libGLESv2.so.2 libgbm.so libgbm.so.1; do
  ln -s "$MALI" "$GPU_DIR/$lib" || { printf 'ERRO: nao foi possivel criar alias privado %s\n' "$lib"; exit 1; }
done
export LD_LIBRARY_PATH="$GPU_DIR:$LD_LIBRARY_PATH"
export QT_QPA_EGLFS_INTEGRATION=${QT_QPA_EGLFS_INTEGRATION:-eglfs_kms}
printf 'EGL, GLES e GBM privados apontam para o Mali do firmware: %s\n' "$MALI"
if command -v ldd >/dev/null 2>&1; then
  printf 'Resolucao de bibliotecas Qt com aliases Mali:\n'
  ldd "$RUNTIME/usr/lib/aarch64-linux-gnu/qt5/plugins/egldeviceintegrations/libqeglfs-kms-integration.so" 2>&1 | grep -E 'libEGL|libGLES|libgbm|not found' || :
fi
export QT_DEBUG_PLUGINS=1
export QT_QPA_EGLFS_DEBUG=1
export QT_LOGGING_RULES='qt.qpa.egldeviceintegration.debug=true;qt.qpa.eglfs.kms.debug=true;qt.qpa.input.debug=true'
printf 'XDG_RUNTIME_DIR=%s\n' "$XDG_RUNTIME_DIR"
for name in qtwebengine_resources.pak qtwebengine_resources_100p.pak qtwebengine_resources_200p.pak qtwebengine_devtools_resources.pak; do
  if [ ! -s "$QTWEBENGINE_RESOURCES_PATH/$name" ]; then printf 'ERRO: recurso Qt ausente ou vazio: %s\n' "$QTWEBENGINE_RESOURCES_PATH/$name"; exit 1; fi
done
for name in en-US.pak pt-BR.pak; do
  if [ ! -s "$QTWEBENGINE_LOCALES_PATH/$name" ]; then printf 'ERRO: traducao Qt ausente ou vazia: %s\n' "$QTWEBENGINE_LOCALES_PATH/$name"; exit 1; fi
done
if [ ! -s "$RUNTIME/usr/lib/aarch64-linux-gnu/libicuuc.so.76" ] || [ ! -s "$RUNTIME/usr/lib/aarch64-linux-gnu/libicudata.so.76" ]; then
  printf 'ERRO: bibliotecas ICU 76 ausentes; nao sera criado icudtl.dat ficticio.\n'; exit 1
fi
printf 'ICU: bibliotecas 76 incluidas; icudtl.dat presente: '; [ -s "$QTWEBENGINE_RESOURCES_PATH/icudtl.dat" ] && printf 'sim\n' || printf 'nao (ICU compartilhada na build Debian)\n'
PYTHON_HOME=$(python3 -c 'import sys; print(sys.base_prefix)' 2>&1) || { printf 'ERRO: nao foi possivel determinar sys.base_prefix: %s\n' "$PYTHON_HOME"; exit 1; }
case "$PYTHON_HOME" in /*) : ;; *) printf 'ERRO: sys.base_prefix invalido: %s\n' "$PYTHON_HOME"; exit 1 ;; esac
SYSTEM_PYTHON=$(command -v python3)
QT_BIN="$XDG_PRIVATE/qtbin"
mkdir -p "$QT_BIN" || exit 1
if ! cp -L "$SYSTEM_PYTHON" "$QT_BIN/python3" || ! cp -L "$ORIGINAL_WEBENGINE" "$QT_BIN/QtWebEngineProcess" || ! chmod 700 "$QT_BIN/python3" "$QT_BIN/QtWebEngineProcess"; then
  printf 'ERRO: nao foi possivel preparar executaveis privados em /tmp.\n'; exit 1
fi
export PYTHONHOME="$PYTHON_HOME"
export QTWEBENGINEPROCESS_PATH="$QT_BIN/QtWebEngineProcess"
printf '[Paths]\nPrefix=%s\nData=%s\nTranslations=%s\nPlugins=%s\nLibraryExecutables=%s\n' "$RUNTIME/usr" "$RUNTIME/usr/share/qt5" "$RUNTIME/usr/share/qt5/translations" "$QT_PLUGIN_PATH" "$QT_BIN" > "$QT_BIN/qt.conf" || exit 1
printf 'Python privado=%s; PYTHONHOME=%s; qt.conf=%s\n' "$QT_BIN/python3" "$PYTHONHOME" "$QT_BIN/qt.conf"
cat "$QT_BIN/qt.conf"
printf 'PYTHONPATH=%s\nLD_LIBRARY_PATH=%s\nQT_PLUGIN_PATH=%s\nQTWEBENGINEPROCESS_PATH=%s\n' "$PYTHONPATH" "$LD_LIBRARY_PATH" "$QT_PLUGIN_PATH" "$QTWEBENGINEPROCESS_PATH"
printf 'Recursos WebEngine: '; ls "$QTWEBENGINE_RESOURCES_PATH" 2>&1 || :
printf 'Processo WebEngine: '; ls -l "$QTWEBENGINEPROCESS_PATH" 2>&1 || :
if ! "$QT_BIN/python3" -c 'import os,sys; from PyQt5 import QtCore,QtWebEngineWidgets; QtCore.QCoreApplication.setAttribute(QtCore.Qt.AA_ShareOpenGLContexts,True); app=QtCore.QCoreApplication(sys.argv); d=QtCore.QLibraryInfo.location(QtCore.QLibraryInfo.DataPath); t=QtCore.QLibraryInfo.location(QtCore.QLibraryInfo.TranslationsPath); print("Qt",QtCore.QT_VERSION_STR,"PyQt",QtCore.PYQT_VERSION_STR,"modulo",QtCore.__file__,"DataPath",d,"TranslationsPath",t,flush=True); assert os.path.realpath(QtCore.__file__).startswith(os.path.realpath(os.environ["PYTHONPATH"].split(":")[0])+os.sep), "PyQt5 nao veio do runtime local"; assert os.path.realpath(d)==os.path.realpath(os.path.dirname(os.environ["QTWEBENGINE_RESOURCES_PATH"])), "Qt DataPath nao corresponde aos recursos"; assert os.path.realpath(t)==os.path.realpath(os.path.dirname(os.environ["QTWEBENGINE_LOCALES_PATH"])), "Qt TranslationsPath nao corresponde as traducoes"' 2>&1; then
  printf 'ERRO: qt.conf ou importacao do QtWebEngine falhou; veja excecao acima.\n'; exit 1
fi
if ! mkdir -p "$ROOT/saves"; then printf 'ERRO: nao foi possivel criar saves.\n'; exit 1; fi
export QT_QPA_PLATFORM=${QT_QPA_PLATFORM:-eglfs}
export QTWEBENGINE_DISABLE_SANDBOX=1
cd "$ROOT" || exit 1
if [ "$MODE" = htmlcheck ]; then
  if ! command -v timeout >/dev/null 2>&1; then printf 'ERRO: timeout indisponivel; diagnostico nao sera aberto sem limite de tempo.\n'; exit 1; fi
  export WOOD01_DIAGNOSTIC_GROUP=1
  timeout -k 4 35 "$QT_BIN/python3" -u "$ROOT/browser.py" "$MODE" &
else
  "$QT_BIN/python3" -u "$ROOT/browser.py" "$MODE" &
fi
child=$!
wait "$child"; status=$?
if [ "$MODE" = htmlcheck ] && { [ "$status" -eq 124 ] || [ "$status" -eq 137 ]; }; then printf 'TIMEOUT: diagnostico HTML encerrou pelo limite de tempo.\n'; fi
printf 'browser exit status: %s\n' "$status"
exit "$status"
