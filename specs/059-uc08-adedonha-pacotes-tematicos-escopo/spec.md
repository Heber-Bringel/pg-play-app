# 📋 Especificação de Funcionalidade (`spec.md`): Adedonha — Pacotes Temáticos e Ampliação do Escopo da Partida

> ⚠️ **Alterada em parte.** O pacote padrão passou de `Bíblico` para `Adedonha Clássica` na Issue `#234` (`specs/085-uc08-adedonha-pacote-padrao/`). O restante desta spec continua válido.

- **Branch da Feature:** `feat/059-uc08-adedonha-pacotes-tematicos-escopo`
- **Criado em:** 2026-12-05
- **Status:** Aprovado
- **Caso(s) de Uso / Requisito(s):** `UC08` (Adedonha) + `RF28` (Pacotes de Conteúdo) + `RF29` (Parâmetros da Partida) — Ref.: `docs/requisitos/requisitos-e-casos-de-uso-pg-play.md`
- **Issue vinculada:** `#150`

---

## 1. Cenários de Usuário & Testes de Aceitação *(Obrigatório)*

### História de Usuário 1 — Seleção e combinação de pacotes temáticos na Adedonha (Prioridade: P1)

Como Moderador criando ou configurando uma sala de **Adedonha** no modo Multiplayer, quero escolher e combinar um ou mais pacotes temáticos (**Bíblico**, **Adedonha Clássica**, **Entretenimento & Cultura**) para adaptar o estilo das colunas ao perfil do Pequeno Grupo.

**Por que esta prioridade:** Permite que o jogo funcione tanto em encontros temáticos bíblicos quanto em momentos descontraídos de integração, mantendo o pacote **Bíblico** como padrão inicial sem quebrar salas existentes.

**Como testar independentemente:** Criar uma sala de Adedonha, abrir as configurações da sala, alternar os chips dos 3 pacotes e observar a atualização das colunas sugeridas disponíveis para adição rápida.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que o Moderador abre as configurações da sala de Adedonha recém-criada, **Quando** visualiza os pacotes temáticos, **Então** o pacote **`Bíblico`** vem ativo por padrão e os pacotes **`Adedonha Clássica`** e **`Entretenimento & Cultura`** aparecem disponíveis via `ExpressiveChip`.
2. **Dado** que o Moderador seleciona também o pacote **`Adedonha Clássica`**, **Quando** a configuração é atualizada, **Então** as sugestões exibidas passam a reunir as colunas dos pacotes ativos (sem duplicar colunas já adicionadas à partida).
3. **Dado** que um participante convidado (não moderador) abre as configurações da sala, **Quando** visualiza os pacotes e parâmetros, **Então** os controles aparecem apenas para leitura/desabilitados com aviso claro de que somente o Moderador pode alterá-los.

---

### História de Usuário 2 — Adição rápida de sugestões e limite ampliado para 15 colunas (Prioridade: P1)

Como Moderador configurando a Adedonha, quero adicionar sugestões de qualquer pacote ativo com 1 toque (ou digitar colunas personalizadas) podendo incluir até **15 colunas** por rodada.

**Por que esta prioridade:** Combinar mais de um pacote temático exige espaço maior que o teto anterior de 8 colunas, permitindo partidas mais completas quando os jogadores desejarem.

**Como testar independentemente:** No `AdedonhaUseCases`, `MemoryMultiplayerRoomService`, `SupabaseMultiplayerRoomService` (RPC `adedonha_update_config`) e UI de configuração, adicionar colunas até atingir 15 e validar que a 16ª é bloqueada com `ValidationError`.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que a sala possui menos de 15 colunas configuradas, **Quando** o Moderador toca em uma sugestão de qualquer pacote ativo ou adiciona uma coluna personalizada válida, **Então** a coluna é adicionada à sala e o contador exibe `X / 15`.
2. **Dado** que a sala já possui 15 colunas configuradas, **Quando** o Moderador tenta adicionar mais uma coluna, **Então** o `AdedonhaUseCases` lança `ValidationError` informando o limite máximo de 15 colunas por rodada e a RPC `adedonha_update_config` também respeita o teto de `15`.

---

### História de Usuário 3 — Ampliação de opções de tempo por rodada e rodadas (Prioridade: P2)

Como Moderador, quero escolher entre mais opções de tempo por rodada (`45s`, `60s`, `90s`, `120s`) e quantidade de rodadas (`3`, `5`, `7`, `10`) para ajustar o ritmo da partida ao tempo disponível do encontro.

**Por que esta prioridade:** Partidas rápidas (3 rodadas de 45s) ou mais longas (10 rodadas de 120s) atendem melhor diferentes tamanhos de grupo e cronogramas de reunião.

**Como testar independentemente:** Selecionar cada opção (`45s`, `60s`, `90s`, `120s` e `3`, `5`, `7`, `10` rodadas) nas configurações da sala e verificar persistência em `room.config` tanto offline (`MemoryMultiplayerRoomService`) quanto via RPC no Supabase.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que o Moderador está nas configurações da sala, **Quando** seleciona `45s` de duração e `3 rodadas`, **Então** `room.config.roundDurationSeconds` passa a `45` e `room.config.totalRounds` passa a `3`, refletindo para todos os participantes da sala.

---

### Casos de Borda (Edge Cases)

- **Desmarcar o último pacote ativo:** Se apenas 1 pacote estiver selecionado e o Moderador tentar desmarcá-lo, o `AdedonhaUseCases` deve impedir e lançar `ValidationError` exigindo pelo menos 1 pacote ativo.
- **Coluna duplicada com variação de acento ou maiúsculas:** Comparação normalizada (`normalizeBiblicalText`) deve continuar bloqueando duplicatas mesmo entre pacotes diferentes.
- **Compatibilidade retroativa de salas existentes:** Salas cujo `config` ainda não possui `selectedPacks` (ex.: `undefined`) devem assumir `['Bíblico']` como fallback seguro no domínio/infra/UI.
- **Modo offline:** Todas as operações de pacotes, sugestões e novas faixas de tempo/rodadas devem funcionar integralmente com `MemoryMultiplayerRoomService`.

---

## 2. Requisitos da Funcionalidade *(Obrigatório)*

### Requisitos Funcionais (`RF`)
- **`RF-01`**: Definir os 3 pacotes temáticos da Adedonha e seus respectivos catálogos de colunas sugeridas:
  - **`Bíblico`** (padrão ativo): `Personagem Bíblico`, `Livro da Bíblia`, `Cidade, Monte ou Rio Bíblico`, `Rei, Profeta ou Apóstolo`, `Objeto, Alimento ou Animal na Bíblia`, `Milagre ou Parábola`, `Atributo de Deus / Palavra de Fé`.
  - **`Adedonha Clássica`**: `Nome`, `CEP / Lugar`, `Animal`, `Fruta ou Comida`, `Objeto`, `Profissão`, `Cor`, `Verbo`.
  - **`Entretenimento & Cultura`**: `Filme ou Série`, `Música ou Banda`, `Esporte ou Jogo`, `Marca Famosa`, `Adjetivo`, `Parte do Corpo`, `Meio de Transporte`.
- **`RF-02`**: Permitir selecionar/combinar pacotes via `ExpressiveChip` nas configurações da Adedonha, mantendo o mínimo de 1 pacote ativo (lançando `ValidationError` ao tentar desmarcar o último).
- **`RF-03`**: Carregar sugestões dinâmicas de colunas com base nos pacotes selecionados, removendo sugestões já presentes na sala e permitindo adição com 1 toque.
- **`RF-04`**: Ampliar o limite máximo de colunas por rodada de `8` para **`15`** no `AdedonhaUseCases`, no `MemoryMultiplayerRoomService`, no `SupabaseMultiplayerRoomService` e na função SQL `public.adedonha_update_config` (nova migration em `supabase/migrations/`).
- **`RF-05`**: Ampliar `AdedonhaRoundDuration` para `45 | 60 | 90 | 120` e `AdedonhaTotalRounds` para `3 | 5 | 7 | 10`.

### Entidades de Domínio Envolvidas (`src/model/entities/multiplayerSession.ts`)
- **`AdedonhaPack`**: `'Bíblico' | 'Adedonha Clássica' | 'Entretenimento & Cultura'`.
- **`AdedonhaRoundDuration`**: `45 | 60 | 90 | 120`.
- **`AdedonhaTotalRounds`**: `3 | 5 | 7 | 10`.
- **`AdedonhaConfig`**: incluir `selectedPacks?: AdedonhaPack[]` mantendo compatibilidade com salas legadas.

---

## 3. Critérios de Sucesso e Acessibilidade *(Obrigatório)*

- **`CS-01` (IHC / Acessibilidade)**: Chips de pacotes, sugestões, duração e rodadas mantêm alvos `>= 48 dp`, `allowFontScaling` e estado combinado (`selected` + ícone `check` / `plus`) conforme `design-system/06-acessibilidade.md`.
- **`CS-02` (Consistência Multiplataforma)**: Limite de `15` colunas e valores de tempo/rodadas alinhados entre UseCase, Memory, Supabase Service e Migration SQL.
- **`CS-03` (Arquitetura MVVM)**: `npm run check` (`check-arquitetura.mjs`, `check-design-system.mjs`, `tsc --noEmit`, `jest`) executa com **0 violações**.
