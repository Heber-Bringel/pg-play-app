# 🏗️ Plano de Implementação Técnica (`plan.md`): Roleta da Adedonha como rolo deitado

- **Especificação:** `specs/070-adedonha-roleta-slot/spec.md` · **Issue:** `#209`

---

## 1. Resumo Técnico

O componente `AdedonhaLetterReel` (rolo horizontal) e `AdedonhaLetterCelebration` (salto + onda de choque + 14 partículas) são exibidos pela `AdedonhaFillingSection` em modal no início de cada rodada. O prazo da rodada no servidor reserva `ADEDONHA_LETTER_REVEAL_SECONDS` (`5 s`) em `model`, aplicado no Worker (`adedonhaEngine.ts`) e no `MemoryMultiplayerRoomService`, com cronômetro limitado na ViewModel. Os 3 sons (`roleta-giro.wav`, `roleta-trava.wav` e `letra-revelada.wav`) passam pelo contrato `ISoundService` e `IGameFeedbackUseCases`, e o sorteio da letra em `AdedonhaUseCases.spinRoulette` é aleatório sobre as disponíveis (`randomFn = Math.random`).

## 2. Verificação Constitucional (*Constitution Check*)

- [x] **MVVM 7 camadas:** `model` (`ADEDONHA_LETTER_REVEAL_SECONDS` e `ISoundService`), `infra` (`ExpoAudioSoundService`, `MemorySoundService`, `MemoryMultiplayerRoomService` e Worker), `usecase` (`GameFeedbackUseCases` e sorteio aleatório em `AdedonhaUseCases`), `viewmodel` (`useAdedonhaViewModel`) e `view` (`AdedonhaLetterReel`, `AdedonhaLetterCelebration`, `AdedonhaFillingSection`, `adedonha.tsx`).
- [x] **View burra:** a animação é estado visual local (sem regra de negócio, sem `expo-router`, sem `try/catch`).
- [x] **Design System:** só tokens de `@/view/theme`; sem cores ou medidas literais.
- [x] **RNF09:** caminho sem animação com "Reduzir movimento".
- [x] **Protótipo Figma** feito antes do código (página 18).

## 3. Mapeamento de Arquivos nas 7 Camadas do MVVM

| Camada | Arquivo | Mudança |
| :--- | :--- | :--- |
| `src/model/` | `multiplayerSession.ts`, `iSoundService.ts` | Constante `ADEDONHA_LETTER_REVEAL_SECONDS = 5` e métodos `playRouletteSpin`/`playRouletteLock`/`playLetterReveal`. |
| `src/infra/` & `cloudflare/` | `expoAudioSoundService.ts`, `memorySoundService.ts`, `memoryMultiplayerRoomService.ts`, `adedonhaEngine.ts` | Áudios CC0 (`roleta-giro.wav`, `roleta-trava.wav`, `letra-revelada.wav`) e prazo da rodada (`5 s` + duração). |
| `src/usecase/` | `adedonhaUseCases.ts`, `gameFeedbackUseCases.ts`, `iGameFeedbackUseCases.ts` | Sorteio aleatório em `spinRoulette` (`randomFn = Math.random`) e `notifyRouletteSpin`/`notifyRouletteLock`/`notifyLetterReveal`. |
| `src/viewmodel/` | `useAdedonhaViewModel.ts` | Limita cronômetro durante a revelação e expõe `handleRouletteSpin`/`handleRouletteLock`/`handleLetterReveal`. |
| `src/view/components/` | `adedonhaLetterReel.tsx`, `adedonhaLetterCelebration.tsx` *(novos)* | Rolo horizontal (2 voltas + trava com mola, sem duplicar som em tela estreita) e celebração com salto, onda de choque e 14 partículas. |
| `src/view/components/` | `adedonhaFillingSection.tsx` | Modal *"Sorteando a letra..."* (`Modal` + `SafeModalContainer`), selo `?` durante o sorteio e queda da letra ao final. |
| `src/view/` | `adedonha.tsx` | Repassa `state.availableLetters` e callbacks de som da roleta à seção de preenchimento. |

## 4. Inventário do Design System (`PG Play Expressive`)

| Token / Componente | Uso |
| :--- | :--- |
| `space.container` (56) / `space.sm` (8) | Peça do rolo e espaço entre peças (janela de 5 peças = 312 dp) |
| `radius.md`, `border.thin`, `color.outline`, `color.surfaceContainer`, `color.onSurface`, `font.title` | Peças |
| `border.focus` + `color.action` | Moldura central |
| `banner.info.*` (`actionContainer` / `action` / `onActionContainer`), `banner.radius` | Card *"Sorteando a letra..."* |
| `motion.duration.long`, `motion.duration.medium`, `motion.spring.spatial`, `motion.spring.effects` | Corrida, trava, pulso, entrada/saída e queda da letra |

## 5. Estratégia de Testes (`tests/`)

- `tests/components/adedonhaLetterReel.test.tsx`: sequência de peças, deslocamento final centrado (inclusive tela estreita sem repetir `onSpinStart`), tokens de mola/curva, `onSettled`, "Reduzir movimento" e modal na `AdedonhaFillingSection`.
- `tests/components/adedonhaLetterCelebration.test.tsx`: destaque da letra, onda de choque e 14 partículas.
- `tests/unit/adedonhaLetterReveal.test.ts`, `tests/unit/adedonhaUseCases.test.ts` e `tests/hooks/useAdedonhaViewModel.test.ts`: prazo de revelação (memória e Worker), sorteio aleatório da letra e cronômetro limitado.
- `tests/unit/rouletteFeedback.test.ts`, `tests/unit/gameFeedbackUseCases.test.ts` e `tests/unit/expoAudioSoundService.test.ts`: sons da roleta e preferência de áudio.
