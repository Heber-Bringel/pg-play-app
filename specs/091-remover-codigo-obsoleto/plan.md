# 🏗️ Plano de Implementação Técnica (`plan.md`): Remoção de Código Obsoleto

- **Branch:** `refactor/251-remover-codigo-obsoleto`
- **Data:** 2026-12-15
- **Especificação de Origem:** `specs/091-remover-codigo-obsoleto/spec.md`
- **Constituição de Referência:** `.specify/memory/constitution.md`

---

## 1. Resumo Técnico

São só remoções e ajustes de comentários, sem código novo. A varredura comparou cada `export` de `src/` com os usos em `src/` e `tests/`. Ela achou 4 símbolos que nem o próprio arquivo usa. Depois ampliamos o escopo com o hook do Hub e o fluxo Maestro do Quiz. O hook deixa de ler o placar, porque o pódio está na tela de boas-vindas desde o PR `#240`. A carga também passa a fazer **uma** chamada a `listMinigames('', modalidade)`, em vez de duas. Como a busca saiu da tela, a consulta é sempre vazia e o catálogo completo só servia para o `allGamesCount`. O código sai **de fora para dentro**: primeiro a `view`, depois o `usecase` e por último o `model`. Assim o `tsc` não quebra entre um commit e outro.

---

## 2. Verificação Constitucional (*Constitution Check*)

- [x] **Artigo I (SDD)**: `spec.md` descreve os 4 trechos, os comentários e o que fica fora.
- [x] **Artigo II (MVVM 7 Pastas)**: só remove arquivos e trechos; nenhuma pasta nova.
- [x] **Artigo II (Rotas Finas e View Burra)**: nenhuma rota muda. O componente removido não é importado por nenhuma tela.
- [x] **Artigo II (Vocabulário)**: nenhum nome novo.
- [x] **Artigo III (Design System)**: nenhum token ou componente do `design-system/` é citado pelo arquivo removido. O cabeçalho continua com os componentes atuais.
- [x] **Artigo IV (Testabilidade Offline)**: o `container.ts` e as classes `Memory*` não mudam.

---

## 3. Mapeamento de Arquivos nas 7 Camadas do MVVM

```text
src/
├─ model/
│  ├─ entities/contentPack.ts            # remove o tipo ContentPackCategory
│  └─ services/
│     ├─ iHapticService.ts               # comentários: "Versículo" → "Complete a Frase"
│     └─ iSoundService.ts                # comentários: "Versículo" → "Complete a Frase"
├─ viewmodel/
│  └─ useHubViewModel.ts                 # remove leaderTeam, totalTeams, allGamesCount, searchQuery e 3 ações; carga sem getScoreboard
├─ usecase/
│  ├─ cidadeDormeUseCases.ts             # remove evaluateCidadeDormeWinner e o import de CidadeDormeAlignment
│  └─ desenhoUseCases.ts                 # remove DESENHO_THEME_REVEAL_SECONDS
└─ view/
   └─ components/themeModeSwitcher.tsx   # arquivo removido
```

```text
tests/
├─ hooks/useHubViewModel.test.ts         # tira busca, líder, contagens e ações removidas; #187 testado pela modalidade
├─ hooks/gameFeedback.viewmodels.test.ts # comentário "Versículo" → "Complete a Frase"
└─ mocks/hubScreen.mock.test.tsx         # HubState/HubActions sem os campos removidos
e2e/
└─ flows/02-partida-quiz-ate-placar-steps.yaml  # "Parâmetros da Partida" → "Regras da Partida"
```

`infra/`, `di/` e `app/` não mudam.

---

## 4. Inventário do Design System (`PG Play Expressive`)

Nenhuma tela muda. O arquivo removido usava `ExpressiveButton`, `ExpressiveChip` e `ExpressiveTag`, que continuam em uso em outras telas.

---

## 5. Riscos

1. **Import dinâmico ou por texto:** a busca não achou nenhum `require` nem string com os nomes removidos. O `tsc` do `npm run check` confirma.
2. **Cobertura:** o `themeModeSwitcher.tsx` tinha 0% de cobertura. Removê-lo melhora um pouco os números do relatório.
