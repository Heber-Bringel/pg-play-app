import {
  tokens,
  darkTokens,
  createTokens,
  color,
  space,
  radius,
  font,
  border,
  icon,
  typography,
  elevation,
  motion,
  layout,
  button,
  input,
  card,
  chip,
  option,
  tag,
  banner,
  timer,
  quiz,
  key,
  canvas,
  guessFeed,
  navBar,
  podium,
  rankBadge,
  rankBar,
  splash,
  backgroundPattern,
} from '@/view/theme';

function relativeLuminance(hex: string): number {
  const [r, g, b] = [1, 3, 5]
    .map((index) => parseInt(hex.slice(index, index + 2), 16) / 255)
    .map((channel) =>
      channel <= 0.03928
        ? channel / 12.92
        : Math.pow((channel + 0.055) / 1.055, 2.4)
    );
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(hexA: string, hexB: string): number {
  const l1 = Math.max(relativeLuminance(hexA), relativeLuminance(hexB));
  const l2 = Math.min(relativeLuminance(hexA), relativeLuminance(hexB));
  return (l1 + 0.05) / (l2 + 0.05);
}

function alphaBlend(fgHex: string, bgHex: string, alpha: number): string {
  const channels = [1, 3, 5].map((index) => {
    const fg = parseInt(fgHex.slice(index, index + 2), 16);
    const bg = parseInt(bgHex.slice(index, index + 2), 16);
    return Math.round(fg * alpha + bg * (1 - alpha))
      .toString(16)
      .padStart(2, '0');
  });
  return `#${channels.join('')}`;
}

describe('Sistema de Design PG Play Expressive v1.1.0 - Tokens (02-tokens.md)', () => {
  it('deve resolver tokens semânticos corretamente no modo claro (padrão)', () => {
    const defaultTheme = createTokens();
    expect(defaultTheme.mode).toBe('light');
    expect(tokens.semantic.color.action).toBe('#5B21B6');
    expect(tokens.semantic.color.onAction).toBe('#FFFFFF');
    expect(tokens.semantic.color.secondary).toBe('#C2410C');
    expect(tokens.semantic.color.highlight).toBe('#FACC15');
    expect(tokens.semantic.color.highlightBorder).toBe('#A16207');
    expect(tokens.semantic.color.surface).toBe('#FDF8FF');
    expect(tokens.semantic.color.outline).toBe('#79747E');
    expect(tokens.semantic.color.focus).toBe('#1D1B20');
    expect(tokens.semantic.color.focusOffset).toBe('#FDF8FF');
    expect(tokens.semantic.color.disabledText).toBe('#49454F');
    expect(tokens.semantic.color.success).toBe('#15803D');
    expect(tokens.semantic.color.error).toBe('#B91C1C');
  });

  it('deve resolver tokens semânticos corretamente no modo escuro sem alterar a estrutura de componente', () => {
    expect(darkTokens.mode).toBe('dark');
    expect(darkTokens.semantic.color.action).toBe('#D8B4FE');
    expect(darkTokens.semantic.color.onAction).toBe('#2E1065');
    expect(darkTokens.semantic.color.secondary).toBe('#FDBA74');
    expect(darkTokens.semantic.color.surface).toBe('#141218');
    expect(darkTokens.semantic.color.outline).toBe('#938F99');
    expect(darkTokens.semantic.color.focus).toBe('#E6E0E9');
    expect(darkTokens.semantic.color.focusOffset).toBe('#141218');
    expect(darkTokens.semantic.color.disabledText).toBe('#938F99');
    expect(darkTokens.semantic.color.success).toBe('#86EFAC');
    expect(darkTokens.semantic.color.error).toBe('#FCA5A5');
    expect(darkTokens.semantic.color.highlight).toBe('#FACC15');
    expect(darkTokens.semantic.color.highlightBorder).toBe('#FACC15');
    expect(darkTokens.component.button.bg).toBe('#D8B4FE');
    expect(darkTokens.component.button.jumbo.height).toBe(64);
  });

  it('deve mapear tipografia exclusivamente em Plus Jakarta Sans com peso explícito e font.tag de 14dp', () => {
    expect(font.display.family).toBe('PlusJakartaSans_800ExtraBold');
    expect(font.title.family).toBe('PlusJakartaSans_800ExtraBold');
    expect(font.subtitle.family).toBe('PlusJakartaSans_700Bold');
    expect(font.body.family).toBe('PlusJakartaSans_400Regular');
    expect(font.label.family).toBe('PlusJakartaSans_700Bold');
    expect(font.tag).toEqual({
      family: 'PlusJakartaSans_700Bold',
      size: 14,
      weight: '700',
      lineHeight: 18,
    });
    expect(font.caption.family).toBe('PlusJakartaSans_700Bold');
  });

  it('deve evitar faux-bold na Web mantendo weight 400 e preservar pesos explícitos no nativo (#136)', () => {
    const webLight = createTokens('light', 'web');
    const webDark = createTokens('dark', 'web');
    const nativeLight = createTokens('light', 'android');

    for (const scale of ['display', 'title', 'subtitle', 'body', 'label', 'tag', 'caption'] as const) {
      expect(webLight.semantic.font[scale].weight).toBe('400');
      expect(webDark.semantic.font[scale].weight).toBe('400');
    }

    expect(nativeLight.semantic.font.display.weight).toBe('800');
    expect(nativeLight.semantic.font.title.weight).toBe('800');
    expect(nativeLight.semantic.font.subtitle.weight).toBe('700');
    expect(nativeLight.semantic.font.body.weight).toBe('400');
    expect(nativeLight.semantic.font.label.weight).toBe('700');
    expect(nativeLight.semantic.font.tag.weight).toBe('700');
    expect(nativeLight.semantic.font.caption.weight).toBe('700');
  });

  it('não deve manter aliases duplicados em space ou tokens de componente', () => {
    expect('xxl' in space).toBe(false);
    expect('xxxl' in space).toBe(false);
    expect('jumboHeight' in button).toBe(false);
    expect('bgNormal' in timer).toBe(false);
    expect('bgCritical' in timer).toBe(false);
    expect('textNormal' in timer).toBe(false);
    expect('radiusNormal' in timer).toBe(false);
    expect('optionBg' in quiz).toBe(false);
    expect('optionBorder' in quiz).toBe(false);
    expect('optionRadius' in quiz).toBe(false);
    expect('hitBg' in key).toBe(false);
    expect('missBg' in key).toBe(false);
  });

  it('deve exportar submódulos semânticos e de componente completos', () => {
    expect(color.action).toBe('#5B21B6');
    expect(space.xs).toBe(4);
    expect(space.sm).toBe(8);
    expect(space.md).toBe(16);
    expect(space.lg).toBe(24);
    expect(space.xl).toBe(32);
    expect(space['2xl']).toBe(48);
    expect(space.container).toBe(56);
    expect(space['3xl']).toBe(64);
    expect(radius.full).toBe(9999);
    expect(border.thin).toBe(2);
    expect(border.focus).toBe(3);
    expect(icon.md).toBe(24);
    expect(typography.maxScale).toBe(1.5);
    expect(elevation.card).toBe(4);
    expect(motion.duration.short).toBe(150);
    expect(motion.scale).toEqual({
      rest: 1,
      pressed: 0.96,
      pressedSubtle: 0.98,
    });
    expect(motion.morphCeiling).toBe(32);
    expect(darkTokens.semantic.motion.scale).toEqual(motion.scale);
    expect(darkTokens.semantic.motion.morphCeiling).toBe(32);
    expect(layout.maxContentWidth).toBe(560);
    expect(layout.maxContentWidth % 8).toBe(0);
    expect(layout.modalMaxWidth).toBe(448);
    expect(layout.modalMaxWidth % 8).toBe(0);
    expect(layout.safeBottomGap).toBe(space.md);
    expect(layout.safeBottomGap).toBe(16);
    expect(tokens.semantic.layout).toEqual({
      maxContentWidth: 560,
      modalMaxWidth: 448,
      safeBottomGap: 16,
    });
    expect(darkTokens.semantic.layout).toEqual({
      maxContentWidth: 560,
      modalMaxWidth: 448,
      safeBottomGap: 16,
    });
    expect(button.minHeight).toBe(48);
    expect(button.iconSize).toBe(48);
    expect(button.jumbo.height).toBe(64);
    expect(input.minHeight).toBe(56);
    expect(card.radius).toBe(28);
    expect(card.radiusPressed).toBe(16);
    expect(darkTokens.component.card.radiusPressed).toBe(16);
    expect(card.borderLeader).toBe('#A16207');
    expect(card.bgSuccess).toBe(color.successContainer);
    expect(card.borderSuccess).toBe(color.success);
    expect(card.borderError).toBe(color.error);
    expect(darkTokens.component.card.borderError).toBe(darkTokens.semantic.color.error);
    expect(card.bgHighlight).toBe(color.highlightContainer);
    expect(card.borderHighlight).toBe(color.highlightBorder);
    expect(chip.border.default).toBe(color.outline);
    expect(chip.border.selected).toBe(color.action);
    expect(option.border.default).toBe(color.outline);
    expect(option.minHeight).toBe(56);
    expect(tag.neutral.border).toBe(color.outline);
    expect(banner.error.border).toBe(color.error);
    expect(timer.bg.normal).toBe('#FACC15');
    expect(timer.bg.critical).toBe('#B91C1C');
    expect(timer.bg.calm).toBe('#5B21B6');
    expect(timer.radius.normal).toBe(9999);
    expect(quiz.option.radius).toBe(20);
    expect(quiz.option.radiusPressed).toBe(16);
    expect(darkTokens.component.quiz.option.radiusPressed).toBe(16);
    expect(quiz.option.bg).toBe('#FFFFFF');
    expect(key.size).toBe(48);
    expect(key.radiusPressed).toBe(8);
    expect(darkTokens.component.key.radiusPressed).toBe(8);
    expect(key.hit.bg).toBe('#15803D');
    expect(canvas.paperBg).toBe('#FDF8FF');
    expect(canvas.minHeight).toBe(320);
    expect(canvas.logicalWidth).toBe(900);
    expect(canvas.logicalHeight).toBe(1200);
    expect(canvas.resizeHandle.minHeight).toBe(48);
    expect(canvas.resizeHandle.barWidth).toBe(48);
    expect(canvas.resizeHandle.barHeight).toBe(4);
    expect(canvas.resizeHandle.barRadius).toBe(9999);
    expect(canvas.resizeHandle.barColor).toBe(color.outline);
    expect(canvas.resizeHandle.barActiveColor).toBe(color.action);
    expect(canvas.resizeHandle.bg).toBe(color.surfaceVariant);
    expect(canvas.resizeHandle.bgActive).toBe(color.actionContainer);
    expect(canvas.resizeHandle.border).toBe(color.outline);
    expect(canvas.resizeHandle.borderActive).toBe(color.action);
    expect(canvas.resizeHandle.step).toBe(48);
    expect(canvas.radius).toBe(20);
    expect(canvas.pen.ink).toBe('#1D1B20');
    expect(canvas.pen.white).toBe('#FFFFFF');
    expect(canvas.pen.purple).toBe('#5B21B6');
    expect(canvas.pen.coral).toBe('#C2410C');
    expect(canvas.pen.orange).toBe('#EA580C');
    expect(canvas.pen.yellow).toBe('#FACC15');
    expect(canvas.pen.green).toBe('#15803D');
    expect(canvas.pen.blue).toBe('#1D4ED8');
    expect(canvas.pen.pink).toBe('#DB2777');
    expect(canvas.pen.brown).toBe('#92400E');
    expect(canvas.pen.onPen).toBe('#FDF8FF');
    expect(canvas.pen.onPenLight).toBe('#1D1B20');
    expect(canvas.stroke.thin).toBe(4);
    expect(canvas.stroke.medium).toBe(8);
    expect(canvas.stroke.thick).toBe(12);
    expect(canvas.stroke.xthick).toBe(16);
    expect(canvas.tool.size).toBe(48);
    expect(canvas.tool.radius).toBe(9999);
    expect(canvas.tool.radiusSelected).toBe(16);
    expect(guessFeed.maxHeight).toBe(192);
    expect(guessFeed.bg).toBe(color.surfaceContainer);
    expect(guessFeed.border).toBe(color.outline);
    expect(guessFeed.radius).toBe(20);
    expect(guessFeed.padding).toBe(8);
    expect(guessFeed.gap).toBe(8);
    expect(guessFeed.bubble.commonBg).toBe(color.surfaceVariant);
    expect(guessFeed.bubble.ownBg).toBe(color.actionContainer);
    expect(guessFeed.bubble.successBg).toBe(color.successContainer);
    expect(guessFeed.bubble.warningBg).toBe(color.secondaryContainer);
    expect(guessFeed.bubble.radius).toBe(16);
    expect(navBar.itemMinHeight).toBe(48);
    expect(navBar.indicatorWidth).toBe(56);
    expect(navBar.indicatorHeight).toBe(32);
    expect(podium.firstMinHeight).toBe(192);
    expect(podium.secondMinHeight).toBe(152);
    expect(podium.thirdMinHeight).toBe(128);
    expect(rankBadge.size).toBe(48);
    expect(rankBadge.sizeCompact).toBe(40);
    expect(rankBadge.shapes.first).toEqual({ lobes: 8, amplitude: 0.1 });
    expect(rankBadge.shapes.second).toEqual({ lobes: 6, amplitude: 0.07 });
    expect(rankBadge.shapes.third).toEqual({ lobes: 4, amplitude: 0.12 });
    expect(rankBadge.otherBg).toBe(color.surfaceVariant);
    expect(rankBadge.staggerStep).toBe(75);
    expect(rankBar.height).toBe(8);
    expect(rankBar.track).toBe(color.surfaceVariant);
    expect(rankBar.firstFill).toBe(color.highlightBorder);
    expect(rankBar.secondFill).toBe(color.action);
    expect(rankBar.thirdFill).toBe(color.secondary);
    expect(rankBar.otherFill).toBe(color.outline);
    expect(splash.bg).toBe('#5B21B6');
    expect(darkTokens.component.splash.bg).toBe('#141218');
    expect(splash.ambientTopSize).toBe(260);
    expect(splash.haloSize).toBe(210);
    expect(splash.orbitalSparkleBg).toBe(color.actionContainer);
    expect(splash.titleSize).toBe(40);
    expect(splash.displayDuration).toBe(2000);
    expect(splash.orbitDelay).toBe(350);
    expect(splash.subtitleDelay).toBe(800);
    expect(splash.fadeOutStart).toBe(1700);
    expect(backgroundPattern).toEqual({
      strokeColor: color.onSurface,
      opacity: 0.055,
      strokeWidth: 1.25,
      tileSize: 200,
      baseTileSize: 260,
      patternSize: 400,
    });
    expect(darkTokens.component.backgroundPattern).toEqual({
      strokeColor: darkTokens.semantic.color.onSurface,
      opacity: 0.065,
      strokeWidth: 1.25,
      tileSize: 200,
      baseTileSize: 260,
      patternSize: 400,
    });
  });

  it('deve cumprir WCAG 1.4.11 (>= 3:1) em contornos/componentes e >= 4,5:1 em textos nos modos claro e escuro', () => {
    for (const theme of [tokens, darkTokens]) {
      const c = theme.semantic.color;
      expect(contrastRatio(c.outline, c.surface)).toBeGreaterThanOrEqual(3);
      expect(contrastRatio(c.outline, c.surfaceContainer)).toBeGreaterThanOrEqual(3);
      expect(contrastRatio(c.outline, c.surfaceVariant)).toBeGreaterThanOrEqual(3);
      expect(contrastRatio(c.highlightBorder, c.surface)).toBeGreaterThanOrEqual(3);
      expect(contrastRatio(c.highlightBorder, c.surfaceContainer)).toBeGreaterThanOrEqual(3);
      expect(contrastRatio(c.focus, c.focusOffset)).toBeGreaterThanOrEqual(14);
      expect(contrastRatio(c.disabledText, c.disabledBg)).toBeGreaterThanOrEqual(4.5);
      expect(
        contrastRatio(theme.component.timer.bg.calm, c.surfaceVariant)
      ).toBeGreaterThanOrEqual(3);

      const tones = [
        'neutral',
        'action',
        'secondary',
        'success',
        'error',
        'highlight',
      ] as const;
      for (const tone of tones) {
        const tagPalette = theme.component.tag[tone];
        expect(contrastRatio(tagPalette.text, tagPalette.bg)).toBeGreaterThanOrEqual(4.5);
        expect(
          contrastRatio(tagPalette.border, c.surfaceContainer)
        ).toBeGreaterThanOrEqual(3);
      }

      const canvasPalette = theme.component.canvas;
      expect(canvasPalette.paperBg).toBe('#FDF8FF');
      expect(canvasPalette.minHeight).toBe(320);
      expect(canvasPalette.logicalWidth).toBe(900);
      expect(canvasPalette.logicalHeight).toBe(1200);
      expect(canvasPalette.resizeHandle.minHeight).toBe(48);
      expect(canvasPalette.resizeHandle.step).toBe(48);
      expect(
        contrastRatio(
          canvasPalette.resizeHandle.barColor,
          canvasPalette.resizeHandle.bg
        )
      ).toBeGreaterThanOrEqual(3);
      expect(
        contrastRatio(
          canvasPalette.resizeHandle.barActiveColor,
          canvasPalette.resizeHandle.bgActive
        )
      ).toBeGreaterThanOrEqual(3);
      expect(contrastRatio(canvasPalette.border, canvasPalette.paperBg)).toBeGreaterThanOrEqual(3);
      for (const penColor of [
        canvasPalette.pen.ink,
        canvasPalette.pen.purple,
        canvasPalette.pen.coral,
        canvasPalette.pen.green,
        canvasPalette.pen.blue,
        canvasPalette.pen.brown,
      ]) {
        expect(contrastRatio(penColor, canvasPalette.paperBg)).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(canvasPalette.pen.onPen, penColor)).toBeGreaterThanOrEqual(4.5);
      }
      for (const graphicPenColor of [
        canvasPalette.pen.orange,
        canvasPalette.pen.pink,
      ]) {
        expect(
          contrastRatio(graphicPenColor, canvasPalette.paperBg)
        ).toBeGreaterThanOrEqual(3);
      }
      for (const lightPenColor of [
        canvasPalette.pen.white,
        canvasPalette.pen.yellow,
      ]) {
        expect(
          contrastRatio(canvasPalette.pen.onPenLight, lightPenColor)
        ).toBeGreaterThanOrEqual(11);
      }

      const feedPalette = theme.component.guessFeed;
      expect(feedPalette.maxHeight).toBe(192);
      expect(contrastRatio(feedPalette.border, feedPalette.bg)).toBeGreaterThanOrEqual(3);
      expect(
        contrastRatio(feedPalette.bubble.commonText, feedPalette.bubble.commonBg)
      ).toBeGreaterThanOrEqual(4.5);
      expect(
        contrastRatio(feedPalette.bubble.commonAuthor, feedPalette.bubble.commonBg)
      ).toBeGreaterThanOrEqual(4.5);
      expect(
        contrastRatio(feedPalette.bubble.ownText, feedPalette.bubble.ownBg)
      ).toBeGreaterThanOrEqual(4.5);
      expect(
        contrastRatio(feedPalette.bubble.successText, feedPalette.bubble.successBg)
      ).toBeGreaterThanOrEqual(4.5);
      expect(
        contrastRatio(feedPalette.bubble.warningText, feedPalette.bubble.warningBg)
      ).toBeGreaterThanOrEqual(4.5);

      const compactBtn = theme.component.button.compact;
      expect(compactBtn.minHeight).toBe(40);
      expect(compactBtn.paddingHorizontal).toBe(12);
      expect(compactBtn.hitSlop).toBe(4);
      expect(compactBtn.minHeight + compactBtn.hitSlop * 2).toBeGreaterThanOrEqual(48);

      const compactChip = theme.component.chip.compact;
      expect(compactChip.minHeight).toBe(40);
      expect(compactChip.minWidth).toBe(48);
      expect(compactChip.paddingHorizontal).toBe(12);
      expect(compactChip.paddingVertical).toBe(4);
      expect(compactChip.hitSlop).toBe(4);
      expect(compactChip.minHeight + compactChip.hitSlop * 2).toBeGreaterThanOrEqual(48);

      const bgPattern = theme.component.backgroundPattern;
      const blendedBg = alphaBlend(bgPattern.strokeColor, c.surface, bgPattern.opacity);
      expect(contrastRatio(c.onSurface, blendedBg)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(c.onSurfaceMuted, blendedBg)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(c.outline, blendedBg)).toBeGreaterThanOrEqual(3);

      const cardTokens = theme.component.card;
      expect(cardTokens.borderSuccess).toBe(theme.semantic.color.success);
      expect(cardTokens.borderError).toBe(theme.semantic.color.error);
      expect(
        contrastRatio(cardTokens.borderSuccess, cardTokens.bg)
      ).toBeGreaterThanOrEqual(3);
      expect(
        contrastRatio(cardTokens.borderError, cardTokens.bg)
      ).toBeGreaterThanOrEqual(3);
    }
  });
});
