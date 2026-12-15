import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { Animated, StyleSheet } from 'react-native';
import {
  getRankProgressRatio,
  RankProgressBar,
} from '@/view/components/rankProgressBar';
import { tokens } from '@/view/theme';

const renderBar = (element: React.ReactElement) => {
  let tree!: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(element);
  });
  return tree;
};

describe('RankProgressBar — distância até o 1º lugar (#248)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('calcula a razão limitada a 0–1 e zero quando ninguém pontuou', () => {
    expect(getRankProgressRatio(60, 120)).toBe(0.5);
    expect(getRankProgressRatio(120, 120)).toBe(1);
    expect(getRankProgressRatio(150, 120)).toBe(1);
    expect(getRankProgressRatio(-5, 120)).toBe(0);
    expect(getRankProgressRatio(0, 0)).toBe(0);
    expect(getRankProgressRatio(10, 0)).toBe(0);
  });

  it('preenche com a cor da posição sobre a trilha e é decorativa', () => {
    const { rankBar } = tokens.component;
    const cases = [
      { position: 1, fill: rankBar.firstFill },
      { position: 2, fill: rankBar.secondFill },
      { position: 3, fill: rankBar.thirdFill },
      { position: 5, fill: rankBar.otherFill },
    ];

    for (const item of cases) {
      const tree = renderBar(
        <RankProgressBar position={item.position} score={30} maxScore={120} reduceMotion />
      );
      const track = tree.root.findByProps({ testID: 'rank-progress-bar' });
      const trackStyle = StyleSheet.flatten(track.props.style);
      expect(trackStyle.backgroundColor).toBe(rankBar.track);
      expect(trackStyle.height).toBe(rankBar.height);
      expect(track.props.importantForAccessibility).toBe('no-hide-descendants');
      expect(track.props.accessibilityElementsHidden).toBe(true);

      const fill = tree.root.findByProps({ testID: 'rank-progress-bar-fill' });
      const fillStyle = StyleSheet.flatten(fill.props.style);
      expect(fillStyle.backgroundColor).toBe(item.fill);
      expect(fillStyle.width).toBe('25%');
    }
  });

  it('cresce com mola effects e fica parada com Reduzir movimento', () => {
    const springSpy = jest.spyOn(Animated, 'spring');

    renderBar(
      <RankProgressBar position={2} score={60} maxScore={120} reduceMotion={false} />
    );
    expect(springSpy).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        toValue: 0.5,
        damping: tokens.semantic.motion.spring.effects.damping,
        stiffness: tokens.semantic.motion.spring.effects.stiffness,
      })
    );

    springSpy.mockClear();
    const tree = renderBar(
      <RankProgressBar position={2} score={0} maxScore={0} reduceMotion />
    );
    expect(springSpy).not.toHaveBeenCalled();
    const fill = tree.root.findByProps({ testID: 'rank-progress-bar-fill' });
    expect(StyleSheet.flatten(fill.props.style).width).toBe('0%');
  });
});
