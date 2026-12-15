# 🏗️ Plano de Implementação Técnica (`plan.md`): ds-contagem-pre-jogo

- **Branch:** `feat/035-ds-contagem-pre-jogo`
- **Data:** 2026-11-30
- **Especificação de Origem:** `specs/035-ds-contagem-pre-jogo/spec.md`
- **Issue:** `#99`

---

## 1. Resumo Técnico

O som e a vibração seguem o caminho das specs 027/028/034: novos métodos em `ISoundService` e em `GameFeedbackUseCases`. O ritmo da contagem fica em `GameFeedbackUseCases.startPreGameCountdown` (o verificador não deixa uma ViewModel importar outra, então uma ViewModel compartilhada não é possível). As ViewModels da Mímica, do Quiz, da Forca e do Versículo chamam esse método no "Estou Pronto!", guardam `preGameStep` no estado e começam a rodada no `onDone`. A View só desenha o `TurnCountdownOverlay` quando `state.preGameStep !== null`.

---

## 2. Verificação Constitucional

- [x] **Artigo I (SDD)**: spec completa e vinculada à #99.
- [x] **Artigo II (MVVM 7 Pastas)**: `model`, `infra`, `usecase`, `viewmodel`, `view`.
- [x] **Artigo II (View Burra)**: temporizadores e sons na ViewModel/UseCase; a View só anima o passo recebido.
- [x] **Artigo II (Vocabulário)**: `Service`.
- [x] **Artigo III (Design System)**: tokens `action`, `secondary`, `highlightBorder`, `success`, `font.display`, `motion.spring`.
- [x] **Artigo IV (Testabilidade Offline)**: `MemorySoundService`/`MemoryHapticService` cobrem os novos avisos.

---

## 3. Mapeamento de Arquivos

```text
assets/sons/contagem.wav, largada.wav, CREDITOS.md
src/model/services/iSoundService.ts            # + playCountdownStep, playGameStart
src/infra/services/expoAudioSoundService.ts    # + chaves countdownStep, gameStart
src/infra/services/memorySoundService.ts       # + contadores
src/usecase/iGameFeedbackUseCases.ts           # + notifyCountdownStep, notifyGameStart
src/usecase/gameFeedbackUseCases.ts
src/model/entities/preGameCountdown.ts         # NOVO — PreGameCountdownStep e tempos
src/viewmodel/useMimicaViewModel.ts, useQuizViewModel.ts, useForcaViewModel.ts, useVersiculoViewModel.ts, useQuemSouEuViewModel.ts
src/view/components/turnCountdownOverlay.tsx   # NOVO
src/view/mimica.tsx, quiz.tsx, forca.tsx, versiculo.tsx, quem-sou-eu.tsx
design-system/04-componentes/cronometro-expressivo.md
```

---

## 4. Estratégia de Testes

- UseCase: passos tocam bipe + pulso; largada toca som + vibração; som desligado mantém vibração; `reduceMotion` corta só os pulsos.
- `startPreGameCountdown`: 3 → 2 → 1 → 0 com fake timers, `onDone` uma vez, cancelamento.
- ViewModels das arenas: "Estou Pronto!" não vai direto para `playing`; vai após a contagem.
- Componente: cor por passo, rótulos de acessibilidade e animação só sem `reduceMotion`.
