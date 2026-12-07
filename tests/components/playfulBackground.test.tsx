import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { render, screen } from '@testing-library/react-native';
import { FadeThroughView } from '@/view/components/fadeThroughView';
import { PlayfulBackground } from '@/view/components/playfulBackground';
import { darkTokens, ThemeProvider, tokens } from '@/view/theme';

describe('PlayfulBackground — textura lúdica sutil no fundo das telas (#186)', () => {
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
    expect(svg.props.viewBox).toBe(tokens.component.backgroundPattern.viewBox);

    const flatStyle = StyleSheet.flatten(svg.props.style);
    expect(flatStyle).toMatchObject({
      position: 'absolute',
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
    });

    const json = JSON.stringify(screen.toJSON());
    expect(json).toContain(tokens.component.backgroundPattern.primaryColor);
    expect(json).toContain(tokens.component.backgroundPattern.secondaryColor);
    expect(json).toContain(tokens.component.backgroundPattern.highlightColor);
    expect(json).toContain(tokens.component.backgroundPattern.outlineColor);
  });

  it('adapta cores e opacidades automaticamente ao modo Escuro (themeMode="dark" e ThemeProvider)', async () => {
    await render(<PlayfulBackground themeMode="dark" />);
    const darkJson = JSON.stringify(screen.toJSON());
    expect(darkJson).toContain(darkTokens.component.backgroundPattern.primaryColor);
    expect(darkJson).toContain(darkTokens.component.backgroundPattern.secondaryColor);
    expect(darkJson).toContain(darkTokens.component.backgroundPattern.highlightColor);
    expect(darkJson).toContain(darkTokens.component.backgroundPattern.outlineColor);

    await render(
      <ThemeProvider mode="dark">
        <PlayfulBackground />
      </ThemeProvider>
    );
    const providerJson = JSON.stringify(screen.toJSON());
    expect(providerJson).toContain(
      darkTokens.component.backgroundPattern.primaryColor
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
