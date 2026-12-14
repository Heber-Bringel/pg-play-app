# 📋 Especificação de Funcionalidade (`spec.md`): Complete a Frase com pacote neutro (`UC10`)

- **Branch:** `feat/235-complete-a-frase`
- **Criado em:** 2026-12-14
- **Status:** Implementada
- **Caso(s) de Uso / Requisito(s):** `UC10` (`RF28`, `RF35`, `RF36`, `RF37`) — Ref.: `docs/requisitos/requisitos-e-casos-de-uso-pg-play.md`
- **Issue vinculada:** `#235` (épico `#232`)

---

## 1. Situação atual

O jogo já se chama Complete a Frase (`#233`), mas só tem conteúdo bíblico: 4 pacotes de passagens, vindas da API bíblica ou, sem internet, de 24 passagens guardadas no app. Referência e tradução são obrigatórias em toda frase, o que impede outro tipo de conteúdo.

---

## 2. Cenários de Usuário & Testes de Aceitação

### História de Usuário 1 — Jogar com ditados populares (Prioridade: P1)

Como **líder de um grupo qualquer**, quero jogar com frases conhecidas do dia a dia, para usar o jogo sem conteúdo religioso.

**Cenários de Aceitação:**

1. **Dado** que o líder prepara a partida, **Quando** vê os pacotes, **Então** encontra **Ditados Populares** junto dos 4 pacotes bíblicos, todos marcados.
2. **Dado** que só Ditados Populares está marcado, **Quando** a partida começa, **Então** nenhuma chamada à API bíblica é feita e o jogo funciona sem internet.
3. **Dado** que só Ditados Populares está marcado, **Quando** o líder vê os parâmetros, **Então** a opção "Versão Bíblica" não aparece.
4. **Dado** um ditado, **Quando** a equipe confere a resposta, **Então** a frase completa aparece sem referência nem tradução.

### História de Usuário 2 — Jogar com a Bíblia como hoje (Prioridade: P1)

**Cenários de Aceitação:**

1. **Dado** que só pacotes bíblicos estão marcados, **Quando** a partida roda, **Então** passagens, traduções, dica, pontos, referência e tratamento de falha são os mesmos de hoje.
2. **Dado** que a API não responde, **Quando** a partida começa, **Então** entram as passagens guardadas no app, com o aviso de modo offline.

### História de Usuário 3 — Misturar pacotes (Prioridade: P2)

1. **Dado** que há vários pacotes marcados, **Quando** as frases são sorteadas, **Então** cada pacote aparece em proporção parecida.
2. **Dado** que a API falha com pacotes misturados, **Quando** a partida começa, **Então** os ditados continuam no sorteio junto das passagens guardadas.

### Casos de Borda

- **Nenhum pacote marcado:** o app pede ao menos 1, como hoje.
- **Partida máxima** (6 equipes com 5 frases): Ditados Populares sozinho atende sem repetir.
- **Endereço antigo `/versiculo`:** deixa de existir e cai na tela de rota não encontrada.

---

## 3. Requisitos da Funcionalidade

- **`RF-01`**: Entidade genérica de frase com lacunas; referência e tradução passam a ser opcionais.
- **`RF-02`**: Pacote **Ditados Populares** com 40 ditados de domínio público, guardados no app, com 1 ou 2 lacunas e 4 alternativas por lacuna.
- **`RF-03`**: As 35 referências da API e as 24 passagens guardadas são preservadas sem alteração.
- **`RF-04`**: A fonte bíblica só é consultada se houver pacote bíblico marcado.
- **`RF-05`**: O sorteio equilibra os pacotes marcados e mantém a regra de não repetir frases já usadas na sessão.
- **`RF-06`**: "Versão Bíblica", "Referência oculta" e a tradução só aparecem com conteúdo bíblico.
- **`RF-07`**: Os textos gerais da tela trocam "passagem" por "frase".
- **`RF-08`**: Rota `/versiculo` → `/frase`, e `id` do catálogo `versiculo` → `frase`. A busca do Hub por "versículo" continua encontrando o jogo.

### Fora de escopo

- Incluir o jogo em `ContentPack`: `#236`.
- Documento do jogo e requisitos: `#238`.
- Outros pacotes neutros, como letras de música e frases de filmes, que têm direitos autorais.

---

## 4. Critérios de Sucesso

- **`CS-01`**: Testes provam zero chamadas à API só com Ditados Populares.
- **`CS-02`**: Os testes atuais do conteúdo bíblico passam, mudando apenas nomes e os textos do `RF-07`.
- **`CS-03`**: Um teste valida todo o banco de ditados: lacuna no texto, resposta entre as alternativas, sem alternativas repetidas e frase completa coerente.
- **`CS-04`**: `npm run check` executa com **0 violações**.
