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

echo "Instalando APK standalone: $APK_FILE"
adb wait-for-device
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
