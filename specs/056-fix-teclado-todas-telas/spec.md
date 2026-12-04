# Especificação 056 — Ajuste automático de teclado em todas as telas com entrada de texto (Issue #159)

- **Issue:** #159
- **Caso de Uso:** Transversal (UC02, UC07, UC08, UC11, UC12)
- **Requisitos:** RNF09 (Ergonomia Mobile), CS-01 (IHC / Acessibilidade)
- **Branch:** `fix/159-teclado-todas-telas`

## 1. Problema e Motivação

Em aparelhos Android/iOS, ao tocar em um campo de texto (`ExpressiveTextField` / `TextInput`), o teclado virtual pode cobrir o próprio campo digitado ou o botão de ação (ex.: *Adicionar Equipe*, *Adicionar Participante*, *Enviar Palpite*). O comportamento também é inconsistente entre telas:

- `src/view/termometro.tsx` possui campo de texto **sem** `KeyboardAvoidingView`.
- As telas `teams.tsx`, `adedonha.tsx`, `cidade-dorme.tsx` e `desenho.tsx` usam `behavior="height"` no Android, o que é incompatível com o modo **edge-to-edge** do Expo SDK 58 (a janela não redimensiona mais com o teclado).
- O toque no botão de envio com o teclado aberto precisa funcionar no primeiro toque.

## 2. Histórias de Usuário e Cenários (Dado / Quando / Então)

### P1 — Campo focado visível acima do teclado

- **Dado** que o usuário está em uma tela com campo de texto (`teams`, `termometro`, `adedonha`, `cidade-dorme` ou `desenho`),
- **Quando** ele toca no campo e o teclado virtual abre,
- **Então** o campo focado e o botão de ação permanecem visíveis acima do teclado, em Android e iOS.

### P1 — Envio no primeiro toque

- **Dado** que o teclado virtual está aberto e o usuário toca no botão de ação,
- **Quando** o botão é pressionado uma única vez,
- **Então** a ação é disparada imediatamente, sem exigir um toque extra para fechar o teclado (`keyboardShouldPersistTaps="handled"`).

### P2 — Consistência entre telas

- **Dado** que o app usa o mesmo padrão de teclado em todas as telas,
- **Quando** uma nova tela com `ExpressiveTextField` for criada,
- **Então** ela segue o mesmo `KeyboardAvoidingView` com `behavior="padding"`, `ScrollView` com `keyboardShouldPersistTaps="handled"` e `automaticallyAdjustKeyboardInsets` no iOS.

### Casos de Borda

- **Tela do termômetro com nomes personalizados:** o campo só aparece quando o modo `custom` é escolhido; o `KeyboardAvoidingView` deve envolver o `ScrollView` inteiro para funcionar em qualquer altura de conteúdo.
- **Android com `softwareKeyboardLayoutMode: "resize"`:** manter `resize` e **nunca** usar `pan` com `behavior="padding"` (o campo subiria duas vezes, conforme documentação oficial do Expo).
- **Modais:** nenhum modal atual possui `TextInput`; os campos do lobby multiplayer herdam o `KeyboardAvoidingView` da tela que os renderiza.

## 3. Requisitos da Funcionalidade

### Requisitos Funcionais (`RF`)

- **`RF-01`**: Toda tela de `src/view/` que renderiza `ExpressiveTextField` deve envolver seu `ScrollView` em um `KeyboardAvoidingView` com `behavior="padding"`.
- **`RF-02`**: Todo `ScrollView` que contenha campo de texto deve declarar `keyboardShouldPersistTaps="handled"` e `automaticallyAdjustKeyboardInsets`.
- **`RF-03`**: `app.json` deve manter `expo.android.softwareKeyboardLayoutMode` igual a `"resize"`.
- **`RF-04`**: O padrão deve ser coberto por testes de tela em `tests/mocks/`.

### Entidades de Domínio Envolvidas

- Nenhuma. A entrega é exclusivamente de apresentação (`src/view/`) e configuração (`app.json`).

## 4. Critérios de Sucesso e Acessibilidade

- **`CS-01` (IHC / Acessibilidade)**: O campo focado e o botão de envio permanecem visíveis acima do teclado virtual em Android e iOS; alvos de toque continuam com `>= 48 dp`.
- **`CS-02` (Arquitetura MVVM)**: Nenhuma alteração em `model`, `infra`, `usecase`, `di`, `viewmodel` ou `app/`; `npm run check` com **0 violações**.
