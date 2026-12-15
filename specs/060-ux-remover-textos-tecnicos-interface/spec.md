# 📋 Especificação de Funcionalidade (`spec.md`): Remover Textos Técnicos, Jargões e Nomes Padrões da Interface

- **Branch da Feature:** `feat/060-ux-remover-textos-tecnicos-interface`
- **Criado em:** 2026-12-05
- **Status:** Aprovado
- **Caso(s) de Uso / Requisito(s):** Transversal (`UC01–UC12`) · Heurística de Nielsen (*Ajudar usuários a reconhecer, diagnosticar e recuperar-se de erros* e *Correspondência entre o sistema e o mundo real*)
- **Issue vinculada:** `#153` *(unifica também `#157`)*

---

## 1. Cenários de Usuário & Testes de Aceitação *(Obrigatório)*

### História de Usuário 1 — Mensagens de erro amigáveis e orientadas à ação (Prioridade: P1)

Como participante ou líder de Pequeno Grupo usando o **PG PLAY**, quando ocorrer alguma falha de conexão, sala não encontrada ou erro ao salvar preferências, quero ler mensagens humanas e claras com orientação prática do que fazer, sem ver jargões técnicos como `Supabase`, `RPC`, `sessão anônima`, `Cloudflare`, `API`, `em memória` ou `error.message` cru.

**Por que esta prioridade:** Mensagens técnicas assustam usuários não técnicos, violam princípios de IHC e dificultam a recuperação de falhas durante a dinâmica em grupo.

**Como testar independentemente:** Simular falhas nos DataSources/Services (`SupabaseMultiplayerRoomService`, `MemoryMultiplayerRoomService`, `HelloAoVerseDataSource`, `MemoryVerseDataSource`, `AsyncStorage*DataSource`, `MemoryGameCatalogDataSource`) e validar na saída das ViewModels e testes unitários/hooks que todas as mensagens expostas ao usuário são compreensíveis e livres de jargões de infraestrutura.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que ocorre uma falha de autenticação, rede, RPC ou ausência de credenciais na sala multiplayer, **Quando** a camada de infraestrutura lança `AuthError` ou `DataSourceError` e a ViewModel trata o erro, **Então** a mensagem exibida ao usuário orienta sobre o próximo passo (ex.: *"Não foi possível conectar à sala agora. Verifique sua internet e tente novamente."*) sem mencionar `Supabase`, `Cloudflare`, `RPC`, `anon` ou texto cru de banco.
2. **Dado** que falha a busca de passagens bíblicas (`HelloAoVerseDataSource` / `MemoryVerseDataSource`) ou leitura/gravação local (`AsyncStorage*DataSource`), **Quando** o erro chega à interface, **Então** nenhum código HTTP, termo `API`, `em memória`, `armazenamento` ou `err.message` técnico é exibido ao usuário.
3. **Dado** que ocorre falha ao carregar itens de jogo (`MemoryGameCatalogDataSource` / `useQuizViewModel`) ou levantar dúvida na Adedonha (`MemoryMultiplayerRoomService`), **Quando** a mensagem é exibida, **Então** termos internos como `banco de palavras`, `banco de perguntas`, `banco de Quiz` e `Submissão` são substituídos por linguagem natural (`palavras`, `perguntas`, `Resposta`).

---

### História de Usuário 2 — Badges de conexão e partida de exemplo em linguagem natural (Prioridade: P1)

Como usuário abrindo um jogo multiplayer (*Cidade Dorme*, *Adedonha* ou *Desenho Relâmpago*), quero ver rótulos naturais de status de partida e opção de partida de exemplo sem termos de engenharia (`Realtime Ativo`, `Modo Offline`, `Supabase Realtime`, `Sala Demo Offline`).

**Por que esta prioridade:** Os badges e o botão de partida rápida ficam logo na entrada das telas multiplayer e atualmente passam sensação de aplicativo em desenvolvimento.

**Como testar independentemente:** Renderizar `MultiplayerEntrySection`, `AdedonhaScreen` e `DesenhoScreen` nos modos online e local e inspecionar textos visíveis e `accessibilityLabel`.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que o modo online está ativo ou inativo em `MultiplayerEntrySection`, **Quando** o badge de conexão é exibido, **Então** ele mostra rótulo amigável (`Online` / `Prática Local`) e `accessibilityLabel` natural sem citar `Supabase Realtime` nem `Modo Offline`.
2. **Dado** que o usuário visualiza o atalho de partida rápida local, **Quando** lê o convite, o botão ou eventuais avisos na ViewModel (`useAdedonhaViewModel`, `useDesenhoViewModel`), **Então** vê termos como `"Quer experimentar uma partida rápida?"` e `"Jogar Partida de Exemplo"` / `"partida de exemplo"` em vez de `"Sala Demo Offline"` ou `"sala de demonstração"`.

---

### História de Usuário 3 — Placeholders neutros e padronização de termos de UI (Prioridade: P2)

Como participante navegando pelas telas do aplicativo, quero encontrar exemplos neutros nos campos de entrada e nomenclatura consistente em português natural (`Início`/`Jogos`, `Sala de Espera`/`Sala`, `Configurações`/`Regras da Partida` e um único termo para quem conduz a sala), sem nomes dos desenvolvedores ou jargões como `Hub`, `Lobby` e `Parâmetros`.

**Por que esta prioridade:** Garante acabamento profissional de produto final em todo o fluxo de navegação e evita confusão entre sinônimos (`Anfitrião` vs `Moderador`).

**Como testar independentemente:** Percorrer as telas listadas (`index`, `adedonha`, `cidade-dorme`, `desenho`, `mimica`, `quiz`, `quem-sou-eu`, `versiculo`, `termometro` e componentes de lobby/resumo) e verificar ausência de `Hub`, `Lobby`, `Parâmetros`, `Heber`, `Roger`, `PG2026`, `CD2026`, `DR2026` e `Anfitrião` (padronizando em **`Moderador`**).

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que o usuário abre qualquer entrada multiplayer, **Quando** observa os placeholders de apelido e código PIN, **Então** vê exemplos neutros (`"Ex.: Ana ou Lucas"` e `"Ex.: A1B2C3"`) em vez de nomes dos autores ou códigos fixos.
2. **Dado** que o usuário navega entre início, salas de espera, configurações e pódio/resumo, **Quando** lê títulos, botões e avisos, **Então** `Hub` aparece como `Início` ou `Jogos`, `Lobby` como `Sala de Espera` ou `Sala`, `Parâmetros` como `Configurações` ou `Regras da Partida`, e o papel de quem cria/conduz a sala é chamado exclusivamente de `Moderador` (decisão sujeita à confirmação do usuário na revisão).

---

### Casos de Borda (Edge Cases)

- **Preservação de diagnóstico em desenvolvimento:** Detalhes técnicos (como mensagem original de erro ou código do provedor) não devem vazar para `DomainError.message` exibido ao usuário, podendo ficar apenas em `cause` ou log controlado de desenvolvimento (`__DEV__`).
- **Contratos arquiteturais e `ArenaTopBar`:** Ao alterar `exitLabel` ou rótulos de botões (`Hub` → `Início`), manter tipagem estrita sem `any` e atualizar todos os pontos consumidores em `src/view/` e `tests/`.
- **Mapeamento uniforme por tipo de `DomainError`:** As ViewModels não devem fazer parsing frágil de strings de provedor para decidir mensagens; devem contar com códigos/classes padronizados em `src/model/errors.ts`.

---

## 2. Requisitos da Funcionalidade *(Obrigatório)*

### Requisitos Funcionais (`RF`)
- **`RF-01`**: Padronizar `src/model/errors.ts` com códigos/tipos semânticos opcionais (mantendo compatibilidade com `DomainError`, `ValidationError`, `AuthError`, `DataSourceError`, `ConflictError` e suporte a `cause` técnica não exposta na UI).
- **`RF-02`**: Remover todas as menções a `Supabase`, `Cloudflare`, `RPC`, `sessão anônima`, `API`, códigos HTTP, `em memória`, `armazenamento`, `banco de palavras/perguntas/Quiz`, `Submissão` e `error.message`/`err.message` crus das mensagens voltadas ao usuário em `src/infra/` e `src/viewmodel/`.
- **`RF-03`**: Garantir que `useAdedonhaViewModel`, `useCidadeDormeViewModel`, `useDesenhoViewModel` e demais ViewModels traduzam `DomainError` para mensagens humanas e orientadas à ação.
- **`RF-04`**: Atualizar `MultiplayerEntrySection`, `adedonha.tsx`, `cidade-dorme.tsx` e `desenho.tsx` substituindo badges/rótulos técnicos (`Realtime Ativo` → `Online`, `Modo Offline` → `Prática Local`, `Sala Demo Offline` → `Jogar Partida de Exemplo`), `accessibilityLabel` e placeholders (`Ex.: Ana ou Lucas`, `Ex.: A1B2C3`).
- **`RF-05`**: Substituir em `src/view/` e `src/view/components/`:
  - `Hub` → `Início` ou `Jogos`;
  - `Lobby` / `Lobby Multiplayer` → `Sala de Espera` / `Sala`;
  - `Parâmetros` / `Parâmetros da Partida` → `Configurações` / `Regras da Partida`;
  - Unificar `Anfitrião` e `Moderador` em um termo único (**`Moderador`** por padrão, a confirmar).

### Entidades e Erros Envolvidos (`src/model/`)
- **`DomainError` e subclasses** (`src/model/errors.ts`): `ValidationError`, `AuthError`, `DataSourceError`, `ConflictError` com código semântico opcional e `cause?: unknown` para rastreio interno sem vazamento textual para a View.

---

## 3. Critérios de Sucesso e Acessibilidade *(Obrigatório)*

- **`CS-01` (IHC / Linguagem)**: Zero ocorrências visíveis, em `accessibilityLabel` ou em erros expostos ao usuário, dos termos proibidos (`Realtime Ativo`, `Modo Offline`, `Supabase`, `Cloudflare`, `RPC`, `sessão anônima`, `Sala Demo Offline`, `API`, `em memória`, `armazenamento`, `Hub`, `Lobby`, `Parâmetros`, `Submissão`, `Heber`, `Héber`, `Roger`, `PG2026`, `CD2026`, `DR2026`).
- **`CS-02` (Recuperação de Erros)**: Todo erro de rede/autenticação/sala inclui orientação acionável em português natural.
- **`CS-03` (Testes e Arquitetura)**: Suíte em `tests/` atualizada (incluindo asserções automatizadas contra jargão técnico em erros) e `npm run check` aprovado com **0 violações**.
