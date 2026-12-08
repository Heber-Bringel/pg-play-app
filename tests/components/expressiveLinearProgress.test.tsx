import React from 'react';
import { Animated } from 'react-native';
import { fireEvent, render } from '@testing-library/react-native';
import { tokens } from '@/view/theme';
import { ExpressiveLinearProgress } from '@/view/components/expressiveLinearProgress';

describe('ExpressiveLinearProgress', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('expõe acessibilidade de progressbar ocupado', async () => {
    const screen = await render(
      <ExpressiveLinearProgress
        color={tokens.semantic.color.secondary}
        reduceMotion
        accessibilityLabel="Aguardando conexão"
      />
    );

    const bar = screen.getByTestId('expressive-linear-progress');
    expect(bar.props.accessibilityRole).toBe('progressbar');
    expect(bar.props.accessibilityLabel).toBe('Aguardando conexão');
    expect(bar.props.accessibilityState).toEqual({ busy: true });
  });

  it('inicia loop de varredura após medir largura e não anima com reduceMotion', async () => {
    const loopSpy = jest.spyOn(Animated, 'loop');

    const staticBar = await render(
      <ExpressiveLinearProgress color={tokens.semantic.color.secondary} reduceMotion />
    );
    await fireEvent(staticBar.getByTestId('expressive-linear-progress'), 'layout', {
      nativeEvent: { layout: { width: 200 } },
    });
    expect(loopSpy).not.toHaveBeenCalled();

    const animatedBar = await render(
      <ExpressiveLinearProgress color={tokens.semantic.color.secondary} reduceMotion={false} />
    );
    await fireEvent(animatedBar.getByTestId('expressive-linear-progress'), 'layout', {
      nativeEvent: { layout: { width: 240 } },
    });
    expect(loopSpy).toHaveBeenCalledTimes(1);
  });
});
