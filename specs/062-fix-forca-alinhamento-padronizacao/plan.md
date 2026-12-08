# 🏗️ Plano de Implementação Técnica (`plan.md`): fix-forca-alinhamento-padronizacao

- **Branch:** `fix/172-forca-alinhamento-padronizacao`
- **Data:** 2026-12-07
- **Especificação de Origem:** `specs/062-fix-forca-alinhamento-padronizacao/spec.md`
- **Constituição de Referência:** `.specify/memory/constitution.md`
- **Issue:** `#172`

---

## 1. Resumo Técnico

A correção atua exclusivamente na camada de apresentação (`src/view/`) e em testes (`tests/`), sem alterar regras de negócio (`usecase`), entidades (`model`) ou infraestrutura (`infra`). Adicionamos o token `card.borderError` em `src/view/theme.ts`, tornamos `ArenaTopBar` simétrico via medição `onLayout` limitada a `space['3xl'] * 2` sem `position: 'absolute'`, adicionamos a prop `align?: 'start' | 'center' | 'end'` em `ExpressiveTag`, adicionamos ajuste compacto ao `HangmanFigure` (`0` erros e modo `compact`) e atualizamos `src/view/forca.tsx` para alinhar tags, evitar quebra de palavra em tiles de resultado e manter o botão Jumbo visível acima da dobra.

---

## 2. Verificação Constitucional (*Constitution Check*)

- [x] **Artigo I (SDD)**: A especificação `spec.md` está completa e validada com os requisitos `UC05`/`RNF` e o protótipo aprovado da Issue `#172`.
- [x] **Artigo II (MVVM 7 Pastas)**: Todos os arquivos planejados residem apenas em `src/view/` e `tests/` (nenhuma nova pasta em `src/`).
- [x] **Artigo II (Rotas Finas e View Burra)**: `src/app/forca.tsx` permanece com 2 linhas e nenhuma navegação ou regra de negócio é inserida em `src/view/`.
- [x] **Artigo II (Vocabulário)**: Nenhum arquivo, interface ou classe usa `Repository` ou `Connector`.
- [x] **Artigo III (Design System)**: Todos os estilos usam exclusivamente tokens de `@/view/theme` (`card.borderError`, `card.borderSuccess`, `space.*`, `radius.*`, `font.*`), sem cores literais nem números mágicos.
- [x] **Artigo IV (Testabilidade Offline)**: Todos os testes continuam offline com mocks de ViewModel/componentes e validação determinística via `npm run check`.

---

## 3. Mapeamento de Arquivos nas Camadas do MVVM

```text
src/
└─ view/
   ├─ theme.ts                        # Adiciona component.card.borderError
   ├─ components/
   │  ├─ arenaTopBar.tsx              # Balanceamento simétrico de slots via onLayout (teto space['3xl'] * 2)
   │  ├─ expressiveTag.tsx            # Prop opcional align?: 'start' | 'center' | 'end'
   │  └─ hangmanFigure.tsx            # Altura compacta para 0 erros e prop opcional compact?: boolean
   └─ forca.tsx                       # align="center" nos cards, isCompactWord >= 8, tiles em 1 linha, tokens card.border*
```

---

## 4. Inventário do Design System (`PG Play Expressive`)

| Elemento da Tela | Componente (`@/view/components/`) | Tokens Semânticos / Componentes (`@/view/theme`) |
| :--- | :--- | :--- |
| Cabeçalho de Arena | `ArenaTopBar` | `space['2xl']`, `space['3xl']`, `font.subtitle`, `font.caption` |
| Tags nos Cards (`Passa-Celular`, Categoria, Status) | `ExpressiveTag` (`align="center"`) | `component.tag.*`, `font.tag`, `radius.full`, `border.thin` |
| Ilustração da Forca | `HangmanFigure` (`compact`) | `color.outline`, `color.action`, `color.error`, `color.errorContainer` |
| Card e Tiles de Resultado | `View` / `Text` em `forca.tsx` | `card.borderSuccess`, `card.borderError`, `component.tag.error.bg`, `space.xs`, `space.sm`, `space.md`, `radius.sm`, `font.label` |

---

## 5. Estratégia de Testes (`tests/`)

- **`tests/tokens.test.ts`**: validar `card.borderError` nos modos claro e escuro.
- **`tests/components/arenaTopBar.test.tsx`**: validar simetria do espaçador direito e balanceamento de `minWidth` entre `leftSlot` e `rightSlot` após evento `layout`.
- **`tests/components/expressiveTag.test.tsx`**: validar `alignSelf` para `align` padrão (`'start'`), `'center'` e `'end'`.
- **`tests/components/hangmanFigure.test.tsx`**: validar altura/viewBox reduzidos com `0` erros e com `compact={true}`.
- **`tests/mocks/forcaScreen.mock.test.tsx`**: validar centralização de `ExpressiveTag` nas fases `pass-turn`, `playing` e `word-result`, modo compacto para palavra de 9 letras (`INDONÉSIA`), tiles em linha única e uso de `card.borderError`.
