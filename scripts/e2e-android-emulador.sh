#!/usr/bin/env bash
# Instala o APK Release no emulador e roda os fluxos E2E Android do Maestro.
#
# Chamado pelo passo "reactivecircus/android-emulator-runner" do workflow
# .github/workflows/e2e-maestro.yml. Esse passo roda cada linha do `script:`
# num shell separado: uma variável criada numa linha chega vazia na seguinte,
# e comandos quebrados com "\" não funcionam. Por isso os comandos ficam aqui.
#
# Uso: bash scripts/e2e-android-emulador.sh [pasta-do-apk]
#      (padrão: apk-artifact, onde o workflow baixa o artefato)

set -euo pipefail

APK_DIR="${1:-apk-artifact}"
export PATH="$HOME/.maestro/bin:$PATH"

APK_FILE="$(find "$APK_DIR" -type f -name '*.apk' | head -n 1)"
if [ -z "$APK_FILE" ]; then
  echo "Nenhum APK encontrado em '$APK_DIR'. Conteúdo da pasta:" >&2
  ls -laR "$APK_DIR" >&2 || true
  exit 1
fi

adb wait-for-device

# Espera o Android terminar de iniciar (no máximo 2 minutos).
for _ in $(seq 1 60); do
  if [ "$(adb shell getprop sys.boot_completed | tr -d '\r')" = "1" ]; then
    break
  fi
  sleep 2
done

# O emulador do CI é lento e o Pixel Launcher chega a travar: o aviso
# "isn't responding" cobria o app e derrubava os 3 fluxos. Esconde esses avisos.
adb shell settings put global hide_error_dialogs 1 || true
adb shell am broadcast -a android.intent.action.CLOSE_SYSTEM_DIALOGS > /dev/null || true

echo "Instalando APK standalone: $APK_FILE"
adb install -r "$APK_FILE"

# Desbloqueia a tela do emulador antes dos fluxos.
adb shell wm dismiss-keyguard || true
adb shell input keyevent 82 || true

maestro test \
  --no-ansi \
  --format JUNIT \
  --output maestro-android-junit.xml \
  --debug-output maestro-android-debug \
  --flatten-debug-output \
  --include-tags=android \
  e2e/
