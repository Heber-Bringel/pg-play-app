# 📋 Especificação de Funcionalidade (`spec.md`): Adedonha — Bíblico deixa de ser a identidade do jogo (`UC08`)

- **Branch:** `feat/234-adedonha-pacotes`
- **Criado em:** 2026-12-14
- **Status:** Aprovado
- **Caso(s) de Uso / Requisito(s):** `UC08` (`RF21`, `RF28`, `RF29`) — Ref.: `docs/requisitos/requisitos-e-casos-de-uso-pg-play.md`
- **Issue vinculada:** `#234` (épico `#232`)
- **Altera:** `specs/059-uc08-adedonha-pacotes-tematicos-escopo/`, só quanto ao pacote padrão

---

## 1. O que já existe (spec 059)

| Pedido da `#234` | Situação |
| :--- | :--- |
| Categorias separadas por pacote | Pronto: Bíblico, Adedonha Clássica e Entretenimento & Cultura |
| Seleção por `ExpressiveChip`, com ao menos 1 pacote ativo | Pronto |
| Desmarcar o pacote retira suas categorias | Pronto |
| Seleção do anfitrião chega aos participantes | Pronto (`selectedPacks` na configuração da sala), sem teste próprio |
| Bíblico deixa de ser a identidade do jogo | **Falta:** toda sala nasce com o pacote e 3 categorias bíblicas, o Bíblico encabeça a lista e mensagens ainda falam em "coluna bíblica" |

Esta entrega cobre a última linha e os testes que faltam.

---

## 2. Cenários de Usuário & Testes de Aceitação

### História de Usuário 1 — Sala nova com Adedonha comum (Prioridade: P1)

Como **Moderador**, quero criar uma sala e já ter uma Adedonha comum, para jogar com qualquer grupo sem desmarcar nada.

**Como testar independentemente:** criar uma sala e abrir as configurações.

**Cenários de Aceitação:**

1. **Dado** que o Moderador cria uma sala, **Quando** o lobby abre, **Então** só o pacote **Adedonha Clássica** está ativo, com as categorias *Nome*, *CEP / Lugar* e *Animal*.
2. **Dado** o pacote Bíblico desmarcado, **Quando** o Moderador vê as categorias e as sugestões, **Então** nenhuma é bíblica.
3. **Dado** que falta categoria para girar a roleta, **Quando** o app avisa, **Então** a mensagem fala em "coluna", sem citar a Bíblia.

### História de Usuário 2 — Partida só bíblica preservada (Prioridade: P1)

Como **Moderador de um Pequeno Grupo**, quero jogar só com o pacote Bíblico, como hoje.

**Cenários de Aceitação:**

1. **Dado** uma sala nova, **Quando** o Moderador marca **Bíblico** e desmarca **Adedonha Clássica**, **Então** a partida fica com as 3 categorias bíblicas iniciais de hoje e as 7 sugestões do pacote.
2. **Dado** que o Moderador mudou os pacotes, **Quando** um participante está ou entra na sala, **Então** ele recebe os mesmos pacotes e categorias antes da rodada.

### Casos de Borda

- **Salas abertas durante a atualização:** mantêm os pacotes e categorias que já tinham.
- **Sala antiga sem `selectedPacks`:** assume o novo padrão só para exibir os chips; as categorias gravadas não mudam.
- **Modo demonstração:** os participantes simulados precisam responder às novas categorias padrão, e não só às bíblicas.

---

## 3. Requisitos da Funcionalidade

- **`RF-01`**: Salas novas usam `selectedPacks: ['Adedonha Clássica']` e as 3 primeiras categorias desse pacote, no servidor e em memória.
- **`RF-02`**: A ordem dos chips passa a ser Adedonha Clássica, Entretenimento & Cultura, Bíblico.
- **`RF-03`**: O conteúdo do pacote Bíblico não muda.
- **`RF-04`**: O padrão de pacote tem uma única definição no domínio do app, hoje repetida em 8 pontos.
- **`RF-05`**: As mensagens e os nomes internos genéricos deixam de citar "bíblico".
- **`RF-06`**: Os participantes simulados têm respostas para *Nome*, *CEP / Lugar* e *Animal* nas mesmas letras já cobertas.

### Fora de escopo

- Lembrar a preferência do grupo: `#237`.
- Usar `ContentPack` na Adedonha: `#236`.
- Novos pacotes: já existem dois não bíblicos, e a issue pede isso.

---

## 4. Critérios de Sucesso

- **`CS-01`**: Testes de Use Case, ViewModel e motor do servidor cobrem o padrão novo, a partida só bíblica e a chegada dos pacotes ao participante.
- **`CS-02`**: `npm run check` executa com **0 violações**.
