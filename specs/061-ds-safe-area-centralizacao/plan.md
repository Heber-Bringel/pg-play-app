# 🏗️ Plano de Implementação Técnica (`plan.md`): ds-safe-area-centralizacao

- **Branch:** `feat/061-ds-safe-area-centralizacao`
- **Data:** 2026-12-07
- **Especificação de Origem:** `specs/061-ds-safe-area-centralizacao/spec.md`
- **Constituição de Referência:** `.specify/memory/constitution.md`
- **Protótipo Aprovado no Figma:** Página `13 · Issue #160 · Safe Area e Centralização (Protótipo)` (`node-id=160:189`)

---

## 1. Resumo Técnico

Padronização de Safe Area (*insets* dinâmicos via `react-native-safe-area-context`) e centralização responsiva (`maxWidth: 560 dp` para telas e `448 dp` para modais) no Design System **PG Play Expressive v1.5.0**. A implementação adiciona tokens semânticos de `layout` em `src/view/theme.ts`, cria o hook seguro `useSafeAreaInsetsSafe` e os wrappers `SafeScreenContainer` e `SafeModalContainer`, ajusta `_layout.tsx` para *edge-to-edge* inferior, atualiza `ShortNavigationBar`, os 4 modais + splash e todas as 13 telas em `src/view/*.tsx`.

---

## 2. Verificação Constitucional (*Constitution Check*)

- [x] **Artigo I (SDD)**: A especificação `spec.md` está completa e alinhada à Issue `#160` e ao protótipo aprovado no Figma.
- [x] **Artigo II (MVVM 7 Pastas)**: Todos os arquivos residem apenas em `src/app/` (`_layout.tsx`) e `src/view/` (`theme.ts`, `components/`, telas).
- [x] **Artigo II (Rotas Finas e View Burra)**: Nenhuma regra de negócio ou navegação adicionada na `View`.
- [x] **Artigo II (Vocabulário)**: Nenhum uso de `Repository` ou `Connector`.
- [x] **Artigo III (Design System)**: Zero cores literais fora de `src/view/theme.ts`, zero números mágicos (`DS-NUMERO-MAGICO`), uso exclusivo de `useTheme()` e tokens de `semantic.layout` em múltiplos de `8 dp`.
- [x] **Artigo IV (Testabilidade)**: `SafeAreaInsetsContext` no mock de testes permite simular *insets* reais sem quebrar suítes existentes.

---

## 3. Mapeamento de Arquivos nas 7 Camadas do MVVM

```text
src/
├─ app/
│  └─ _layout.tsx                              # SafeAreaView com edges={['top', 'left', 'right']}
└─ view/
   ├─ theme.ts                                 # semantic.layout: maxContentWidth (560), modalMaxWidth (448), safeBottomGap (16)
   ├─ components/
   │  ├─ useSafeAreaInsetsSafe.ts              # Hook com fallback seguro para testes fora de SafeAreaProvider
   │  ├─ safeScreenContainer.tsx               # Wrapper de centralização responsiva (560 dp) e insets opcionais
   │  ├─ safeModalContainer.tsx                # Wrapper de Safe Area para <Modal> (dialog | sheet | fullscreen)
   │  ├─ shortNavigationBar.tsx                # Fundo edge-to-edge com paddingBottom dinâmico e linha centralizada em 560 dp
   │  ├─ confirmModal.tsx                      # statusBarTranslucent + SafeModalContainer('dialog') + modalMaxWidth
   │  ├─ quizAnswerModal.tsx                   # statusBarTranslucent + SafeModalContainer('sheet') + modalMaxWidth + insets.bottom
   │  ├─ cidadeDormePlayersModal.tsx           # statusBarTranslucent + SafeModalContainer('dialog') + modalMaxWidth
   │  ├─ turnCountdownOverlay.tsx              # SafeModalContainer('fullscreen')
   │  └─ welcomeSplashOverlay.tsx              # Padding top/bottom respeitando insets
   └─ (13 telas: welcome, index, teams, scoreboard, mimica, quiz, forca, versiculo, quem-sou-eu, termometro, adedonha, cidade-dorme, desenho)
      └─ Centralização em layout.maxContentWidth (560 dp) + insets.bottom em scroll/estados/rodapés fixos

tests/
├─ __mocks__/react-native-safe-area-context.tsx # SafeAreaInsetsContext + useSafeAreaInsets via useContext
├─ tokens.test.ts                              # Validação dos novos tokens semantic.layout
├─ components/rootLayoutTransitions.test.tsx   # Verificação de edges={['top', 'left', 'right']}
└─ components/safeAreaAndCentering.test.tsx    # Testes de SafeScreenContainer, SafeModalContainer, ShortNavigationBar e modais
```

---

## 4. Inventário do Design System (`PG Play Expressive`)

| Elemento | Componente / Arquivo | Tokens (`@/view/theme`) |
| :--- | :--- | :--- |
| Largura máxima de telas | `SafeScreenContainer` / telas | `semantic.layout.maxContentWidth` (`560 dp`) |
| Largura máxima de modais | `ConfirmModal`, `QuizAnswerModal`, `CidadeDormePlayersModal` | `semantic.layout.modalMaxWidth` (`448 dp`) |
| Respiro inferior seguro | `SafeModalContainer`, `QuizAnswerModal`, rodapés | `semantic.layout.safeBottomGap` (`space.md` = `16 dp`), `space.sm` (`8 dp`), `space.lg` (`24 dp`), `space.xl` (`32 dp`) |
| Navegação inferior global | `ShortNavigationBar` | `component.navBar.*`, `semantic.layout.maxContentWidth`, `semantic.space.sm/md` |

---

## 5. Estratégia de Testes (`tests/`)

- **Tokens (`tests/tokens.test.ts`):** garante `layout.maxContentWidth === 560`, `layout.modalMaxWidth === 448`, `layout.safeBottomGap === 16`, múltiplos de `8 dp` em claro e escuro.
- **Layout raiz (`tests/components/rootLayoutTransitions.test.tsx`):** confirma `edges={['top', 'left', 'right']}` na `SafeAreaView`.
- **Safe Area & Centralização (`tests/components/safeAreaAndCentering.test.tsx`):** valida com `SafeAreaInsetsContext.Provider` os *paddings* e `maxWidth` em `SafeScreenContainer`, `SafeModalContainer`, `ShortNavigationBar`, `QuizAnswerModal`, `ConfirmModal`, `CidadeDormePlayersModal` e `TurnCountdownOverlay`.
