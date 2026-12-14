# 🏗️ Plano de Implementação Técnica (`plan.md`): Catálogo e dados padrão neutros

- **Branch:** `feat/233-catalogo-neutro`
- **Data:** 2026-12-14
- **Especificação de Origem:** `specs/084-uc02-catalogo-neutro/spec.md`
- **Constituição de Referência:** `.specify/memory/constitution.md`
- **Issue:** `#233`

---

## 1. Resumo Técnico

Troca de textos e de dados padrão, sem mudança de estrutura, contrato ou navegação.

### Decisão: rota `/versiculo`

A rota **passará a `/frase`, mas na `#235`**. Essa issue já renomeia Use Case, ViewModel e View do jogo; mudar a rota agora obrigaria a mexer duas vezes nos mesmos arquivos e deixaria `/frase` apontando para código chamado `versiculo`.

### Achado para a `#234`

A Adedonha já tem três pacotes de categorias com seleção no lobby (`ADEDONHA_COLUMNS_BY_PACK`: Bíblico, Adedonha Clássica, Entretenimento & Cultura). O que resta nela é menor do que a issue descreve: principalmente o `'Bíblico'` como pacote padrão.

---

## 2. Verificação Constitucional (*Constitution Check*)

- [x] **Artigo I (SDD)**: implementação só após aprovação humana do `tasks.md`.
- [x] **Artigo II (MVVM)**: nenhum arquivo criado, movido ou removido em `src/`.
- [x] **Artigo III (Design System)**: nenhum token ou componente alterado.
- [x] **Artigo IV (Qualidade)**: testes de catálogo e de `TeamDataSource` atualizados.
- [x] **Artigo V (Governança)**: commits por camada e PR com `Closes #233`.

---

## 3. Mapeamento de Arquivos

```text
src/
├─ infra/
│  ├─ datasources/memoryGameCatalogDataSource.ts   # títulos, descrições e themes
│  ├─ datasources/memoryTeamDataSource.ts          # DEFAULT_TEAMS
│  ├─ datasources/asyncStorageTeamDataSource.ts    # DEFAULT_TEAMS
│  ├─ services/memoryMultiplayerRoomService.ts     # mensagens de erro de sala
│  └─ services/cloudflareMultiplayerRoomService.ts # comentário
├─ usecase/
│  ├─ versiculoUseCases.ts                         # mensagem com o nome do jogo
│  └─ iGameFeedbackUseCases.ts                     # comentário
├─ viewmodel/
│  ├─ useAdedonhaViewModel.ts                      # 3 mensagens
│  └─ useVersiculoViewModel.ts                     # 1 mensagem
└─ view/
   ├─ adedonha.tsx                                 # nome do jogo
   ├─ versiculo.tsx                                # nome do jogo
   ├─ teams.tsx                                    # placeholder "Ex.: Equipe Azul"
   └─ components/adedonhaLobbySection.tsx          # "coluna(s) bíblica(s)" -> "coluna(s)"

cloudflare/realtime-signaling/src/multiplayerRoomDO.ts   # GAME_LABELS e 1 mensagem
e2e/flows/01-hub-e-cadastro-equipes-steps.yaml           # nome no Hub
tests/                                                   # só o que depende dos textos e padrões
```

### Textos do catálogo

| Jogo | Descrição nova |
| :--- | :--- |
| Quiz Relâmpago | Responda perguntas de temas variados em 4 alternativas com explicação imediata. |
| Adedonha | Gire a roleta de letras, preencha as categorias e grite ADEDONHA na sala! |
| Complete a Frase | Leia o texto com lacunas e complete as palavras-chave antes do tempo acabar. |

---

## 4. Inventário do Design System

Nenhum token ou componente novo ou alterado.

---

## 5. Estratégia de Testes

- **Catálogo:** nenhum título ou descrição com termos religiosos; busca por "BIBLICA" devolve os mesmos 3 jogos de hoje.
- **Equipes:** instalação nova recebe os nomes neutros; dados antigos gravados voltam idênticos.
- **Testes com equipes próprias** (`tests/mocks/` e outros que montam seus dados) ficam como estão: não dependem do padrão do app.
- **Verificação final:** `npm run check`.

---

## 6. Riscos

1. **Worker da Cloudflare** exige publicação manual; até lá só uma mensagem de erro mostra o nome antigo.
2. **PR empilhado:** depende do `#241`, que altera o mesmo catálogo. Integrar o `#241` antes.
