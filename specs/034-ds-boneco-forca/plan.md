# 🏗️ Plano de Implementação Técnica (`plan.md`): Boneco Progressivo e Amigável no Jogo da Forca

- **Branch:** `feat/034-ds-boneco-forca`
- **Data:** 2026-12-01
- **Especificação de Origem:** `specs/034-ds-boneco-forca/spec.md`
- **Constituição de Referência:** `.specify/memory/constitution.md`

---

## 1. Resumo Técnico

A solução encapsula a representação visual progressiva da Forca em um novo componente reutilizável `HangmanFigure` em `src/view/components/hangmanFigure.tsx`, construído com `react-native-svg` (`15.16.0`) e tokens semânticos de `useTheme()` (`@/view/theme`). O componente recebe `remainingAttempts` e `maxAttempts` via `props`, calcula proporcionalmente quantas das 6 partes do boneco devem aparecer (`0` a `6`) e alterna expressão facial + cor semântica (`color.action` → `color.error`) quando `remainingAttempts <= 2` e há ao menos 1 erro. Na tela `src/view/forca.tsx`, o componente é integrado dentro do card principal da fase `'playing'` (acima da dica e da palavra), substituindo a `ExpressiveTag` numérica de tentativas na `topBar` durante a fase `'playing'`.

---

## 2. Verificação Constitucional (*Constitution Check*)

*GATE OBRIGATÓRIO: Todos os itens abaixo devem estar marcados antes de gerar o `tasks.md` ou iniciar código.*

- [x] **Artigo I (SDD)**: A especificação `spec.md` está completa e validada com os requisitos `RF`/`UC`.
- [x] **Artigo II (MVVM 7 Pastas)**: Todos os arquivos planejados residem apenas em `app`, `view`, `viewmodel`, `usecase`, `model`, `infra` ou `di` (nesta issue, apenas `src/view/` e `src/view/components/`).
- [x] **Artigo II (Rotas Finas e View Burra)**: `src/app/forca.tsx` permanece uma rota fina de 2 linhas e toda a navegação permanece em `useForcaViewModel.ts`.
- [x] **Artigo II (Vocabulário)**: Nenhum arquivo, interface ou classe usa `Repository` ou `Connector`.
- [x] **Artigo III (Design System)**: Todos os estilos e cores SVG usam exclusivamente tokens de `useTheme()` (`@/view/theme`) sem valores literais `#hex`/`rgb` e sem números mágicos nas regras de `check-design-system.mjs`.
- [x] **Artigo IV (Testabilidade Offline)**: O componente é puramente visual e offline, com testes em `tests/components/` e `tests/mocks/`.

---

## 3. Mapeamento de Arquivos nas 7 Camadas do MVVM

*(Sem alterações em `model`, `infra`, `usecase`, `di`, `viewmodel` ou `app`, pois `ForcaState` já fornece `remainingAttempts` e `maxAttempts`.)*

```text
src/
└─ view/
   ├─ components/
   │  └─ hangmanFigure.tsx    # Novo componente visual SVG progressivo (6 etapas + acessibilidade)
   └─ forca.tsx               # Integra HangmanFigure na fase 'playing' e oculta a tag numérica de tentativas nessa fase

design-system/
└─ 04-componentes/
   └─ boneco-forca.md         # Documentação do componente HangmanFigure no Design System

tests/
├─ components/
│  └─ hangmanFigure.test.tsx  # Testes unitários do componente (0..6 erros, 5/6/8 tentativas, temas Claro/Escuro, a11y)
└─ mocks/
   └─ forcaScreen.mock.test.tsx # Atualização/cobertura da integração do HangmanFigure na fase 'playing'
```

---

## 4. Inventário do Design System (`PG Play Expressive`)

| Elemento da Tela | Componente (`@/view/components/`) | Tokens Semânticos (`@/view/theme`) |
| :--- | :--- | :--- |
| Boneco progressivo da Forca | `HangmanFigure` (novo) | `color.outline`, `color.action`, `color.actionContainer`, `color.error`, `color.errorContainer`, `color.onSurfaceMuted`, `font.caption`, `space.xs`, `space.sm` |
| Dica, palavra e teclado | `LetterKey`, `ExpressiveButton`, `ExpressiveTag` | `color.surface`, `color.surfaceContainer`, `color.onSurface`, `radius.lg`, `space.md` |

---

## 5. Estratégia de Testes (`tests/`)

- **Testes de Componente (`tests/components/hangmanFigure.test.tsx`)**:
  - Renderização com `0` erros (estrutura limpa, 0 partes do boneco).
  - Progressão de `1` a `6` erros para `maxAttempts = 6` (cabeça, tronco, braços e pernas).
  - Mapeamento proporcional para `maxAttempts = 5` e `maxAttempts = 8` (completo exatamente quando `remainingAttempts === 0`).
  - Estado crítico (`remainingAttempts <= 2` com `errors > 0`): aplicação de `color.error` / `color.errorContainer` nos temas Claro e Escuro e mudança de expressão facial.
  - Rótulo de acessibilidade (`accessibilityRole="image"` e `accessibilityLabel`).
- **Testes de Tela com Mock (`tests/mocks/forcaScreen.mock.test.tsx`)**:
  - Verificar presença do `HangmanFigure` na fase `'playing'` e remoção da tag redundante `"{remainingAttempts} tentativas"` nessa fase.
