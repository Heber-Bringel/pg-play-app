# ✅ Lista de Tarefas (`tasks.md`): Animações Material 3 Expressive (`spring physics` e `shape morphing`)

- **Input:** `specs/066-ds-animacoes-spring-shape-morphing/spec.md` e `specs/066-ds-animacoes-spring-shape-morphing/plan.md`
- **Issue vinculada:** `#184`
- **Receitas do Harness:** `/sincronizar-tema`, `/revisar-arquitetura`, `/commit-e-pr`

> ⏸️ **Ponto de Parada Humano (Artigo I da Constituição):** Aguardar aprovação explícita do usuário sobre `spec.md`, `plan.md` e este `tasks.md` antes de iniciar a execução em `src/`, `design-system/` e `tests/`.

---

## Fase 1: Tokens do Design System e Documentação (`src/view/theme.ts` e `design-system/`)
*Objetivo: Definir todos os tokens de movimento e raios pressionados em `theme.ts` e manter a documentação sincronizada.*

- [x] **T001** Adicionar `semantic.motion.scale` (`{ rest: 1, pressed: 0.96, pressedSubtle: 0.98 }`), `semantic.motion.morphCeiling` (`semantic.space.xl`), `component.card.radiusPressed` (`semantic.radius.md`), `component.quiz.option.radiusPressed` (`semantic.radius.md`) e `component.key.radiusPressed` (`semantic.radius.sm`) em `src/view/theme.ts`
- [x] **T002** Atualizar `design-system/02-tokens.md` com os novos tokens semânticos e de componente
- [x] **T003** Atualizar `design-system/04-componentes/botao.md` detalhando o comportamento animado (`Animated.spring`, *shape morphing* em `motion.duration.short` e respeito a `useReduceMotion`)

---

## Fase 2: Hook Compartilhado de Movimento (`src/view/components/`)
*Objetivo: Centralizar a física de mola, interpolação de raio, redução de movimento e cleanup em um único hook.*

- [x] **T004** Criar `src/view/components/useExpressivePressMotion.ts` encapsulando:
  - `Animated.spring` com `motion.spring.spatial` (`damping: 14, stiffness: 280`, `useNativeDriver: true`) para `scale`
  - `Animated.timing` com `motion.duration.short` (`150 ms`, `useNativeDriver: false`) para `shapeProgress` e interpolação contínua com `motion.morphCeiling`
  - Suporte a `useReduceMotion()` (e prop opcional `reduceMotion`) com transição instantânea (`0 ms`)
  - Reset automático ao ficar `disabled` e `.stop()` no unmount

---

## Fase 3: Integração nos 5 Componentes Interativos (`src/view/components/`)
*Objetivo: Aplicar feedback elástico e shape morphing mantendo cores, estados, foco por teclado e acessibilidade.*

- [x] **T005** Atualizar `src/view/components/expressiveButton.tsx` para usar `useExpressivePressMotion` (`motion.scale.pressed`, `button.radius` → `button.radiusPressed`) com `<Animated.View>` + `AnimatedPressable`
- [x] **T006** Atualizar `src/view/components/expressiveChip.tsx` para usar `useExpressivePressMotion` (`motion.scale.pressed`, `chip.radius` → `chip.radiusPressed`), preservando `fullWidth`, `flexGrow`, `size="compact"` e bordas semânticas
- [x] **T007** Atualizar `src/view/components/gameCard.tsx` para usar `useExpressivePressMotion` (`motion.scale.pressedSubtle`, `card.radius` → `card.radiusPressed`), desativado quando `disabled || !onPress`
- [x] **T008** Atualizar `src/view/components/quizOption.tsx` para usar `useExpressivePressMotion` (`motion.scale.pressed`, `quiz.option.radius` → `quiz.option.radiusPressed`) em `default`/`selected`, preservando `radius.md`/`radius.sm` em `correct`/`wrong`
- [x] **T009** Atualizar `src/view/components/letterKey.tsx` para usar `useExpressivePressMotion` (`motion.scale.pressed`, `key.radius` → `key.radiusPressed`) em `available`, preservando `radius.full`/`key.radius` em `hit`/`miss`

---

## Fase 4: Suíte de Testes (`tests/`)
*Objetivo: Garantir cobertura completa dos tokens, animações, estados e redução de movimento.*

- [x] **T010** Atualizar `tests/__mocks__/react-native.tsx` com `Animated.createAnimatedComponent`, suporte multiponto em `Animated.Value.interpolate` e atualização de valor em `spring`/`timing`
- [x] **T011** Atualizar `tests/tokens.test.ts` validando `motion.scale.*`, `motion.morphCeiling`, `card.radiusPressed`, `quiz.option.radiusPressed` e `key.radiusPressed`
- [x] **T012** Atualizar/criar testes de animação (`Animated.spring`, `Animated.timing`, *shape morphing* e `reduceMotion`) em `tests/components/expressiveButton.test.tsx`, `tests/components/expressiveChip.test.tsx`, `tests/components/gameCard.test.tsx`, `tests/components/quizOption.test.tsx` e `tests/components/letterKey.test.tsx` (além de garantir compatibilidade com `tests/components.test.tsx`)

---

## Fase 5: Verificação, Commits e Pull Request
*Objetivo: Garantir 0 violações no Harness e entregar PR rastreável vinculado à Issue `#184`.*

- [x] **T013** Executar `npm run check` (`check-arquitetura.mjs`, `check-design-system.mjs`, `tsc --noEmit`, `jest`) e confirmar **0 violações**
- [x] **T014** Realizar commits convencionais e abrir Pull Request mirando `develop` com `Closes #184` e referência a `specs/066-ds-animacoes-spring-shape-morphing/`
