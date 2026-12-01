# 📋 Especificação de Funcionalidade (`spec.md`): Boneco Progressivo e Amigável no Jogo da Forca

- **Branch da Feature:** `feat/034-ds-boneco-forca`
- **Criado em:** 2026-12-01
- **Status:** Em Revisão
- **Caso(s) de Uso / Requisito(s):** `UC05` (`RF13`, `RF29`) — Ref.: `docs/requisitos/requisitos-e-casos-de-uso-pg-play.md`
- **Issue vinculada:** `#107`

---

## 1. Cenários de Usuário & Testes de Aceitação *(Obrigatório)*

### História de Usuário 1 — Visualização progressiva e lúdica do boneco na rodada (Prioridade: P1)

Como **equipe jogando o Jogo da Forca (`UC05`)**, queremos visualizar um **boneco progressivo, simpático e amigável** durante a fase `'playing'` no lugar de depender apenas do contador numérico de tentativas, para acompanhar de forma intuitiva e lúdica o progresso dos erros sem elementos violentos ou explícitos.

**Por que esta prioridade:** É o objetivo central da Issue `#107` e melhora diretamente a clareza visual e a imersão de IHC na dinâmica clássica da Forca, mantendo o tom educativo e familiar do PG PLAY.

**Como testar independentemente:** Iniciar uma partida do Jogo da Forca com 2 equipes e `6` tentativas, avançar para a fase `'playing'`, errar letras sequencialmente de `0` até `6` erros e verificar a aparição progressiva das 6 partes do boneco até completar a figura quando `remainingAttempts === 0`.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que a equipe iniciou a palavra (`erros = 0`, `remainingAttempts === maxAttempts`), **Quando** a tela do Jogo da Forca renderiza a fase `'playing'`, **Então** é exibida apenas a estrutura/base limpa e vazia (arco/suporte lúdico, sem corda/laço no pescoço), sem nenhuma parte do boneco desenhada.
2. **Dado** que a partida está configurada com `6` tentativas (`maxAttempts = 6`), **Quando** a equipe erra letras sucessivas (`erros` de `1` a `6`), **Então** as 6 partes do boneco aparecem progressivamente nesta ordem: (1) cabeça amigável, (2) tronco, (3) braço esquerdo, (4) braço direito, (5) perna esquerda e (6) perna direita.
3. **Dado** que restam poucas tentativas (ex.: `remainingAttempts <= 2` ou últimos estágios de erro), **Quando** o componente atualiza o estado visual, **Então** a expressão facial do boneco muda para pensativa/surpresa e a cor semântica passa a indicar alerta (`color.error` via tokens do tema), mantendo a leitura clara nos temas **Claro** e **Escuro**.

---

### História de Usuário 2 — Adaptação proporcional para diferentes limites de tentativas e preservação do layout (Prioridade: P2)

Como **líder do PG ou jogador usando telas menores**, quero que o boneco funcione corretamente mesmo quando a partida é configurada com `5` ou `8` tentativas (`FORCA_ATTEMPTS`) e que a figura não empurre o teclado alfabético (`LetterKey`) para fora da área visível.

**Por que esta prioridade:** O Jogo da Forca já permite configurar `maxAttempts` em `5`, `6` ou `8` tentativas (`RF29`), e a jogabilidade em 1 celular compartilhado exige que palavra, figura e teclado convivam confortavelmente na tela.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que a partida está configurada com `maxAttempts = 5` ou `maxAttempts = 8`, **Quando** ocorrem erros até `remainingAttempts === 0`, **Então** o componente mapeia proporcionalmente o progresso (`errors / maxAttempts`) para as 6 partes visuais de forma que nenhuma parte apareça com `0` erros e todas as 6 partes estejam visíveis exatamente quando `remainingAttempts === 0`.
2. **Dado** um dispositivo de tela compacta na fase `'playing'`, **Quando** a tela do Jogo da Forca é exibida, **Então** o componente da figura ocupa altura compacta/equilibrada junto ao card da palavra sem ocultar ou comprometer o uso do teclado alfabético (`LetterKey`).

---

### História de Usuário 3 — Acessibilidade para leitores de tela (Prioridade: P3)

Como **usuário com leitor de tela**, quero que a figura do boneco anuncie claramente quantos erros foram cometidos e quantas tentativas restam, garantindo compreensão equivalente à experiência visual.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que o boneco progressivo está visível na tela, **Quando** o leitor de tela foca o componente, **Então** ele lê um `accessibilityLabel` claro informando erros e tentativas restantes (ex.: `"Progresso da forca: 2 de 6 erros, 4 tentativas restantes"`).

---

### Casos de Borda (Edge Cases)

- **Configuração diferente de `6` tentativas (`5` ou `8`):** Com `5` tentativas, os erros devem progredir até completar as 6 partes no 5º erro; com `8` tentativas, as 6 partes devem ser distribuídas sem completar antes do 8º erro (`remainingAttempts === 0`).
- **Valores extremos ou inconsistentes (`remainingAttempts > maxAttempts` ou `< 0`, `maxAttempts <= 0`):** O cálculo de erros deve ser limitado ao intervalo válido (`[0, maxAttempts]`) sem quebrar a renderização.
- **Reiniciar palavra (`handleResetWord`) ou avançar para próxima palavra:** O boneco deve retornar imediatamente ao estado inicial (`0` erros, estrutura vazia).
- **Alternância de tema Claro / Escuro:** Todas as cores da estrutura, corpo, rosto e alerta devem vir exclusivamente de `useTheme()` (`@/view/theme`), sem valores literais `#hex`/`rgb`.
- **Funcionamento offline:** O componente é puramente visual em `src/view/components/`, operando 100% offline sem chamadas externas.

---

## 2. Requisitos da Funcionalidade *(Obrigatório)*

### Requisitos Funcionais (`RF`)
- **`RF-01`**: Criar o componente visual reutilizável `HangmanFigure` em `src/view/components/hangmanFigure.tsx`, recebendo `errors` (ou `remainingAttempts` e `maxAttempts`) via `props` tipadas com `type` (sem acessar ViewModel ou `expo-router`).
- **`RF-02`**: Renderizar uma estrutura/suporte limpo e lúdico (sem corda no pescoço ou representação violenta) e exibir progressivamente as 6 partes do boneco (cabeça amigável, tronco, braço esquerdo, braço direito, perna esquerda, perna direita) proporcionalmente a `errors / maxAttempts`.
- **`RF-03`**: Nos últimos erros (ex.: `remainingAttempts <= 2` ou estágio final), alterar o feedback visual combinando mudança de expressão facial (pensativa/surpresa) e cor semântica de erro (`color.error`) de `@/view/theme` (independência de cor — WCAG 1.4.1).
- **`RF-04`**: Integrar o `HangmanFigure` na fase `'playing'` de `src/view/forca.tsx`, substituindo/reposicionando a antiga tag numérica de `"{remainingAttempts} tentativas"` no cabeçalho de forma coerente e mantendo o teclado alfabético (`LetterKey`) acessível.
- **`RF-05`**: Adicionar/atualizar documentação do componente em `design-system/04-componentes/` (se aplicável) e testes unitários/de componente em `tests/components/` e `tests/mocks/`.

### Entidades de Domínio Envolvidas (`src/model/entities/`)
- Nenhuma entidade nova ou alteração de domínio necessária; a tela `src/view/forca.tsx` já consome `remainingAttempts` e `maxAttempts` de `ForcaState` (`src/viewmodel/useForcaViewModel.ts`), derivados de `MatchSettings` (`ForcaAttemptsOption`).

---

## 3. Critérios de Sucesso e Acessibilidade *(Obrigatório)*

- **`CS-01` (IHC / Acessibilidade)**: O componente `HangmanFigure` possui `accessibilityRole="image"` (ou equivalente semântico) e `accessibilityLabel` dinâmico informando `"Progresso da forca: X de Y erros, Z tentativas restantes"`, combina cor + forma + expressão facial (WCAG 1.4.1) e não usa cores/números literais fora de `@/view/theme`.
- **`CS-02` (Arquitetura MVVM & Design System)**: `npm run check` (`check-arquitetura.mjs` + `check-design-system.mjs` + `tsc` + `jest`) executa com **0 violações** e todos os testes novos/existentes passando.
