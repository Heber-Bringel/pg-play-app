# 🏗️ Plano de Implementação Técnica (`plan.md`): Padronização dos Modais de Saída, Indicador de Moderador e Tag Amigável de Modo nos Lobbies Multiplayer

- **Branch:** `feat/202-ds-padronizar-lobbies-modais-saida`
- **Data:** 2026-12-08
- **Especificação de Origem:** `specs/075-ds-padronizar-lobbies-modais-saida/spec.md`
- **Constituição de Referência:** `.specify/memory/constitution.md`

---

## 1. Resumo Técnico

A entrega atua exclusivamente na documentação do Design System (`design-system/05-padroes.md`), na camada de apresentação (`src/view/components/` e `src/view/{adedonha,cidade-dorme,desenho}.tsx`) e na suíte de testes de componentes/telas (`tests/`), sem necessidade de alterar `model`, `infra`, `usecase`, `di` ou `viewmodel` (pois as 3 ViewModels já expõem `state.isRealtimeEnabled` e `state.confirmingExit`). Serão unificados: (1) os textos do `ConfirmModal` de saída por meio de `MULTIPLAYER_EXIT_CONFIRM_PROPS`; (2) a lista/indicador de participantes com `ExpressiveTag` (`icon="crown"`, `label="Moderador"`, `tone="action"`) nos 3 lobbies; e (3) a exibição da tag amigável de modo (`"Online"` / `"Prática Local"`) dentro da Sala de Espera dos 3 jogos, alinhada com a revisão documental do Padrão 4.

---

## 2. Verificação Constitucional (*Constitution Check*)

*GATE OBRIGATÓRIO: Todos os itens abaixo devem estar marcados antes de gerar o `tasks.md` ou iniciar código.*

- [x] **Artigo I (SDD)**: A especificação `spec.md` está completa, verificada contra duplicação da Issue `#153` e alinhada com `design-system/05-padroes.md`.
- [x] **Artigo II (MVVM 7 Pastas)**: Todos os arquivos de código alterados residem exclusivamente em `src/view/` (e `design-system/` + `tests/`).
- [x] **Artigo II (Rotas Finas e View Burra)**: Nenhum componente em `src/view/components/` importa ViewModels ou `expo-router`; todos recebem dados via `props` (`export type ...Props`) e usam `export const`.
- [x] **Artigo II (Vocabulário)**: Nenhum arquivo, interface ou classe usa `Repository` ou `Connector`.
- [x] **Artigo III (Design System)**: 100% dos estilos consomem `useTheme()` de `@/view/theme`, sem cores hexadecimais ou números mágicos (`check-design-system.mjs` com 0 erros e 0 avisos).
- [x] **Artigo IV (Testabilidade Offline)**: Testes RNTL em `tests/components/` e `tests/mocks/` rodam 100% offline.

---

## 3. Mapeamento de Arquivos nas 7 Camadas do MVVM

```text
design-system/
└─ 05-padroes.md                                      # Alinhar Padrão 4 com "Online" / "Prática Local", tag no lobby, coroa do Moderador e modal de saída unificado

src/
├─ model/                                             # Sem alteração
├─ infra/                                             # Sem alteração
├─ usecase/                                           # Sem alteração
├─ di/                                                # Sem alteração
├─ viewmodel/                                         # Sem alteração (isRealtimeEnabled e confirmingExit já expostos nas 3 ViewModels)
├─ view/
│  ├─ components/
│  │  ├─ confirmModal.tsx                             # Exportar MULTIPLAYER_EXIT_CONFIRM_PROPS (título, descrição, botões e ícone canônicos)
│  │  ├─ multiplayerLobbyPlayersCard.tsx              # (Novo opcional) Subcomponente puro compartilhado para Tag de Modo + Lista de Participantes com coroa
│  │  ├─ adedonhaLobbySection.tsx                     # Receber isRealtimeEnabled, exibir tag "Online"/"Prática Local" e indicador Moderador com icon="crown"
│  │  ├─ cidadeDormeLobbySection.tsx                  # Receber isRealtimeEnabled, exibir tag "Online"/"Prática Local" e indicador Moderador com icon="crown"
│  │  └─ desenhoLobbySection.tsx                      # Receber isRealtimeEnabled, exibir tag "Online"/"Prática Local" e padronizar lista/Moderador com icon="crown"
│  ├─ adedonha.tsx                                    # Usar MULTIPLAYER_EXIT_CONFIRM_PROPS no ConfirmModal e passar isRealtimeEnabled ao lobby
│  ├─ cidade-dorme.tsx                                # Usar MULTIPLAYER_EXIT_CONFIRM_PROPS + themeMode no ConfirmModal e passar isRealtimeEnabled ao lobby
│  └─ desenho.tsx                                     # Usar MULTIPLAYER_EXIT_CONFIRM_PROPS no ConfirmModal e passar isRealtimeEnabled ao lobby
└─ app/                                               # Rotas finas de 2 linhas (inalteradas)
```

---

## 4. Inventário do Design System (`PG Play Expressive`)

| Elemento da Tela | Componente (`@/view/components/`) | Tokens Semânticos / Componente (`@/view/theme`) |
| :--- | :--- | :--- |
| Modal unificado de confirmação de saída | `ConfirmModal` (`MULTIPLAYER_EXIT_CONFIRM_PROPS`, `themeMode`) | `component.card.bg`, `component.card.radius`, `semantic.color.scrim`, `semantic.layout.modalMaxWidth` |
| Indicador de Moderador nos 3 lobbies | `ExpressiveTag` (`label="Moderador"`, `icon="crown"`, `tone="action"`) | `component.tag.action.bg`, `component.tag.action.border`, `component.tag.action.text`, `component.tag.radius` |
| Avatar de participante (Host vs Convidado) | Linha de participante nos lobbies | `semantic.color.actionContainer`, `semantic.color.onActionContainer`, `semantic.color.surfaceVariant`, `semantic.color.onSurface`, `component.card.badgeSize` |
| Tag amigável de modo na Sala de Espera | `ExpressiveTag` (`label="Online"` / `"Prática Local"`, `icon="cloud-check-outline"` / `"lan"`, `tone="action"`) | `component.tag.action.*`, `semantic.space.sm`, `semantic.font.tag` |

---

## 5. Estratégia de Testes (`tests/`)

- **Testes de Componentes com RNTL (`tests/components/multiplayerEntryAndLobby.test.tsx`)**:
  - Validar que `AdedonhaLobbySection`, `CidadeDormeLobbySection` e `DesenhoLobbySection` renderizam o indicador de Moderador com ícone `crown` (`hasMaterialIcon(..., 'crown') === true`) e rótulo `"Moderador"`, além do sufixo `"(Você)"` para o jogador local.
  - Validar que os 3 lobbies exibem `"Online"` (`cloud-check-outline`) quando `isRealtimeEnabled={true}` e `"Prática Local"` (`lan`) quando `isRealtimeEnabled={false}`, garantindo ausência absoluta de `"Realtime Ativo"` e `"Modo Offline"`.
- **Testes de Telas com Mocks (`tests/mocks/adedonhaScreen.mock.test.tsx`, `tests/mocks/cidadeDormeScreen.mock.test.tsx`, `tests/mocks/desenhoScreen.mock.test.tsx`)**:
  - Renderizar as 3 telas com `confirmingExit: true` e comprovar que todas exibem exatamente `"Deseja sair da sala?"`, `"A partida continua para os demais jogadores da sala."`, `"Continuar Jogando"` e `"Confirmar Saída"`.
