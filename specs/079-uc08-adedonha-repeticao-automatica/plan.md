# 🏗️ Plano de Implementação Técnica (`plan.md`): Validação Automática de Palavras Repetidas na Apuração da Adedonha

- **Branch:** `feat/079-uc08-adedonha-repeticao-automatica`
- **Data:** 2026-12-09
- **Especificação de Origem:** `specs/079-uc08-adedonha-repeticao-automatica/spec.md`
- **Constituição de Referência:** `.specify/memory/constitution.md`

---

## 1. Resumo Técnico

A solução converte o julgamento do Moderador na Adedonha Bíblica em uma decisão binária (`'valid' | 'invalid'`) de dentro para fora: atualiza o domínio (`AdedonhaTallyVerdict` e `IAdedonhaRoomService`), implementa o recálculo automático em cascata de unicidade/repetição (`unique +10` vs `repeated +5`) por `(roundNumber, columnName)` tanto no Worker Cloudflare (`adedonhaEngine.ts`) quanto na implementação offline (`MemoryMultiplayerRoomService`), centraliza a validação e a prévia otimista pura no `AdedonhaUseCases`, mantém a `useAdedonhaViewModel` livre de regras de negócio e simplifica `AdedonhaTallySection` para exibir apenas os chips `Válida` e `Inválida`.

---

## 2. Verificação Constitucional (*Constitution Check*)

*GATE OBRIGATÓRIO: Todos os itens abaixo devem estar marcados antes de gerar o `tasks.md` ou iniciar código.*

- [x] **Artigo I (SDD)**: A especificação `spec.md` está completa e validada com `UC08` e `RF23`.
- [x] **Artigo II (MVVM 7 Pastas)**: Todos os arquivos planejados residem apenas em `app`, `view`, `viewmodel`, `usecase`, `model`, `infra` ou `di` (além de `cloudflare/realtime-signaling/`, `docs/` e `tests/`).
- [x] **Artigo II (Rotas Finas e View Burra)**: `AdedonhaTallySection` apenas exibe props e dispara `onJudgeSubmission(submissionId, 'valid' | 'invalid')`; nenhuma regra de pontuação ou repetição reside na View ou ViewModel.
- [x] **Artigo II (Vocabulário)**: Nenhum arquivo, interface ou classe usa `Repository` ou `Connector`.
- [x] **Artigo III (Design System)**: `AdedonhaTallySection` usa exclusivamente `ExpressiveChip`, `ExpressiveTag` e tokens semânticos via `useTheme()` de `@/view/theme`.
- [x] **Artigo IV (Testabilidade Offline)**: `MemoryMultiplayerRoomService` implementa integralmente o recálculo automático em cascata para testes unitários, hooks e uso offline.

---

## 3. Mapeamento de Arquivos nas 7 Camadas do MVVM (+ Worker e Docs)

```text
src/
├─ model/
│  ├─ entities/multiplayerSession.ts               # AdedonhaTallyVerdict = 'valid' | 'invalid'
│  └─ services/iAdedonhaRoomService.ts             # judgeSubmission(roomId, submissionId, verdict) sem points
├─ infra/
│  └─ services/
│     ├─ memoryMultiplayerRoomService.ts           # judgeSubmission com bloqueio de branco + recálculo em cascata na coluna
│     └─ cloudflareMultiplayerRoomService.ts       # judgeSubmission envia apenas { submissionId, verdict }
├─ usecase/
│  ├─ iAdedonhaUseCases.ts                         # judgeSubmission + previewJudgeSubmission(room, submissionId, verdict)
│  └─ adedonhaUseCases.ts                          # Valida entrada/resposta em branco e delega/calcula prévia otimista
├─ viewmodel/
│  └─ useAdedonhaViewModel.ts                      # handleJudgeSubmission usa useCase.previewJudgeSubmission
└─ view/
   └─ components/adedonhaTallySection.tsx          # Apenas chips 'Válida' e 'Inválida' + tag calculada

cloudflare/realtime-signaling/src/
├─ roomTypes.ts                                    # AdedonhaTallyVerdict = 'valid' | 'invalid'
├─ adedonhaEngine.ts                               # judgeSubmission com bloqueio de branco + recálculo em cascata na coluna
└─ multiplayerRoomDO.ts                            # Passa apenas (room, submissionId, verdict)

docs/
├─ requisitos/requisitos-e-casos-de-uso-pg-play.md # Atualizar RF23 / UC08
└─ jogos/adedonha-biblica.md                       # Atualizar seção de apuração automática
```

---

## 4. Inventário do Design System (`PG Play Expressive`)

| Elemento da Tela | Componente (`@/view/components/`) | Tokens Semânticos (`@/view/theme`) |
| :--- | :--- | :--- |
| Botão de validação (`Válida`) | `ExpressiveChip` (`tone="success"`, `icon="check-decagram"`, `flexGrow`) | Tokens internos de `ExpressiveChip` via `useTheme()` (`minHeight >= 48dp`) |
| Botão de reprovação (`Inválida`) | `ExpressiveChip` (`tone="error"`, `icon="close-octagon-outline"`, `flexGrow`) | Tokens internos de `ExpressiveChip` via `useTheme()` (`minHeight >= 48dp`) |
| Tag de resultado calculado | `ExpressiveTag` (`star-circle` / `handshake` / `close-circle`) | `tone="success"` (Única +10), `tone="secondary"` (Repetida +5), `tone="error"` (Inválida 0) |

---

## 5. Estratégia de Testes (`tests/`)

- **Testes de UseCase (`tests/unit/adedonhaUseCases.test.ts`)**:
  - Julgamento binário (`'valid'` / `'invalid'`), promoção automática `Repetida` → `Única` ao invalidar duplicata, rebaixamento automático `Única` → `Repetida` ao revalidar duplicata (incluindo acentos/maiúsculas/espaços), 3 duplicatas, isolamento por coluna/rodada e `ValidationError` ao tentar validar resposta em branco.
- **Testes do Worker (`tests/unit/cloudflareRoomEngines.test.ts`)**:
  - Recálculo em cascata em `judgeSubmission` (promoção, rebaixamento, atualização de placar e rejeição de resposta em branco).
- **Testes de Hook (`tests/hooks/useAdedonhaViewModel.test.ts`)**:
  - Atualização otimista via `previewJudgeSubmission` refletindo promoção/rebaixamento na coluna antes da resposta do servidor.
- **Testes de Tela/Componentes (`tests/mocks/adedonhaScreen.mock.test.tsx` e `tests/components.test.tsx`)**:
  - Remoção do botão `Repetida (+5)`, presença apenas de `Válida` e `Inválida`, estado `disabled` em resposta em branco e exibição das tags `Única (+10 pts)` / `Repetida (+5 pts)` / `Inválida (0 pts)`.
