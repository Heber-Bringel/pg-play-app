# 🏗️ Plano de Implementação Técnica (`plan.md`): Substituir `borderColor` semântico direto na tela da Forca

- **Branch:** `fix/176-ds-forca-bordas-semanticas`
- **Data:** 2026-12-07
- **Especificação de Origem:** `specs/062-fix-forca-bordas-semanticas/spec.md`
- **Constituição de Referência:** `.specify/memory/constitution.md`

---

## 1. Resumo Técnico

Adicionar o token de componente `card.borderError` em `src/view/theme.ts` (documentado em `design-system/02-tokens.md`) e atualizar os estilos `resultHeroCardWin`, `resultHeroCardLoss` e `resultWordTileLoss` em `src/view/forca.tsx` para consumir `card.borderSuccess`, `card.borderError`, `banner.error.bg` e `banner.error.border`. Em complemento, estender o verificador `scripts/check-design-system.mjs` com a regra `DS-BORDA-ESTADO` (documentada em `docs/harness/04-views-e-design-system.md`) e cobrir as mudanças com testes de tokens, tela e linter em `tests/`.

---

## 2. Verificação Constitucional (*Constitution Check*)

- [x] **Artigo I (SDD)**: A especificação `spec.md` está completa e validada com os requisitos `UC05` (`RF13–RF15`) e Issue `#176`.
- [x] **Artigo II (MVVM 7 Pastas)**: Todos os arquivos de código planejados residem apenas em `src/view/` (`theme.ts` e `forca.tsx`), mantendo `app`, `viewmodel`, `usecase`, `model`, `infra` e `di` intactos.
- [x] **Artigo II (Rotas Finas e View Burra)**: `src/app/forca.tsx` permanece com 2 linhas e `src/view/forca.tsx` mantém apenas renderização e disparo de `actions`.
- [x] **Artigo II (Vocabulário)**: Nenhum arquivo, interface ou classe usa `Repository` ou `Connector`.
- [x] **Artigo III (Design System)**: Todos os estilos passam a usar exclusivamente tokens de componente de `@/view/theme` (`card.borderSuccess`, `card.borderError`, `banner.error.*`).
- [x] **Artigo IV (Testabilidade Offline)**: Todos os testes rodam offline via Jest (`npm run check`) sem dependências externas.

---

## 3. Mapeamento de Arquivos

```text
src/
└─ view/
   ├─ theme.ts                           # Adicionar card.borderError: semantic.color.error
   └─ forca.tsx                          # Substituir borderColor: color.success/error por card.borderSuccess/card.borderError e banner.error.*

design-system/
└─ 02-tokens.md                          # Documentar card.borderError na tabela de tokens de componente

scripts/
└─ check-design-system.mjs               # Adicionar regra DS-BORDA-ESTADO para telas fora de src/view/components/

docs/harness/
└─ 04-views-e-design-system.md           # Documentar DS-BORDA-ESTADO na tabela de regras do verificador

tests/
├─ tokens.test.ts                        # Validar card.borderError nos temas Claro e Escuro
├─ mocks/forcaScreen.mock.test.tsx       # Validar bordas de vitória e derrota em ForcaScreen com tokens de componente
└─ unit/checkDesignSystem.test.ts        # Cobrir regra DS-BORDA-ESTADO (reprovação, aprovação e ignore)
```

---

## 4. Inventário do Design System (`PG Play Expressive`)

| Elemento da Tela (`src/view/forca.tsx`) | Estilo | Token de Componente (`@/view/theme`) |
| :--- | :--- | :--- |
| Card herói de resultado — vitória | `resultHeroCardWin` | `card.borderSuccess` (`semantic.color.success`) |
| Card herói de resultado — derrota | `resultHeroCardLoss` | `card.borderError` (`semantic.color.error`) |
| Bloco de letra revelada na derrota | `resultWordTileLoss` | `banner.error.bg` + `banner.error.border` |

---

## 5. Estratégia de Testes (`tests/`)

- **Tokens (`tests/tokens.test.ts`)**: validar que `tokens.component.card.borderError` e `darkTokens.component.card.borderError` correspondem a `semantic.color.error`.
- **Tela (`tests/mocks/forcaScreen.mock.test.tsx`)**: validar que os estilos de resultado de vitória e derrota na `ForcaScreen` aplicam `card.borderSuccess`, `card.borderError` e `banner.error.border` (em vez de desvio direto).
- **Verificador DS (`tests/unit/checkDesignSystem.test.ts`)**: testar que `DS-BORDA-ESTADO` reprova `borderColor: color.error` / `color.success` em telas fora de `src/view/components/`, aprova `card.borderError` / `banner.error.border` e respeita `// ds-ignore-next-line DS-BORDA-ESTADO: ...`.
