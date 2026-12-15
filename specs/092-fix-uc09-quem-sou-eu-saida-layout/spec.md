# 📋 Especificação de Funcionalidade (`spec.md`): Correção de Saída Segura e Alinhamento Visual no Quem Sou Eu? (`UC09`)

- **Branch da Feature:** `fix/230-uc09-quem-sou-eu-saida-layout`
- **Criado em:** 2026-12-15
- **Status:** Aprovado
- **Caso(s) de Uso / Requisito(s):** `UC09` (`RF11`, `RF24`, `RF32–RF34`, `RNF04`, `RNF06–RNF09`) — Ref.: `docs/requisitos/requisitos-e-casos-de-uso-pg-play.md` e `docs/jogos/quem-sou-eu.md`
- **Issue vinculada:** `#230`

---

## 1. Cenários de Usuário & Testes de Aceitação *(Obrigatório)*

### História de Usuário 1 — Saída estável no meio da partida sem fechar o aplicativo (Prioridade: P1)

Como **participante ou líder do grupo**, quero poder sair de uma partida em andamento do **Quem Sou Eu?** (em qualquer fase: `setup`, `handoff`, `countdown`, `playing`, `summary` ou `finished`) e retornar de forma estável ao **Hub de Jogos (`/hub`)** com a orientação de tela restaurada, sem que o aplicativo feche abruptamente no Android ou iOS.

**Por que esta prioridade:** Atualmente, confirmar a saída durante o turno fecha o aplicativo inteiro no dispositivo Android, interrompendo a dinâmica do grupo.

**Como testar independentemente:** Iniciar uma partida de Quem Sou Eu?, entrar em `handoff`, `countdown`, `playing` ou `summary`, acionar **Sair**, confirmar no `ConfirmModal` e verificar que o modal fecha, os timers/sensores permanecem parados, a orientação retorna para retrato/desbloqueada antes da navegação e a rota é substituída por `/hub` via `router.replace('/hub')`.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que o jogador está em `handoff`, `countdown`, `playing` ou `summary`, **Quando** toca em **Sair** e confirma em **Sair para o Início**, **Então** o `ConfirmModal` é fechado, os cronômetros e o sensor de inclinação permanecem suspensos, `unlockOrientation()` conclui sem erro e o app navega para `/hub` usando `router.replace('/hub')` (sem `router.dismissTo`).
2. **Dado** que o jogador está em `setup` ou `finished`, **Quando** toca em **Sair**, **Então** o app restaura a orientação e navega diretamente para `/hub` via `router.replace('/hub')` sem abrir modal de confirmação.
3. **Dado** que o jogador está em `countdown` e o app vai para segundo plano ou o usuário solicita saída, **Quando** `exitConfirmVisible` fica verdadeiro, **Então** apenas o `ConfirmModal` permanece visível (evitando dois `<Modal>` nativos simultâneos com o `TurnCountdownOverlay`) e, ao cancelar, a contagem retoma normalmente.

---

### História de Usuário 2 — Orientação adequada por fase e layout sem duplicações ou saltos visuais (Prioridade: P1)

Como **equipe jogando Quem Sou Eu?**, quero que as fases de leitura na mão (`setup`, `summary` e `finished`) usem orientação vertical confortável e que as fases na testa (`handoff`, `countdown` e `playing`) apresentem cabeçalho, carta, feedbacks e modais alinhados e sem banners duplicados, tanto em modo retrato quanto em modo paisagem.

**Por que esta prioridade:** Elementos duplicados (`FeedbackBanner` renderizado duas vezes) e deslocamentos de texto durante o `FeedbackBurst` prejudicam a leitura rápida à distância (`RNF04`) e podem cortar ações em telas baixas no modo paisagem.

**Como testar independentemente:** Renderizar `QuemSouEuScreen` em todas as fases (`setup`, `handoff`, `countdown`, `playing`, `summary`, `finished`), em retrato e paisagem, com erros inline/sensor ativos e feedbacks de acerto/passe, verificando unicidade dos banners, estabilidade vertical da palavra da carta e adaptação do `ConfirmModal` em paisagem.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que ocorre um erro de sensor (`sensorError`) ou erro inline (`error`) na fase `playing`, **Quando** a tela renderiza, **Então** cada `FeedbackBanner` aparece **apenas uma vez** (fora do `foreheadCard`), sem duplicação interna no card.
2. **Dado** que ocorre um erro inline (`error`) nas fases `setup` ou `summary`, **Quando** a tela renderiza o `ScrollView`, **Então** apenas um `FeedbackBanner` de erro é exibido na tela.
3. **Dado** que o turno está ativo (`playing`) em modo paisagem (`isLandscape`), **Quando** o `ArenaTopBar` é exibido, **Então** o botão `Sair` fica à esquerda, as tags de equipe e pacote ficam centralizadas em linha única com truncamento seguro (`centerAccessory`), e o `ExpressiveTimer` fica isolado à direita sem quebrar o cabeçalho em múltiplas linhas.
4. **Dado** que uma carta é acertada ou passada em `playing`, **Quando** o `FeedbackBurst` aparece sobre o `foreheadCard`, **Então** a área superior reservada do card absorve o selo sem deslocar verticalmente a palavra principal (`foreheadWord`) nem a linha de pontuação (`turnScoreLine`).
5. **Dado** que o turno encerra e entra em `summary` ou a partida termina em `finished`, **Quando** a fase muda, **Então** a orientação paisagem é liberada (`unlockOrientation()`) para leitura vertical confortável e os textos/tags dos cards seguem alinhamento consistente à esquerda.
6. **Dado** que o `ConfirmModal` é aberto com o aparelho em modo paisagem (`width > height`), **Quando** o diálogo aparece, **Então** declara `supportedOrientations={['portrait', 'landscape']}` e organiza espaçamento/ações de forma compacta para caber integralmente na altura útil da tela.

---

### Casos de Borda (Edge Cases)

- Falha na API nativa de orientação (`expo-screen-orientation` em Web ou aparelhos restritos): `ExpoScreenOrientationService.unlock()` restaura `PORTRAIT_UP` (padrão do `app.json`) com fallback para `unlockAsync()` e captura exceções silenciosamente, nunca bloqueando a navegação de saída.
- Cliques repetidos em **Sair para o Início**: chamadas concorrentes durante a transição de saída são ignoradas para evitar múltiplos `router.replace('/hub')`.
- Nomes de equipes longos em `ArenaTopBar` (paisagem) e nas linhas de pontuação final (`scoreSummaryRow`): truncam ou quebram com `flex: 1` sem empurrar o cronômetro ou os pontos para fora do card.

---

## 2. Requisitos da Funcionalidade *(Obrigatório)*

### Requisitos Funcionais (`RF`)
- **`RF-01`**: Substituir `router.dismissTo('/hub')` por `router.replace('/hub')` em `useQuemSouEuViewModel`, aguardando o fechamento do `ConfirmModal` e a conclusão segura de `unlockOrientation()` antes de navegar, mantendo timers e sensor suspensos durante a saída.
- **`RF-02`**: Restringir `lockLandscape()` exclusivamente às fases na testa (`handoff`, `countdown` e `playing`), executando `unlockOrientation()` nas fases verticais (`setup`, `summary` e `finished`) e restaurando `OrientationLock.PORTRAIT_UP` (com fallback para `unlockAsync()`) em `ExpoScreenOrientationService`.
- **`RF-03`**: Eliminar todas as duplicações de `FeedbackBanner` em `src/view/quem-sou-eu.tsx` (`playing`, `setup` e `summary`).
- **`RF-04`**: Reorganizar o `ArenaTopBar` e o `foreheadCard` em `src/view/quem-sou-eu.tsx` para evitar quebra de linha no topo em paisagem e eliminar deslocamento vertical da palavra durante o `FeedbackBurst`, alinhando tags e textos auxiliares em todas as fases exclusivamente com tokens de `@/view/theme`.
- **`RF-05`**: Garantir suporte explícito a paisagem no `ConfirmModal` (`supportedOrientations={['portrait', 'landscape']}`, `maxHeight: '100%'` e layout compacto de ações quando `width > height`) e impedir sobreposição simultânea entre `TurnCountdownOverlay` e `ConfirmModal`.

### Entidades de Domínio Envolvidas (`src/model/entities/`)
- **`QuemSouEuCard` / `QuemSouEuCardResult` / `Team`**: sem alterações estruturais nas entidades puras do domínio.

---

## 3. Critérios de Sucesso e Acessibilidade *(Obrigatório)*

- **`CS-01` (Estabilidade de Saída)**: Zero ocorrências de `router.dismissTo` em `src/viewmodel/useQuemSouEuViewModel.ts`; saída confirmada em qualquer fase navega via `router.replace('/hub')` após desbloqueio de orientação.
- **`CS-02` (Unicidade e Alinhamento Visual)**: No máximo 1 `FeedbackBanner` por tipo de erro visível por vez em todas as fases de `QuemSouEuScreen`, sem salto de layout no `foreheadCard` e com `ConfirmModal` adaptado ao modo paisagem.
- **`CS-03` (IHC / Acessibilidade)**: Todos os alvos interativos preservam `>= 48 dp` (`64 dp` nos botões Jumbo) e combinam cor + forma + ícone (`design-system/06-acessibilidade.md`).
- **`CS-04` (Arquitetura MVVM & Qualidade)**: `npm run check` (`check-arquitetura.mjs` + `check-design-system.mjs` + `tsc --noEmit` + `jest`) executa com **0 violações e 0 erros**.
