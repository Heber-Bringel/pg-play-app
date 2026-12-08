# Roleta Expressiva da Adedonha (AdedonhaLetterReel)

Rolo de caça-níquel **deitado** que sorteia visualmente a letra da rodada da *Adedonha Bíblica* (`UC08`, `RF21`, issue `#209`). A letra vem do servidor (`room.currentLetter`); o rolo é só a apresentação, igual para todos os jogadores.

## Quando usar

- No início de cada rodada da Adedonha (uma vez por `rodada:letra`), dentro do **modal** *"Sorteando a letra..."* da `AdedonhaFillingSection`, aberto por cima da tela.

## Quando não usar

- Para sortear itens que não sejam letras únicas, ou fora do início da rodada.

## Anatomia

| Parte | Tokens |
| --- | --- |
| Modal *"Sorteando a letra..."* | `Modal` transparente + `SafeModalContainer` (`variant="dialog"`, fundo `color.scrim`); card com `banner.info.bg` / `banner.info.border` / `banner.info.text`, `banner.radius`, `border.thin`, `elevation.card`, largura até `layout.modalMaxWidth`, padding `space.lg` × `space.sm`, título `font.subtitle` |
| Janela (5 peças visíveis) | largura até `5 × (space.container + space.sm) − space.sm + 2 × border.focus` (`318 dp`), encolhe em telas estreitas e se centraliza pela largura medida (`onLayout`); `overflow: hidden` |
| Peça | `space.container` (`56 dp`), `radius.md`, `border.thin` + `color.outline`, fundo `color.surfaceContainer`, letra `font.title` em `color.onSurface` |
| Moldura central (fixa) | `border.focus` (`3 dp`) em `color.action`, raio `radius.md + border.focus` |

## Movimento

| Fase | Duração / mola |
| --- | --- |
| Modal abre (fundo escurece em `fade`) e o card entra | `motion.spring.effects` (opacidade) e escala `motion.scale.pressed → rest` |
| Rolo corre de lado por 2 voltas das letras da rodada | `4 × motion.duration.long` (`2,4 s`), curva *emphasized decelerate* `cubic-bezier(0.05, 0.7, 0.1, 1)`, passando `space.lg` do ponto |
| Trava na letra sorteada | `motion.spring.spatial` |
| Pulso da peça sorteada | escala `1 → 1,15 → 1` com `motion.spring.spatial` |
| Modal fecha e a letra "cai" no selo LETRA | após `motion.duration.medium`; `translateY −space.xl → 0` e escala `1,35 → 1` com `motion.spring.spatial` |

Protótipo animado: Figma `pg-play-app`, página *18 · Issue #209 · Adedonha · Roleta caça-níquel*.

## Acessibilidade

- O modal é `accessibilityViewIsModal` e não fecha pelo botão voltar (termina sozinho em ~3 s).
- O rolo é anunciado uma vez como *"Sorteando a letra da rodada"*; as peças ficam ocultas do leitor de tela.
- O selo LETRA anuncia *"Letra da rodada: aguardando a roleta"* durante o sorteio e *"Letra sorteada: X"* ao final (`accessibilityLiveRegion="polite"`).
- **Reduzir movimento (`RNF09`):** sem rolo e sem queda — a letra aparece direto no selo.

## Faça e evite

- **Faça:** passar as letras disponíveis da rodada (`availableLetters`); a letra sorteada entra no rolo mesmo que não esteja na lista.
- **Evite:** usar o rolo para decidir a letra — a decisão é sempre do servidor/caso de uso.
