# 📋 Especificação de Funcionalidade (`spec.md`): Remoção do Termômetro de Pedidos (`UC11`)

- **Branch:** `refactor/239-remover-termometro`
- **Criado em:** 2026-12-14
- **Status:** Aprovado
- **Caso(s) de Uso / Requisito(s):** remove `UC11`, `RF38`, `RF39`, `RF40` e `RNF12`; afeta `UC02` (`RF01`) — Ref.: `docs/requisitos/requisitos-e-casos-de-uso-pg-play.md`
- **Issue vinculada:** `#239` (relacionada ao épico `#232`)
- **Substitui:** `specs/019-uc11-termometro-de-pedidos/`

---

## 1. Cenários de Usuário & Testes de Aceitação

### História de Usuário 1 — Hub sem o Termômetro (Prioridade: P1)

Como **Líder do PG**, quero ver no Hub apenas os jogos que fazem parte do produto, para escolher a próxima dinâmica sem encontrar uma funcionalidade descontinuada.

**Por que esta prioridade:** é o efeito visível da decisão de produto.

**Como testar independentemente:** abrir o Hub, percorrer os filtros *Todos*, *1 Celular* e *Multi-Celular* e buscar por "termômetro".

**Cenários de Aceitação:**

1. **Dado** que o Líder está no Hub, **Quando** percorre qualquer filtro de modalidade, **Então** vê 8 jogos no total e nenhum é o Termômetro de Pedidos.
2. **Dado** que o Líder busca por "termometro" ou "pedidos", **Quando** a lista é filtrada, **Então** nenhum jogo é encontrado e o estado vazio existente é exibido.
3. **Dado** que alguém abre o endereço `/termometro` diretamente, **Quando** a rota é resolvida, **Então** o app mostra a tela de rota não encontrada, com saída para o Hub.

### História de Usuário 2 — Documentação e site coerentes com o app (Prioridade: P2)

Como **integrante da equipe ou visitante do site**, quero que requisitos, catálogo de jogos, Política de Privacidade e Termos descrevam somente o que existe no app.

**Cenários de Aceitação:**

1. **Dado** que o visitante abre a página inicial, **Quando** lê a lista de jogos, **Então** encontra 8 jogos, sem âncora, texto ou captura do Termômetro.
2. **Dado** que o leitor consulta os requisitos, **Quando** procura `UC11`, `RF38`–`RF40` ou `RNF12`, **Então** encontra apenas o registro da remoção no histórico do documento.
3. **Dado** que alguém abre a spec 019, **Quando** lê o cabeçalho, **Então** vê que ela foi substituída por esta spec e pela Issue `#239`.

### Casos de Borda

- **Numeração:** `UC12`, `RF41`+ e os demais códigos **não são renumerados**; a lacuna preserva a rastreabilidade de specs e commits antigos.
- **Dados salvos:** o Termômetro nunca gravou nada (`RNF12`), então não há migração nem limpeza de armazenamento.
- **Cronômetro:** Mímica, Quiz, Quem Sou Eu?, Complete o Versículo, Desenho, Adedonha e Cidade Dorme usam a variante `countdown` e não mudam.

---

## 2. Requisitos da Funcionalidade

- **`RF-01`**: O catálogo deve listar 8 minigames, sem a entrada `termometro`.
- **`RF-02`**: Rota, tela, ViewModel, Use Case, entidade e registro no container do Termômetro devem deixar de existir.
- **`RF-03`**: `MinigameRoute` e `MinigameIconName` não devem manter valores usados só pelo Termômetro (`/termometro` e `thermometer-lines`).
- **`RF-04`**: A variante `thermometer` do `ExpressiveTimer`, o token `timer.bg.calm` e seus testes **permanecem** (decisão registrada na Issue `#239`).
- **`RF-05`**: Requisitos, `docs/jogos/`, `design-system/` e `site/` não devem apresentar o Termômetro de Pedidos como funcionalidade existente.
- **`RF-06`**: `RNF12` sai junto com o `UC11`. A issue não o cita, mas ele descreve exclusivamente o Termômetro.
- **`RF-07`**: Specs antigas são histórico e não são editadas, exceto a nota de supersessão na 019.

### Fora de escopo

- Neutralização de nomes e copy dos demais jogos (`#233` a `#238`).
- Publicação do site (`npm run site:deploy`), que é um passo manual à parte.

---

## 3. Critérios de Sucesso

- **`CS-01`**: A busca por `term[oô]metro` em `src/`, `tests/` e `site/` não retorna nada, exceto o teste de regressão que garante a ausência do jogo.
- **`CS-02`**: Os casos da variante `thermometer` em `tests/components.test.tsx` e `tests/components/expressiveTimer.test.tsx` continuam passando.
- **`CS-03`**: `npm run check` executa com **0 violações**.
