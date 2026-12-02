# 📋 Especificação de Funcionalidade (`spec.md`): UC12 — Aviso de Proximidade nos Palpites Estilo Gartic ("É quase isso!")

- **Branch da Feature:** `feat/047-uc12-desenho-palpite-proximo`
- **Criado em:** 2026-12-02
- **Status:** Rascunho — aguardando aprovação
- **Autor / Perfil:** Roger Pierre (`RogerPierre`)
- **Caso(s) de Uso / Requisito(s):** `UC12` (`RF43`, `RNF06`, `RNF11`) — Ref.: `docs/requisitos/requisitos-e-casos-de-uso-pg-play.md` e `docs/jogos/desenho-relampago.md`
- **Issue vinculada:** `#126`
- **Milestone:** `v1.0.0 — Jogos em Sala Multiplayer (UC07–UC08)`
- **Dependências / Ordem Recomendada:** Última etapa da série `UC12` (`044 → 045 → 046 → 047`). Consome a variante visual `quase` preparada no `DesenhoGuessFeed` pela `specs/046-uc12-desenho-feed-palpites/`.

---

## 1. Cenários de Usuário & Testes de Aceitação *(Obrigatório)*

### História de Usuário 1 — Detecção de palpite próximo ("É quase isso!") sem bloquear tentativas (Prioridade: P1)

Como **Adivinhador na Sala**, quero receber um aviso claro quando meu palpite estiver muito próximo da palavra secreta (erro de 1–2 letras, transposição ou variação de plural), para saber que estou no caminho certo e tentar novamente sem perder minha vez.

**Por que esta prioridade:** Reproduz a mecânica icônica do *Gartic*, mantendo o ritmo do grupo e reduzindo frustração por pequenos erros de digitação no celular.

**Como testar independentemente:** Em uma sala na fase `drawing` (tanto via `MemoryMultiplayerRoomService` quanto via RPC `desenho_submit_guess`), enviar palpites com 1 letra errada, transposição adjacente, diferença de plural (`+s`/`+es`), acentuação distinta, palavras curtas (`<= 3` letras) e palavras distantes, verificando o retorno de `isClose`, a manutenção de `isCorrect: false` e `pointsAwarded: 0`, e a permissão para continuar enviando palpites.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que a palavra secreta normalizada (sem acentos e sem espaços) tem comprimento `L >= 4` (ex.: `"girafa"` ou `"computador"`), **Quando** o adivinhador envia um palpite com erro de digitação de `1` letra (`L` entre `4` e `6`) ou `1–2` letras (`L >= 7`), transposição adjacente (ex.: `"giraaf"`), ou variação de plural (`+s` / `+es` em qualquer direção, ex.: `"girafas"`), **Então** `evaluateDesenhoGuessProximity(guess, secret)` retorna `'close'`, `submitDesenhoGuess` retorna `{ isCorrect: false, isClose: true, pointsAwarded: 0 }` e o jogador continua podendo enviar novos palpites (`RF43`).
2. **Dado** que `useDesenhoViewModel` recebe `{ isCorrect: false, isClose: true }`, **Quando** atualiza o estado da tela, **Então** define `guessFeedback` como *"É quase isso! Você está muito perto."* com tom `'warning'` (`guessFeedbackTone`), e `src/view/desenho.tsx` exibe o banner semântico (`banner.warning.*`) com cor + ícone + texto e `accessibilityLiveRegion="polite"` (`RNF06`).
3. **Dado** que o palpite normalizado coincide exatamente com a palavra secreta normalizada (ignorando acentos, cedilha e espaços extras), **Quando** submetido, **Então** é classificado como `'exact'` (`isCorrect: true`, `isClose: false`) e pontua normalmente (`RF43`).

---

### História de Usuário 2 — Política anti-spoiler para palpites próximos no feed público (`RNF11`) (Prioridade: P1)

Como **Desenhista e Colega de Sala**, quero que o feed público nunca exiba o texto quase idêntico de um palpite próximo nem exponha a palavra secreta ao cliente dos adivinhadores, para que ninguém acerte "pegando carona" no erro de digitação de outro jogador.

**Por que esta prioridade:** Sem mascaramento no feed público, um palpite como `"arcadenoe"` com 1 letra errada entregaria imediatamente a resposta a todos os outros participantes conectados.

**Como testar independentemente:** Enviar um palpite classificado como `isClose === true`, inspecionar o registro salvo em `room.guesses` (em memória e no Supabase `desenho_guesses`) e verificar que `text` foi gravado como `"Quase lá!"`, `isClose === true`, o feed exibe `"🔥 [Jogador] está quase lá!"`, e o payload recebido pelos adivinhadores nunca contém `currentSecretWord`.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que um adivinhador envia um palpite avaliado como `isClose === true`, **Quando** o serviço (`MemoryMultiplayerRoomService` ou RPC `public.desenho_submit_guess`) persiste o registro em `guesses`/`desenho_guesses`, **Então** o campo público `text` / `guess_text` é mascarado para `"Quase lá!"` com `isClose = true` (seguindo o mesmo padrão anti-spoiler usado em acertos), e o feed público renderiza `"🔥 [Jogador] está quase lá!"` (`RF43`, `RNF11`).
2. **Dado** que o cálculo de proximidade ocorre no servidor (RPC `public.desenho_submit_guess` via `supabase/migrations/009_desenho_close_guess.sql`) ou na camada isolada de memória (`MemoryMultiplayerRoomService`), **Quando** o cliente de um adivinhador recebe o snapshot `DesenhoRoom`, **Então** `currentSecretWord` permanece `null` durante toda a fase `drawing` (`RNF11`).

---

### Casos de Borda (Edge Cases)

- **Palavras curtas (`L <= 3`, ex.: `"sol"`, `"pao"`, `"mar"`):** nunca disparam `'close'`, evitando falsos positivos triviais (`"sal"` vs `"sol"`).
- **Palpites muito curtos (`< 3` caracteres após normalizar e remover espaços):** nunca disparam `'close'`, evitando chute de 2 letras contra palavra de 4 letras.
- **Variação de plural (`+s` / `+es`):** tanto palpite no plural contra segredo no singular quanto segredo no plural contra palpite no singular devem retornar `'close'` quando `L >= 4` (ex.: `"leoes"` vs `"leao"` se distância OSA `<= 2`, `"flores"` vs `"flor"`, `"arvore"` vs `"arvores"`).
- **Acentuação e espaços extras:** `"passaro"` contra `"pássaro"` é `'exact'`; `"passaru"` contra `"pássaro"` é `'close'`.
- **Diferença de comprimento maior que o limiar (`|len(a) - len(b)| > limiar`):** retorna `'miss'` rapidamente.
- **Paridade entre `DesenhoUseCases`, `MemoryMultiplayerRoomService` e PostgreSQL:** todos implementam exatamente o mesmo algoritmo Damerau-Levenshtein restrito (**OSA — Optimal String Alignment**) e os mesmos limiares (`L <= 3` nunca `close`; `4–6` distância `1`; `>= 7` distância `<= 2`; plural `+s`/`+es` para `L >= 4`).

---

## 2. Decisões de Design & Escopo

### Decisões Registradas
1. **Algoritmo de proximidade (`evaluateDesenhoGuessProximity`):**
   - Função pura exportada `evaluateDesenhoGuessProximity(guess: string, secret: string): 'exact' | 'close' | 'miss'` em `src/usecase/desenhoUseCases.ts` (com cópia privada equivalente em `src/infra/services/memoryMultiplayerRoomService.ts`, pois a camada `infra/` nunca importa `usecase/`).
   - Passos: aplicar `normalizeDesenhoGuessText` e remover todos os espaços; se vazios → `'miss'`; se iguais → `'exact'`; se `guess.length < 3` ou `secret.length <= 3` → `'miss'`; verificar plural simples (`+s` / `+es` em qualquer direção quando `secret.length >= 4`) → `'close'`; calcular distância **Damerau-Levenshtein OSA**; retornar `'close'` se `(secret.length <= 6 && dist === 1)` ou `(secret.length >= 7 && dist <= 2)`, caso contrário `'miss'`.
2. **Anti-spoiler no feed público (`RNF11`):**
   - Palpite próximo **não** é marcado como acerto (`isCorrect: false`, `pointsAwarded: 0`) e **não** bloqueia novas tentativas do jogador.
   - No armazenamento do feed público (`DesenhoGuess` em memória e `public.desenho_guesses` no Supabase), grava-se texto mascarado `"Quase lá!"` com `isClose: true` (idêntico à política de `"Acertou a palavra!"` para acertos). A UI exibe `"🔥 [Jogador] está quase lá!"`, enquanto o autor vê o banner privado `"É quase isso! Você está muito perto."` em `banner.warning.*`.
3. **Banco de Dados (`supabase/migrations/009_desenho_close_guess.sql`):**
   - Próximo número livre após `008_desenho_atomic_elements_rpc.sql` (já que a Spec `044` não utiliza migração).
   - Adiciona coluna `is_close boolean not null default false` em `public.desenho_guesses`.
   - Cria funções `plpgsql` puras `public.desenho_osa_distance(text, text)` (sem depender da extensão `fuzzystrmatch`, pois `levenshtein` padrão não trata transposições adjacentes) e `public.desenho_guess_is_close(text, text)`.
   - Recria `public.desenho_submit_guess` (partindo da definição em `007_desenho_multiplayer.sql`) retornando `'isClose'` no JSONB e gravando `guess_text = 'Quase lá!'` com `is_close = true` quando próximo.
   - **Regra de execução:** a migração SQL será apenas versionada no repositório; aplicação em projeto remoto Supabase depende de autorização explícita do usuário.

### Fora do Escopo desta Spec
- Dicas automáticas de letras reveladas ao longo do tempo.
- Pontuação parcial por palpite próximo (`isClose` sempre concede `0` pontos).

---

## 3. Requisitos da Funcionalidade *(Obrigatório)*

### Requisitos Funcionais (`RF`)
- **`RF-01` (`RF43`)**: O domínio e o serviço multiplayer devem calcular e expor `isClose: boolean` em `SubmitDesenhoGuessResult` e `DesenhoGuess`.
- **`RF-02` (`RF43`, `RNF11`)**: O cálculo de proximidade deve rodar no servidor (RPC Supabase) e na versão offline (`MemoryMultiplayerRoomService`) sem jamais enviar `currentSecretWord` aos adivinhadores, mascarando o texto quase-exato no feed público como `"Quase lá!"`.
- **`RF-03` (`RNF06`)**: O `useDesenhoViewModel` deve expor feedback semântico (`guessFeedback` + `guessFeedbackTone`) e `src/view/desenho.tsx` deve renderizar o banner `banner.warning.*` com cor + ícone + texto e `accessibilityLiveRegion="polite"`.
- **`RF-04` (`RNF01`)**: Zero cores literais fora de `src/view/theme.ts`.

### Entidades de Domínio Envolvidas (`src/model/`)
- **`DesenhoGuess`** (`src/model/entities/multiplayerSession.ts`): adicionar campo `isClose: boolean`.
- **`SubmitDesenhoGuessResult`** (`src/model/services/iMultiplayerRoomService.ts`): adicionar campo `isClose: boolean`.

---

## 4. Critérios de Sucesso, Acessibilidade e Aceite *(Obrigatório)*

- **`CS-01` (IHC / Acessibilidade)**: Aviso `"É quase isso! Você está muito perto."` usa `banner.warning.*` combinando cor + ícone + texto (`RNF06`) e `accessibilityLiveRegion="polite"`; o feed usa a variante `quase` (`"🔥 [Jogador] está quase lá!"`) sem revelar a palavra (`RNF11`).
- **`CS-02` (Arquitetura MVVM)**: `npm run check` executa com **0 violações**.

### Critérios de Aceite da Issue `#126`
1. [ ] Palpites muito próximos da palavra secreta retornam aviso claro estilo Gartic (*"É quase isso!"*) ao jogador, sem marcar como acerto nem bloquear novas tentativas.
2. [ ] A palavra secreta nunca é exposta ao cliente dos adivinhadores (`RNF11`), funcionando tanto no modo local (`MemoryMultiplayerRoomService`) quanto no online (`SupabaseMultiplayerRoomService` + RPC).
3. [ ] Feedback visual usa tokens de `src/view/theme.ts` com redundância visual (cor + ícone + texto, `RNF06`).
4. [ ] Testes unitários, de hook e de tela cobrindo o fluxo e `npm run check` passando com 0 violações.
