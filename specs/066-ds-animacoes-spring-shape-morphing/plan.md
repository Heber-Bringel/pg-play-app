# 🏗️ Plano de Implementação Técnica (`plan.md`): Animações Material 3 Expressive (`spring physics` e `shape morphing`)

- **Branch:** `feat/066-ds-animacoes-spring-shape-morphing`
- **Data:** 2026-12-07
- **Especificação de Origem:** `specs/066-ds-animacoes-spring-shape-morphing/spec.md`
- **Constituição de Referência:** `.specify/memory/constitution.md`
- **Issue vinculada:** `#184`

---

## 1. Resumo Técnico

Esta entrega atualiza o Design System **PG Play Expressive** na camada de apresentação (`src/view/`), documentação (`design-system/`) e suíte de testes (`tests/`), sem modificar `model`, `infra`, `usecase`, `di`, `viewmodel` ou `app`. O movimento tátil de toque é encapsulado no hook reutilizável `useExpressivePressMotion` (combinando `Animated.spring` nativo para escala e `Animated.timing` para *shape morphing* de `borderRadius`, com suporte a `useReduceMotion` e reset seguro por `disabled`), consumido por `ExpressiveButton`, `ExpressiveChip`, `GameCard`, `QuizOption` e `LetterKey` a partir de tokens centralizados em `src/view/theme.ts`.

---

## 2. Verificação Constitucional (*Constitution Check*)

*GATE OBRIGATÓRIO: Todos os itens abaixo devem estar marcados antes de gerar o `tasks.md` ou iniciar código.*

- [x] **Artigo I (SDD)**: A especificação `spec.md` está completa e validada com os requisitos `RF`/`RNF` e vínculo com a Issue `#184`.
- [x] **Artigo II (MVVM 7 Pastas)**: Todos os arquivos planejados residem apenas em `src/view/` (e documentação em `design-system/` + testes em `tests/`), sem criar pastas novas em `src/`.
- [x] **Artigo II (Rotas Finas e View Burra)**: *N/A para rotas novas* — nenhuma tela ou rota é adicionada; os componentes continuam 100% controlados por props sem importar `viewmodel`, `usecase`, `infra`, `di` ou `expo-router`.
- [x] **Artigo II (Vocabulário)**: Nenhum arquivo, interface ou classe usa `Repository` ou `Connector`.
- [x] **Artigo III (Design System)**: Todos os valores numéricos de escala, duração, parâmetros de mola, teto de morphing e raios vêm exclusivamente de `src/view/theme.ts` via `useTheme()`.
- [x] **Artigo IV (Testabilidade Offline)**: Cobertura determinística em Jest/RNTL com mock atualizado de `Animated` em `tests/__mocks__/react-native.tsx`, sem dependências nativas externas.

---

## 3. Mapeamento de Arquivos nas 7 Camadas do MVVM

*(Camadas `model/`, `infra/`, `usecase/`, `di/`, `viewmodel/` e `app/` não sofrem alterações nesta tarefa de Design System.)*

```text
src/
└─ view/
   ├─ theme.ts                                      # Novos tokens: semantic.motion.scale, morphCeiling, card/quiz/key.radiusPressed
   └─ components/
      ├─ useExpressivePressMotion.ts                # Hook reutilizável (Animated.spring + shape morphing + useReduceMotion)
      ├─ expressiveButton.tsx                       # Aplica scale + shape morphing (button.radius -> button.radiusPressed)
      ├─ expressiveChip.tsx                         # Aplica scale + shape morphing (chip.radius -> chip.radiusPressed)
      ├─ gameCard.tsx                               # Aplica scale sutil + shape morphing (card.radius -> card.radiusPressed)
      ├─ quizOption.tsx                             # Aplica scale + shape morphing em default/selected (preserva correct/wrong)
      └─ letterKey.tsx                              # Aplica scale + shape morphing quando available (preserva hit/miss)

design-system/
├─ 02-tokens.md                                     # Documentar motion.scale.*, motion.morphCeiling e novos radiusPressed
└─ 04-componentes/
   └─ botao.md                                      # Atualizar seção de comportamento/estados com spring physics e reduceMotion

tests/
├─ __mocks__/react-native.tsx                       # Suporte a Animated.createAnimatedComponent, interpolate multiponto e start()
├─ tokens.test.ts                                   # Validar novos tokens de motion e raios pressionados
└─ components/
   ├─ expressiveButton.test.tsx                     # Testes de spring, shape morphing, variantes e reduceMotion
   ├─ expressiveChip.test.tsx                       # Testes de spring, shape morphing e reduceMotion no ExpressiveChip
   ├─ gameCard.test.tsx                             # Testes de escala sutil, shape morphing, modo summary e reduceMotion
   ├─ quizOption.test.tsx                           # Testes de spring, shape morphing, preservando correct/wrong e reduceMotion
   └─ letterKey.test.tsx                            # Testes de spring, shape morphing em available, preservando hit/miss e reduceMotion
```

### Detalhes técnicos de implementação do `useExpressivePressMotion`

1. **Dois drivers independentes (sem conflito no React Native):**
   - `scaleAnim` (`Animated.Value(1)`): animado por `Animated.spring` com `{ toValue, damping: motion.spring.spatial.damping, stiffness: motion.spring.spatial.stiffness, useNativeDriver: true }`, aplicado em um `<Animated.View>` externo ao `AnimatedPressable` (mantendo props de layout como `fullWidth` e `flexGrow` no wrapper externo quando necessário, ex.: `ExpressiveChip`).
   - `shapeAnim` (`Animated.Value(0)`): animado por `Animated.timing` com `{ toValue: 1 | 0, duration: motion.duration.short, useNativeDriver: false }`, interpolando `borderRadius` diretamente no `AnimatedPressable = Animated.createAnimatedComponent(Pressable)` (exigido porque `borderRadius` não suporta `useNativeDriver: true` no Android/iOS).
2. **Interpolação contínua de pílula (`radius.full` = `9999`):**
   - Quando `restRadius > motion.morphCeiling` (`32`), usar `inputRange: [0, 0.01, 1]` e `outputRange: [restRadius, motion.morphCeiling, pressedRadius]`, garantindo transição visual fluida ao longo dos `150 ms` sem travar em `9999` e preservando exatamente `restRadius` (`9999`) no repouso (`0`) e `pressedRadius` (`16`) no pressionado (`1`).
   - Quando `restRadius <= motion.morphCeiling`, usar `inputRange: [0, 1]` e `outputRange: [restRadius, pressedRadius]`.
3. **Redução de movimento (`RNF09`):**
   - O hook lê `useReduceMotion()` e aceita override opcional `reduceMotion?: boolean` (`const shouldReduceMotion = reduceMotionProp ?? systemReduceMotion`).
   - Quando `shouldReduceMotion` é `true`, `onPressIn` e `onPressOut` atualizam `scaleAnim.setValue(...)` e `shapeAnim.setValue(...)` diretamente (`0 ms`), sem chamar `Animated.spring` nem `Animated.timing`.
4. **Conformidade com `scripts/check-design-system.mjs`:**
   - Embora `AnimatedPressable` seja o componente renderizado, manter `<Pressable>` ou validar como `check-design-system.mjs` inspeciona `PRESSABLE_TAGS`:
     - **Atenção:** `Animated.createAnimatedComponent(Pressable)` produz tag `<AnimatedPressable>`, que não dispara falso positivo, e as props `minHeight`/`height`, `accessibilityRole` e `accessibilityLabel` continuarão declaradas explicitamente para manter `100%` de compatibilidade com a acessibilidade e o Design System.
     - Alternativa segura: encapsular o `<Pressable>` ou manter `AnimatedPressable` com exatamente os mesmos atributos `accessibilityRole`, `accessibilityLabel`, `accessibilityState`, `minHeight`/`height`. Nenhuma cor ou número literal fora de `src/view/theme.ts`.

---

## 4. Inventário do Design System (`PG Play Expressive`)

| Elemento da Tela | Componente (`@/view/components/`) | Tokens Semânticos / Componente (`@/view/theme`) |
| :--- | :--- | :--- |
| Botões de ação e ícones | `ExpressiveButton` | `motion.spring.spatial`, `motion.duration.short`, `motion.scale.rest`, `motion.scale.pressed`, `motion.morphCeiling`, `button.radius`, `button.radiusPressed` |
| Chips de filtro e seleção | `ExpressiveChip` | `motion.spring.spatial`, `motion.duration.short`, `motion.scale.rest`, `motion.scale.pressed`, `motion.morphCeiling`, `chip.radius`, `chip.radiusPressed` |
| Cards de minigames | `GameCard` | `motion.spring.spatial`, `motion.duration.short`, `motion.scale.rest`, `motion.scale.pressedSubtle`, `card.radius`, `card.radiusPressed`, `card.borderPressed` |
| Alternativas do Quiz | `QuizOption` | `motion.spring.spatial`, `motion.duration.short`, `motion.scale.rest`, `motion.scale.pressed`, `quiz.option.radius`, `quiz.option.radiusPressed`, `radius.md`, `radius.sm` |
| Teclado da Forca | `LetterKey` | `motion.spring.spatial`, `motion.duration.short`, `motion.scale.rest`, `motion.scale.pressed`, `key.radius`, `key.radiusPressed`, `radius.full` |

---

## 5. Estratégia de Testes (`tests/`)

- **Testes de Tokens (`tests/tokens.test.ts`):**
  - Validar `motion.scale` (`rest: 1`, `pressed: 0.96`, `pressedSubtle: 0.98`), `motion.morphCeiling` (`32`), `card.radiusPressed` (`16`), `quiz.option.radiusPressed` (`16`) e `key.radiusPressed` (`8`) nos temas claro e escuro.
- **Testes de Componentes (`tests/components/*.test.tsx` e `tests/components.test.tsx`):**
  - Espionar `Animated.spring` e `Animated.timing` ao disparar `onPressIn` e `onPressOut` nos 5 componentes, verificando os parâmetros exatos (`damping: 14`, `stiffness: 280`, `duration: 150`) e o retorno ao repouso.
  - Verificar todos os estados (`default`, `pressed`, `focused`, `disabled`, `selected`, `correct`, `wrong`, `hit`, `miss`, `highlightLeader`) e acessibilidade (`accessibilityRole`, `accessibilityLabel`, `accessibilityState`).
  - Testar `reduceMotion` (tanto via mock de `AccessibilityInfo.isReduceMotionEnabled` quanto via prop `reduceMotion`), garantindo que `Animated.spring` e `Animated.timing` **não** sejam chamados e que a troca visual aconteça imediatamente (`0 ms`).
- **Portão final:** executar `npm run check` (`check-arquitetura.mjs`, `check-design-system.mjs`, `tsc --noEmit`, `jest`) com **0 violações**.
