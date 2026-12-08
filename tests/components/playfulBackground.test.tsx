import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { render, screen } from '@testing-library/react-native';
import { FadeThroughView } from '@/view/components/fadeThroughView';
import { PlayfulBackground } from '@/view/components/playfulBackground';
import { darkTokens, ThemeProvider, tokens } from '@/view/theme';

describe('PlayfulBackground — padrão doodles estilo WhatsApp para PG PLAY (#186 · Opção 2)', () => {
  it('renderiza no modo Claro com tokens backgroundPattern e fica oculto para acessibilidade', async () => {
    await render(<PlayfulBackground />);

    // Oculto para leitores de tela na árvore padrão de acessibilidade
    expect(screen.queryByTestId('playful-background')).toBeNull();

    const svg = screen.getByTestId('playful-background', {
      includeHiddenElements: true,
    });
    expect(svg.props.pointerEvents).toBe('none');
    expect(svg.props.accessible).toBe(false);
    expect(svg.props.accessibilityElementsHidden).toBe(true);
    expect(svg.props.importantForAccessibility).toBe('no-hide-descendants');
    expect(svg.props.viewBox).toBe('0 0 360 640');

    const flatStyle = StyleSheet.flatten(svg.props.style);
    expect(flatStyle).toMatchObject({
      position: 'absolute',
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
    });

    const json = JSON.stringify(screen.toJSON());
    expect(json).toContain(tokens.component.backgroundPattern.strokeColor);
    expect(json).toContain(
      String(tokens.component.backgroundPattern.opacity)
    );
    // Repete múltiplos tiles em deslocamento de tijolo para cobrir a tela (360x640)
    expect((json.match(/"type":"G"/g) ?? []).length).toBeGreaterThanOrEqual(12);
  });

  it('adapta cor e opacidade automaticamente ao modo Escuro (themeMode="dark" e ThemeProvider)', async () => {
    await render(<PlayfulBackground themeMode="dark" />);
    const darkJson = JSON.stringify(screen.toJSON());
    expect(darkJson).toContain(darkTokens.component.backgroundPattern.strokeColor);
    expect(darkJson).toContain(
      String(darkTokens.component.backgroundPattern.opacity)
    );

    await render(
      <ThemeProvider mode="dark">
        <PlayfulBackground />
      </ThemeProvider>
    );
    const providerJson = JSON.stringify(screen.toJSON());
    expect(providerJson).toContain(
      darkTokens.component.backgroundPattern.strokeColor
    );
    expect(providerJson).toContain(
      String(darkTokens.component.backgroundPattern.opacity)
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
