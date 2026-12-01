# 🏗️ Plano de Implementação Técnica (`plan.md`): ds-feedback-mimica

- **Branch:** `feat/033-ds-feedback-mimica`
- **Data:** 2026-11-27
- **Especificação de Origem:** `specs/033-ds-feedback-mimica/spec.md`
- **Constituição de Referência:** `.specify/memory/constitution.md`
- **Issue:** `#90`

---

## 1. Resumo Técnico

O feedback é estado de tela, sem regra de negócio nova: a pontuação continua em `scoreMimicaHit`/`scoreMimicaSkip`. A `ViewModel` guarda `lastFeedback` (com `seq` para reiniciar a animação em toques seguidos) e o limpa com um `setTimeout` de 900 ms, no mesmo modelo do *Quem Sou Eu?* (`UC09`), mas sem segurar a carta. A `View` pinta o card e usa o novo componente `FeedbackBurst`, que anima com `Animated` (`useNativeDriver`) e fica estático com `reduceMotion`.

---

## 2. Verificação Constitucional (*Constitution Check*)

- [x] **Artigo I (SDD)**: `spec.md` completa, vinculada a `UC03` e `#90`.
- [x] **Artigo II (MVVM 7 Pastas)**: só `viewmodel/` e `view/` são alterados.
- [x] **Artigo II (Rotas Finas e View Burra)**: `src/app/mimica.tsx` não muda; o temporizador fica na ViewModel; a View só anima o que recebe.
- [x] **Artigo II (Vocabulário)**: sem `Repository`/`Connector`.
- [x] **Artigo III (Design System)**: apenas tokens de `@/view/theme`.
- [x] **Artigo IV (Testabilidade Offline)**: sem nova dependência de `infra/`.

---

## 3. Mapeamento de Arquivos nas 7 Camadas do MVVM

```text
src/
├─ viewmodel/
│  └─ useMimicaViewModel.ts        # + MimicaFeedback, lastFeedback, MIMICA_FEEDBACK_DURATION_MS
└─ view/
   ├─ components/feedbackBurst.tsx # novo: selo animado (ícone + texto), estático com reduceMotion
   └─ mimica.tsx                   # cores de acerto/pulo no wordCard + FeedbackBurst
tests/
├─ hooks/useMimicaViewModel.test.ts
├─ mocks/mimicaScreen.mock.test.tsx
└─ components/feedbackBurst.test.tsx
```

---

## 4. Inventário do Design System (`PG Play Expressive`)

| Elemento da Tela | Componente | Tokens |
| :--- | :--- | :--- |
| Card em acerto | `View` (`wordCard`) | `color.successContainer`, `color.success` |
| Card em pulo | `View` (`wordCard`) | `color.highlightContainer`, `color.highlightBorder` |
| Selo flutuante | `FeedbackBurst` (novo) | `color.success`/`onSuccess`, `color.highlight`/`onHighlight`, `radius.full`, `space.sm`/`md`, `icon.md`, `font.title`, `elevation.floating` |
| Animação | `Animated.timing` | duração `MIMICA_FEEDBACK_DURATION_MS` (900 ms) |

---

## 5. Estratégia de Testes (`tests/`)

- **ViewModel**: acerto define `lastFeedback` `hit` com `+20`; pulo `skip` com `-5`; limpa após 900 ms (fake timers); `seq` incrementa; limpa ao ir para `turn-summary`.
- **View (mocks)**: com `lastFeedback` `hit`/`skip`, o card usa as cores certas e o selo mostra o texto e o rótulo de acessibilidade.
- **Componente**: `FeedbackBurst` inicia a animação sem `reduceMotion` e não anima com `reduceMotion`.
