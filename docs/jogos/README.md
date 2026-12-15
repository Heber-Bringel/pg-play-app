# 🎮 Catálogo de Jogos — PG PLAY

Esta pasta reúne as especificações completas de regras, fluxos de interação e integração com o sistema de design **PG Play Expressive (Material 3 Expressive)** para os jogos do **PG PLAY**.

Os jogos são tematicamente neutros. O conteúdo é escolhido por **pacotes** (`RF28`), e o conteúdo cristão é um deles.

---

## 1. Jogos em Sala Multiplayer (Cada jogador no próprio celular)

Modalidades em que os participantes entram na mesma sala via código curto ou QR Code para receber informações secretas ou digitar simultaneamente:

| Jogo | Jogadores | Especificação Detalhada | Destaques de Mecânica e IHC |
| :--- | :---: | :--- | :--- |
| 🌙 **Cidade Dorme** | 5 a 16 | [`cidade-dorme.md`](cidade-dorme.md) | Papéis de **Cidadão**, **Assassino**, **Anjo** e **Detetive**; **Narrador do próprio app por áudio** (voz masculina ou feminina clonada dos líderes) para que 100% da roda jogue; alternância automática entre Tema Escuro (Noite) e Tema Claro (Dia). |
| ✍️ **Adedonha** | 2 a 16 | [`adedonha.md`](adedonha.md) | **Roleta Expressiva do Alfabeto** (física de mola M3 Expressive); categorias por pacote (*Adedonha Clássica*, *Entretenimento & Cultura* e *Bíblico*) ou criadas pelo **Moderador**; validação instantânea da letra inicial e apuração assistida com botão **"Levantar Dúvida ✋"**. |
| 🎨 **Desenho Relâmpago** | 2 a 16 | [`desenho-relampago.md`](desenho-relampago.md) | **Desenho em tempo real** (estilo *Gartic*) com pincel livre e **formas geométricas** (linha, retângulo, círculo, triângulo — contorno ou preenchido); tema visível por `5s` e canvas expandido; adivinhação digitada no app com validação automática. |

---

## 2. Jogos em 1 Celular Compartilhado (Por Equipes / Offline)

Modalidades clássicas especificadas no documento de [Requisitos e Casos de Uso (`../requisitos/requisitos-e-casos-de-uso-pg-play.md`)](../requisitos/requisitos-e-casos-de-uso-pg-play.md) e nos padrões do [Sistema de Design (`../../design-system/05-padroes.md`)](../../design-system/05-padroes.md):

| Jogo | Formato | Caso de Uso / Referência | Componentes Principais |
| :--- | :---: | :--- | :--- |
| 🎭 **Mímica Expressiva** | Equipes (1 celular) | [`mimica-expressiva.md`](mimica-expressiva.md) · `UC03` em [`requisitos-e-casos-de-uso-pg-play.md`](../requisitos/requisitos-e-casos-de-uso-pg-play.md) | `ExpressiveTimer`, `GameCard`, `ExpressiveButton` |
| ⚡ **Quiz Relâmpago** | Equipes (1 celular) | [`quiz-relampago.md`](quiz-relampago.md) · `UC04` em [`requisitos-e-casos-de-uso-pg-play.md`](../requisitos/requisitos-e-casos-de-uso-pg-play.md) | `ExpressiveTimer`, `GameCard`, `QuizOption`, `ExpressiveButton` |
| 🔤 **Jogo da Forca** | Cooperativo / Equipes | [`jogo-da-forca.md`](jogo-da-forca.md) · `UC05` em [`requisitos-e-casos-de-uso-pg-play.md`](../requisitos/requisitos-e-casos-de-uso-pg-play.md) | `GameCard`, `LetterKey`, `ExpressiveButton` |
| 🤔 **Quem Sou Eu?** | Equipes (1 celular na testa) · temas genéricos | [`quem-sou-eu.md`](quem-sou-eu.md) · `UC09` em [`requisitos-e-casos-de-uso-pg-play.md`](../requisitos/requisitos-e-casos-de-uso-pg-play.md) | `GameCard`, `ExpressiveTimer`, `ExpressiveButton` + inclinação com `expo-sensors` |
| 💬 **Complete a Frase** | Equipes (1 celular) · ditados populares e passagens bíblicas | [`complete-a-frase.md`](complete-a-frase.md) · `UC10` em [`requisitos-e-casos-de-uso-pg-play.md`](../requisitos/requisitos-e-casos-de-uso-pg-play.md) | `FraseOptionTile`, `ExpressiveTimer`, `ExpressiveButton`, `ExpressiveChip` |
