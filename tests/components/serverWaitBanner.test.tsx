import React from 'react';
import { Animated, StyleSheet } from 'react-native';
import { fireEvent, render } from '@testing-library/react-native';
import { tokens } from '@/view/theme';
import { ServerWaitBanner } from '@/view/components/serverWaitBanner';

describe('ServerWaitBanner (Issue #185)', () => {
  it('não renderiza nada quando não há lentidão nem erro', async () => {
    const screen = await render(<ServerWaitBanner isSlow={false} error={null} />);
    expect(screen.toJSON()).toBeNull();
  });

  it('renderiza card tonal de lentidão com spinner, título, barra de progresso e sem botões', async () => {
    const screen = await render(<ServerWaitBanner isSlow error={null} />);

    const slowCard = screen.getByTestId('server-wait-banner-slow');
    const flatStyle = StyleSheet.flatten(slowCard.props.style);
    expect(flatStyle.borderRadius).toBe(tokens.semantic.radius.xl);
    expect(flatStyle.backgroundColor).toBe(tokens.component.banner.warning.bg);
    expect(flatStyle.borderWidth).toBeUndefined();

    expect(screen.getByTestId('expressive-loading-indicator')).toBeTruthy();
    expect(screen.getByText('Conexão lenta...')).toBeTruthy();
    expect(
      screen.getByText('O servidor está demorando mais que o normal para responder.')
    ).toBeTruthy();
    expect(screen.getByTestId('expressive-linear-progress')).toBeTruthy();
    expect(
      screen.getByLabelText(
        'Conexão lenta... O servidor está demorando mais que o normal para responder.'
      )
    ).toBeTruthy();

    expect(screen.queryByLabelText('Cancelar')).toBeNull();
    expect(screen.queryByLabelText('Tentar novamente')).toBeNull();
  });

  it('exibe botão opcional Cancelar no card de lentidão quando há handler', async () => {
    const onCancel = jest.fn();
    const screen = await render(
      <ServerWaitBanner isSlow error={null} onCancel={onCancel} />
    );
    const cancelButton = screen.getByLabelText('Cancelar');
    expect(cancelButton).toBeTruthy();
    await fireEvent.press(cancelButton);
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('renderiza card tonal de erro com título Não deu certo e sem botão Tentar novamente', async () => {
    const screen = await render(
      <ServerWaitBanner
        isSlow={false}
        error="O servidor demorou para responder. Verifique sua internet e tente novamente."
      />
    );

    const errorCard = screen.getByTestId('server-wait-banner-error');
    const flatStyle = StyleSheet.flatten(errorCard.props.style);
    expect(flatStyle.borderRadius).toBe(tokens.semantic.radius.xl);
    expect(flatStyle.backgroundColor).toBe(tokens.component.banner.error.bg);
    expect(flatStyle.borderWidth).toBeUndefined();

    expect(screen.getByText('Não deu certo')).toBeTruthy();
    expect(
      screen.getByText(
        'O servidor demorou para responder. Verifique sua internet e tente novamente.'
      )
    ).toBeTruthy();
    expect(
      screen.getByLabelText(
        'Não deu certo. O servidor demorou para responder. Verifique sua internet e tente novamente.'
      )
    ).toBeTruthy();
    expect(screen.queryByLabelText('Tentar novamente')).toBeNull();
  });

  it('na variante compacta (arena) renderiza pílula de linha única sem barra de progresso', async () => {
    const screen = await render(
      <ServerWaitBanner
        isSlow
        slowMessage="Enviando sua jogada..."
        error={null}
        variant="compact"
      />
    );

    expect(screen.getByTestId('server-wait-banner-compact')).toBeTruthy();
    expect(screen.getByTestId('expressive-loading-indicator')).toBeTruthy();
    expect(screen.getByText('Enviando sua jogada...')).toBeTruthy();
    expect(screen.getByLabelText('Enviando sua jogada...')).toBeTruthy();
    expect(screen.queryByText('Conexão lenta...')).toBeNull();
    expect(screen.queryByTestId('expressive-linear-progress')).toBeNull();
  });

  describe('animação de mola M3 Expressive', () => {
    afterEach(() => {
      jest.restoreAllMocks();
    });

    type MockValue = { val: number };
    const motionStyle = (screen: Awaited<ReturnType<typeof render>>) => {
      const node = screen.getByTestId('server-wait-banner-motion');
      const style = Object.assign({}, ...[].concat(node.props.style).filter(Boolean)) as {
        opacity: MockValue;
        transform: Array<{ translateY?: MockValue; scale?: MockValue }>;
      };
      return {
        opacity: style.opacity.val,
        translateY: style.transform.find((t) => t.translateY)?.translateY?.val,
        scale: style.transform.find((t) => t.scale)?.scale?.val,
      };
    };

    it('entra com mola spatial (escala e posição de baixo para cima) e mola effects (opacidade)', async () => {
      const springSpy = jest.spyOn(Animated, 'spring');
      const screen = await render(
        <ServerWaitBanner isSlow error={null} reduceMotion={false} />
      );

      const { spatial, effects } = tokens.semantic.motion.spring;
      expect(springSpy).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          toValue: tokens.semantic.motion.scale.rest,
          ...spatial,
          useNativeDriver: true,
        })
      );
      expect(springSpy).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ toValue: 0, ...spatial, useNativeDriver: true })
      );
      expect(springSpy).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ toValue: 1, ...effects, useNativeDriver: true })
      );
      expect(springSpy.mock.calls.length).toBeGreaterThanOrEqual(3);
      // Ponto de partida da entrada (o mock de Animated.parallel não executa as molas):
      // invisível, levemente comprimido e abaixo da posição final (+space.sm → 0).
      expect(motionStyle(screen)).toEqual({
        opacity: 0,
        translateY: tokens.semantic.space.sm,
        scale: tokens.semantic.motion.scale.pressed,
      });
    });

    it('com "Reduzir movimento" aparece já no lugar, sem mola', async () => {
      const springSpy = jest.spyOn(Animated, 'spring');
      const screen = await render(
        <ServerWaitBanner isSlow={false} error="Sala não encontrada." reduceMotion />
      );

      expect(springSpy).not.toHaveBeenCalled();
      expect(motionStyle(screen)).toEqual({ opacity: 1, translateY: 0, scale: 1 });
    });

    it('anima de novo ao trocar de estado (lento → erro)', async () => {
      const springSpy = jest.spyOn(Animated, 'spring');
      const screen = await render(
        <ServerWaitBanner isSlow error={null} reduceMotion={false} />
      );
      const countAfterSlow = springSpy.mock.calls.length;
      expect(countAfterSlow).toBeGreaterThanOrEqual(3);

      await screen.rerender(
        <ServerWaitBanner
          isSlow={false}
          error="O servidor demorou para responder."
          reduceMotion={false}
        />
      );
      expect(springSpy).toHaveBeenCalledTimes(countAfterSlow + 3);
      expect(screen.getByText('O servidor demorou para responder.')).toBeTruthy();
    });
  });
});
