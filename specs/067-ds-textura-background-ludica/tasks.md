# ✅ Lista de Tarefas (`tasks.md`): Textura Lúdica e Sutil no Background das Telas

- **Input:** `specs/067-ds-textura-background-ludica/spec.md` e `specs/067-ds-textura-background-ludica/plan.md`
- **Issue vinculada:** `#186`
- **Receitas do Harness:** `/sincronizar-tema`, `/revisar-arquitetura`, `/commit-e-pr`

> ⏸️ **Ponto de Parada Humano (Artigo I da Constituição):** Aguardar aprovação explícita do usuário sobre `spec.md`, `plan.md` e este `tasks.md` antes de iniciar a execução em `src/`, `design-system/` e `tests/`.

---

## Fase 1: Tokens do Design System e Documentação (`src/view/theme.ts` e `design-system/`)
*Objetivo: Definir os tokens de textura em `theme.ts` (Claro/Escuro) e documentar o novo componente no Design System.*

- [x] **T001** Definir `component.backgroundPattern` (`strokeColor`, `opacity`, `strokeWidth`, `tileSize`, `baseTileSize`) e export nomeado `backgroundPattern` em `src/view/theme.ts` para Claro e Escuro (Opção 2 aprovada no Figma)
- [x] **T002** Atualizar `design-system/02-tokens.md` documentando os tokens `backgroundPattern.*`
- [x] **T003** Criar `design-system/04-componentes/fundo-ludico.md` e atualizar o mapa/inventário em `design-system/README.md`

---

## Fase 2: Componente `PlayfulBackground` (`src/view/components/`)
*Objetivo: Construir a textura SVG decorativa usando `react-native-svg` e tokens exclusivos do tema.*

- [x] **T004** Implementar `src/view/components/playfulBackground.tsx` renderizando `<Svg>` com posicionamento absoluto, `pointerEvents="none"`, ocultação completa para acessibilidade (`accessible={false}`, `accessibilityElementsHidden`, `importantForAccessibility="no-hide-descendants"`), tile `200×200 dp` em deslocamento de tijolo com os 18 doodles PG PLAY + micro-preenchedores (Opção 2) e sem opção de desativação

---

## Fase 3: Integração em Todas as Telas (`src/view/components/` e `src/view/*.tsx`)
*Objetivo: Garantir a textura visível em todas as 13 telas (incluindo carregamento, vazio, erro e transição Dia/Noite).*

- [x] **T005** Integrar `<PlayfulBackground />` e `backgroundColor: activeTokens.semantic.color.surface` em `src/view/components/fadeThroughView.tsx` (estados `ready` e `!ready`)
- [x] **T006** Remover `backgroundColor: color.surface` redundante dos containers internos ao `FadeThroughView` nas telas em `src/view/*.tsx` que cobririam a textura
- [x] **T007** Garantir `<PlayfulBackground />` nos estados de erro antecipado de `src/view/index.tsx` e `src/view/scoreboard.tsx`, e dentro do container animado Dia/Noite de `src/view/cidade-dorme.tsx`

---

## Fase 4: Suíte de Testes (`tests/`)
*Objetivo: Validar tokens, contraste WCAG composto em Claro/Escuro, acessibilidade e integração nas telas.*

- [x] **T008** Atualizar `tests/tokens.test.ts` validando `backgroundPattern` em `tokens` e `darkTokens` e comprovando contraste WCAG 2.1 AA composto (`>= 4,5:1` textos, `>= 3,0:1` contornos) sobre a textura
- [x] **T009** Criar `tests/components/playfulBackground.test.tsx` testando modos Claro/Escuro, propriedades decorativas (`pointerEvents`, acessibilidade) e presença automática no `FadeThroughView`

---

## Fase 5: Verificação, Commits e Pull Request
*Objetivo: Garantir 0 violações no Harness e entregar PR rastreável vinculado à Issue `#186`.*

- [x] **T010** Executar `npm run check` (`check-arquitetura.mjs`, `check-design-system.mjs`, `tsc --noEmit`, `jest`) e confirmar **0 violações**
- [x] **T011** Realizar commits convencionais e abrir Pull Request mirando `develop` com `Closes #186`, labels, milestone `v0.1.0` e revisores
