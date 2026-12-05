# 📋 Especificação de Funcionalidade (`spec.md`): Redesign UX/UI e Otimização de Latência Multiplayer do Cidade Dorme

- **Branch da Feature:** `feat/048-uc07-cidade-dorme-ux-performance`
- **Criado em:** 2026-12-02
- **Status:** Em Revisão
- **Caso(s) de Uso / Requisito(s):** `UC07` (`RF18`, `RF19`, `RF20`, `RNF02`, `RNF04`–`RNF11`) e ganhos transversais de latência em `UC08` — Ref.: `docs/requisitos/requisitos-e-casos-de-uso-pg-play.md` e `docs/jogos/cidade-dorme.md`
- **Issue vinculada:** `#134`
- **Protótipo oficial no Figma:** [`pg-play-app` · Página `08 · Cidade Dorme · Redesign UX & Performance`](https://www.figma.com/design/gTeNyC4aTTDBoSORZBLWG3/pg-play-app) (Boards 1, 2 e 3 — **Opção B** aprovada para as telas `06` e `07`)

---

## 1. Cenários de Usuário & Testes de Aceitação

### História de Usuário 1 — Fluxo Limpo de Entrada, Lobby com PIN em Destaque, Parâmetros Dedicados e Revelação Sem Rolagem (Prioridade: P1)

Como Moderador ou Jogador do PG, quero entrar na sala de *Cidade Dorme*, visualizar o código PIN com facilidade, ajustar parâmetros sem poluir a roda e revelar meu papel secreto em uma tela limpa, para começar a partida rapidamente sem confusão visual ou jargões técnicos.

**Por que esta prioridade:** A primeira impressão do jogo define a fluidez do encontro presencial; hoje a Entrada e o Lobby exibem tags técnicas (`"Realtime Ativo"`, `"(RF19)"`) e excesso de cards empilhados.

**Como testar independentemente:** Abrir o Hub, selecionar *Cidade Dorme*, criar sala, copiar/visualizar o PIN no Lobby, abrir os parâmetros pelo ícone de engrenagem, distribuir papéis e confirmar a revelação secreta.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que o usuário acessa a tela de Entrada do *Cidade Dorme* (`02`), **Quando** a tela renderiza, **Então** não são exibidas a tag técnica `"Realtime Ativo"` / `"Sem Conexão Realtime"` nem um `GameCard` duplicado, apresentando cabeçalho compacto, card único (`Criar Sala` / `Entrar com PIN` + `ExpressiveTextField`) e CTA `primaryJumbo` ancorado na base.
2. **Dado** que o usuário está no Lobby (`03`), **Quando** visualiza a tela, **Então** o código PIN é exibido em card Hero (`actionContainer` com ação `Copiar`), o seletor de voz do Narrador não exibe o código `"(RF19)"` e os parâmetros avançados ficam em tela/modal dedicado (`03b`) acessado pelo botão `icon` (`48dp` engrenagem) no `TopBar`.
3. **Dado** que a partida está na fase `role_reveal` (`04` e `05`), **Quando** o jogador acessa seu aparelho, **Então** o progresso `"Prontos X/Y"` aparece no `TopBar`, não há painel fixo de avatares ocupando a tela e o jogador visualiza e confirma seu papel sem rolagem desnecessária.

---

### História de Usuário 2 — Noite (Opção B), Dia, Votação, Apuração, Fim de Jogo e Modal de Jogadores (Prioridade: P1)

Como participante em uma partida de *Cidade Dorme*, quero acompanhar a fase atual e os jogadores vivos de forma compacta no topo, ter uma tela noturna limpa com o cronômetro integrado ao card principal (**Opção B**) e ler o Amanhecer, Votação e Resultado Final sem textos repetidos, para manter o foco na dinâmica presencial.

**Por que esta prioridade:** Nas rodadas noturnas e diurnas atuais, o empilhamento de `CidadeDormePhaseTimeline`, `CidadeDormeCityPanel`, `narratorBanner` e `GameCard` obriga rolagem constante e esconde as opções de voto/alvo.

**Como testar independentemente:** Conduzir um ciclo completo (`night_assassin` → `night_angel` → `night_detective` → `day_debate` → `day_voting` → `vote_result` → `finished`) verificando a transição de temas e a abertura do modal de jogadores.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que a partida está em qualquer fase ativa (`role_reveal` até `vote_result`), **Quando** a tela renderiza, **Então** `CidadeDormePhaseTimeline` e `CidadeDormeCityPanel` não são renderizados como cards fixos no corpo; em seu lugar, o `TopBar` exibe o título da fase com **4 dots de progresso** e um chip/tag tocável **`"X vivos"`** que abre a lista completa de jogadores vivos/eliminados em um **Modal central no padrão `ConfirmModal`** (`13`).
2. **Dado** que a sala está na fase da Noite (`06` Cidade Dormindo ou `07` Turno Ativo), **Quando** a tela renderiza em tema escuro (`#141218`), **Então** segue a **Opção B** aprovada no Figma: legenda do Narrador fixa logo abaixo do `TopBar` e `ExpressiveTimer` centralizado no topo interno do card principal.
3. **Dado** que o Detetive confirma uma investigação (`08`), **Quando** recebe o veredito, **Então** o card combina cor semântica (`errorContainer`/`successContainer`), borda `3dp`, raio (`8dp`/`16dp`) e ícone explícito conforme WCAG 1.4.1 (`RNF06`).
4. **Dado** que amanhece (`09`), **Quando** o Boletim do Amanhecer é exibido, **Então** existe apenas **1 card único** consolidando o resultado da noite e a fala do Narrador (sem duplicar texto em banner acima), seguido do bloco de debate e CTA Jumbo.
5. **Dado** que a sala está em `day_voting` (`10`), `vote_result` (`11`) ou `finished` (`12`), **Quando** o usuário interage, **Então** a votação exibe barra fina de progresso no topo e lista direta de `SelectableOptionItem`, a apuração mostra barras proporcionais com sigilo, e o fim de jogo destaca o vencedor com banner ouro (`highlightBorder`) e lista completa dos papéis revelados.

---

### História de Usuário 3 — Resposta Instantânea e Eliminação da Latência de ~5s (Prioridade: P1)

Como jogador ou moderador usando o app em rede real no PG, quero que cada toque em botões (trocar voz/config, confirmar papel, escolher alvo, votar, avançar fase) responda visualmente na hora (`0 ms`) e sincronize com os demais aparelhos em menos de `350 ms`, sem travar nem disparar rajadas de requisições.

**Por que esta prioridade:** A latência atual de ~4–6 segundos por clique causa confusão, cliques repetidos e dessincronização na mesa.

**Como testar independentemente:** Medir quantidade de chamadas por ação nos testes unitários de `SupabaseMultiplayerRoomService`, `CidadeDormeUseCases` e `useCidadeDormeViewModel`, além de validar UI otimista + `pendingAction` + rollback em erro.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que o jogador ou moderador toca em qualquer ação de jogo, **Quando** a requisição assíncrona é disparada, **Então** a ViewModel ativa `pendingAction` (impedindo duplo clique e exibindo estado de envio) e aplica **atualização otimista imediata (`0 ms`)** para ações elegíveis (ex.: seleção/configuração no Lobby, confirmação `"Estou Pronto"`, voto secreto).
2. **Dado** que uma atualização otimista foi aplicada e a chamada ao servidor falha com `DomainError`, **Quando** o erro é capturado, **Então** a ViewModel restaura o estado anterior (*rollback*) e exibe a mensagem de erro sem corromper o snapshot da sala.
3. **Dado** que o serviço Supabase lê o estado da sala (`getCidadeDormeRoom`), **Quando** a Migration `009` está disponível (ou no fallback via `Promise.all`), **Então** a leitura executa em **1 roundtrip SQL** (`cidade_dorme_get_snapshot`) ou 1 janela paralela (`Promise.all`), nunca em 4–5 queries sequenciais.
4. **Dado** que o Moderador atualiza configuração, inicia votação, avança para próxima noite ou remove participante, **Quando** o serviço persiste a mudança, **Então** utiliza RPC atômica da Migration `009` sem executar loop N+1 sequencial em `room_players`.
5. **Dado** que o canal Realtime (`subscribeToCidadeDormeRoom`) recebe múltiplos eventos `postgres_changes` e `broadcast` em rajada, **Quando** os eventos chegam, **Então** aplica **cache + version-gating (`incomingVersion <= cached.version`) + debounce de `150 ms`**, evitando tempestade de queries repetidas.
6. **Dado** que ocorre troca de fase com fala do Narrador, **Quando** o UseCase persiste a transição, **Então** não aguarda (`await`) o término de `expo-speech` antes de gravar/retornar o estado ao cliente, evitando bloqueio de botão e fala duplicada.

---

### História de Usuário 4 — Ganhos Transversais de Latência na Adedonha Bíblica (`UC08`) (Prioridade: P2)

Como jogador de *Adedonha Bíblica* em sala multiplayer, quero que o carregamento de snapshot, atualização de pontuação e sincronização Realtime também evitem queries sequenciais e loops N+1.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que `fetchRawRoomState` e `recalculateAndPersistScores` executam no `SupabaseMultiplayerRoomService`, **Quando** consultam ou atualizam a sala de Adedonha, **Então** utilizam `Promise.all` em paralelo e `subscribeToRoom` aplica debounce/version-gating para reduzir rajadas de leitura.

---

### Casos de Borda (Edge Cases)

- **Fallback sem Migration `009` / Mocks de Teste:** se `cidade_dorme_get_snapshot` ou outra RPC da Migration `009` não existir no mock ou em banco desatualizado, `SupabaseMultiplayerRoomService` faz fallback transparente para `Promise.all` (mantendo compatibilidade com testes existentes).
- **Isolamento de Segredo (`RNF11`):** nenhuma otimização, cache, broadcast ou RPC `cidade_dorme_get_snapshot` pode expor `secret_role`, `night_target_id`, `night_protected_id` ou `detective_verdict` de outros jogadores para o Anfitrião ou participantes antes da fase `finished`.
- **Operação Offline:** `MemoryMultiplayerRoomService` continua operando 100% em memória com o mesmo contrato `IMultiplayerRoomService`.
- **Acessibilidade (`RNF06`–`RNF09`):** todos os novos alvos interativos (chip `"X vivos"`, botão engrenagem, botão fechar modal) possuem `minHeight >= 48 dp`, `accessibilityRole` e `accessibilityLabel`, e suportam `allowFontScaling` até `1.5x` e `reduceMotion`.

---

## 2. Requisitos da Funcionalidade

### Requisitos Funcionais (`RF`)
- **`RF-01`**: Redesenhar as telas do fluxo completo do *Cidade Dorme* (`02` a `13`) conforme o protótipo no Figma (incluindo **Opção B** nas telas `06` e `07` e Modal central de jogadores no padrão `ConfirmModal`).
- **`RF-02`**: Introduzir `pendingAction` e atualização otimista com *rollback* em `useCidadeDormeViewModel.ts`.
- **`RF-03`**: Otimizar `SupabaseMultiplayerRoomService` e `CidadeDormeUseCases` eliminando queries sequenciais, loops N+1, leituras pré-RPC redundantes, bloqueio por `expo-speech` e tempestade Realtime.
- **`RF-04`**: Adicionar Migration SQL `009_cidade_dorme_perf_rpcs.sql` com RPCs atômicas e snapshot único respeitando `auth.uid()` e `RNF11`.

### Entidades de Domínio Envolvidas (`src/model/entities/`)
- **`CidadeDormeRoom`**, **`CidadeDormePlayer`**, **`CidadeDormeConfig`**, **`CidadeDormePhase`**, **`AdedonhaRoom`** (declaradas como `type` puro em `src/model/entities/multiplayerSession.ts`, sem alteração estrutural incompatível).

---

## 3. Critérios de Sucesso e Acessibilidade

- **`CS-01` (IHC / Design System)**: 0 violações em `scripts/check-design-system.mjs`, alvos `>= 48 dp` (`64 dp` Jumbo), zero cores literais fora de `src/view/theme.ts`, zero jargões técnicos na UI.
- **`CS-02` (Performance / Latência)**: feedback visual imediato (`0 ms`) nos botões, leitura de snapshot em 1 chamada/janela paralela (sem loop N+1) e `subscribeToCidadeDormeRoom` com debounce + version-gating.
- **`CS-03` (Arquitetura MVVM & Qualidade)**: `npm run check` (`check-arquitetura.mjs` + `check-design-system.mjs` + `tsc --noEmit` + `jest`) passando com **0 violações** e todos os testes aprovados.
