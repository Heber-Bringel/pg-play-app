# 🏗️ Plano de Correção (`plan.md`): fix-adedonha-conflict-phase

- **Branch:** `fix/069-adedonha-conflict-phase`
- **Data:** 2026-12-08
- **Especificação de Origem:** `specs/069-fix-adedonha-conflict-phase/spec.md`
- **Issue vinculada:** `#201`

---

## 1. Verificação Constitucional (*Constitution Check*)

- [x] **Artigo I (SDD)**: Especificação, plano e tarefas em `specs/069-fix-adedonha-conflict-phase/`.
- [x] **Artigo II (MVVM)**: Sanitização de erro na `infra` + `viewmodel`; `view` apenas evita renderizar aviso contraditório.
- [x] **Artigo III (Design System)**: Sem alterações visuais fora dos tokens existentes (`banner.error.*`).
- [x] **Artigo IV (Testabilidade)**: Testes nas 3 camadas (`infra`, `viewmodel`, `view`).

---

## 2. Mapeamento de Arquivos

- `src/infra/services/cloudflareMultiplayerRoomService.ts` — detectar `SCREAMING_SNAKE_CASE` em `TECHNICAL_JARGON_REGEX` e mapear `CONFLICT_PHASE` / `409` de envio encerrado.
- `src/viewmodel/useAdedonhaViewModel.ts` — `formatAdedonhaError`, limpeza de `error` ao mudar de fase no `subscribeToRoom`, e supressão de `ConflictError` redundante após transição de fase.
- `src/view/adedonha.tsx` — evitar banner contraditório de envio encerrado durante `filling` com `secondsRemaining > 0`.
- `tests/` — `tests/unit/cloudflareMultiplayerRoomService.test.ts`, `tests/hooks/useAdedonhaViewModel.test.ts` e `tests/mocks/adedonhaScreen.mock.test.tsx`.
