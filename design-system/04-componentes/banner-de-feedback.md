# Banner de Feedback (`FeedbackBanner`)

Origem no sistema base: Material 3 Inline Banner / Alert. Situação: **Novo** (`v1.6.0`). Motivo da criação: unificar mais de dez banners artesanais de erro e aviso espalhados pelas telas do **PG PLAY**, garantindo comunicação clara (*o que aconteceu + o que fazer*), independência de cor (WCAG 1.4.1), anúncio imediato em leitores de tela (`assertive`) e ações de recuperação com alvos de toque `>= 48 dp` (`#187`).

## Quando usar

- Para erros ou avisos contextuais dentro de uma tela ou formulário (ex.: falha ao salvar preferência, erro ao enviar resposta/palpite, seleção inválida de pacotes, erro ao zerar placar mantendo o ranking visível).
- Sempre que o usuário puder continuar na tela, corrigir um dado ou acionar uma recuperação rápida (*"Tentar novamente"*, *"Fechar"*, *"Continuar offline"*).

## Quando não usar

- Quando a tela inteira ou seção principal não pôde ser carregada e precisa de estado bloqueante dedicado (use [Card de Erro](card-de-erro.md) `ErrorStateCard`).
- Para validações inline de um único campo de texto — passe `errorText` diretamente no [Campo de Texto](campo-de-texto.md) (`ExpressiveTextField`) e combine com `FeedbackBanner` apenas quando o contexto exigir explicação adicional.

## Anatomia

1. **Container (`component.banner.<tone>.bg`, `component.banner.<tone>.border`, `border.thin`, `component.banner.radius`):** largura `100%`, `padding: space.md`, `gap: space.sm`.
2. **Ícone explícito (`icon.md` = `24 dp`):** automático conforme o tipo do erro (`wifi-off` quando `kind="connection"`, `alert-outline` quando `tone="warning"`, `alert-circle` nos demais) na cor `component.banner.<tone>.text`.
3. **Bloco textual:** título opcional (`font.label`) + mensagem principal (`font.body`) com `allowFontScaling` e `maxFontSizeMultiplier={typography.maxScale}`.
4. **Botão de fechar opcional:** `ExpressiveButton variant="icon"` (`48 dp × 48 dp`) no canto superior direito quando `onDismiss` for fornecido.
5. **Ações opcionais de recuperação:** `ExpressiveButton` (`variant="outlined"` para ação primária como *"Tentar novamente"* e `variant="text"` para ação secundária como *"Continuar offline"*), respeitando `minHeight >= 48 dp` e `gap: space.sm`.

## Acessibilidade e Movimento

- Define `accessibilityRole="alert"` e `accessibilityLiveRegion="assertive"` no container para anúncio imediato no TalkBack e VoiceOver.
- Ícones visuais são ocultados da árvore de acessibilidade (`importantForAccessibility="no"` / `accessible={false}`) para evitar leitura redundante.
- Entrada animada (`opacity` + deslocamento vertical de `space.sm` em `motion.duration.short`) que consulta `useReduceMotion` e aplica transição instantânea (`0 ms`) quando o usuário prefere movimento reduzido (`RNF09`).
