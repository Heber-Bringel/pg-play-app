import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { Animated, StyleSheet } from 'react-native';
import { Path } from 'react-native-svg';
import {
  getRankShapePath,
  RankShapeBadge,
} from '@/view/components/rankShapeBadge';
import { darkTokens, tokens } from '@/view/theme';

const radiiOf = (path: string, size: number): number[] => {
  const center = size / 2;
  return path
    .replace('Z', '')
    .split(/[ML]/)
    .filter(Boolean)
    .map((pair) => {
      const [x, y] = pair.trim().split(' ').map(Number);
      return Math.hypot(x - center, y - center);
    });
};

const renderBadge = (element: React.ReactElement) => {
  let tree!: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(element);
  });
  return tree;
};

describe('RankShapeBadge — número da posição em forma M3 Expressive (#248)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('desenha a forma com lobos dentro do tamanho e círculo quando a amplitude é zero', () => {
    const { lobes, amplitude } = tokens.component.rankBadge.shapes.first;
    const radii = radiiOf(getRankShapePath(48, lobes, amplitude), 48);
    const max = Math.max(...radii);
    const min = Math.min(...radii);

    expect(max).toBeCloseTo(24, 1);
    expect(min / max).toBeCloseTo((1 - amplitude) / (1 + amplitude), 2);

    const circle = radiiOf(getRankShapePath(40, 0, 0), 40);
    expect(Math.min(...circle)).toBeCloseTo(20, 1);
    expect(Math.max(...circle)).toBeCloseTo(20, 1);
  });

  it('usa forma e cores do pódio para 1º, 2º e 3º e círculo neutro do 4º em diante', () => {
    const { podium, rankBadge } = tokens.component;
    const cases = [
      { position: 1, fill: podium.firstBadgeBg, text: podium.firstBadgeText, shape: rankBadge.shapes.first },
      { position: 2, fill: podium.secondBadgeBg, text: podium.secondBadgeText, shape: rankBadge.shapes.second },
      { position: 3, fill: podium.thirdBadgeBg, text: podium.thirdBadgeText, shape: rankBadge.shapes.third },
      { position: 4, fill: rankBadge.otherBg, text: rankBadge.otherText, shape: { lobes: 0, amplitude: 0 } },
    ];

    for (const item of cases) {
      const tree = renderBadge(
        <RankShapeBadge position={item.position} reduceMotion />
      );
      const path = tree.root.findByType(Path);
      expect(path.props.fill).toBe(item.fill);
      expect(path.props.d).toBe(
        getRankShapePath(rankBadge.size, item.shape.lobes, item.shape.amplitude)
      );

      const label = tree.root.findByProps({ children: `${item.position}º` });
      expect(StyleSheet.flatten(label.props.style).color).toBe(item.text);
    }
  });

  it('aceita a variante compacta e o tema escuro', () => {
    const tree = renderBadge(
      <RankShapeBadge position={2} size="compact" themeMode="dark" reduceMotion />
    );
    const badge = tree.root.findByProps({ testID: 'rank-shape-badge-2' });
    const style = StyleSheet.flatten(badge.props.style);
    expect(style.width).toBe(darkTokens.component.rankBadge.sizeCompact);
    expect(tree.root.findByType(Path).props.fill).toBe(
      darkTokens.component.podium.secondBadgeBg
    );
  });

  it('entra com mola spatial em sequência e fica parada com Reduzir movimento', () => {
    const springSpy = jest.spyOn(Animated, 'spring');

    renderBadge(<RankShapeBadge position={3} reduceMotion={false} />);
    expect(springSpy).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        toValue: 1,
        delay: 2 * tokens.component.rankBadge.staggerStep,
        damping: tokens.semantic.motion.spring.spatial.damping,
        stiffness: tokens.semantic.motion.spring.spatial.stiffness,
      })
    );

    springSpy.mockClear();
    renderBadge(<RankShapeBadge position={1} reduceMotion />);
    expect(springSpy).not.toHaveBeenCalled();
  });

  it('esconde a forma do leitor de tela e mantém o número legível', () => {
    const tree = renderBadge(<RankShapeBadge position={1} reduceMotion />);
    const shape = tree.root.findByProps({ testID: 'rank-shape-badge-1-shape' });
    expect(shape.props.importantForAccessibility).toBe('no-hide-descendants');
    expect(shape.props.accessibilityElementsHidden).toBe(true);
    expect(tree.root.findByProps({ children: '1º' }).props.allowFontScaling).toBe(true);
  });
});
