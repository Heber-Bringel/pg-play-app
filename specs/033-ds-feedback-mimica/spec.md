# 📋 Especificação de Funcionalidade (`spec.md`): ds-feedback-mimica

- **Branch da Feature:** `feat/033-ds-feedback-mimica`
- **Criado em:** 2026-11-27
- **Status:** Implementado
- **Caso(s) de Uso / Requisito(s):** `UC03` (Mímica Expressiva — `RF13`, `RF25`), `RNF09` (Reduzir movimento) — Ref.: `docs/requisitos/requisitos-e-casos-de-uso-pg-play.md` e `design-system/`
- **Issue vinculada:** `#90`

---

## 1. Cenários de Usuário & Testes de Aceitação *(Obrigatório)*

### História de Usuário 1 — Ver o acerto na tela (Prioridade: P1)

O **representante da equipe** toca em *"Acertaram! (+20 pts)"* e o grupo vê na hora que a palavra valeu pontos: o card da palavra fica verde e um selo com ícone de acerto e os pontos ganhos sobe e some.

**Por que esta prioridade:** hoje só o placar muda, e o feedback passa despercebido no jogo presencial.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** a fase `playing`, **Quando** o representante toca em *Acertaram!*, **Então** o card da palavra usa `color.successContainer` com borda `color.success`, e aparece o selo `check-circle` com o texto *"ACERTOU! +20 pts"*.
2. **Dado** o feedback de acerto visível, **Quando** se passam ~900 ms, **Então** o card volta à cor normal e o selo some.
3. **Dado** o feedback visível, **Quando** o representante toca de novo em *Acertaram!* ou *Pular*, **Então** a próxima carta já está na tela e o feedback reinicia para a nova ação (não trava o jogo).

### História de Usuário 2 — Ver o pulo na tela (Prioridade: P1)

1. **Dado** a fase `playing`, **Quando** o representante toca em *Pular*, **Então** o card da palavra usa `color.highlightContainer` com borda `color.highlightBorder`, e aparece o selo `skip-next` com o texto *"PULOU -5 pts"*.

### História de Usuário 3 — Respeitar "Reduzir movimento" (Prioridade: P1)

1. **Dado** que o sistema está com *Reduzir movimento* ativo (`useReduceMotion`), **Quando** há acerto ou pulo, **Então** a cor do card muda e o selo aparece parado (sem subir nem desaparecer aos poucos).

### História de Usuário 4 — Mesmo selo no *Quem Sou Eu?* (Prioridade: P2)

O *Quem Sou Eu?* (`UC09`) já pinta a tela e mostra *"ACERTOU! +10 pts"* / *"PASSOU"* parados. Para os dois jogos de carta ficarem iguais, esse texto passa a ser o `FeedbackBurst` animado.

1. **Dado** a fase `playing` do *Quem Sou Eu?*, **Quando** a equipe acerta ou passa, **Então** o selo sobe e some em 1 s (`QUEM_SOU_EU_FEEDBACK_DURATION_MS`), em versão suave (`emphasis="soft"`) para contrastar com o card já verde/amarelo; a troca de carta continua acontecendo após o feedback, como antes.

### Casos de Borda (Edge Cases)

- **Último acerto do pacote:** a fase vai para `finished`; o feedback é limpo e não aparece em outra fase.
- **Fim do tempo com feedback visível:** ao mudar de fase, o feedback é limpo.
- **Sair/desmontar a tela:** o temporizador do feedback é cancelado.
- **Leitor de tela:** o selo anuncia *"Acertou! Mais 20 pontos"* / *"Pulou a palavra. Menos 5 pontos"* via `accessibilityLiveRegion="polite"`.

---

## 2. Requisitos da Funcionalidade *(Obrigatório)*

- **`RF-01`**: `useMimicaViewModel` expõe `lastFeedback: MimicaFeedback | null` (`{ outcome: 'hit' | 'skip'; pointsDelta: number; seq: number }`) e a constante `MIMICA_FEEDBACK_DURATION_MS = 900`.
- **`RF-02`**: `handleHit`/`handleSkip` definem `lastFeedback` com os pontos realmente aplicados e o limpam após `MIMICA_FEEDBACK_DURATION_MS`; a carta avança imediatamente (sem esperar o feedback).
- **`RF-03`**: o feedback é limpo ao sair da fase `playing`, e o temporizador é cancelado ao desmontar.
- **`RF-04`**: novo componente `FeedbackBurst` (`src/view/components/feedbackBurst.tsx`) mostra ícone + texto e anima subida (`translateY`) e fade-out com `Animated`, reiniciando a cada `seq`; com `reduceMotion` fica estático.
- **`RF-05`**: `src/view/mimica.tsx` aplica as cores de acerto/pulo no card da palavra e renderiza o `FeedbackBurst` sobre ele.
- **`RF-06`**: `FeedbackBurst` aceita `emphasis: 'solid' | 'soft'`; `src/view/quem-sou-eu.tsx` troca o overlay estático pelo `FeedbackBurst` suave, e `useQuemSouEuViewModel` exporta `QUEM_SOU_EU_FEEDBACK_DURATION_MS`.

---

## 3. Critérios de Sucesso e Acessibilidade *(Obrigatório)*

- **`CS-01`**: cores e medidas apenas de `@/view/theme`.
- **`CS-02`**: animação entre 0,8 s e 1 s, sem bloquear a próxima carta.
- **`CS-03`**: respeita `reduceMotion`.
- **`CS-04`**: `npm run check` com 0 violações e testes passando.
