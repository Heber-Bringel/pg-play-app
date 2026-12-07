# Fundo Lúdico (`PlayfulBackground`)

Origem no sistema base: Material 3 Expressive (*Expressive Shapes & Organic Framing*). Situação: **Adaptado** (`#186`). Motivo da adaptação: criação de textura geométrica e orgânica sutil com as formas características do PG PLAY para reforçar a identidade social do grupo sem prejudicar a leitura à distância (`RNF04`) nem o contraste dos textos e cards (`RNF06`).

## Quando usar

- Aplicado **globalmente e de forma automática em todas as telas do aplicativo** (via `FadeThroughView`, retornos antecipados de erro e container Dia/Noite do *Cidade Dorme*).
- **Sem opção de desativar:** faz parte permanente da identidade visual de superfície (`color.surface`) do **PG Play Expressive**.

## Quando não usar

- Dentro de cards (`GameCard`, `QuizQuestionCard`), modais (`ConfirmModal`, `SafeModalContainer`) ou barras de navegação (`ShortNavigationBar`), que permanecem sobre superfícies limpas (`surfaceContainer` / `surfaceVariant`).

## Anatomia e Composição

1. **Superfície base:** `semantic.color.surface` (`#FDF8FF` no claro e `#141218` no escuro), acompanhando automaticamente o `ThemeProvider` (inclusive na transição Dia/Noite do *Cidade Dorme*).
2. **Formas nas extremidades (`viewBox="0 0 400 840"`):** bolha orgânica no canto superior direito (`backgroundPattern.primaryColor`), arco/anel de contorno no topo esquerdo (`backgroundPattern.outlineColor`), estrelas arredondadas de 4 pontas M3 (*sparkle*, `backgroundPattern.highlightColor` e `backgroundPattern.primaryColor`), pílula inclinada lateral e forma orgânica na base esquerda (`backgroundPattern.secondaryColor`), preservando o miolo limpo para leitura dos cards.

## Tokens Utilizados

| Token (`component.backgroundPattern`) | Claro | Escuro | Finalidade |
| :--- | :--- | :--- | :--- |
| `primaryColor` / `primaryOpacity` | `color.action` (`0.06`) | `color.action` (`0.09`) | Bolha orgânica superior e estrela inferior |
| `secondaryColor` / `secondaryOpacity` | `color.secondary` (`0.055`) | `color.secondary` (`0.08`) | Pílula lateral e onda orgânica inferior |
| `highlightColor` / `highlightOpacity` | `color.highlight` (`0.08`) | `color.highlight` (`0.07`) | Estrela superior e elipse sutil |
| `outlineColor` / `strokeOpacity` | `color.outline` (`0.08`) | `color.outline` (`0.10`) | Anel superior e arco inferior |
| `strokeWidth` | `border.thin` (`2 dp`) | `border.thin` (`2 dp`) | Espessura dos contornos decorativos |
| `viewBox` | `'0 0 400 840'` | `'0 0 400 840'` | Caixa de coordenadas do `<Svg>` |

## Acessibilidade e Contraste (WCAG 2.1 AA)

- **Puramente decorativo:** o `<Svg>` raiz declara `pointerEvents="none"`, `accessible={false}`, `accessibilityElementsHidden={true}` e `importantForAccessibility="no-hide-descendants"` para nunca interceptar toques, rolagem ou leitores de tela (*TalkBack*/*VoiceOver*).
- **Contraste preservado:** a composição por transparência (*alpha blending*) de qualquer forma sobre `color.surface` mantém `>= 4,5:1` para `onSurface` e `onSurfaceMuted` e `>= 3,0:1` para `outline` em ambos os modos (Claro e Escuro).
