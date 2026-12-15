# 🏗️ Plano de Implementação Técnica (`plan.md`): uc08-adedonha-duvida-animacoes

- **Branch:** `feat/052-uc08-adedonha-duvida-animacoes`
- **Data:** 2026-12-03
- **Especificação de Origem:** `specs/052-uc08-adedonha-duvida-animacoes/spec.md`
- **Constituição de Referência:** `.specify/memory/constitution.md`

---

## 1. Resumo Técnico

A solução atualiza a Adedonha de dentro para fora: estende `AdedonhaSubmission` com `doubtPlayerIds` e `raiseDoubt` com `playerId` nas camadas `model` → `infra` (Memory, Supabase e Migration `012`) → `usecase`, impedindo dúvida na própria resposta e múltiplos cliques do mesmo jogador; adiciona estado de `reduceMotion`, controle transitório de revelação da letra e lógica de dúvida na `useAdedonhaViewModel`; e atualiza os componentes visuais da Adedonha para exibir animações M3 Expressive na roleta e no grito de `ADEDONHA!`, todas as letras disponíveis na escolha manual e o CTA correto ao fim da apuração da letra (removendo o atalho prematuro de placar no meio da partida).

---

## 2. Verificação Constitucional (*Constitution Check*)

- [x] **Artigo I (SDD)**: Especificação `spec.md` completa com cenários Dado/Quando/Então vinculados a `UC08` e Issue `#149`.
- [x] **Artigo II (MVVM 7 Pastas)**: Todos os arquivos residem exclusivamente nas 7 pastas permitidas de `src/` (mais `supabase/migrations/` e `tests/`).
- [x] **Artigo II (Rotas Finas e View Burra)**: `src/app/adedonha.tsx` permanece inalterado (2 linhas); `src/view/` apenas renderiza estado e dispara ações da ViewModel.
- [x] **Artigo II (Vocabulário)**: Mantidos `Service` e `UseCases`, sem `Repository` ou `Connector`.
- [x] **Artigo III (Design System)**: Estilos usam apenas tokens de `@/view/theme` (incluindo `semantic.motion` e cores semânticas) e componentes de `@/view/components/`.
- [x] **Artigo IV (Testabilidade Offline)**: `MemoryMultiplayerRoomService` implementa integralmente o contrato atualizado para funcionamento offline e testes.

---

## 3. Mapeamento de Arquivos nas 7 Camadas do MVVM

```text
src/
├─ model/
│  ├─ entities/multiplayerSession.ts                  # doubtPlayerIds?: string[] em AdedonhaSubmission
│  └─ services/iMultiplayerRoomService.ts             # raiseDoubt(roomId, submissionId, playerId)
├─ infra/
│  └─ services/
│     ├─ memoryMultiplayerRoomService.ts              # Valida auto-dúvida, voto único e preenche doubtPlayerIds
│     └─ supabaseMultiplayerRoomService.ts            # Mapeia doubt_user_ids, passa p_player_id/usa RPC 012 com fallback
├─ usecase/
│  ├─ iAdedonhaUseCases.ts                            # raiseDoubt(roomId, submissionId, playerId)
│  └─ adedonhaUseCases.ts                             # Valida playerId, bloqueia auto-dúvida e voto duplicado
├─ viewmodel/
│  └─ useAdedonhaViewModel.ts                         # reduceMotion, rouletteRevealLetter, stopBurstKey, doubt otimista com doubtPlayerIds
└─ view/
   ├─ adedonha.tsx                                    # Conecta useReduceMotion, passa currentPlayerId e props de animação
   └─ components/
      ├─ adedonhaLobbySection.tsx                     # Exibe availableLetters na escolha manual
      ├─ adedonhaFillingSection.tsx                   # Overlay/banner animado da Roleta e impacto animado de ADEDONHA!
      ├─ adedonhaTallySection.tsx                     # 1 clique por jogador ("Dúvida registrada"), bloqueio na própria resposta, CTA contextual na última coluna
      └─ adedonhaSummarySection.tsx                   # Remove "Ir para o Placar Final" de round_summary
supabase/
└─ migrations/
   └─ 012_adedonha_raise_doubt_once.sql               # Coluna doubt_user_ids + atualização de adedonha_raise_doubt, adedonha_get_snapshot, adedonha_submit_answers/and_stop
```

---

## 4. Inventário do Design System (`PG Play Expressive`)

| Elemento da Tela | Componente / Recurso (`@/view/components/`) | Tokens Semânticos (`@/view/theme`) |
| :--- | :--- | :--- |
| Revelação animada da letra (Roleta) | `Animated.View` + `LetterKey` / card hero em `AdedonhaFillingSection` | `semantic.motion.duration.medium`, `semantic.motion.spring.spatial`, `color.action`, `color.onAction`, `radius.xl` |
| Impacto animado de `ADEDONHA!` | `Animated.View` com escala/pulso em `AdedonhaFillingSection` + `ExpressiveTimer` | `semantic.motion.spring.spatial`, `component.banner.error`, `color.error`, `color.onError` |
| Botão "Levantar Dúvida" (1x) | `ExpressiveChip` (`disabled` após voto) + `ExpressiveTag` | `component.chip.bg.disabled`, `color.disabledText`, `component.tag.error` |
| CTA fim da votação da letra | `ExpressiveButton` (`primaryJumbo`) | `component.button.jumbo.height`, `color.action` |
| Respeito a movimento reduzido | `useReduceMotion` (`src/view/components/useReduceMotion.ts`) | — |

---

## 5. Estratégia de Testes (`tests/`)

- **Testes Unitários (`tests/unit/adedonhaUseCases.test.ts`):**
  - Cobrir voto único por jogador em `raiseDoubt`, erro ao tentar votar 2x na mesma submissão e erro ao tentar levantar dúvida na própria resposta.
  - Atualizar chamadas de `raiseDoubt` passando `playerId`.
- **Testes de Hook (`tests/hooks/useAdedonhaViewModel.test.ts`):**
  - Validar atualização otimista de `doubtPlayerIds` + `doubtCount`, prevenção de voto repetido, `reduceMotion` e limpeza de estado.
- **Testes de Componentes/Mocks (`tests/mocks/adedonhaScreen.mock.test.tsx`):**
  - Verificar botão `"Levantar Dúvida"` ausente/desabilitado na própria resposta e `"Dúvida registrada"` após voto.
  - Verificar todas as letras disponíveis na escolha manual no Lobby.
  - Verificar rótulo do botão na última coluna de `tally` (`"Concluir Apuração da Rodada"` vs `"Confirmar e Ir para o Placar Final"`) e ausência de `"Ir para o Placar Final"` em `round_summary`.
  - Verificar renderização da animação de letra e impacto de `ADEDONHA!`.
