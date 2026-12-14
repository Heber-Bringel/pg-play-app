# 📋 Especificação de Funcionalidade (`spec.md`): Documentação em linguagem temática-neutra

- **Branch:** `docs/238-linguagem-neutra`
- **Criado em:** 2026-12-14
- **Status:** Implementada
- **Caso(s) de Uso / Requisito(s):** `UC08`, `UC10` (`RF01`, `RF21`–`RF23`, `RF28`, `RF32`, `RF35`–`RF37`) — Ref.: `docs/requisitos/requisitos-e-casos-de-uso-pg-play.md`
- **Issue vinculada:** `#238` (fecha o épico `#232`)

---

## 1. Situação atual

O app já é neutro (`#233`, `#234`, `#235`, e `#236` no PR `#245`), mas os documentos ainda descrevem o contrário:

| Documento | O que está desatualizado |
| :--- | :--- |
| Requisitos | "Adedonha Bíblica" e "Complete o Versículo"; `RF21`, `RF35` e o `UC08` tratam conteúdo bíblico como obrigatório; `RF28` cita só 3 jogos |
| `docs/jogos/` | Duas páginas com nome e regras antigas. A da Adedonha diz que o pacote Bíblico é o padrão; a do Versículo descreve campos de digitação, e o app usa alternativas A–D |
| `design-system/` | Nomes antigos em 6 trechos |
| Specs antigas | Nenhuma avisa que o nome ou a regra mudou |
| `README.md`, `docs/README.md`, harness e qualidade | Nomes antigos na apresentação do produto |

---

## 2. Cenários de Usuário & Testes de Aceitação

### História de Usuário 1 — O documento descreve o app de hoje (Prioridade: P1)

Como **integrante do projeto**, quero que requisitos e páginas dos jogos batam com o app, para não implementar uma regra que já mudou.

1. **Dado** os requisitos, **Quando** alguém lê qualquer `RF` ou `UC`, **Então** nenhum exige conteúdo religioso; ele aparece só como pacote.
2. **Dado** a página de um jogo renomeado, **Quando** alguém a abre, **Então** encontra o nome, os pacotes e os padrões atuais.

### História de Usuário 2 — O histórico continua legível (Prioridade: P2)

Como **avaliador**, quero ler uma spec antiga e saber o que a substituiu, para entender a evolução do projeto.

1. **Dado** uma spec que definiu um nome ou uma regra antiga, **Quando** alguém a abre, **Então** vê no topo uma nota apontando para a spec atual, com o resto do texto intacto.

---

## 3. Requisitos da Funcionalidade

- **`RF-01`**: Atualizar `UC08`, `UC10`, `RF01`, `RF21`–`RF23`, `RF28`, `RF32`, `RF35`–`RF37`, o diagrama e a tabela de rastreabilidade, sem mudar a numeração.
- **`RF-02`**: Renomear `adedonha-biblica.md` → `adedonha.md` e `complete-o-versiculo.md` → `complete-a-frase.md`, reescrevendo o que mudou a partir do código.
- **`RF-03`**: Ajustar em `quem-sou-eu.md` o trecho que cita os nomes antigos. As páginas de Mímica, Quiz, Forca e Desenho já tratam o Bíblico como pacote; só muda a ordem em que ele aparece.
- **`RF-04`**: Trocar os nomes antigos no `design-system/`. O `CHANGELOG.md` não muda, por ser histórico.
- **`RF-05`**: Colocar nota de supersessão nas specs que definiram os nomes antigos (`009`, `010`, `011` e `054`; a `059` e a `019-uc11` já tinham a sua) e uma tabela de nomes antigos e atuais em `specs/README.md`, que vale para as demais.
- **`RF-06`**: Descrever o produto em `README.md`, `docs/README.md`, `AGENTS.md`, harness e qualidade como jogos neutros com pacotes, mantendo a marca `PG PLAY` e "Pequenos Grupos".

### Fora de escopo

- Código em `src/`: nenhuma mudança.
- `docs/planejamento/milestones-e-issues.md` e `scripts/setup-github-project.mjs`: registram issues já criadas com aquele título.
- **Site (`site/`)**: ainda usa os nomes antigos, inclusive na política de privacidade e nas capturas de tela. A `#238` não o inclui; merece issue própria.

---

## 4. Critérios de Sucesso

- **`CS-01`**: Busca por "Adedonha Bíblica" e "Complete o Versículo" fora de `specs/`, `site/`, changelog e planejamento não encontra nada, salvo menção explícita ao nome antigo.
- **`CS-02`**: Nenhum link para as duas páginas renomeadas fica quebrado.
- **`CS-03`**: `npm run check` executa com **0 violações**.
