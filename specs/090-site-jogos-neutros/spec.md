# 📋 Especificação de Funcionalidade (`spec.md`): Site com os Nomes e o Conteúdo Atuais dos Jogos

- **Branch:** `docs/246-site-jogos-neutros`
- **Criado em:** 2026-12-14
- **Status:** Aprovado
- **Caso(s) de Uso / Requisito(s):** `UC08` (Adedonha), `UC10` (Complete a Frase), `RF28` (pacotes) — Ref.: `docs/requisitos/requisitos-e-casos-de-uso-pg-play.md`
- **Issue vinculada:** `#246` (épico `#232`)

---

## 1. Cenários de Usuário & Testes de Aceitação

### História de Usuário 1 — Site com os nomes atuais (Prioridade: P1)

Como **visitante do site**, quero ver os jogos com os mesmos nomes do app, para reconhecer o que vou encontrar ao instalar.

**Cenários de Aceitação:**

1. **Dado** que o visitante abre a página inicial, **Quando** lê a metadescrição, o letreiro, os atalhos e os cards, **Então** encontra **Adedonha** e **Complete a Frase**, e nunca "Adedonha Bíblica" ou "Complete o Versículo".
2. **Dado** que o visitante toca no atalho **Frase**, **Quando** a página rola, **Então** chega ao card do Complete a Frase (âncora `#jogo-frase`).
3. **Dado** que o visitante lê os cards da Adedonha e do Complete a Frase, **Quando** chega à descrição, **Então** entende que o conteúdo vem de pacotes (ex.: Adedonha Clássica, Entretenimento & Cultura e Bíblico; Ditados Populares e pacotes bíblicos).

### História de Usuário 2 — Política e Termos coerentes (Prioridade: P1)

Como **pessoa que lê a Política de Privacidade**, quero saber exatamente quando o app consulta a API bíblica.

**Cenários de Aceitação:**

1. **Dado** que o leitor abre a seção de textos bíblicos, **Quando** lê, **Então** fica claro que a API só é consultada no Complete a Frase com pacote bíblico marcado; só com *Ditados Populares*, nada é consultado.
2. **Dado** que o leitor abre Política ou Termos, **Quando** procura os nomes dos jogos, **Então** vê **Adedonha** e **Complete a Frase**, com nova versão e data no topo.

### História de Usuário 3 — Capturas atuais (Prioridade: P2)

**Cenários de Aceitação:**

1. **Dado** o card da Adedonha, **Quando** o visitante vê a captura, **Então** ela mostra a tela atual com o pacote padrão (Adedonha Clássica), e o texto alternativo descreve essa tela.
2. **Dado** o card do Complete a Frase, **Quando** o visitante vê a captura, **Então** ela mostra a tela atual com um ditado popular, e o texto alternativo descreve essa tela.

### Casos de Borda

- **Links antigos:** quem tiver `#jogo-versiculo` salvo cai no topo da página; o site é estático e de uma página, sem redirecionamento de âncora.
- **Peso das capturas:** cada WebP continua com no máximo `40 KB` (`siteIntegrity`).

---

## 2. Requisitos da Funcionalidade

- **`RF-01`**: `site/index.html`: metadescrição, letreiro (2×), atalho, card, título e descrição com os nomes atuais; âncoras `#jogo-frase`/`t-frase`; descrições citando os pacotes.
- **`RF-02`**: `site/privacidade.html` (versão 1.5) e `site/termos.html` (versão 1.4): nomes dos jogos e regra da API só com pacote bíblico marcado.
- **`RF-03`**: Capturas `adedonha.webp` e `frase.webp` (substitui `versiculo.webp`), `540 × 1169`, refeitas do build web atual, com textos alternativos novos.
- **`RF-04`**: `tests/unit/siteIntegrity.test.ts` com os nomes atuais e um teste que garante a ausência dos nomes antigos.

### Fora de escopo

- Marca `PG PLAY` e linguagem de Pequenos Grupos (ex.: "momentos de comunhão, estudo bíblico e oração" nos Termos).
- Publicação (`npm run site:deploy`), passo manual à parte.
- Demais capturas, que já mostram as telas atuais.

---

## 3. Critérios de Sucesso

- **`CS-01`**: `git grep -n "Adedonha Bíblica\|Complete o Versículo" site/` não retorna nada.
- **`CS-02`**: Capturas e textos alternativos mostram as telas atuais.
- **`CS-03`**: `npm run check` e `npm run site:check` com **0 violações**.
