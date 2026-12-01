# 📋 Especificação de Funcionalidade (`spec.md`): ds-contagem-pre-jogo

- **Branch da Feature:** `feat/035-ds-contagem-pre-jogo` (criada sobre `feat/034-ds-tique-cronometro`, PR #105)
- **Criado em:** 2026-11-30
- **Status:** Implementado
- **Caso(s) de Uso / Requisito(s):** `UC03` (Mímica), `UC04` (Quiz), `UC05` (Forca), `UC09` (Quem Sou Eu? — `RF32`), `UC10` (Versículo), `RNF09` (Reduzir movimento)
- **Issue vinculada:** `#99`
- **Protótipo no Figma:** Arquivo `pg-play-app` (`https://www.figma.com/design/gTeNyC4aTTDBoSORZBLWG3/pg-play-app?node-id=55-24`, página `05 · Contagem Pré-Jogo (Spec 035 · #99)`, componente `TurnCountdownOverlay` com variantes `Passo=3/2/1/VAI!`)

---

## 1. Cenários de Usuário & Testes de Aceitação *(Obrigatório)*

### História de Usuário 1 — Contagem antes da rodada (Prioridade: P1)

Depois de tocar em *"Estou Pronto!"*, o grupo vê *"Vez da equipe [Nome], vamos lá!"* e uma contagem **3 → 2 → 1 → VAI!**, cada número numa cor, com som e vibração. Só então o jogo começa e o cronômetro corre.

1. **Dado** a fase de passar o celular na Mímica, no Quiz, na Forca ou no Versículo, **Quando** o representante toca em *"Estou Pronto!"*, **Então** aparece a contagem com o nome da equipe e o subtítulo *"Prepare-se! O jogo vai começar..."*.
2. **Dado** a contagem, **Então** cada passo dura 1 s e pinta a **tela inteira** (Modal em tela cheia, com fade de 300 ms entre as cores): **3** `color.action`, **2** `color.secondary`, **1** `color.highlight`, **VAI!** `color.success`; textos e círculo usam a cor de contraste (`onAction`, `onSecondary`, `onHighlight`, `onSuccess`).
3. **Dado** os números 3, 2 e 1, **Então** toca um bipe curto (`playCountdownStep`) e um pulso leve de vibração.
4. **Dado** o **VAI!**, **Então** toca o som de largada (`playGameStart`), o celular vibra (sucesso) e, após 600 ms, a rodada começa com o cronômetro rodando.
5. **Dado** o som desligado no cabeçalho, **Então** a contagem acontece em silêncio, mantendo a vibração.
6. **Dado** *Reduzir movimento* ativo, **Então** os números trocam sem animação de escala e sem os pulsos de vibração dos números (a vibração da largada é mantida).

### História de Usuário 2 — Quem Sou Eu? com o mesmo visual (Prioridade: P2)

1. **Dado** a contagem de 3 s que o *Quem Sou Eu?* já tem (`RF32`), **Então** ela passa a usar o mesmo componente colorido, com a legenda *"Posicione o celular na testa!"*, bipes em 3, 2, 1 e o som de largada ao começar.

### Casos de Borda

- Sair da tela durante a contagem cancela os temporizadores.
- O Desenho Relâmpago (online) e o Termômetro (sem cronômetro) ficam de fora.
- O leitor de tela anuncia cada passo (`accessibilityLiveRegion="assertive"`).

---

## 2. Requisitos da Funcionalidade *(Obrigatório)*

- **`RF-01`**: `ISoundService` ganha `playCountdownStep()` e `playGameStart()`, com sons CC0 sintetizados (`contagem.wav`, `largada.wav`).
- **`RF-02`**: `IGameFeedbackUseCases` ganha `notifyCountdownStep(options)` (pulso leve salvo com `reduceMotion` + bipe) e `notifyGameStart()` (vibração de sucesso + som de largada); os sons respeitam a preferência de som.
- **`RF-03`**: `GameFeedbackUseCases.startPreGameCountdown({ reduceMotion, onStep, onDone })` conduz os passos (1 s cada, VAI! por 600 ms, constantes em `src/model/entities/preGameCountdown.ts`), avisa som/vibração e devolve uma função de cancelamento; cada ViewModel expõe `preGameStep` e cancela ao desmontar.
- **`RF-04`**: novo componente `TurnCountdownOverlay` (`src/view/components/turnCountdownOverlay.tsx`) cobre a tela inteira (Modal, também em paisagem) com a cor do passo, faz fade entre as cores e mostra equipe, legenda e o número/VAI! com salto elástico (tudo estático com `reduceMotion`).
- **`RF-05`**: Mímica, Quiz, Forca e Versículo passam por essa contagem antes de `playing`; o *Quem Sou Eu?* usa o componente na fase `countdown` e avisa os sons.

---

## 3. Critérios de Sucesso *(Obrigatório)*

- **`CS-01`**: cores apenas de tokens semânticos.
- **`CS-02`**: o cronômetro da rodada só começa depois do VAI!.
- **`CS-03`**: `npm run check` com 0 violações.
