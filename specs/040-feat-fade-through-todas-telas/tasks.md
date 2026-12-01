# ✅ Lista de Tarefas (`tasks.md`): feat-fade-through-todas-telas

- **Issue:** `#117` (continuação de `#100` e `#114`)

- [x] **T001** `_layout.tsx`: `animation: 'none'` em `screenOptions` e remoção de `BOTTOM_NAV_ROUTES`.
- [x] **T002** `FadeThroughView`: `children` opcional.
- [x] **T003** Envolver cada `return` das 9 telas de jogo em `FadeThroughView`; carregamento com `ready={false}` + `fallback`.
- [x] **T004** `welcome.tsx`: `FadeThroughView` com `ready={!state.splashVisible && !state.loading}`.
- [x] **T005** Testes: layout global e testes de tela com carregamento atrasado, splash e "Reduzir movimento".
- [x] **T006** `npm run check`: arquitetura, Design System e `tsc` OK; testes do app OK (falhas restantes só em `siteIntegrity`, por alterações em `site/` fora desta entrega).
