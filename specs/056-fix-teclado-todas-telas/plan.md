# Plano Técnico 056 — Ajuste automático de teclado em todas as telas (Issue #159)

## 1. Resumo Técnico

Padroniza o tratamento do teclado virtual nas telas que possuem `ExpressiveTextField`. O `KeyboardAvoidingView` passa a usar `behavior="padding"` nas duas plataformas (exigência do Android **edge-to-edge** no Expo SDK 58), o `ScrollView` mantém `keyboardShouldPersistTaps="handled"` e `automaticallyAdjustKeyboardInsets`, e a tela do Termômetro — única sem tratamento — recebe o mesmo padrão. Nenhuma camada de domínio é alterada.

## 2. Verificação Constitucional (Constitution Check)

- [x] **Artigo I (SDD):** `spec.md`, `plan.md` e `tasks.md` em `specs/056-fix-teclado-todas-telas/`.
- [x] **Artigo II (MVVM 7 Pastas):** Alterações restritas a `src/view/` e `app.json`.
- [x] **Artigo II (Rotas Finas e View Burra):** Nenhuma rota ou ViewModel alterada; sem `expo-router` na View.
- [x] **Artigo II (Vocabulário):** Nenhum `Repository` ou `Connector` introduzido.
- [x] **Artigo III (Design System):** Nenhuma cor/medida literal nova; apenas props de teclado do React Native.
- [x] **Artigo IV (Testabilidade Offline):** Sem dependência de `src/infra/`; testes com RNTL.

## 3. Mapeamento por Camada

```text
app.json                                   # mantém softwareKeyboardLayoutMode: "resize"
src/view/termometro.tsx                    # adiciona KeyboardAvoidingView (behavior="padding")
src/view/teams.tsx                         # behavior="padding" + remove Platform
src/view/adedonha.tsx                      # 2x behavior="padding" + remove Platform
src/view/cidade-dorme.tsx                  # 2x behavior="padding" + remove Platform
src/view/desenho.tsx                       # 2x behavior="padding" + remove Platform
tests/mocks/termometroScreen.mock.test.tsx # campo custom dentro do KeyboardAvoidingView
tests/mocks/teamsScreen.mock.test.tsx      # behavior e keyboardShouldPersistTaps
tests/mocks/adedonhaScreen.mock.test.tsx   # behavior e keyboardShouldPersistTaps
tests/mocks/cidadeDormeScreen.mock.test.tsx# behavior e keyboardShouldPersistTaps
tests/mocks/desenhoScreen.mock.test.tsx    # behavior e keyboardShouldPersistTaps
```

## 4. Decisão Técnica (Expo SDK 58 / edge-to-edge)

A documentação oficial do Expo (`guides/keyboard-handling`) orienta:

1. Definir `behavior` **nas duas plataformas** — no Android edge-to-edge a janela não redimensiona sozinha.
2. Usar `padding` (funciona melhor) e **nunca** combinar `softwareKeyboardLayoutMode: "pan"` com `behavior="padding"`.
3. Usar `useHeaderHeight()` em `keyboardVerticalOffset` apenas quando houver header nativo — não é o caso (o app usa `headerShown: false`).

Por isso o padrão atual (`Platform.OS === 'ios' ? 'padding' : 'height'`) é substituído por `behavior="padding"` literal, e o import de `Platform` é removido dos arquivos onde era usado só para esse ternário.

## 5. Inventário do Design System

| Elemento | Componente (`@/view/components/`) | Tokens (`@/view/theme`) |
| :--- | :--- | :--- |
| Campo de texto | `ExpressiveTextField` | `component.input.*`, `semantic.color.*` |
| Container de rolagem | `ScrollView` (nativo) | `semantic.space.*` |
| Tela | `FadeThroughView` | `semantic.color.surface` |

## 6. Estratégia de Testes

- **Telas (`tests/mocks/*.mock.test.tsx`):** renderizar cada tela com ViewModel mockada e verificar que existe `KeyboardAvoidingView` com `behavior="padding"` e `ScrollView` com `keyboardShouldPersistTaps="handled"`.
- **Termômetro:** garantir que o campo de nome personalizado é renderizado dentro do `KeyboardAvoidingView`.
- **Limitação:** RNTL não simula o teclado nativo; a validação final é manual em device (Android com navegação por gestos e iOS com notch).
