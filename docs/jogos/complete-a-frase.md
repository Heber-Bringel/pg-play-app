# 💬 Complete a Frase — Especificação de Jogo (PG PLAY)

O **Complete a Frase** é um jogo de memória: o app mostra uma **frase conhecida com palavras faltando** e a equipe da vez escolhe, entre 4 alternativas, a palavra de cada lacuna antes de o tempo acabar. Funciona no formato **1 Celular Compartilhado**, com equipes se alternando.

> O jogo se chamava *Complete o Versículo* e só tinha passagens bíblicas. Hoje elas são pacotes ao lado de *Ditados Populares* (Issues #233 e #235).

Referências: `UC10` e `RF35`–`RF37` em [`requisitos-e-casos-de-uso-pg-play.md`](../requisitos/requisitos-e-casos-de-uso-pg-play.md). Issues: #34 e #235.

---

## 1. Visão Geral no Domínio PG PLAY

- **Formato:** 1 celular compartilhado, por equipes (mínimo `2`, UC01).
- **Dinâmica:** a equipe da vez lê a frase em voz alta, discute e escolhe a palavra de cada lacuna. Exemplo:
  > *"Água mole em pedra dura, tanto ______ até que ______."*
  > Respostas: **bate**, **fura**
- **Pacotes (RF28):**
  - **Ditados Populares:** 40 ditados guardados no app, sem rede.
  - **Pacotes bíblicos:** *Salmos e Provérbios*, *Evangelhos*, *Cartas de Paulo* e *Antigo Testamento*. As passagens vêm de uma API bíblica; sem internet, o app usa as 24 guardadas no aparelho e avisa.
- **Versão Bíblica:** *Nova Bíblia Viva* ou *Bíblia Livre*. A opção só aparece com pacote bíblico marcado.
- **Sorteio:** os pacotes marcados aparecem em proporção parecida, mesmo com bancos de tamanhos diferentes.
- **Sem cadastro e jogável offline** (**RNF02**, **RNF03**). Só com *Ditados Populares*, o app nem consulta a API.

---

## 2. Parâmetros da Partida (RF29)

| Parâmetro | Padrão | Opções |
| :--- | :---: | :--- |
| Tempo por frase | `45s` | `30s`, `45s`, `60s` |
| Frases por equipe | `3` | `1` a `5` |
| Lacunas por frase | `1` a `2` | definidas no banco |
| Pontos por lacuna correta | `+10 pts` | fixo |
| Pontos com dica | `+5 pts` | fixo |
| Pacotes | Todos | seleção múltipla por `ExpressiveChip`, com ao menos `1` ativo |
| Versão Bíblica | Nova Bíblia Viva | Nova Bíblia Viva ou Bíblia Livre, só com pacote bíblico |

---

## 3. Fluxo Completo da Partida

### 🚪 Fase 1 — Passagem de Turno (RF24)
O sistema exibe **"Vez da Equipe [Nome]"**, **"Frase N de M"**, o pacote e o botão **"Estou Pronto!"** (**RF09**). Depois do toque, vem a contagem `3`, `2`, `1`.

### 💬 Fase 2 — Frase com Lacunas (RF35)
1. O card mostra a frase com as lacunas numeradas.
2. Cada lacuna tem **4 alternativas (A–D)**. Com duas lacunas, chips permitem alternar entre elas.
3. Nos pacotes bíblicos, a **referência fica oculta** até a conferência, para não entregar a resposta.
4. O `ExpressiveTimer` corre e entra no Modo Crítico nos últimos `10s` (**RF10**).
5. **Dica (opcional):** **"Dica 50/50"** elimina `2` alternativas erradas de cada lacuna e reduz o valor de cada acerto para `+5 pts`.

### ✅ Fase 3 — Conferência e Revelação (RF36)
1. Ao tocar em **"Conferir"**, ou quando o tempo acaba, o app valida cada lacuna e mostra a resposta da equipe e a palavra correta:
   - lacuna correta: `color.success` e ícone `check-circle`;
   - lacuna errada ou vazia: `color.error` e ícone `close-circle`.
2. A frase completa aparece. Nos pacotes bíblicos, vem com a **referência e a tradução**.

### ➡️ Fase 4 — Próxima Equipe e Encerramento (RF37)
1. **"Próxima Frase"** passa a vez à equipe seguinte.
2. Concluídas as frases configuradas, ou se o banco acabar (**RF12**, **RF30**), o card de conclusão oferece **"Ir para o Placar Final"** e os pontos são enviados ao placar (**RF31**).

---

## 4. Regras de Pontuação e Banco de Frases

- Cada frase tem: texto, lacunas (posição, resposta e 4 alternativas) e pacote. Referência e tradução existem só nas passagens bíblicas.
- As lacunas ficam em **palavras-chave** (substantivos, verbos e adjetivos marcantes), nunca em artigos ou preposições.
- `+10 pts` por lacuna correta, `+5 pts` se a dica foi usada, `0 pts` se errada ou vazia.
- Frases não se repetem na mesma partida (**RF30**).

---

## 5. Requisitos de IHC, Componentes e Acessibilidade

| Elemento da Tela | Componente / Token do Design System | Regra de Acessibilidade (WCAG 2.1 / M3 Expressive) |
| --- | --- | --- |
| **Pacotes** | `ExpressiveChip` | Anunciados como *"Pacote [nome]"*, com ícone de check quando marcados. |
| **Frase** | Card com tokens de `theme.ts` | Anunciada por inteiro pelo leitor de tela; suporta escala de fonte (**RNF09**). |
| **Alternativas A–D** | `FraseOptionTile` | Anunciadas como *"Opção A: [palavra]"*. |
| **Contagem de tempo** | `ExpressiveTimer` | Crítico por cor + forma + ícone (**RNF06**). |
| **Conferir / Dica / Próxima** | `ExpressiveButton` | Alvos `>= 48 dp`, espaçamento `>= 8 dp` (**RNF07**). |
| **Sair** | `ConfirmModal` | Pede confirmação e pausa o cronômetro (**RF11**). |

---

## 6. Critérios de Aceite (Dado/Quando/Então)

- **Dado** uma frase com lacunas, **quando** a equipe escolhe as palavras corretas e toca em "Conferir", **então** soma `+10 pts` por lacuna.
- **Dado** que a equipe usou "Dica 50/50", **então** cada lacuna correta vale `+5 pts`.
- **Dado** que o tempo zerou, **então** as respostas são conferidas como estão e as corretas são reveladas.
- **Dado** que só *Ditados Populares* está marcado, **então** o jogo não usa internet e não mostra versão bíblica, referência nem tradução.
- **Dado** uma passagem bíblica, **quando** ela é conferida, **então** aparece completa, com referência e tradução.
