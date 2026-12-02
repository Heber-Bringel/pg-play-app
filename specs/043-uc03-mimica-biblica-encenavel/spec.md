# 📋 Especificação de Funcionalidade (`spec.md`): Pacote Bíblico da Mímica com Cenas Fáceis de Encenar

- **Branch da Feature:** `feat/043-uc03-mimica-biblica-encenavel`
- **Criado em:** 2026-12-02
- **Status:** Implementado
- **Caso(s) de Uso / Requisito(s):** `UC03` — Jogar Mímica Expressiva (`RF13`, `RF28`) — Ref.: `docs/requisitos/requisitos-e-casos-de-uso-pg-play.md` e `docs/jogos/mimica-expressiva.md`
- **Issue vinculada:** `#119` (`v0.2.0 — Núcleo & Jogos em 1 Celular (UC01–UC06)`)
- **Relacionada:** `specs/041-rf28-pacotes-wikidata/` (mesmo critério “encenável” aplicado aos pacotes não-bíblicos)

---

## 1. Cenários de Usuário & Testes de Aceitação *(Obrigatório)*

### História de Usuário 1 — Encenar cenas bíblicas sem precisar narrar (Prioridade: P1)

Como **Jogador da vez** na Mímica Expressiva com o pacote **Bíblico**, desejo receber cartas que mostrem **uma ação concreta de um personagem ou cena conhecida** (ex.: “Noé Construindo a Arca”, “Zaqueu Subindo na Árvore”), para conseguir encená-las **só com gestos, em poucos segundos e sem falar** — em vez de títulos de histórias inteiras (ex.: “Davi e Golias”, “Travessia do Mar Vermelho”), que exigem narrar.

**Por que esta prioridade:** hoje o pacote tem apenas 4 cartas, todas em formato de título; ele se esgota na primeira rodada e é difícil de encenar.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** o pacote Bíblico selecionado, **Quando** a partida começa, **Então** há ao menos **30 cartas** bíblicas, cada uma com no máximo **5 palavras**, sem dígitos.
2. **Dado** qualquer carta bíblica, **Então** ela descreve uma ação ou situação física encenável (gesto de construir, subir, nadar, carregar, abrir, cair, dormir etc.).
3. **Dado** as 4 cartas atuais (“Davi e Golias”, “Arca de Noé”, “Jonas e a Baleia”, “Travessia do Mar Vermelho”), **Então** elas são substituídas pela versão em ação da mesma cena (“Davi Atirando a Funda”, “Noé Construindo a Arca”, “Jonas Dentro do Grande Peixe”, “Moisés Abrindo o Mar”).

### Casos de Borda
- **Fidelidade bíblica:** toda carta corresponde a uma passagem real, com a referência registrada na lista abaixo; nada de cenas inventadas.
- **Público familiar:** sem cenas de violência explícita ou morte em destaque (ex.: Sansão derrubando o templo fica de fora).
- **Repetição:** nenhuma carta repetida (comparação sem acento e caixa) nem duplicando cartas de outros pacotes da Mímica.

---

## 2. Requisitos da Funcionalidade *(Obrigatório)*

- **`RF-01`**: Substituir as cartas `Bíblico` de `DEFAULT_MIMICA_CARDS` (`src/infra/datasources/memoryGameCatalogDataSource.ts`) pelas **32 cartas** abaixo (autoria PG PLAY), mantendo `points: 20`.
- **`RF-02`**: Testes garantem ≥ 30 cartas bíblicas, ≤ 5 palavras, sem dígitos e sem duplicatas.
- **`RF-03`**: Atualizar `docs/jogos/mimica-expressiva.md` (exemplos do pacote Bíblico).

### Cartas propostas (com referência)

| # | Carta | Referência |
| ---: | :--- | :--- |
| 1 | Noé Construindo a Arca | Gn 6 |
| 2 | Davi Atirando a Funda | 1Sm 17 |
| 3 | Jonas Dentro do Grande Peixe | Jn 1–2 |
| 4 | Moisés Abrindo o Mar | Êx 14 |
| 5 | Pedro Andando Sobre as Águas | Mt 14 |
| 6 | Jesus Multiplicando os Pães | Jo 6 |
| 7 | Zaqueu Subindo na Árvore | Lc 19 |
| 8 | Daniel na Cova dos Leões | Dn 6 |
| 9 | Jesus Acalmando a Tempestade | Mc 4 |
| 10 | Jesus Lavando os Pés | Jo 13 |
| 11 | Tocando Trombeta em Jericó | Js 6 |
| 12 | Moisés Segurando as Tábuas | Êx 32 |
| 13 | Abraão Contando as Estrelas | Gn 15 |
| 14 | Jacó Sonhando com a Escada | Gn 28 |
| 15 | José com Túnica Colorida | Gn 37 |
| 16 | Rute Colhendo Espigas | Rt 2 |
| 17 | Elias no Carro de Fogo | 2Rs 2 |
| 18 | Pedro Puxando a Rede Cheia | Lc 5 |
| 19 | Samaritano Cuidando do Ferido | Lc 10 |
| 20 | Filho Pródigo Voltando para Casa | Lc 15 |
| 21 | Pastor Carregando a Ovelha | Lc 15 |
| 22 | Cego Bartimeu Voltando a Ver | Mc 10 |
| 23 | Paralítico Descendo pelo Telhado | Mc 2 |
| 24 | Jesus Abençoando as Crianças | Mc 10 |
| 25 | Povo Acenando com Ramos | Jo 12 |
| 26 | Lázaro Saindo do Túmulo | Jo 11 |
| 27 | Moisés Tirando as Sandálias | Êx 3 |
| 28 | Neemias Reconstruindo o Muro | Ne 4 |
| 29 | Saulo Cego na Estrada | At 9 |
| 30 | Semeador Jogando Sementes | Mt 13 |
| 31 | Viúva Dando Duas Moedas | Mc 12 |
| 32 | Bebê Moisés no Cesto | Êx 2 |

### Entidades de Domínio Envolvidas
- Sem alteração (`MimicaCard`, `MimicaCategory`).

---

## 3. Critérios de Sucesso e Acessibilidade *(Obrigatório)*

- **`CS-01`**: Pacote Bíblico com 32 cartas encenáveis (≥ 30 verificado por teste).
- **`CS-02`**: Nenhuma tela alterada (sem protótipo novo no Figma).
- **`CS-03` (Arquitetura MVVM)**: `npm run check` com **0 violações**.
