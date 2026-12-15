# 📋 Especificação de Funcionalidade (`spec.md`): Catálogo e dados padrão neutros (`UC01`/`UC02`)

- **Branch:** `feat/233-catalogo-neutro` (empilhada sobre `refactor/239-remover-termometro`, PR `#241`)
- **Criado em:** 2026-12-14
- **Status:** Aprovado
- **Caso(s) de Uso / Requisito(s):** `UC01`, `UC02` (`RF01`, `RF03`, `RF05`) — Ref.: `docs/requisitos/requisitos-e-casos-de-uso-pg-play.md`
- **Issue vinculada:** `#233` (épico `#232`)

---

## 1. Cenários de Usuário & Testes de Aceitação

### História de Usuário 1 — Catálogo sem religião no nome dos jogos (Prioridade: P1)

Como **líder de qualquer grupo**, quero ver no Hub jogos com nome e descrição neutros, para entender que o tema é uma escolha de conteúdo, e não a identidade do jogo.

**Por que esta prioridade:** é o primeiro contato com o app e a base das demais issues do épico.

**Como testar independentemente:** abrir o Hub e ler título e descrição dos 8 jogos; entrar em cada jogo renomeado.

**Cenários de Aceitação:**

1. **Dado** que o líder está no Hub, **Quando** lê os jogos, **Então** vê **Adedonha** e **Complete a Frase**, e nenhum título ou descrição cita religião.
2. **Dado** que o líder abre um jogo renomeado, **Quando** lê cabeçalho, carregamento, avisos, erros e confirmação de saída, **Então** o nome é o mesmo do Hub.
3. **Dado** que o líder busca por "biblico" ou "biblica", **Quando** a lista é filtrada, **Então** continua encontrando os jogos que têm conteúdo bíblico.
4. **Dado** que alguém usa o PIN de uma sala de outro jogo, **Quando** o servidor recusa, **Então** a mensagem chama o jogo de "Adedonha".

### História de Usuário 2 — Equipes padrão neutras (Prioridade: P1)

Como **líder que acabou de instalar o app**, quero começar com equipes de nome neutro.

**Cenários de Aceitação:**

1. **Dado** uma instalação nova, **Quando** o app lê as equipes pela primeira vez, **Então** existem **Equipe Azul** e **Equipe Laranja**, com placar zerado.
2. **Dado** um aparelho com equipes já gravadas em `@pgplay:teams:v1`, inclusive "Tribo de Judá" e "Leões da Fé", **Quando** o app é atualizado, **Então** nomes e pontos permanecem intactos.

### Casos de Borda

- **Conteúdo ainda bíblico em Complete a Frase:** até a `#235`, as frases do jogo são todas passagens bíblicas. O nome fica neutro antes do conteúdo; dentro do jogo, "Versão Bíblica" e "passagem" continuam, porque descrevem o conteúdo real.
- **Servidor antigo:** enquanto o worker da Cloudflare não for publicado de novo, só a mensagem do cenário 1.4 mostra o nome antigo.

---

## 2. Requisitos da Funcionalidade

- **`RF-01`**: `Adedonha Bíblica` → `Adedonha`; `Complete o Versículo` → `Complete a Frase`, no catálogo e em todo texto do app que cite o nome do jogo.
- **`RF-02`**: As descrições de Quiz, Adedonha e Complete a Frase deixam de citar conteúdo bíblico. As dos outros 5 jogos já são neutras.
- **`RF-03`**: Os `themes` mantêm `biblico` e ganham `biblica` em Quiz, Adedonha e Complete a Frase, para a busca não perder os resultados de hoje.
- **`RF-04`**: As equipes padrão são `Equipe Azul` e `Equipe Laranja`, **sem migração** de dados salvos.
- **`RF-05`**: O exemplo do campo de nome de equipe e os textos "coluna(s) bíblica(s)" da Adedonha ficam neutros, pois a Adedonha já tem pacotes não bíblicos.
- **`RF-06`**: `id`, rota (`/versiculo`) e nomes de arquivo não mudam nesta entrega (ver decisão no `plan.md`).

### Fora de escopo

- Pacote pré-selecionado e separação de categorias: `#234`, `#236` e `#237`.
- Mecânica, textos internos e conteúdo de Complete a Frase: `#235`.
- `docs/`, `design-system/` e `README.md`: `#238`.
- `site/`: nenhuma issue do épico o cita. Proposta: incluir na `#238`, porque as capturas de tela também precisam ser refeitas.
- Marca `PG PLAY` e "Pequeno Grupo", mantidas pelo épico.

---

## 3. Critérios de Sucesso

- **`CS-01`**: `Adedonha Bíblica`, `Complete o Versículo`, `Tribo de Judá` e `Leões da Fé` não aparecem mais em `src/`, `cloudflare/` e `e2e/`.
- **`CS-02`**: Teste prova que equipes antigas gravadas não são alteradas.
- **`CS-03`**: `npm run check` executa com **0 violações**.
