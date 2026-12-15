# 📋 Especificação de Funcionalidade (`spec.md`): Nível de Dificuldade na Forca e no Quiz (`RF29`)

- **Branch da Feature:** `feat/042-rf29-nivel-dificuldade`
- **Criado em:** 2026-12-01
- **Status:** Implementado (aguardando PR)
- **Caso(s) de Uso / Requisito(s):** `UC04` (Quiz Relâmpago) e `UC05` (Jogo da Forca) — `RF28`, `RF29` (novo parâmetro), `RNF06` — Ref.: `docs/requisitos/requisitos-e-casos-de-uso-pg-play.md`
- **Issue vinculada:** `#121` (`v0.2.0 — Núcleo & Jogos em 1 Celular (UC01–UC06)`)
- **Protótipo (Figma):** [07 · Issue #121 · Nível de Dificuldade](https://www.figma.com/design/gTeNyC4aTTDBoSORZBLWG3/pg-play-app?node-id=74-65)
- **Depende de:** `specs/041-rf28-pacotes-wikidata/` (curadoria e gerador do conteúdo aberto)

## Decisões já tomadas com o usuário (2026-12-01)

| Tema | Decisão |
| :--- | :--- |
| Escolha | Fileira de chips **Fácil · Médio · Difícil · Misto** em *Parâmetros da Partida*; um nível vale para a partida inteira. **Misto** é o padrão. |
| Efeito | **Só filtra** quais palavras/perguntas entram no baralho. Pontuação, tempo e tentativas não mudam. |
| Jogos | Somente **Quiz Relâmpago** e **Jogo da Forca**. |

---

## 1. Cenários de Usuário & Testes de Aceitação *(Obrigatório)*

### História de Usuário 1 — Ajustar o desafio ao grupo (Prioridade: P1)

Como **Líder do PG**, antes de iniciar a Forca ou o Quiz, desejo escolher o nível **Fácil**, **Médio**, **Difícil** ou **Misto**, para adequar a partida a grupos com crianças, adolescentes ou adultos experientes.

**Como testar independentemente:** abrir a Forca, escolher *Fácil* com todos os pacotes e jogar: só aparecem palavras marcadas como fáceis. Repetir no Quiz.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** a tela de parâmetros da Forca, **Quando** ela abre pela primeira vez, **Então** o chip **Misto** está selecionado e iniciar a partida continua exigindo apenas 1 toque (`RF29`).
2. **Dado** que o líder seleciona **Fácil**, **Quando** inicia a partida, **Então** todas as palavras sorteadas têm nível fácil, dentro dos pacotes selecionados.
3. **Dado** que o líder escolheu **Difícil** no Quiz, **Quando** fecha e reabre o app, **Então** o Quiz continua em **Difícil** (parâmetro persistido como os demais).
4. **Dado** que o nível escolhido é **Misto**, **Então** o baralho é o mesmo de hoje (todos os níveis).

### História de Usuário 2 — Combinação sem itens (Prioridade: P2)

**Cenários de Aceitação:**

1. **Dado** pacotes e nível cuja combinação não tem nenhum item (ex.: só *Filmes* + *Difícil*), **Quando** o líder escolhe o nível ou o pacote, **Então** a seleção é mantida como estava e aparece o aviso “Nenhuma palavra/pergunta neste nível para os pacotes escolhidos.” (mesmo padrão de `categoryWarning`).
2. **Dado** o Quiz com nível que deixa menos perguntas que a quantidade escolhida, **Então** vale a regra atual de “total efetivo” (o aviso de quantidade já existente informa o total real).

### Casos de Borda
- Configurações salvas antes desta versão (sem nível) → assumem **Misto**.
- Itens manuais, do IBGE e do Wikidata **todos** têm nível; nenhum item fica sem classificação (verificado por teste).
- Acessibilidade: chips com texto + ícone de check quando selecionados; `accessibilityLabel` “Nível Fácil”, etc.

---

## 2. Requisitos da Funcionalidade *(Obrigatório)*

### Requisitos Funcionais (`RF`)
- **`RF-01`**: `ForcaPuzzle` e `QuizQuestion` passam a ter `difficulty: ContentDifficulty` (`'facil' | 'medio' | 'dificil'`), obrigatório.
- **`RF-02`**: `ForcaSettings` e `QuizSettings` ganham `difficulty: DifficultyFilter` (`ContentDifficulty | 'misto'`), padrão `'misto'`, persistido em `MatchSettings`.
- **`RF-03`**: O Use Case filtra Forca e Quiz por nível; valida o valor recebido (`ValidationError` para nível inválido) e lança `ValidationError` quando a combinação pacotes + nível fica vazia.
- **`RF-04`**: Classificação do conteúdo:
  - **Manual** (`memoryGameCatalogDataSource.ts`): nível escrito à mão em cada item.
  - **Wikidata** (Spec 041): campo `nivel` na curadoria (padrão `medio` quando omitido); o gerador valida o valor.
  - **IBGE** (Spec 030): capitais mais conhecidas = `facil`, demais capitais = `medio`; países por lista curada: muito conhecidos = `facil`, conhecidos = `medio`, demais = `dificil`.
- **`RF-05`**: A ViewModel expõe `difficulty` e `handleSelectDifficulty`, recarregando e embaralhando o baralho.
- **`RF-06`**: A View mostra a fileira **Nível de dificuldade** em *Parâmetros da Partida* com `ExpressiveChip` (Fácil, Médio, Difícil, Misto).
- **`RF-07`**: Atualizar `RF29` em `docs/requisitos/` e `docs/jogos/` (Forca e Quiz).

### Critério de classificação (curadoria)
- **Fácil:** conhecido por crianças de ~8 anos (ex.: `GATO`, “capital da Argentina”, “grupo do cachorro”).
- **Médio:** conhecimento escolar comum (ex.: `VIOLONCELO`, símbolo do sódio, ano da Independência).
- **Difícil:** fato específico ou palavra pouco usada (ex.: `FAGOTE`, símbolo do tungstênio, ano do Tratado de Tordesilhas).

### Entidades de Domínio Envolvidas (`src/model/entities/`)
- **`ContentDifficulty`**, **`DifficultyFilter`** (novo arquivo `difficulty.ts`).
- **`ForcaPuzzle`**, **`QuizQuestion`** (+ `difficulty`); **`ForcaSettings`**, **`QuizSettings`** (+ `difficulty`).

---

## 3. Critérios de Sucesso e Acessibilidade *(Obrigatório)*

- **`CS-01`**: Com todos os pacotes, cada nível tem itens suficientes para uma partida padrão (Forca: ≥ 15 palavras por nível; Quiz: ≥ 15 perguntas por nível), verificado por teste.
- **`CS-02` (IHC)**: Chips de 48 dp, texto + check, foco visível; nenhum token novo.
- **`CS-03`**: Protótipo da fileira de chips aprovado no Figma (`pg-play-app`) antes da implementação da View.
- **`CS-04` (Arquitetura MVVM)**: `npm run check` com **0 violações**.
