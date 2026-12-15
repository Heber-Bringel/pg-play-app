import React from 'react';
import { Platform, StyleSheet, Text } from 'react-native';
import { render, screen } from '@testing-library/react-native';
import { FadeThroughView } from '@/view/components/fadeThroughView';
import { PlayfulBackground } from '@/view/components/playfulBackground';
import { darkTokens, ThemeProvider, tokens } from '@/view/theme';

describe('PlayfulBackground — padrão doodles estilo WhatsApp para PG PLAY (#186 · Opção 2)', () => {
  const originalPlatformOs = Platform.OS;

  afterEach(() => {
    Platform.OS = originalPlatformOs;
  });

  it('no nativo renderiza 1 único Image com resizeMode="repeat", tokens claros e acessibilidade oculta', async () => {
    Platform.OS = 'ios';
    await render(<PlayfulBackground />);

    // Oculto para leitores de tela na árvore padrão de acessibilidade
    expect(screen.queryByTestId('playful-background')).toBeNull();

    const image = screen.getByTestId('playful-background', {
      includeHiddenElements: true,
    });
    expect(image.type).toBe('Image');
    expect(image.props.resizeMode).toBe('repeat');
    expect(image.props.fadeDuration).toBe(0);
    expect(image.props.pointerEvents).toBe('none');
    expect(image.props.accessible).toBe(false);
    expect(image.props.accessibilityElementsHidden).toBe(true);
    expect(image.props.importantForAccessibility).toBe('no-hide-descendants');

    const flatStyle = StyleSheet.flatten(image.props.style);
    expect(flatStyle).toMatchObject({
      position: 'absolute',
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
      width: '100%',
      height: '100%',
      tintColor: tokens.component.backgroundPattern.strokeColor,
      opacity: tokens.component.backgroundPattern.opacity,
    });
  });

  it('adapta tintColor e opacity automaticamente ao modo Escuro (themeMode="dark" e ThemeProvider)', async () => {
    Platform.OS = 'ios';
    await render(<PlayfulBackground themeMode="dark" />);
    const darkImage = screen.getByTestId('playful-background', {
      includeHiddenElements: true,
    });
    expect(StyleSheet.flatten(darkImage.props.style)).toMatchObject({
      tintColor: darkTokens.component.backgroundPattern.strokeColor,
      opacity: darkTokens.component.backgroundPattern.opacity,
    });

    await render(
      <ThemeProvider mode="dark">
        <PlayfulBackground />
      </ThemeProvider>
    );
    const providerImage = screen.getByTestId('playful-background', {
      includeHiddenElements: true,
    });
    expect(StyleSheet.flatten(providerImage.props.style)).toMatchObject({
      tintColor: darkTokens.component.backgroundPattern.strokeColor,
      opacity: darkTokens.component.backgroundPattern.opacity,
    });
  });

  it('na Web renderiza 1 única View com backgroundImage SVG repetido e sem props nativas inválidas no DOM', async () => {
    Platform.OS = 'web';
    await render(<PlayfulBackground />);

    const webBg = screen.getByTestId('playful-background', {
      includeHiddenElements: true,
    });
    expect(webBg.type).toBe('View');
    expect(webBg.props.pointerEvents).toBe('none');
    expect(webBg.props['aria-hidden']).toBe(true);
    expect(webBg.props.accessible).toBeUndefined();
    expect(webBg.props.accessibilityElementsHidden).toBeUndefined();
    expect(webBg.props.importantForAccessibility).toBeUndefined();

    const flatStyle = StyleSheet.flatten(webBg.props.style) as Record<
      string,
      unknown
    >;
    expect(flatStyle.backgroundRepeat).toBe('repeat');
    expect(flatStyle.backgroundSize).toBe(
      `${tokens.component.backgroundPattern.patternSize}px ${tokens.component.backgroundPattern.patternSize}px`
    );
    expect(String(flatStyle.backgroundImage)).toContain('data:image/svg+xml,');
    expect(String(flatStyle.backgroundImage)).toContain(
      encodeURIComponent(tokens.component.backgroundPattern.strokeColor)
    );
  });

  it('é renderizado automaticamente pelo FadeThroughView em ready e pending', async () => {
    await render(
      <FadeThroughView>
        <Text>Tela</Text>
      </FadeThroughView>
    );
    expect(
      screen.getByTestId('playful-background', { includeHiddenElements: true })
    ).toBeTruthy();

    await render(
      <FadeThroughView ready={false}>
        <Text>Tela</Text>
      </FadeThroughView>
    );
    expect(
      screen.getByTestId('playful-background', { includeHiddenElements: true })
    ).toBeTruthy();
  });
});
