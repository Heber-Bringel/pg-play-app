# ✅ Lista de Tarefas (`tasks.md`): Site com os Nomes e o Conteúdo Atuais dos Jogos

- **Input:** `specs/090-site-jogos-neutros/spec.md` e `plan.md`
- **Receitas do Harness:** `/commit-e-pr`
- **Issue:** `#246` · **Aprovação humana:** ✅ concedida em 2026-12-14 (inclui os ajustes da seção 5 do plano e a sala de teste no servidor do `.env`)

---

## Fase 1: Teste

- [x] **T001** `tests/unit/siteIntegrity.test.ts`: nomes atuais e ausência de "Adedonha Bíblica" e "Complete o Versículo" nas 3 páginas (deve falhar antes da Fase 2)

## Fase 2: Textos

- [x] **T002** `site/index.html`: metadescrição, letreiro, atalho, cards, âncoras e descrições com pacotes
- [x] **T003** `site/index.html`: etiqueta do herói e descrição do Quiz (ajustes da seção 5 do plano)
- [x] **T004** `site/privacidade.html` (1.5) e `site/termos.html` (1.4)

## Fase 3: Capturas

- [x] **T005** `frase.webp` (remove `versiculo.webp`) e texto alternativo
- [x] **T006** `adedonha.webp` e texto alternativo

## Fase 4: Verificação e entrega

- [x] **T007** `git grep` dos nomes antigos em `site/`, `npm run site:check` e `npm run check`
- [ ] **T008** Commits e PR para `develop` via `/commit-e-pr` (`Closes #246`)
