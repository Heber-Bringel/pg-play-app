# Tokens

Os tokens do **PG Play Expressive (v1.5.0)** organizam todas as decisões visuais em três níveis: **Primitivo** (o valor bruto), **Semântico** (o propósito no tema claro e escuro) e **Componente** (onde o token é aplicado). Os componentes de código em React Native nunca referenciam valores literais ou tokens primitivos diretamente — apenas tokens semânticos e de componente, consumidos via `useTheme()` de `@/view/theme`.

---

## 1. Primitivos (o valor bruto)

### Cor

| Token | Valor | Origem |
| --- | --- | --- |
| `purple-50` | `#F5F3FF` | Adaptado (Paleta Tonal Primary M3 Expressive para marca PG PLAY) |
| `purple-100` | `#EDE9FE` | Adaptado (Paleta Tonal Primary M3 Expressive) |
| `purple-200` | `#DDD6FE` | Adaptado (Paleta Tonal Primary M3 Expressive) |
| `purple-300` | `#D8B4FE` | Adaptado (Paleta Tonal Primary M3 Expressive - Ação no Escuro) |
| `purple-600` | `#5B21B6` | Adaptado (Paleta Tonal Primary M3 Expressive - Ação no Claro) |
| `purple-700` | `#4C1D95` | Adaptado (Paleta Tonal Primary M3 Expressive - Hover) |
| `purple-800` | `#3B0764` | Adaptado (Paleta Tonal Primary M3 Expressive - Pressionado) |
| `purple-950` | `#2E1065` | Adaptado (Paleta Tonal Primary M3 Expressive - Contraste Escuro) |
| `coral-100` | `#FFEDD5` | Adaptado (Paleta Tonal Secondary M3 Expressive) |
| `coral-300` | `#FDBA74` | Adaptado (Paleta Tonal Secondary M3 Expressive - Escuro) |
| `coral-700` | `#C2410C` | Adaptado (Paleta Tonal Secondary M3 Expressive - Claro) |
| `coral-800` | `#9A3412` | Adaptado (Paleta Tonal Secondary M3 Expressive - Container Escuro) |
| `coral-950` | `#431407` | Adaptado (Paleta Tonal Secondary M3 Expressive - Contraste Escuro) |
| `gold-100` | `#FEF9C3` | Novo (Container Claro de Destaque e Tags de Pódio) |
| `gold-400` | `#FACC15` | Novo (Amarelo Ouro para Pódio, Cronômetro Normal e Borda Líder no Escuro) |
| `gold-700` | `#A16207` | Novo (Borda de Destaque/Líder no Claro com contraste ≥ 4,70:1 — WCAG 1.4.11) |
| `gold-950` | `#422006` | Novo (Container Escuro de Destaque) |
| `green-100` | `#DCFCE7` | Adaptado (Feedback de Acerto em Minigames - Container Claro) |
| `green-300` | `#86EFAC` | Adaptado (Feedback de Acerto em Minigames - Escuro) |
| `green-700` | `#15803D` | Adaptado (Feedback de Acerto em Minigames - Claro) |
| `green-950` | `#052E16` | Adaptado (Feedback de Acerto em Minigames - Contraste Escuro) |
| `red-100` | `#FEE2E2` | Herdado (M3 Error Tonal Palette - Container Claro) |
| `red-300` | `#FCA5A5` | Herdado (M3 Error Tonal Palette - Erro no Escuro) |
| `red-700` | `#B91C1C` | Herdado (M3 Error Tonal Palette - Erro no Claro) |
| `red-950` | `#450A0A` | Herdado (M3 Error Tonal Palette - Contraste Escuro) |
| `orange-600` | `#EA580C` | Novo (v1.4.0 — Caneta Laranja na Tela de Desenho `DrawingCanvas`) |
| `blue-700` | `#1D4ED8` | Novo (v1.4.0 — Caneta Azul na Tela de Desenho `DrawingCanvas`) |
| `pink-600` | `#DB2777` | Novo (v1.4.0 — Caneta Rosa na Tela de Desenho `DrawingCanvas`) |
| `brown-800` | `#92400E` | Novo (v1.4.0 — Caneta Marrom na Tela de Desenho `DrawingCanvas`) |
| `neutral-0` | `#FFFFFF` | Herdado (M3 Neutral Palette 100) |
| `neutral-50` | `#FDF8FF` | Herdado (M3 Surface Bright / Neutral Tinted 98) |
| `neutral-100` | `#F3EDF7` | Herdado (M3 Surface Container Low 96) |
| `neutral-200` | `#E6E0E9` | Herdado (M3 Surface Variant / On-Surface Dark 90) |
| `neutral-300` | `#CAC4D0` | Herdado (M3 Outline Variant Light 80 / On-Surface Muted Dark) |
| `neutral-400` | `#938F99` | Herdado (M3 Outline Dark 60 / Disabled Content Dark — ≥ 4,53:1) |
| `neutral-500` | `#79747E` | Herdado (M3 Outline Light 50 — ≥ 4,35:1 sobre superfícies claras) |
| `neutral-600` | `#49454F` | Herdado (M3 On-Surface Variant Light 30) |
| `neutral-800` | `#2B2930` | Herdado (M3 Surface Variant Dark 17) |
| `neutral-900` | `#1D1B20` | Herdado (M3 On-Surface Light / Surface Container Dark 10) |
| `neutral-950` | `#141218` | Herdado (M3 Surface Dark 6) |

### Espaço (grade de 8 pontos: múltiplos de 8, ou de 4 para ajustes finos)

| Token | Valor | Origem |
| --- | --- | --- |
| `space-4` | `4 dp` | Herdado (Material 3 Spatial Grid - ajuste fino) |
| `space-8` | `8 dp` | Herdado (Material 3 Spatial Grid - unidade base 1x) |
| `space-12` | `12 dp` | Herdado (Material 3 Spatial Grid - ajuste intermediário 1.5x) |
| `space-16` | `16 dp` | Herdado (Material 3 Spatial Grid - unidade 2x) |
| `space-24` | `24 dp` | Herdado (Material 3 Spatial Grid - unidade 3x) |
| `space-32` | `32 dp` | Herdado (Material 3 Spatial Grid - unidade 4x) |
| `space-48` | `48 dp` | Herdado (Material 3 Minimum Touch Target - unidade 6x) |
| `space-56` | `56 dp` | Herdado (Material 3 Container Height - unidade 7x) |
| `space-64` | `64 dp` | Adaptado (Altura Jumbo para botões de jogo rápido - unidade 8x) |

---

## 2. Semânticos (o significado)

### Cor

| Token | Claro | Escuro | Uso | Origem |
| --- | --- | --- | --- | --- |
| `color.action` | `purple-600` (`#5B21B6`) | `purple-300` (`#D8B4FE`) | Ação principal da tela e preenchimento tranquilo do cronômetro | Adaptado (M3 `md.sys.color.primary`) |
| `color.action-hover` | `purple-700` (`#4C1D95`) | `purple-200` (`#DDD6FE`) | Estado hover de ação principal | Adaptado (M3 Primary Hover State) |
| `color.action-pressed` | `purple-800` (`#3B0764`) | `purple-100` (`#EDE9FE`) | Estado pressionado de ação principal | Adaptado (M3 Primary Pressed State) |
| `color.on-action` | `neutral-0` (`#FFFFFF`) | `purple-950` (`#2E1065`) | Texto e ícone sobre `color.action` | Herdado (M3 `md.sys.color.on-primary`) |
| `color.action-container` | `purple-100` (`#EDE9FE`) | `purple-800` (`#3B0764`) | Fundo de botões tonais, chips selecionados e tags de ação | Herdado (M3 `md.sys.color.primary-container`) |
| `color.on-action-container` | `purple-950` (`#2E1065`) | `purple-100` (`#EDE9FE`) | Texto e ícone sobre `color.action-container` | Herdado (M3 `md.sys.color.on-primary-container`) |
| `color.secondary` | `coral-700` (`#C2410C`) | `coral-300` (`#FDBA74`) | Ações secundárias (ex.: Pular palavra) | Adaptado (M3 `md.sys.color.secondary`) |
| `color.on-secondary` | `neutral-0` (`#FFFFFF`) | `coral-950` (`#431407`) | Texto e ícone sobre `color.secondary` | Herdado (M3 `md.sys.color.on-secondary`) |
| `color.secondary-container` | `coral-100` (`#FFEDD5`) | `coral-800` (`#9A3412`) | Emblemas e tags de destaque secundário | Herdado (M3 `md.sys.color.secondary-container`) |
| `color.on-secondary-container` | `coral-950` (`#431407`) | `coral-100` (`#FFEDD5`) | Texto sobre `color.secondary-container` | Herdado (M3 `md.sys.color.on-secondary-container`) |
| `color.highlight` | `gold-400` (`#FACC15`) | `gold-400` (`#FACC15`) | Preenchimento de medalha de pódio e cronômetro normal | Novo (Destaque lúdico de pontuação do PG PLAY) |
| `color.on-highlight` | `neutral-900` (`#1D1B20`) | `neutral-900` (`#1D1B20`) | Texto e ícone sobre `color.highlight` | Novo (Garante contraste 11,30:1 sobre Amarelo Ouro) |
| `color.highlight-container` | `gold-100` (`#FEF9C3`) | `gold-950` (`#422006`) | Fundo de tags e avisos em destaque dourado | Novo (v1.1.0 — suporte a `ExpressiveTag` highlight) |
| `color.on-highlight-container` | `neutral-900` (`#1D1B20`) | `gold-100` (`#FEF9C3`) | Texto sobre `color.highlight-container` | Novo (v1.1.0 — 15,90:1 claro / 13,57:1 escuro) |
| `color.highlight-border` | `gold-700` (`#A16207`) | `gold-400` (`#FACC15`) | Contorno do card líder e tags `highlight` | Novo (v1.1.0 — corrige contraste 1,46:1 → 4,70:1 no claro) |
| `color.surface` | `neutral-50` (`#FDF8FF`) | `neutral-950` (`#141218`) | Fundo geral das telas | Herdado (M3 `md.sys.color.surface`) |
| `color.surface-container` | `neutral-0` (`#FFFFFF`) | `neutral-900` (`#1D1B20`) | Fundo de cards, barras e campos de texto | Herdado (M3 `md.sys.color.surface-container`) |
| `color.surface-variant` | `neutral-100` (`#F3EDF7`) | `neutral-800` (`#2B2930`) | Fundo de tags neutras, trilhos e áreas secundárias | Herdado (M3 `md.sys.color.surface-variant`) |
| `color.on-surface` | `neutral-900` (`#1D1B20`) | `neutral-200` (`#E6E0E9`) | Texto principal sobre `color.surface` e cards | Herdado (M3 `md.sys.color.on-surface`) |
| `color.on-surface-muted` | `neutral-600` (`#49454F`) | `neutral-300` (`#CAC4D0`) | Subtítulos, textos de apoio e ícones secundários | Herdado (M3 `md.sys.color.on-surface-variant`) |
| `color.outline` | `neutral-500` (`#79747E`) | `neutral-400` (`#938F99`) | Contornos de cards, campos, chips e divisores (WCAG 1.4.11 ≥ 4,35:1) | Herdado (M3 `md.sys.color.outline` — revisado na v1.1.0) |
| `color.success` | `green-700` (`#15803D`) | `green-300` (`#86EFAC`) | Confirmação de acerto em Mímica, Quiz e Forca | Novo (Feedback semântico positivo de jogo) |
| `color.on-success` | `neutral-0` (`#FFFFFF`) | `green-950` (`#052E16`) | Texto e ícone sobre `color.success` | Novo (Contraste sobre feedback de acerto) |
| `color.success-container` | `green-100` (`#DCFCE7`) | `green-950` (`#052E16`) | Fundo de tags e banners de sucesso | Novo (v1.1.0 — suporte a `ExpressiveTag` e banners) |
| `color.on-success-container` | `green-950` (`#052E16`) | `green-100` (`#DCFCE7`) | Texto sobre `color.success-container` | Novo (v1.1.0 — 13,57:1 em ambos os temas) |
| `color.error` | `red-700` (`#B91C1C`) | `red-300` (`#FCA5A5`) | Erros de formulário, resposta errada e timer crítico | Herdado (M3 `md.sys.color.error`) |
| `color.on-error` | `neutral-0` (`#FFFFFF`) | `red-950` (`#450A0A`) | Texto e ícone sobre `color.error` | Herdado (M3 `md.sys.color.on-error`) |
| `color.error-container` | `red-100` (`#FEE2E2`) | `red-950` (`#450A0A`) | Fundo de campos com erro, alertas e letras erradas | Herdado (M3 `md.sys.color.error-container`) |
| `color.on-error-container` | `red-950` (`#450A0A`) | `red-300` (`#FCA5A5`) | Texto sobre `color.error-container` | Herdado (M3 `md.sys.color.on-error-container`) |
| `color.focus` | `neutral-900` (`#1D1B20`) | `neutral-200` (`#E6E0E9`) | Anel externo de foco exclusivo para teclado/switch (`:focus-visible`) | Adaptado (v1.1.0 — anel duplo M3, ≥ 14,35:1, sem confusão com erro) |
| `color.focus-offset` | `neutral-50` (`#FDF8FF`) | `neutral-950` (`#141218`) | Intervalo entre o componente e o anel de foco externo | Adaptado (v1.1.0 — anel duplo M3) |
| `color.disabled-bg` | `neutral-200` (`#E6E0E9`) | `neutral-800` (`#2B2930`) | Fundo de elementos desabilitados | Herdado (M3 Disabled Container) |
| `color.disabled-text` | `neutral-600` (`#49454F`) | `neutral-400` (`#938F99`) | Texto e ícone de elementos desabilitados (≥ 4,53:1 no escuro) | Adaptado (v1.1.0 — corrige legibilidade no escuro) |
| `color.canvas-paper` | `neutral-50` (`#FDF8FF`) | `neutral-50` (`#FDF8FF`) | Superfície de papel clara fixa na Tela de Desenho (`UC12`) | Novo (v1.2.0 — mantém contraste constante nos dois temas) |
| `color.canvas-ink` | `neutral-900` (`#1D1B20`) | `neutral-900` (`#1D1B20`) | Caneta Grafite sobre `color.canvas-paper` (16,42:1) | Novo (v1.2.0 — traço principal `DrawingCanvas`) |
| `color.canvas-white` | `neutral-0` (`#FFFFFF`) | `neutral-0` (`#FFFFFF`) | Caneta Branca / destaque claro sobre `color.canvas-paper` (borda `color.outline`) | Novo (v1.4.0 — paleta estilo Gartic `DrawingCanvas`) |
| `color.canvas-purple` | `purple-600` (`#5B21B6`) | `purple-600` (`#5B21B6`) | Caneta Roxo sobre `color.canvas-paper` (8,84:1) | Novo (v1.2.0 — traço expressivo `DrawingCanvas`) |
| `color.canvas-coral` | `coral-700` (`#C2410C`) | `coral-700` (`#C2410C`) | Caneta Coral/Vermelho sobre `color.canvas-paper` (4,90:1) | Novo (v1.2.0 — traço expressivo `DrawingCanvas`) |
| `color.canvas-orange` | `orange-600` (`#EA580C`) | `orange-600` (`#EA580C`) | Caneta Laranja sobre `color.canvas-paper` | Novo (v1.4.0 — paleta estilo Gartic `DrawingCanvas`) |
| `color.canvas-yellow` | `gold-400` (`#FACC15`) | `gold-400` (`#FACC15`) | Caneta Amarela sobre `color.canvas-paper` (borda `color.outline` no seletor) | Novo (v1.4.0 — paleta estilo Gartic `DrawingCanvas`) |
| `color.canvas-green` | `green-700` (`#15803D`) | `green-700` (`#15803D`) | Caneta Verde sobre `color.canvas-paper` (4,88:1) | Novo (v1.2.0 — traço expressivo `DrawingCanvas`) |
| `color.canvas-blue` | `blue-700` (`#1D4ED8`) | `blue-700` (`#1D4ED8`) | Caneta Azul sobre `color.canvas-paper` | Novo (v1.4.0 — paleta estilo Gartic `DrawingCanvas`) |
| `color.canvas-pink` | `pink-600` (`#DB2777`) | `pink-600` (`#DB2777`) | Caneta Rosa sobre `color.canvas-paper` | Novo (v1.4.0 — paleta estilo Gartic `DrawingCanvas`) |
| `color.canvas-brown` | `brown-800` (`#92400E`) | `brown-800` (`#92400E`) | Caneta Marrom sobre `color.canvas-paper` | Novo (v1.4.0 — paleta estilo Gartic `DrawingCanvas`) |

### Tipografia

Todas as escalas utilizam a família **Plus Jakarta Sans** mapeada por peso explícito para garantir renderização fiel no Android, iOS e Web (eliminando dependência da `Roboto` não empacotada no nativo).

| Token | Família (peso explícito) | Tamanho | Peso | Altura de linha | Uso | Origem |
| --- | --- | --- | --- | --- | --- | --- |
| `font.display` | `PlusJakartaSans_800ExtraBold` | `30 dp` | `800` (ExtraBold) | `36 dp` | Palavra secreta da Mímica e placar destaque | Adaptado (M3 Expressive Emphasized Display Small) |
| `font.title` | `PlusJakartaSans_800ExtraBold` | `24 dp` | `800` (ExtraBold) | `32 dp` | Títulos principais de tela e cronômetro | Adaptado (M3 Expressive Emphasized Headline Small) |
| `font.subtitle` | `PlusJakartaSans_700Bold` | `18 dp` | `700` (Bold) | `24 dp` | Títulos de cards de minigame e perguntas de Quiz | Adaptado (M3 Expressive Emphasized Title Medium) |
| `font.body` | `PlusJakartaSans_400Regular` | `16 dp` | `400` (Regular) | `24 dp` | Texto corrido, descrições de regras e inputs | Adaptado (v1.1.0 — unificação tipográfica em Plus Jakarta Sans) |
| `font.label` | `PlusJakartaSans_700Bold` | `16 dp` | `700` (Bold) | `20 dp` | Rótulos de botões, alternativas e teclas da Forca | Adaptado (M3 Expressive Emphasized Label Large) |
| `font.tag` | `PlusJakartaSans_700Bold` | `14 dp` | `700` (Bold) | `18 dp` | Tags, badges (`ExpressiveTag`) e rótulos de chips (`ExpressiveChip`) | Novo (v1.1.0 — garante leitura à distância conforme RNF04) |
| `font.caption` | `PlusJakartaSans_700Bold` | `12 dp` | `700` (Bold) | `16 dp` | Contadores de caracteres e mensagens auxiliares de formulário | Adaptado (M3 `md.sys.typescale.label-medium`) |

### Espaço, forma e elevação

| Token | Valor | Uso | Origem |
| --- | --- | --- | --- |
| `space.xs` | `space-4` (`4 dp`) | Distância entre ícone e texto auxiliar / offset de foco | Herdado (Grade de 8 pontos - ajuste fino) |
| `space.sm` | `space-8` (`8 dp`) | Espaço entre elementos relacionados (ex.: teclas e opções) | Herdado (Grade de 8 pontos - 1x) |
| `space.md` | `space-16` (`16 dp`) | Margem lateral padrão das telas e padding de campos | Herdado (Grade de 8 pontos - 2x) |
| `space.lg` | `space-24` (`24 dp`) | Padding interno dos cards de minigame e separação de blocos | Herdado (Grade de 8 pontos - 3x) |
| `space.xl` | `space-32` (`32 dp`) | Separação entre grandes seções de tela | Herdado (Grade de 8 pontos - 4x) |
| `space.2xl` | `space-48` (`48 dp`) | Alvo de toque mínimo padrão de botões e teclas | Herdado (M3 Minimum Touch Target `48 dp`) |
| `space.container` | `space-56` (`56 dp`) | Altura mínima de campos de texto, opções e emblemas | Herdado (M3 Container Height `56 dp`) |
| `space.3xl` | `space-64` (`64 dp`) | Altura de botões Jumbo em dinâmicas rápidas | Adaptado (M3 Expressive Large Touch Target) |
| `radius.sm` | `8 dp` | Lacunas de letras e opções pressionadas | Herdado (M3 `md.sys.shape.corner.small`) |
| `radius.md` | `16 dp` | Campos de texto, teclas da forca e botões pressionados | Herdado (M3 `md.sys.shape.corner.medium`) |
| `radius.lg` | `20 dp` | Alternativas de Quiz e banners de pontuação | Herdado (M3 Expressive `corner.large` = `20 dp`) |
| `radius.xl` | `28 dp` | Cards de minigame e containers principais | Herdado (M3 `md.sys.shape.corner.extra-large` = `28 dp`) |
| `radius.full` | `9999 dp` | Botões em repouso (pílula), chips, tags e cronômetro normal | Herdado (M3 Expressive `corner.full`) |
| `border.thin` | `2 dp` | Espessura padrão de borda de cards, inputs, chips, tags e teclas | Adaptado (Reforço de contorno para alto contraste) |
| `border.focus` | `3 dp` | Espessura do anel externo de foco visível | Herdado (M3 Focus Ring Thickness) |
| `icon.sm` | `16 dp` | Ícones em tags, chips, mensagens auxiliares e alertas de campo | Herdado (M3 Small Icon) |
| `icon.md` | `24 dp` | Ícones padrão dentro de botões, inputs e cronômetro | Herdado (M3 Standard Icon `24 dp`) |
| `icon.lg` | `28 dp` | Ícones destacados dentro de emblemas de cards de jogo | Adaptado (M3 Expressive Feature Icon) |
| `typography.maxScale` | `1.5` | Multiplicador máximo de fonte em botões, tags e cronômetro | Adaptado (Prevenção de truncamento com Dynamic Type) |
| `elevation.none` | `0 dp` | Elementos planos e estados desabilitados | Herdado (M3 Elevation Level 0) |
| `elevation.card` | `4 dp` | Cards de minigame e cronômetro | Adaptado (M3 Elevation Level 2) |
| `elevation.floating` | `12 dp` | Modais e destaques flutuantes | Adaptado (M3 Elevation Level 4) |

### Movimento

| Token | Valor | Uso | Origem |
| --- | --- | --- | --- |
| `motion.duration.short` | `150 ms` | Feedback imediato de toque e *shape morphing* de botão | Herdado (M3 `short3` duration) |
| `motion.duration.medium` | `300 ms` | Transições entre estados de card, cronômetro e telas | Herdado (M3 `medium2` duration) |
| `motion.duration.long` | `600 ms` | Ciclo de pulsação do cronômetro nos 10s finais | Novo (Ritmo de alerta de fim de tempo) |
| `motion.spring.spatial` | `damping: 14, stiffness: 280` | Transformação de forma, escala de toque e pódio | Herdado (M3 Expressive Spatial Spring) |
| `motion.spring.effects` | `damping: 22, stiffness: 300` | Transições suaves de cor, borda e opacidade | Herdado (M3 Expressive Effects Spring) |
| `motion.scale.rest` | `1` | Escala em repouso de controles interativos | Novo (M3 Expressive Spring Physics) |
| `motion.scale.pressed` | `0.96` | Escala comprimida ao pressionar botões, chips, alternativas e teclas | Herdado (M3 Expressive Tactile Feedback) |
| `motion.scale.pressedSubtle` | `0.98` | Escala sutil ao pressionar cards amplos (`GameCard`) | Adaptado (evita distorção excessiva em containers largos) |
| `motion.morphCeiling` | `space.xl` (`32 dp`) | Teto efetivo de raio para interpolação contínua de pílula (`radius.full`) no *shape morphing* | Novo (evita salto visual a partir de `9999 dp`) |

### Layout e Safe Area

| Token | Valor | Uso | Origem |
| --- | --- | --- | --- |
| `layout.maxContentWidth` | `560 dp` (`70 × 8 dp`) | Largura máxima centralizada de conteúdo em telas amplas e Web | Adaptado (`#160` — Grade de 8 pontos e Safe Area) |
| `layout.modalMaxWidth` | `448 dp` (`56 × 8 dp`) | Largura máxima centralizada de modais (`SafeModalContainer`, `ConfirmModal`) | Adaptado (`#160` — `space['3xl'] * 7`) |
| `layout.safeBottomGap` | `space.md` (`16 dp`) | Folga inferior adicional somada ao inset do sistema (`useSafeAreaInsetsSafe`) | Adaptado (`#160` — Proteção contra barra de gestos/botões do sistema) |

---

## 3. Tokens de componente (onde é usado — sem duplicatas)

| Token | Aponta para | Origem |
| --- | --- | --- |
| `button.bg` | `color.action` | Herdado (M3 Filled Button Container) |
| `button.label` | `color.on-action` | Herdado (M3 Filled Button Label) |
| `button.bgHover` | `color.action-hover` | Herdado (M3 Filled Button Hover) |
| `button.bgPressed` | `color.action-pressed` | Herdado (M3 Filled Button Pressed) |
| `button.bgDisabled` | `color.disabled-bg` | Herdado (M3 Filled Button Disabled) |
| `button.labelDisabled` | `color.disabled-text` | Herdado (M3 Filled Button Disabled Label) |
| `button.border.outlined` | `color.outline` | Herdado (M3 Outlined Button Border) |
| `button.border.focus` | `color.focus` | Adaptado (v1.1.0 — anel duplo só teclado) |
| `button.radius` | `radius.full` | Herdado (M3 Pill Button Shape) |
| `button.radiusPressed` | `radius.md` | Adaptado (M3 Expressive Shape Morphing) |
| `button.minHeight` | `space.2xl` (`48 dp`) | Herdado (M3 Touch Target) |
| `button.iconSize` | `space.2xl` (`48 dp`) | Novo (v1.1.0 — variante `icon` #51) |
| `button.jumbo.height` | `space.3xl` (`64 dp`) | Adaptado (M3 Expressive Jumbo Button) |
| `button.compact.minHeight` | `space.xl + space.sm` (`40 dp`) | Novo (`#145` — altura visual compacta para TopBar; alvo `48 dp` via `hitSlop`) |
| `button.compact.paddingHorizontal` | `space.sm + space.xs` (`12 dp`) | Novo (`#145` — espaçamento horizontal compacto de botão em TopBar) |
| `button.compact.hitSlop` | `space.xs` (`4 dp`) | Novo (`#145` — expansão de área de toque para manter `48 dp` mínimos) |
| `input.bg` | `color.surface-container` | Herdado (M3 Text Field Container) |
| `input.text` | `color.on-surface` | Herdado (M3 Text Field Input Text) |
| `input.border` | `color.outline` | Herdado (M3 Outlined Text Field Outline) |
| `input.borderFocus` | `color.action` | Herdado (M3 Focused Outline) |
| `input.borderError` | `color.error` | Herdado (M3 Error Outline) |
| `input.bgError` | `color.error-container` | Adaptado (Reforço visual de erro) |
| `input.radius` | `radius.md` | Adaptado (Cantos suavizados `16 dp`) |
| `input.minHeight` | `space.container` (`56 dp`) | Herdado (M3 Text Field Height `56 dp`) |
| `card.bg` | `color.surface-container` | Herdado (M3 Card Container) |
| `card.border` | `color.outline` | Herdado (M3 Outlined Card Border) |
| `card.borderSuccess` | `color.success` | Novo (v1.5.0 — borda de card de sucesso/vitória) |
| `card.borderError` | `color.error` | Novo (v1.5.1 — borda de card de erro/derrota, Issue #176) |
| `card.borderLeader` | `color.highlight-border` | Novo (v1.1.0 — contraste ≥ 4,70:1 para líder) |
| `card.borderPressed` | `color.action` | Adaptado (Feedback de toque em card) |
| `card.borderFocus` | `color.focus` | Novo (v1.1.0 — foco teclado) |
| `card.radius` | `radius.xl` (`28 dp`) | Adaptado (M3 Expressive Extra Large Shape) |
| `card.radiusPressed` | `radius.md` (`16 dp`) | Adaptado (*Shape Morphing* ao pressionar card interativo) |
| `card.padding` | `space.lg` (`24 dp`) | Herdado (M3 Card Internal Padding) |
| `card.badgeSize` | `space.container` (`56 dp`) | Adaptado (Emblema geométrico) |
| `chip.border.default` | `color.outline` | Novo (v1.1.0 — borda padrão do chip) |
| `chip.border.selected` | `color.action` | Novo (v1.1.0 — borda do chip selecionado) |
| `chip.border.focus` | `color.focus` | Novo (v1.1.0 — anel externo de foco teclado) |
| `chip.border.disabled` | `color.outline` | Novo (v1.1.0 — borda desabilitada) |
| `chip.border.error` | `color.error` | Novo (v1.1.0 — borda tom erro) |
| `chip.border.success` | `color.success` | Novo (v1.1.0 — borda tom sucesso) |
| `chip.border.secondary` | `color.secondary` | Novo (v1.1.0 — borda tom secundário) |
| `chip.compact.minHeight` | `space.xl + space.sm` (`40 dp`) | Novo (`#145` — altura visual compacta para TopBar; alvo `48 dp` via `hitSlop`) |
| `chip.compact.minWidth` | `space.2xl` (`48 dp`) | Novo (`#145` — largura mínima compacta do chip na TopBar) |
| `chip.compact.paddingHorizontal` | `space.sm + space.xs` (`12 dp`) | Novo (`#145` — preenchimento horizontal compacto) |
| `chip.compact.paddingVertical` | `space.xs` (`4 dp`) | Novo (`#145` — preenchimento vertical compacto) |
| `chip.compact.hitSlop` | `space.xs` (`4 dp`) | Novo (`#145` — expansão de área de toque para manter `48 dp` mínimos) |
| `option.bg.default` | `color.surface-container` | Novo (v1.1.0 — fundo padrão de `SelectableOptionItem`) |
| `option.bg.selected` | `color.action-container` | Novo (v1.1.0 — fundo selecionado) |
| `option.bg.disabled` | `color.disabled-bg` | Novo (v1.1.0 — fundo desabilitado) |
| `option.border.default` | `color.outline` | Novo (v1.1.0 — borda padrão) |
| `option.border.selected` | `color.action` | Novo (v1.1.0 — borda selecionada) |
| `option.border.focus` | `color.focus` | Novo (v1.1.0 — foco teclado) |
| `option.border.disabled` | `color.outline` | Novo (v1.1.0 — borda desabilitada) |
| `option.border.error` | `color.error` | Novo (v1.1.0 — borda erro) |
| `option.border.success` | `color.success` | Novo (v1.1.0 — borda acerto) |
| `option.radius` | `radius.lg` (`20 dp`) | Novo (v1.1.0) |
| `option.minHeight` | `space.container` (`56 dp`) | Novo (v1.1.0) |
| `tag.{neutral,action,secondary,success,error,highlight}.{bg,border,text}` | Containers semânticos correspondentes + borda ≥ 3:1 | Novo (v1.1.0 — `ExpressiveTag`) |
| `banner.{info,success,warning,error}.{bg,border,text}` | Containers semânticos correspondentes + borda ≥ 3:1 | Novo (v1.1.0 — banners e alertas de tela) |
| `timer.bg.normal` | `color.highlight` | Novo (Cronômetro em estado normal) |
| `timer.text.normal` | `color.on-highlight` | Novo (Texto do Cronômetro normal) |
| `timer.bg.critical` | `color.error` | Novo (Cronômetro nos últimos 10 segundos) |
| `timer.text.critical` | `color.on-error` | Novo (Texto do Cronômetro crítico) |
| `timer.bg.calm` | `color.action` | Novo (v1.1.0 — preenchimento tranquilo do termômetro #50, ≥ 7,81:1) |
| `timer.radius.normal` | `radius.full` | Novo (Forma de pílula em contagem normal) |
| `timer.radius.critical` | `radius.md` | Novo (Forma em contagem crítica) |
| `quiz.option.bg` | `color.surface-container` | Adaptado (Alternativa de Quiz em repouso) |
| `quiz.option.border` | `color.outline` | Adaptado (Borda de Alternativa de Quiz) |
| `quiz.option.radius` | `radius.lg` (`20 dp`) | Adaptado (Raio expressivo para alternativas) |
| `quiz.option.radiusPressed` | `radius.md` (`16 dp`) | Adaptado (*Shape Morphing* ao pressionar alternativa) |
| `quiz.option.correct.bg` | `color.success` | Novo (Alternativa correta revelada) |
| `quiz.option.wrong.bg` | `color.error` | Novo (Alternativa incorreta selecionada) |
| `quiz.option.minHeight` | `space.container` (`56 dp`) | Adaptado (Alvo mínimo) |
| `key.size` | `space.2xl` (`48 dp`) | Novo (Largura e altura mínimas da tecla da Forca) |
| `key.radius` | `radius.md` (`16 dp`) | Novo (Raio padrão da tecla da Forca) |
| `key.radiusPressed` | `radius.sm` (`8 dp`) | Novo (*Shape Morphing* ao pressionar tecla da Forca) |
| `key.hit.bg` | `color.success` | Novo (Fundo de letra certa na Forca) |
| `key.miss.bg` | `color.error-container` | Novo (Fundo de letra errada na Forca) |
| `canvas.paperBg` | `color.canvas-paper` | Novo (v1.2.0 — fundo fixo de papel claro na Tela de Desenho) |
| `canvas.border` | `color.outline` | Novo (v1.2.0 — contorno da folha de desenho ≥ 4,35:1) |
| `canvas.radius` | `radius.lg` (`20 dp`) | Novo (v1.2.0 — cantos arredondados da folha de desenho) |
| `canvas.minHeight` | `space.3xl * 5` (`320 dp`) | Atualizado (v1.5.0 — piso mínimo da folha no cálculo responsivo `3:4`, respeitando a largura disponível em telas estreitas) |
| `canvas.logicalWidth` | `900` | Novo (v1.5.0 — largura lógica fixa do `viewBox` `3:4` sincronizado entre dispositivos) |
| `canvas.logicalHeight` | `1200` | Novo (v1.5.0 — altura lógica fixa do `viewBox` `3:4` sincronizado entre dispositivos) |
| `canvas.resizeHandle.minHeight` | `space.2xl` (`48 dp`) | Novo (v1.5.0 — alvo mínimo WCAG 2.1 AA da alça inferior de redimensionamento) |
| `canvas.resizeHandle.barWidth` | `space.2xl` (`48 dp`) | Novo (v1.5.0 — largura da barra indicadora da alça inferior) |
| `canvas.resizeHandle.barHeight` | `space.xs` (`4 dp`) | Novo (v1.5.0 — espessura da barra indicadora da alça inferior) |
| `canvas.resizeHandle.barRadius` | `radius.full` | Novo (v1.5.0 — raio da barra indicadora da alça inferior) |
| `canvas.resizeHandle.barColor` | `color.outline` | Novo (v1.5.0 — cor da barra indicadora em repouso) |
| `canvas.resizeHandle.barActiveColor` | `color.action` | Novo (v1.5.0 — cor da barra indicadora durante o arraste) |
| `canvas.resizeHandle.bg` | `color.surface-variant` | Novo (v1.5.0 — fundo da alça inferior em repouso) |
| `canvas.resizeHandle.bgActive` | `color.action-container` | Novo (v1.5.0 — fundo da alça inferior durante o arraste) |
| `canvas.resizeHandle.border` | `color.outline` | Novo (v1.5.0 — borda da alça inferior em repouso) |
| `canvas.resizeHandle.borderActive` | `color.action` | Novo (v1.5.0 — borda da alça inferior durante o arraste) |
| `canvas.resizeHandle.step` | `space.lg * 2` (`48 dp`) | Novo (v1.5.0 — incremento/decremento acessível da altura da folha) |
| `canvas.pen.ink` | `color.canvas-ink` | Novo (v1.2.0 — caneta Grafite 16,42:1 sobre `canvas.paperBg`) |
| `canvas.pen.white` | `color.canvas-white` | Novo (v1.4.0 — caneta Branca com borda `canvas.tool.border.default` no seletor) |
| `canvas.pen.purple` | `color.canvas-purple` | Novo (v1.2.0 — caneta Roxo 8,84:1 sobre `canvas.paperBg`) |
| `canvas.pen.coral` | `color.canvas-coral` | Novo (v1.2.0 — caneta Coral/Vermelho 4,90:1 sobre `canvas.paperBg`) |
| `canvas.pen.orange` | `color.canvas-orange` | Novo (v1.4.0 — caneta Laranja na Tela de Desenho) |
| `canvas.pen.yellow` | `color.canvas-yellow` | Novo (v1.4.0 — caneta Amarela com borda no seletor) |
| `canvas.pen.green` | `color.canvas-green` | Novo (v1.2.0 — caneta Verde 4,88:1 sobre `canvas.paperBg`) |
| `canvas.pen.blue` | `color.canvas-blue` | Novo (v1.4.0 — caneta Azul na Tela de Desenho) |
| `canvas.pen.pink` | `color.canvas-pink` | Novo (v1.4.0 — caneta Rosa na Tela de Desenho) |
| `canvas.pen.brown` | `color.canvas-brown` | Novo (v1.4.0 — caneta Marrom na Tela de Desenho) |
| `canvas.pen.onPen` | `color.canvas-paper` | Novo (v1.2.0 — ícone `check` sobre as cores escuras/saturadas) |
| `canvas.pen.onPenLight` | `color.canvas-ink` | Novo (v1.4.0 — ícone `check` sobre `white` e `yellow`, garantindo contraste >= 11:1) |
| `canvas.stroke.thin` | `space.xs` (`4 dp`) | Novo (v1.2.0 — traço fino na Tela de Desenho) |
| `canvas.stroke.medium` | `space.sm` (`8 dp`) | Novo (v1.4.0 — traço médio na Tela de Desenho) |
| `canvas.stroke.thick` | `space.xs * 3` (`12 dp`) | Atualizado (v1.4.0 — traço grosso na Tela de Desenho) |
| `canvas.stroke.xthick` | `space.md` (`16 dp`) | Novo (v1.4.0 — traço extra-grosso na Tela de Desenho) |
| `canvas.tool.size` | `space.2xl` (`48 dp`) | Novo (v1.2.0 — alvo mínimo dos seletores de cor/espessura) |
| `canvas.tool.radius` | `radius.full` | Novo (v1.2.0 — forma circular em repouso) |
| `canvas.tool.radiusSelected` | `radius.md` (`16 dp`) | Novo (v1.2.0 — *shape morphing* na seleção ativa) |
| `canvas.tool.border.default` | `color.outline` | Novo (v1.2.0 — borda da ferramenta em repouso) |
| `canvas.tool.border.selected` | `color.action` | Novo (v1.2.0 — borda de destaque da ferramenta ativa) |
| `canvas.tool.border.focus` | `color.focus` | Novo (v1.2.0 — anel externo de foco via teclado) |
| `guessFeed.maxHeight` | `space.3xl * 3` (`192 dp`) | Novo (v1.6.0 — altura máxima controlada do feed dedicado de palpites `UC12`) |
| `guessFeed.bg` | `color.surface-container` | Novo (v1.6.0 — fundo do container do feed de palpites) |
| `guessFeed.border` | `color.outline` | Novo (v1.6.0 — borda do container do feed de palpites) |
| `guessFeed.radius` | `radius.lg` (`20 dp`) | Novo (v1.6.0 — cantos arredondados do feed de palpites) |
| `guessFeed.padding` | `space.sm` (`8 dp`) | Novo (v1.6.0 — espaçamento interno do feed de palpites) |
| `guessFeed.gap` | `space.sm` (`8 dp`) | Novo (v1.6.0 — espaçamento vertical entre bolhas de palpites) |
| `guessFeed.bubble.commonBg` | `color.surface-variant` | Novo (v1.6.0 — fundo de bolha de palpite comum de colegas) |
| `guessFeed.bubble.commonBorder` | `color.outline` | Novo (v1.6.0 — borda de bolha de palpite comum) |
| `guessFeed.bubble.commonText` | `color.on-surface` | Novo (v1.6.0 — texto principal de palpite comum) |
| `guessFeed.bubble.commonAuthor` | `color.on-surface-muted` | Novo (v1.6.0 — apelido do autor em palpite comum) |
| `guessFeed.bubble.ownBg` | `color.action-container` | Novo (v1.6.0 — fundo de bolha de palpite do jogador local) |
| `guessFeed.bubble.ownBorder` | `color.action` | Novo (v1.6.0 — borda de bolha de palpite do jogador local) |
| `guessFeed.bubble.ownText` | `color.on-action-container` | Novo (v1.6.0 — texto de bolha de palpite do jogador local) |
| `guessFeed.bubble.ownAuthor` | `color.on-action-container` | Novo (v1.6.0 — apelido em bolha do jogador local) |
| `guessFeed.bubble.successBg` | `color.success-container` | Novo (v1.6.0 — fundo de bolha na variante `acerto`) |
| `guessFeed.bubble.successBorder` | `color.success` | Novo (v1.6.0 — borda de bolha na variante `acerto`) |
| `guessFeed.bubble.successText` | `color.on-success-container` | Novo (v1.6.0 — texto/ícone de bolha na variante `acerto`) |
| `guessFeed.bubble.warningBg` | `color.secondary-container` | Novo (v1.6.0 — fundo de bolha na variante `quase`) |
| `guessFeed.bubble.warningBorder` | `color.secondary` | Novo (v1.6.0 — borda de bolha na variante `quase`) |
| `guessFeed.bubble.warningText` | `color.on-secondary-container` | Novo (v1.6.0 — texto/ícone de bolha na variante `quase`) |
| `guessFeed.bubble.radius` | `radius.md` (`16 dp`) | Novo (v1.6.0 — raio padrão das bolhas do feed) |
| `navBar.bg` | `color.surface-container` | Herdado M3 Expressive (`ShortNavigationBar` *edge-to-edge*) |
| `navBar.indicatorBg` | `color.action-container` | Herdado M3 Expressive (Pílula ativa `56 × 32 dp`) |
| `podium.firstBg` | `color.highlight-container` | Novo (Destaque do 1º colocado no Pódio sem borda) |
| `podium.secondBg` | `color.action-container` | Novo (Coluna do 2º colocado no Pódio) |
| `podium.thirdBg` | `color.secondary-container` | Novo (Coluna do 3º colocado no Pódio) |
| `rankBadge.size`, `rankBadge.sizeCompact` | `48 dp` (`space.xl + space.md`) / `40 dp` (`space.xl + space.sm`) | Novo (v1.7.0 — forma da posição no Placar e nas listas dos jogos) |
| `rankBadge.shapes.first`, `.second`, `.third` | Sunny (`8` lobos, `0,1`), Cookie (`6`, `0,07`), Clover (`4`, `0,12`) | Novo (v1.7.0 — *Shape Library* M3 Expressive: `r(θ) = R · (1 + amplitude · cos(lobos · θ))`) |
| `rankBadge.otherBg`, `rankBadge.otherText` | `color.surface-variant` / `color.on-surface` | Novo (v1.7.0 — círculo do 4º lugar em diante; 1º–3º usam `podium.*BadgeBg`/`*BadgeText`) |
| `rankBadge.entryScale`, `rankBadge.entryRotationDeg`, `rankBadge.staggerStep` | `0,6`, `-45°`, `75 ms` (`motion.duration.short / 2`) | Novo (v1.7.0 — entrada com `spring.spatial`, de cima para baixo) |
| `rankBar.height`, `rankBar.radius` | `space.sm` (`8 dp`) / `radius.full` | Novo (v1.7.0 — barra de distância até o 1º) |
| `rankBar.track` | `color.surface-variant` | Novo (v1.7.0 — trilha da barra) |
| `rankBar.firstFill`, `.secondFill`, `.thirdFill`, `.otherFill` | `color.highlight-border`, `color.action`, `color.secondary`, `color.outline` | Novo (v1.7.0 — preenchimento por posição; o 1º usa a borda de destaque para contrastar com `card.bgHighlight`) |
| `splash.bg` | `color.action` (claro) / `color.surface` (escuro) | Novo (Fundo da tela de abertura animada) |
| `splash.ambientTop*`, `splash.ambientBottom*`, `splash.haloSize` | Formas orgânicas (`260`/`280 dp`) + halo (`210 dp`) | Novo (v1.2.0 — composição ambiente do storyboard Figma) |
| `splash.stageWidth`, `splash.stageHeight`, `splash.orbital*`, `splash.titleSize` | Palco (`260×192 dp`), orbitais (`52`/`48`/`34 dp`) e título (`40 dp`) | Novo (v1.2.0 — orbitais com rotação e escala M3 Spring) |
| `splash.displayDuration`, `splash.orbitDelay`, `splash.subtitleDelay`, `splash.fadeOutStart` | `2000 ms` total, orbitais em `350 ms`, subtítulo em `800 ms`, esmaecimento a partir de `1700 ms` | Novo (v1.2.0 — abertura animada de 2 segundos) |
| `backgroundPattern.strokeColor` | `color.on-surface` | Novo (`#186` — traço line-art monocromático do fundo lúdico `PlayfulBackground`, Opção 2) |
| `backgroundPattern.opacity` | `0.055` (claro) / `0.065` (escuro) | Novo (`#186` — opacidade calibrada mantendo contraste WCAG AA sobre `surface`) |
| `backgroundPattern.strokeWidth` | `1.25 dp` | Novo (`#186` — espessura delicada dos doodles estilo WhatsApp) |
| `backgroundPattern.tileSize` | `200 dp` | Novo (`#186` — dimensão do tile base em deslocamento de tijolo) |
| `backgroundPattern.baseTileSize` | `260 dp` | Novo (`#186` — espaço lógico base de desenho dos 18 doodles temáticos) |
| `backgroundPattern.patternSize` | `400 dp` | Novo (`#186` — dimensão `2×2` do módulo *seamless* repetido via GPU/CSS) |

---

## 4. Modo escuro automático (`useColorScheme` + `ThemeProvider`)

Na `v1.1.0`, o aplicativo acompanha automaticamente o tema do sistema operacional via `ThemeProvider` (em `src/app/_layout.tsx`) e o hook `useTheme()` (em `src/view/theme.ts`). Nenhum componente ou token de componente precisa mudar sua lógica — apenas os tokens semânticos trocam o ponteiro primitivo. Telas temáticas específicas (como a fase Noite do **Cidade Dorme**) podem envolver sua subárvore com `<ThemeProvider mode="dark">` sem importar `darkTokens` manualmente nos estilos.

---

## 5. Versão legível por máquina (W3C Design Tokens JSON)

```json
{
  "$schema": "https://tr.designtokens.org/format/",
  "primitive": {
    "color": {
      "purple-100": { "$value": "#EDE9FE", "$type": "color" },
      "purple-300": { "$value": "#D8B4FE", "$type": "color" },
      "purple-600": { "$value": "#5B21B6", "$type": "color" },
      "purple-700": { "$value": "#4C1D95", "$type": "color" },
      "purple-800": { "$value": "#3B0764", "$type": "color" },
      "purple-950": { "$value": "#2E1065", "$type": "color" },
      "coral-100": { "$value": "#FFEDD5", "$type": "color" },
      "coral-300": { "$value": "#FDBA74", "$type": "color" },
      "coral-700": { "$value": "#C2410C", "$type": "color" },
      "coral-800": { "$value": "#9A3412", "$type": "color" },
      "coral-950": { "$value": "#431407", "$type": "color" },
      "gold-100": { "$value": "#FEF9C3", "$type": "color" },
      "gold-400": { "$value": "#FACC15", "$type": "color" },
      "gold-700": { "$value": "#A16207", "$type": "color" },
      "gold-950": { "$value": "#422006", "$type": "color" },
      "green-100": { "$value": "#DCFCE7", "$type": "color" },
      "green-300": { "$value": "#86EFAC", "$type": "color" },
      "green-700": { "$value": "#15803D", "$type": "color" },
      "green-950": { "$value": "#052E16", "$type": "color" },
      "red-100": { "$value": "#FEE2E2", "$type": "color" },
      "red-300": { "$value": "#FCA5A5", "$type": "color" },
      "red-700": { "$value": "#B91C1C", "$type": "color" },
      "red-950": { "$value": "#450A0A", "$type": "color" },
      "orange-600": { "$value": "#EA580C", "$type": "color" },
      "blue-700": { "$value": "#1D4ED8", "$type": "color" },
      "pink-600": { "$value": "#DB2777", "$type": "color" },
      "brown-800": { "$value": "#92400E", "$type": "color" },
      "neutral-0": { "$value": "#FFFFFF", "$type": "color" },
      "neutral-50": { "$value": "#FDF8FF", "$type": "color" },
      "neutral-100": { "$value": "#F3EDF7", "$type": "color" },
      "neutral-200": { "$value": "#E6E0E9", "$type": "color" },
      "neutral-300": { "$value": "#CAC4D0", "$type": "color" },
      "neutral-400": { "$value": "#938F99", "$type": "color" },
      "neutral-500": { "$value": "#79747E", "$type": "color" },
      "neutral-600": { "$value": "#49454F", "$type": "color" },
      "neutral-800": { "$value": "#2B2930", "$type": "color" },
      "neutral-900": { "$value": "#1D1B20", "$type": "color" },
      "neutral-950": { "$value": "#141218", "$type": "color" }
    }
  },
  "semantic": {
    "color": {
      "outline": {
        "$type": "color",
        "$value": "{primitive.color.neutral-500}",
        "$extensions": { "mode": { "dark": "{primitive.color.neutral-400}" } }
      },
      "highlight-border": {
        "$type": "color",
        "$value": "{primitive.color.gold-700}",
        "$extensions": { "mode": { "dark": "{primitive.color.gold-400}" } }
      },
      "focus": {
        "$type": "color",
        "$value": "{primitive.color.neutral-900}",
        "$extensions": { "mode": { "dark": "{primitive.color.neutral-200}" } }
      },
      "focus-offset": {
        "$type": "color",
        "$value": "{primitive.color.neutral-50}",
        "$extensions": { "mode": { "dark": "{primitive.color.neutral-950}" } }
      },
      "disabled-text": {
        "$type": "color",
        "$value": "{primitive.color.neutral-600}",
        "$extensions": { "mode": { "dark": "{primitive.color.neutral-400}" } }
      },
      "canvas-paper": {
        "$type": "color",
        "$value": "{primitive.color.neutral-50}",
        "$extensions": { "mode": { "dark": "{primitive.color.neutral-50}" } }
      },
      "canvas-ink": {
        "$type": "color",
        "$value": "{primitive.color.neutral-900}",
        "$extensions": { "mode": { "dark": "{primitive.color.neutral-900}" } }
      },
      "canvas-white": {
        "$type": "color",
        "$value": "{primitive.color.neutral-0}",
        "$extensions": { "mode": { "dark": "{primitive.color.neutral-0}" } }
      },
      "canvas-purple": {
        "$type": "color",
        "$value": "{primitive.color.purple-600}",
        "$extensions": { "mode": { "dark": "{primitive.color.purple-600}" } }
      },
      "canvas-coral": {
        "$type": "color",
        "$value": "{primitive.color.coral-700}",
        "$extensions": { "mode": { "dark": "{primitive.color.coral-700}" } }
      },
      "canvas-orange": {
        "$type": "color",
        "$value": "{primitive.color.orange-600}",
        "$extensions": { "mode": { "dark": "{primitive.color.orange-600}" } }
      },
      "canvas-yellow": {
        "$type": "color",
        "$value": "{primitive.color.gold-400}",
        "$extensions": { "mode": { "dark": "{primitive.color.gold-400}" } }
      },
      "canvas-green": {
        "$type": "color",
        "$value": "{primitive.color.green-700}",
        "$extensions": { "mode": { "dark": "{primitive.color.green-700}" } }
      },
      "canvas-blue": {
        "$type": "color",
        "$value": "{primitive.color.blue-700}",
        "$extensions": { "mode": { "dark": "{primitive.color.blue-700}" } }
      },
      "canvas-pink": {
        "$type": "color",
        "$value": "{primitive.color.pink-600}",
        "$extensions": { "mode": { "dark": "{primitive.color.pink-600}" } }
      },
      "canvas-brown": {
        "$type": "color",
        "$value": "{primitive.color.brown-800}",
        "$extensions": { "mode": { "dark": "{primitive.color.brown-800}" } }
      }
    }
  }
}
```
