# ✅ Lista de Tarefas (`tasks.md`): Roleta da Adedonha como rolo deitado

- **Input:** `spec.md` e `plan.md` desta pasta · **Issue:** `#209`
- **Ordem:** protótipo → `view` → `tests` → verificação

---

## Fase 0: Protótipo

- [x] **T001** Protótipo animado no Figma (página 18 · rolo, trava, pulso e queda da letra; 4,8 s), validado por vídeo exportado.

## Fases 1–4: Domínio, Infraestrutura, Caso de Uso e DI

- [x] **T002** Sem alterações (letra sorteada e letras da rodada já disponíveis).

## Fase 5: Apresentação (`src/view/`)

- [x] **T003** Criar `src/view/components/adedonhaLetterReel.tsx` (rolo horizontal com desaceleração e trava por mola, só tokens).
- [x] **T004** Integrar na `AdedonhaFillingSection`: card *"Sorteando a letra..."*, selo LETRA com `?` e queda da letra; nova prop `availableLetters` repassada por `src/view/adedonha.tsx`.

## Fase 6: Testes e Verificação

- [x] **T005** Testes do rolo e da seção de preenchimento.
- [x] **T006** `npm run check` com 0 violações e PR para `feat/185-ux-feedback-espera-timeout` com `Closes #209`.
- [x] **T007** (`view`): sorteio em **modal** sobre a tela (`Modal` + `SafeModalContainer` com `color.scrim`), não fechável pelo voltar; rolo se centraliza pela largura medida para caber em telas estreitas. Protótipo da página 18 atualizado.
- [x] **T008** (`model`/`infra`/`cloudflare`/`viewmodel`): `ADEDONHA_LETTER_REVEAL_SECONDS` (5 s) no domínio e no Worker; `openRoundFilling` marca `phaseEndsAt` depois da revelação (Worker e `MemoryMultiplayerRoomService`); `useAdedonhaViewModel` limita o cronômetro exibido à duração da rodada.
- [x] **T009** (`view`): `AdedonhaLetterCelebration` — letra salta no centro, onda de choque e 14 partículas com mola/desaceleração; integrada entre a trava do rolo e o fechamento do modal. Protótipo da página 18 atualizado (5,6 s).
- [x] **T010** (`tests`/`design-system`): testes da celebração, do prazo com revelação (Worker e memória) e do cronômetro parado; documentação atualizada.
- [x] **T011** (`model`/`infra`/`usecase`/`viewmodel`/`view`): sons da roleta — `roleta-giro.wav` (tocado no arranque do rolo, com cliques espaçados no mesmo ritmo de desaceleração), `roleta-trava.wav` (trava, com pulso leve) e `letra-revelada.wav` (salto + explosão, com vibração de acerto), sintetizados por `scripts/gerar-sons-roleta.mjs` (CC0) e tocados via `IGameFeedbackUseCases` respeitando a preferência de som.
- [x] **T012** (`usecase`/`tests`): corrigir `AdedonhaUseCases.spinRoulette` para sortear a letra de forma aleatória sobre as disponíveis (`randomFn = Math.random`) em vez de índice determinístico; cobertura unitária em `tests/unit/adedonhaUseCases.test.ts`.
- [x] **T013** (`view`/`tests`): evitar disparo duplicado de `onSpinStart` quando `onLayout` ajusta `windowWidth` em telas estreitas (`AdedonhaLetterReel`).
