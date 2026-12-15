# 📋 Especificação de Funcionalidade (`spec.md`): ds-tique-cronometro

- **Branch da Feature:** `feat/034-ds-tique-cronometro`
- **Criado em:** 2026-11-28
- **Status:** Implementado
- **Caso(s) de Uso / Requisito(s):** `UC03`, `UC04`, `UC09`, `UC10`, `UC12` (jogos com cronômetro regressivo) — evolução de `specs/028-ds-som-contagem-regressiva/` (#92)
- **Issue vinculada:** a criar

---

## 1. Cenários de Usuário & Testes de Aceitação *(Obrigatório)*

### História de Usuário 1 — Ouvir o tempo correndo antes dos 10 segundos finais (Prioridade: P1)

Hoje o cronômetro fica mudo até faltarem 10 segundos. O grupo quer ouvir um tic-tac discreto enquanto o tempo corre, para sentir a pressão do turno, e só depois o bipe mais forte dos 10 segundos finais.

1. **Dado** um cronômetro com mais de 10 segundos e o som de jogo ligado, **Quando** passa 1 segundo, **Então** toca o tic-tac suave (`playTimerCalmTick`, `tique-calmo.wav`).
2. **Dado** que faltam 10 segundos ou menos, **Quando** passa 1 segundo, **Então** toca só o bipe ritmado atual (`playTimerTick`), sem o tic-tac suave.
3. **Dado** o tempo zerado, **Então** toca só o apito de tempo esgotado (sem mudança).
4. **Dado** o som de jogo desligado, **Então** nenhum som toca.
5. **Dado** um tic-tac suave, **Então** o celular não vibra (a vibração continua só nos 10 s finais e ao zerar).

### Casos de Borda

- Mudança de `reduceMotion` ou atualização que repete o mesmo segundo não toca som (regra atual `currentSeconds === previousSeconds - 1`).
- Vale para todos os jogos que já usam `notifyTimerTick`: Mímica, Quiz, Quem Sou Eu?, Complete o Versículo e Desenho Relâmpago.

---

## 2. Requisitos da Funcionalidade *(Obrigatório)*

- **`RF-01`**: `ISoundService` ganha `playTimerCalmTick(): Promise<void>`.
- **`RF-02`**: `ExpoAudioSoundService` pré-carrega `assets/sons/tique-calmo.wav` (chave `timerCalmTick`); `MemorySoundService` conta `timerCalmTick`.
- **`RF-03`**: `GameFeedbackUseCases.notifyTimerTick` toca `playTimerCalmTick` quando `currentSeconds > TIMER_CRITICAL_SECONDS` e o som está ligado, sem vibrar.
- **`RF-04`**: o som é sintetizado (PCM 16-bit mono, 22.050 Hz), CC0, mais grave e mais baixo que `tick-10s.wav`, com menos de 100 ms, e registrado em `assets/sons/CREDITOS.md`.

---

## 3. Critérios de Sucesso *(Obrigatório)*

- **`CS-01`**: o tic-tac suave é claramente mais discreto que o bipe dos 10 s finais.
- **`CS-02`**: `npm run check` com 0 violações e testes passando.
