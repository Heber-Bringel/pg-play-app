# Tarefas 056 — Issue #159 (Ajuste de teclado em todas as telas)

- **Input:** `specs/056-fix-teclado-todas-telas/spec.md` e `plan.md`
- **Ordem:** `app.json` → `src/view/` → `tests/` → `npm run check`

## Fase 1: Configuração

- [x] **T001 (App):** Confirmar `expo.android.softwareKeyboardLayoutMode: "resize"` em `app.json` (sem alteração) e registrar a decisão no `plan.md`.

## Fase 2: View (`src/view/`)

- [x] **T002 (View):** Envolver o `ScrollView` de `src/view/termometro.tsx` em `KeyboardAvoidingView` com `behavior="padding"` e adicionar `automaticallyAdjustKeyboardInsets`.
- [x] **T003 (View):** Trocar `behavior={Platform.OS === 'ios' ? 'padding' : 'height'}` por `behavior="padding"` em `src/view/teams.tsx` e remover `Platform` do import.
- [x] **T004 (View):** Aplicar a mesma troca nas 2 ocorrências de `src/view/adedonha.tsx`.
- [x] **T005 (View):** Aplicar a mesma troca nas 2 ocorrências de `src/view/cidade-dorme.tsx`.
- [x] **T006 (View):** Aplicar a mesma troca nas 2 ocorrências de `src/view/desenho.tsx`.

## Fase 3: Testes (`tests/`)

- [x] **T007 (Tests):** Atualizar `tests/mocks/termometroScreen.mock.test.tsx` para verificar o campo custom dentro do `KeyboardAvoidingView`.
- [x] **T008 (Tests):** Adicionar asserções de `behavior="padding"` e `keyboardShouldPersistTaps="handled"` em `teamsScreen`, `adedonhaScreen`, `cidadeDormeScreen` e `desenhoScreen`.

## Fase 4: Verificação e PR

- [x] **T009 (Check):** Executar `npm run check` com 0 violações.
- [x] **T010 (Git):** Commits convencionais granulares (`docs`, `fix(view)`, `test(tests)`) e Pull Request vinculando `Closes #159`.
