# 📋 Especificação de Funcionalidade (`spec.md`): ArenaTopBar e Auditoria do Design System

- **Branch da Feature:** `feat/049-ds-arena-top-bar`
- **Criado em:** 2026-12-04
- **Status:** Aprovado
- **Caso(s) de Uso / Requisito(s):** `UC01–UC12` (`RNF04`, `RNF06`, `RNF07`, `RNF08`) — Ref.: `docs/requisitos/requisitos-e-casos-de-uso-pg-play.md` e `design-system/05-padroes.md` (Padrão 5)
- **Issue vinculada:** `#138`
- **Protótipo no Figma:** [`11 · Issue #138 · ArenaTopBar e Navegação Global`](https://www.figma.com/design/gTeNyC4aTTDBoSORZBLWG3/pg-play-app?node-id=146-2) (Board `149:32`)

---

## 1. Cenários de Usuário & Testes de Aceitação *(Obrigatório)*

### História de Usuário 1 — Cabeçalho padrão de arena sem sobreposição (`ArenaTopBar`) (Prioridade: P1)

Como participante ou líder do Pequeno Grupo em qualquer arena de minigame (`1 Celular` ou `Multiplayer`), quero um cabeçalho padronizado com botão `"Sair"`/`"Voltar"` bem separado do título central e do badge/ação à direita, para sair com segurança e ler o nome da equipe ou rodada sem textos cortados ou sobrepostos.

**Por que esta prioridade:** Elimina o bug de `position: 'absolute'` em `forca.tsx` (onde nomes longos de equipe podem colidir com o botão `"Sair"`) e unifica 11 cabeçalhos manuais duplicados.

**Como testar independentemente:** Renderizar `ArenaTopBar` e `ForcaScreen` com nome de equipe longo (`"Os Mensageiros da Esperança e Comunhão do Pequeno Grupo"`), verificando ausência de `position: 'absolute'`, truncamento em 1 linha (`numberOfLines={1}`, `ellipsizeMode="tail"`), área de toque `>= 48 dp` e callbacks funcionais.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que o jogador está na arena da Forca com uma equipe de nome longo, **Quando** a `ArenaTopBar` é renderizada, **Então** o botão `"Sair"` (`>= 48 dp`) permanece à esquerda, o título central trunca com reticências sem invadir os botões laterais e o botão de trocar palavra fica à direita.
2. **Dado** que o usuário está em qualquer arena (`mimica`, `quiz`, `forca`, `versiculo`, `quem-sou-eu`, `termometro`, `cidade-dorme`, `adedonha`, `desenho`) ou na entrada multiplayer (`MultiplayerEntrySection`), **Quando** toca em `"Sair"` ou `"Voltar"`, **Então** a ação `onExit` correspondente é disparada imediatamente.

---

### História de Usuário 2 — Conformidade com o Design System nas 13 telas e Nomenclatura Unificada (Prioridade: P1)

Como usuário do PG PLAY, quero consistência visual em todas as telas (margens laterais de `16 dp`, bordas semânticas via tokens de componente, nenhum `<Pressable>` solto fora de `src/view/components/`, navegação global acessível e título unificado `"Ranking do Encontro"`).

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** a auditoria das 13 telas em `src/view/`, **Quando** executamos `npm run check:ds` e `npm run check`, **Então** o verificador reporta **0 erros e 0 avisos** (eliminando o aviso `DS-COMPONENTE-PADRAO` em `versiculo.tsx` ao extrair `VersiculoOptionTile`).
2. **Dado** que o usuário navega entre `Welcome`, `EncounterPodium` e `Scoreboard`, **Quando** visualiza o ranking, **Então** todas as telas exibem de forma consistente o título `"Ranking do Encontro"`.
3. **Dado** que o usuário usa a `ShortNavigationBar`, **Quando** interage com os 3 destinos (`Início`, `Equipes`, `Placar`), **Então** todos mantêm `accessibilityRole="tab"`, alvo mínimo `48 dp` e contraste nos modos Claro e Escuro.

---

### Casos de Borda (Edge Cases)

- Nome de equipe muito longo (`> 25` caracteres) na `ArenaTopBar`: deve truncar em 1 linha (`ellipsizeMode="tail"`) sem empurrar nem cobrir `leftSlot` ou `rightSlot`.
- `ArenaTopBar` sem `title` e sem `subtitle` (ex.: `Mímica`, `Termômetro`, `Cidade Dorme`, `Adedonha`, `Desenho`): exibe apenas `leftSlot` e `rightSlot` alinhados com `justifyContent: 'space-between'`.
- Escalonamento de fonte do sistema (`allowFontScaling` + `maxFontSizeMultiplier={typography.maxScale}`): preservado em todos os textos.

---

## 2. Requisitos da Funcionalidade *(Obrigatório)*

### Requisitos Funcionais (`RF`)
- **`RF-01`**: Extrair o componente `ArenaTopBar` em `src/view/components/arenaTopBar.tsx` seguindo o Padrão 5 de `design-system/05-padroes.md` e `design-system/04-componentes/cabecalho-de-arena.md`, com `rightSlotFlexible` (`flexShrink: 1, minWidth: 0`) quando não há título central e `rightSpacer` simétrico não-acessível (`space['2xl']`) quando há título central sem `rightSlot`.
- **`RF-02`**: Substituir todos os cabeçalhos manuais de arena (`forca.tsx`, `mimica.tsx`, `quiz.tsx`, `versiculo.tsx`, `quem-sou-eu.tsx`, `termometro.tsx`, `cidade-dorme.tsx`, `adedonha.tsx`, `desenho.tsx` e `multiplayerEntrySection.tsx`) por `ArenaTopBar`, posicionada no topo do `ScrollView` em todas as arenas roláveis e fixa no topo apenas em palcos sem rolagem (`Quem Sou Eu?` em turno ativo/paisagem), além de garantir truncamento em 1 linha na `ExpressiveTag`.
- **`RF-03`**: Corrigir os achados da auditoria de Design System: extrair `VersiculoOptionTile` para `src/view/components/versiculoOptionTile.tsx` (com `maxFontSizeMultiplier={typography.maxScale}`), substituir bordas semânticas diretas em `mimica.tsx` e `quem-sou-eu.tsx` por tokens de componente (`banner.success.border`, `card.borderLeader`) e padronizar `paddingHorizontal: space.md` (`16 dp`) em `index.tsx`, `teams.tsx`, `scoreboard.tsx`, `welcome.tsx` e `versiculo.tsx`.
- **`RF-04`**: Unificar o título do ranking para `"Ranking do Encontro"` em `welcome.tsx`, `encounterPodium.tsx` e `scoreboard.tsx` (incluindo `accessibilityLabel` e estado vazio), e manter `ShortNavigationBar` com o rótulo `"Início"` → `/` (Hub de Jogos) conforme `design-system/04-componentes/barra-de-navegacao.md`, pois `/welcome` é exclusivo de inicialização (Cold Start) e não integra a barra global.

### Entidades de Domínio Envolvidas (`src/model/entities/`)
- Nenhuma entidade nova de domínio é necessária (alteração estrita na camada de apresentação `src/view/` e `tests/`).

---

## 3. Critérios de Sucesso e Acessibilidade *(Obrigatório)*

- **`CS-01` (IHC / Acessibilidade)**: Todos os botões e abas respeitam alvo mínimo `48 dp × 48 dp`, `accessibilityRole` e `accessibilityLabel` descritivos, sem sobreposição de texto em `ArenaTopBar`.
- **`CS-02` (Design System & Arquitetura MVVM)**: `npm run check:ds` com **0 erros e 0 avisos**, `npm run check` (`check-arquitetura.mjs` + `tsc` + `jest`) com **0 violações**.
