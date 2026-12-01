# 🏗️ Plano de Implementação Técnica (`plan.md`): ds-tique-cronometro

- **Branch:** `feat/034-ds-tique-cronometro`
- **Data:** 2026-11-28
- **Especificação de Origem:** `specs/034-ds-tique-cronometro/spec.md`
- **Constituição de Referência:** `.specify/memory/constitution.md`

---

## 1. Resumo Técnico

Mesmo caminho da spec 028: novo método no contrato `ISoundService`, implementado no `ExpoAudioSoundService` (novo `.wav` pré-carregado) e no `MemorySoundService`, e uma faixa nova na regra de `GameFeedbackUseCases.notifyTimerTick`. Nenhuma ViewModel ou View muda, porque todos os jogos já chamam `notifyTimerTick` a cada segundo.

---

## 2. Verificação Constitucional (*Constitution Check*)

- [x] **Artigo I (SDD)**: spec completa.
- [x] **Artigo II (MVVM 7 Pastas)**: só `model/`, `infra/` e `usecase/`.
- [x] **Artigo II (Rotas Finas e View Burra)**: sem mudança em `app/`, `view/` ou `viewmodel/`.
- [x] **Artigo II (Vocabulário)**: `Service`.
- [x] **Artigo III (Design System)**: sem estilos novos.
- [x] **Artigo IV (Testabilidade Offline)**: `MemorySoundService` cobre o novo método.

---

## 3. Mapeamento de Arquivos

```text
assets/sons/tique-calmo.wav                 # NOVO — tic-tac suave (CC0)
assets/sons/CREDITOS.md                     # + linha do tique-calmo.wav
src/model/services/iSoundService.ts         # + playTimerCalmTick()
src/infra/services/expoAudioSoundService.ts # + chave timerCalmTick
src/infra/services/memorySoundService.ts    # + contador timerCalmTick
src/usecase/gameFeedbackUseCases.ts         # + faixa > 10 s
tests/unit/gameFeedbackUseCases.test.ts
tests/unit/expoAudioSoundService.test.ts
```

---

## 4. Estratégia de Testes

- Contagem de 15 s com som ligado: 5 tic-tacs suaves, 10 bipes, 1 apito, 10 pulsos de vibração.
- Som desligado: nenhum tic-tac.
- Serviço Expo: pré-carrega 8 sons e toca `timerCalmTick`.
