import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { useColorScheme } from 'react-native';
import { Ellipse, Line, Svg } from 'react-native-svg';
import {
  getVisibleHangmanParts,
  HangmanFigure,
} from '@/view/components/hangmanFigure';
import { darkTokens, ThemeProvider, tokens } from '@/view/theme';

describe('HangmanFigure', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('deve exibir apenas o pedestal limpo com 0 erros e montar as 6 partes até completar', () => {
    for (let errors = 0; errors <= 6; errors += 1) {
      const remainingAttempts = 6 - errors;
      let tree!: renderer.ReactTestRenderer;
      act(() => {
        tree = renderer.create(
          <HangmanFigure remainingAttempts={remainingAttempts} maxAttempts={6} />
        );
      });

      const root = tree.root.findByProps({ testID: 'hangman-figure' });
      expect(root.props.accessibilityRole).toBe('image');
      expect(root.props.accessibilityLabel).toBe(
        `Progresso da forca: ${errors} de 6 erros, ${remainingAttempts} ${
          remainingAttempts === 1 ? 'tentativa restante' : 'tentativas restantes'
        }`
      );

      // 2 linhas do pedestal no chão + até 5 linhas do corpo (2 pernas, 1 tronco, 2 braços)
      const bodyLinesCount = Math.min(5, errors);
      const lines = tree.root.findAllByType(Line);
      expect(lines).toHaveLength(2 + bodyLinesCount);

      // Cabeça + 2 olhos + boca aparecem na etapa 6
      const ellipses = tree.root.findAllByType(Ellipse);
      expect(ellipses).toHaveLength(errors === 6 ? 4 : 0);
    }
  });

  it('deve mapear proporcionalmente os erros quando maxAttempts for 5 ou 8', () => {
    expect(getVisibleHangmanParts(5, 5).partsCount).toBe(0);
    expect(getVisibleHangmanParts(0, 5).partsCount).toBe(6);

    expect(getVisibleHangmanParts(8, 8).partsCount).toBe(0);
    expect(getVisibleHangmanParts(4, 8).partsCount).toBe(3);
    expect(getVisibleHangmanParts(0, 8).partsCount).toBe(6);
  });

  it('deve aplicar tokens de cor normal e crítico nos temas Claro e Escuro', () => {
    (useColorScheme as jest.Mock).mockReturnValue('light');
    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <ThemeProvider>
          <HangmanFigure remainingAttempts={4} maxAttempts={6} />
        </ThemeProvider>
      );
    });
    // Com 2 erros (4 restantes), pernas usam color.action
    const legLightNormal = tree.root.findAllByType(Line)[2];
    expect(legLightNormal.props.stroke).toBe(tokens.semantic.color.action);

    (useColorScheme as jest.Mock).mockReturnValue('dark');
    act(() => {
      tree = renderer.create(
        <ThemeProvider>
          <HangmanFigure remainingAttempts={0} maxAttempts={6} />
        </ThemeProvider>
      );
    });
    const headDarkCritical = tree.root.findAllByType(Ellipse)[0];
    expect(headDarkCritical.props.stroke).toBe(darkTokens.semantic.color.error);
    expect(headDarkCritical.props.fill).toBe(darkTokens.semantic.color.errorContainer);

    (useColorScheme as jest.Mock).mockReturnValue('light');
  });

  it('deve exibir legenda unificada nos estados normal, crítico e esgotado (#111)', () => {
    let tree!: renderer.ReactTestRenderer;

    act(() => {
      tree = renderer.create(
        <HangmanFigure remainingAttempts={4} maxAttempts={6} />
      );
    });
    expect(
      tree.root.findAllByType('Text' as any).some((t) => t.props.children === '2/6 erros · 4 restantes')
    ).toBe(true);

    act(() => {
      tree.update(<HangmanFigure remainingAttempts={1} maxAttempts={6} />);
    });
    expect(
      tree.root.findAllByType('Text' as any).some((t) => t.props.children === '5/6 erros · Última tentativa!')
    ).toBe(true);

    act(() => {
      tree.update(<HangmanFigure remainingAttempts={0} maxAttempts={6} />);
    });
    expect(
      tree.root.findAllByType('Text' as any).some((t) => t.props.children === '6/6 erros')
    ).toBe(true);
  });

  it('deve usar altura compacta com 0 erros e suportar prop compact para resultado (#172)', () => {
    let tree!: renderer.ReactTestRenderer;

    act(() => {
      tree = renderer.create(
        <HangmanFigure remainingAttempts={6} maxAttempts={6} />
      );
    });
    const svgZero = tree.root.findByType(Svg);
    expect(svgZero.props.height).toBe(28);
    expect(svgZero.props.viewBox).toBe('0 82 130 28');

    act(() => {
      tree.update(<HangmanFigure remainingAttempts={4} maxAttempts={6} />);
    });
    const svgNormal = tree.root.findByType(Svg);
    expect(svgNormal.props.height).toBe(110);
    expect(svgNormal.props.viewBox).toBe('0 0 130 110');

    act(() => {
      tree.update(<HangmanFigure remainingAttempts={0} maxAttempts={6} compact />);
    });
    const svgCompact = tree.root.findByType(Svg);
    expect(svgCompact.props.height).toBe(92);
    expect(svgCompact.props.viewBox).toBe('0 0 130 110');
  });
});
