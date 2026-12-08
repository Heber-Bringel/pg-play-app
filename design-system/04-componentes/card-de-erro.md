# Card de Erro Bloqueante (`ErrorStateCard`)

Origem no sistema base: Material 3 Empty / Error State. Situação: **Novo** (`v1.6.0`). Motivo da criação: substituir as combinações repetidas e inconsistentes de `StatusBannerCard + ExpressiveButton` em telas de falha de carregamento, garantindo título acolhedor (sem jargão técnico), ícone contextual (`wifi-off` ou `alert-circle`), botões de recuperação e saída com `>= 48 dp`, e preservação da navegação global (`#187`).

## Quando usar

- Quando uma tela ou seção principal não pôde ser carregada (ex.: falha ao ler equipes ou catálogo inicial, rota inexistente `+not-found`).
- Em conjunto com `AppHeader` e `ShortNavigationBar` nas telas globais, ou com botão secundário *"Voltar aos Jogos"* nas arenas, evitando prender o usuário.

## Quando não usar

- Para erros pontuais de formulário, avisos de configuração ou falhas parciais onde o conteúdo principal deve permanecer visível (use [Banner de Feedback](banner-de-feedback.md) `FeedbackBanner`).

## Anatomia

1. **Card (`component.card.bg`, `component.banner.error.border`, `border.thin`, `component.card.radius`, `component.card.padding`):** largura `100%`, conteúdo centralizado com `gap: space.md`.
2. **Emblema de ícone (`space.container` × `space.container`, `radius.full`):** fundo `component.banner.error.bg` e ícone `icon.lg` (`28 dp`) em `component.banner.error.text` (`wifi-off` para `kind="connection"`, `alert-circle` para os demais).
3. **Cabeçalho e descrição:** título (`font.subtitle`, `accessibilityRole="header"`) + descrição acionável (`font.body`), ambos com `allowFontScaling` e `maxFontSizeMultiplier={typography.maxScale}`.
4. **Ações (`ExpressiveButton`, `minHeight >= 48 dp`):** botão primário (`variant="primary"`, `icon="refresh"`, padrão *"Tentar novamente"*) e botão secundário opcional (`variant="outlined"`, ex.: *"Voltar aos Jogos"*, *"Continuar offline"* ou *"Voltar ao Início"*).

## Acessibilidade e Movimento

- O bloco informativo anuncia imediatamente via `accessibilityRole="alert"` e `accessibilityLiveRegion="assertive"`; os botões de ação ficam fora do nó agregado para permanecerem individualmente focáveis em leitores de tela e navegação por teclado.
- Respeita `useReduceMotion` aplicando entrada instantânea (`0 ms`) quando a redução de movimento está ativa (`RNF09`).
