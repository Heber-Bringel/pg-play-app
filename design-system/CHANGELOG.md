# Changelog

Versões no formato `MAIOR.MENOR.CORREÇÃO` (Semantic Versioning). Mudanças que quebram compatibilidade de tokens ou componentes incrementam a versão `MAIOR`.

---

## 1.7.0 · 14/12/2026

- 1º lugar só com o número no ranking (`Issue #248` / `specs/089-ds-ranking-sem-coroa/`):
  - **Novo [Padrão 6: Ranking e Pódio](05-padroes.md):** toda linha de ranking mostra a posição em número; nenhuma troca o número por ícone. O 1º se destaca pelo círculo `color.highlight` + `color.on-highlight`, fundo `card.bgHighlight` e borda `card.borderLeader`.
  - **`RankingTeamRow` (Placar):** `1º` no lugar da coroa e sem a etiqueta "Líder"; o card do 1º fica com a mesma altura dos demais. O resumo do Placar deixa de repetir "Líder: [equipe]".
  - **Adedonha:** Classificação Final com o mesmo círculo de posição da Classificação Parcial. A etiqueta "Campeão Geral" do banner de vitória continua.
  - **Desenho Relâmpago:** Destaques da Sala sem "Campeão", que repetia o 1º do pódio.
  - **Documentação:** [Card de Minigame](04-componentes/card-de-jogo.md) (linha "Pódio Líder"), [Tag](04-componentes/tag.md) (tom `highlight`) e nota em [07-teste-com-ia.md](07-teste-com-ia.md).
- Ranking lúdico em todas as telas com placar (`Issue #248`, revisão do PR `#249`):
  - **Novo componente [Linha de Ranking](04-componentes/linha-de-ranking.md):** `RankShapeBadge` (posição em forma Sunny, Cookie, Clover ou círculo, com mola `spring.spatial`), `RankProgressBar` (distância até o 1º, mola `spring.effects`) e `RankingTeamRow` com pontos em destaque e variante `compact`.
  - **Novos tokens [02-tokens.md](02-tokens.md):** `rankBadge.*` (tamanhos, formas, entrada) e `rankBar.*` (altura, trilha e preenchimento por posição).
  - **Telas:** Placar, Adedonha (Parcial e Final), Forca (Placar Parcial), Complete a Frase (Resultado), Desenho (Placar da Sala e Classificação Completa) e pódios da tela inicial e do Desenho.

---

## 1.6.0 · 08/12/2026

- Padronização de feedback visual, acessível e textual de erros (`Issue #187` e `#198` / `specs/068-ds-feedback-erros/`):
  - **Novo componente `FeedbackBanner` ([04-componentes/banner-de-feedback.md](04-componentes/banner-de-feedback.md)):** banner contextual para erros e avisos inline usando `banner.error.*` / `banner.warning.*`, ícone automático (`wifi-off` para conexão, `alert-circle` para validação/erro), `accessibilityRole="alert"`, `accessibilityLiveRegion="assertive"`, animação leve respeitando `useReduceMotion` (`0 ms` quando reduzido) e ações opcionais (*"Tentar novamente"*, *"Fechar"*, *"Continuar offline"*) com alvos `>= 48 dp`.
  - **Novo componente `ErrorStateCard` ([04-componentes/card-de-erro.md](04-componentes/card-de-erro.md)):** card padronizado para estados bloqueantes com título acolhedor, descrição acionável, ícone de destaque e botões primário (`refresh`) e secundário (*"Voltar aos Jogos"* / *"Voltar ao Início"*).
  - **Evolução de acessibilidade em `ExpressiveTextField` ([04-componentes/campo-de-texto.md](04-componentes/campo-de-texto.md)):** anúncio `assertive` e `accessibilityRole="alert"` quando `errorText` está presente, `maxFontSizeMultiplier` e ocultação decorativa de ícones.

---

## 1.5.0 · 04/12/2026

- Padronização do cabeçalho de arenas, extração de opção do Versículo e conformidade das 13 telas (`Issue #138` / `specs/049-ds-arena-top-bar/`):
  - **Novo componente `ArenaTopBar` ([04-componentes/cabecalho-de-arena.md](04-componentes/cabecalho-de-arena.md)):** cabeçalho padrão do **Padrão 5 ([05-padroes.md](05-padroes.md))** sem `position: 'absolute'`, com truncamento em 1 linha no bloco central (`flex: 1, flexShrink: 1, minWidth: 0`), suporte a `exitSize="compact"` e `centerAccessory`, espaçador simétrico não-acessível (`space['2xl']`) e `rightSlot` flexível quando não há título central.
  - **Novo componente `VersiculoOptionTile` (hoje `FraseOptionTile`, [04-componentes/opcao-frase.md](04-componentes/opcao-frase.md)):** extração das alternativas A–D de `versiculo.tsx` para componente dedicado com suporte a dica 50/50 e foco por teclado, zerando avisos `DS-COMPONENTE-PADRAO`.
  - **Truncamento seguro em `ExpressiveTag` ([04-componentes/tag.md](04-componentes/tag.md)):** adição de `numberOfLines={1}`, `ellipsizeMode="tail"` e `flexShrink: 1` para evitar overflow horizontal em cabeçalhos compactos.
  - **Consistência das 13 telas:** unificação do título `"Ranking do Encontro"`, margens laterais `space.md` (`16 dp`) e bordas semânticas via tokens de componente (`banner.success.border`, `card.borderLeader`).
  - **Tokens de Layout e Unificação Documental (`Issue #178`):** documentação dos tokens `semantic.layout` (`maxContentWidth`, `modalMaxWidth`, `safeBottomGap`) em [02-tokens.md](02-tokens.md) e unificação da versão (`v1.5.0`) e do inventário dos 16 componentes em `design-system/` e `docs/harness/04-views-e-design-system.md`.

---

## 1.4.1 · 02/12/2026

- Adição do **Padrão 4 (`TopBar` Centralizada com laterais simétricas)** em [05-padroes.md](05-padroes.md), definindo a estrutura obrigatória em 3 slots (`topLeft` e `topRight` com `flex: 1`, `topCenter` com `flexShrink: 1`) para evitar deslocamento do título por botões textuais (`← Voltar` / `← Sair`).

---

## 1.4.0 · 02/12/2026

- Evolução do `DrawingCanvas` para quadro estilo **Gartic** (`UC12`, Issue `#123` / `specs/044-uc12-desenho-quadro-gartic-pacotes/`):
  - **Paleta de 10 cores (`02-tokens.md`):** adição dos primitivos `orange-600`, `blue-700`, `pink-600`, `brown-800`, dos tokens semânticos `color.canvas-{white,orange,yellow,blue,pink,brown}`, de `canvas.pen.*` correspondentes e de `canvas.pen.onPenLight` (`#1D1B20`) para contraste do ícone `check` em cores claras (`white` e `yellow`).
  - **4 espessuras proporcionais:** ampliação de `canvas.stroke` para `thin` (`4 dp`), `medium` (`8 dp`), `thick` (`12 dp`) e `xthick` (`16 dp`) com indicador circular proporcional.
  - **Borracha, Refazer e Suavização (`04-componentes/tela-de-desenho.md`):** adição da ferramenta `eraser` (traço na cor `canvas.paperBg`), suporte a `Refazer` (`onRedo` / `canRedo`) e suavização por curvas de Bézier quadráticas no `<Path>`.

---

## 1.3.0 · 25/11/2026

- Evolução do componente `DrawingCanvas` e dos tokens `canvas.*` para a refatoração multiplayer do **Desenho Relâmpago** (`UC12`, Issue `#83`):
  - **Canvas expandido (`02-tokens.md`):** atualização de `canvas.minHeight` para `320 dp` (`space.3xl * 5`) e criação do token `canvas.expandedMinHeight` (`384 dp` = `space.3xl * 6`) para ocupar a área liberada quando o tema temporário de `5s` desaparece.
  - **Formas geométricas e preenchimento (`04-componentes/tela-de-desenho.md`):** adição das ferramentas `Pincel Livre`, `Linha`, `Retângulo`, `Círculo` e `Triângulo` com alternador `Contorno` / `Preenchido` e pré-visualização em tempo real durante o gesto.
  - **Modo somente leitura (`readOnly`):** suporte à visualização em tempo real pelos adivinhadores da sala multiplayer sem exibir barra de ferramentas nem opacidade de bloqueio.

---

## 1.2.0 · 25/11/2026

- Adição do componente oficial **`ShortNavigationBar`** ([barra-de-navegacao.md](04-componentes/barra-de-navegacao.md)), seguindo as diretrizes oficiais do **Material 3 Expressive (2025)** (*edge-to-edge*, pílula indicadora `56 × 32 dp` em `color.actionContainer`, ícone + rótulo visíveis em todos os 4 destinos).
- Adição dos tokens de componente `navBar`, `podium` (Pódio do Encontro em 3 colunas sem bordas amarelas duplicadas) e `splash` (abertura animada com `motion.spring.spatial` em modos Claro e Escuro) em `src/view/theme.ts` e [02-tokens.md](02-tokens.md) (Issue `#80`).
- Adição do componente `DrawingCanvas` e dos tokens de desenho para o minigame **Desenho Relâmpago** (`UC12`, Issue `#83`).
- **Mudanças de desenho incluídas nesta versão:**
  - **Superfície de papel e 4 canetas acessíveis (`02-tokens.md`):** criação dos tokens semânticos `color.canvas-paper` (`neutral-50` `#FDF8FF`, fixo nos dois temas) e `color.canvas-ink` (`#1D1B20`, **16,42:1**), `color.canvas-purple` (`#5B21B6`, **8,84:1**), `color.canvas-coral` (`#C2410C`, **4,90:1**) e `color.canvas-green` (`#15803D`, **4,88:1**), reaproveitando 100% os primitivos existentes.
  - **Tokens de componente `canvas.*`:** definição de `canvas.paperBg`, `canvas.border`, `canvas.radius`, `canvas.minHeight`, `canvas.pen.*`, `canvas.stroke.{thin,thick}` (`4 dp` / `8 dp`) e `canvas.tool.*` (`48 dp`, *shape morphing* `radius.full` → `radius.md`).
  - **Novo componente `DrawingCanvas` ([04-componentes/tela-de-desenho.md](04-componentes/tela-de-desenho.md)):** especificação da área `Svg` + `PanResponder` e barra de ferramentas acessível com confirmação múltipla (cor + forma + ícone `check` + borda ativa).

---

## 1.1.0 · 21/11/2026

- Revisão abrangente de acessibilidade, foco, contraste de componentes, consistência de tags/bordas, tema escuro automático e tipografia (Issue `#55`, relacionadas `#50`, `#51`, `#53`, `#54`).
- **Mudanças incluídas nesta versão:**
  - **Foco exclusivo para teclado/switch (`:focus-visible`):** introdução do hook `useKeyboardFocus` em todos os controles interativos, eliminando a exibição de borda de foco em cliques do mouse e toques na tela.
  - **Anel duplo M3 de foco:** substituição de `color.focus` coral (`#C2410C`, confundido com erro) por anel duplo `onSurface` (`#1D1B20` claro / `#E6E0E9` escuro) + `color.focus-offset` (`surface`), atingindo **16,30:1** (claro) e **14,35:1** (escuro) sobre qualquer botão.
  - **Contraste WCAG 1.4.11 (≥ 3,0:1) em componentes:**
    - `color.outline` ajustado para `neutral-500` (`#79747E`, **4,35:1** sobre `surface`) no claro e `neutral-400` (`#938F99`, **5,87:1**) no escuro.
    - Criação de `color.highlight-border` (`gold-700` `#A16207`, **4,70:1** no claro; `gold-400` `#FACC15`, **12,14:1** no escuro) e `card.borderLeader` para o card líder.
    - `color.disabled-text` no escuro ajustado para `neutral-400` (`#938F99`, **4,53:1** sobre `disabled-bg`).
    - Novo token `timer.bg.calm` (`color.action`, **7,81:1** claro / **8,12:1** escuro sobre `surface-variant`) para a variante termômetro (#50).
    - Adicionada tabela completa de **Contraste de Componentes Não Textuais (WCAG 1.4.11)** em [06-acessibilidade.md](06-acessibilidade.md).
  - **Novo componente `ExpressiveTag` (`tag.md`):** 6 tons (`neutral`, `action`, `secondary`, `success`, `error`, `highlight`), tipografia legível `font.tag` (`14 dp`, peso `700`, `RNF04`) e borda `>= 4,55:1`, substituindo mais de 20 estilos locais de badges e a tag interna do `GameCard`.
  - **Tokens de borda por estado:** adicionados `component.chip`, `component.option`, `component.tag`, `component.banner` e `component.card.borderLeader/borderPressed/borderFocus`, eliminando `borderColor` semânticos diretos nas telas.
  - **Novas variantes e documentação de componentes:** adicionadas variantes `text` e `icon` ao `ExpressiveButton` (`botao.md`, #51), suporte a 1 botão no `ConfirmModal` (`modal-confirmacao.md`, #54), e documentação oficial de `ExpressiveChip` (`chip.md`), `ExpressiveTag` (`tag.md`) e `SelectableOptionItem` (`item-selecionavel.md`).
  - **Tema escuro real e limpeza de `theme.ts`:** remoção de todos os 17 aliases duplicados (`xxl`/`xxxl`, `jumboHeight`, `timer.*Normal/Critical`, `quiz.optionBg*`, `key.hitBg/missBg`), inclusão de `ThemeProvider` + `useTheme()` conectados ao `useColorScheme()` (com override local na fase Noite do Cidade Dorme) e mapeamento explícito dos pesos de **Plus Jakarta Sans** em todas as escalas tipográficas.

---

## 1.0.0 · 20/10/2026

- Primeira versão estável do sistema de design **PG Play Expressive**, marcada com a tag `ds-v1.0.0` e preparada para apresentação na aula de 21/10/2026.
- **Responsáveis:** Heber Bringel e equipe do projeto final de IHC e PDM ([Heber-Bringel/pg-play-app](https://github.com/Heber-Bringel/pg-play-app.git)).
- **Mudanças incluídas nesta versão:**
  - Definição do **Google Material 3 Expressive (2025)** como sistema base e justificativa pelas cinco forças (usuários, acessibilidade, marca, plataforma e tecnologia) em [README.md](README.md).
  - Mapeamento do inventário de 6 telas do app **PG PLAY** (Hub de Jogos, Configuração de Equipes, Arena de Mímica, Arena de Quiz, Jogo da Forca e Placar do PG).
  - Estabelecimento dos 4 princípios orientadores em [01-principios.md](01-principios.md).
  - Criação da arquitetura de tokens em 3 níveis (Primitivo, Semântico Claro/Escuro e Componente) + exportação W3C Design Tokens JSON em [02-tokens.md](02-tokens.md).
  - Especificação das regras imperativas de Cor, Tipografia, Grade de 8 pontos, Ícones, Elevação e Movimento (física de mola) em [03-fundamentos.md](03-fundamentos.md).
  - Documentação completa e implementação em React Native (Expo) dos 6 componentes em [04-componentes/](04-componentes/):
    1. [botao.md](04-componentes/botao.md) (`ExpressiveButton` — *Adaptado*)
    2. [campo-de-texto.md](04-componentes/campo-de-texto.md) (`ExpressiveTextField` — *Adaptado*)
    3. [card-de-jogo.md](04-componentes/card-de-jogo.md) (`GameCard` — *Adaptado*)
    4. [cronometro-expressivo.md](04-componentes/cronometro-expressivo.md) (`ExpressiveTimer` — *Novo*)
    5. [alternativa-quiz.md](04-componentes/alternativa-quiz.md) (`QuizOption` — *Adaptado*)
    6. [teclado-forca.md](04-componentes/teclado-forca.md) (`LetterKey` — *Novo*)
  - Especificação de 3 fluxos completos de interação em [05-padroes.md](05-padroes.md).
  - Auditoria matemática de contraste WCAG 2.1 (todos os pares aprovados entre `5,02:1` e `17,10:1`) em [06-acessibilidade.md](06-acessibilidade.md).
- **Ajustes feitos após o teste com IA ([07-teste-com-ia.md](07-teste-com-ia.md)):**
  - Inclusão dos tokens semânticos de espessura de borda (`border.thin` = `2 dp`, `border.focus` = `3 dp`), tamanho de ícone (`icon.sm` = `16 dp`, `icon.md` = `24 dp`, `icon.lg` = `28 dp`) e multiplicador máximo de escala tipográfica (`typography.maxScale` = `1.5`) em [02-tokens.md](02-tokens.md) para eliminar qualquer necessidade de valores numéricos literais nos componentes React Native.
