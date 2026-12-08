import React from 'react';
import { Animated } from 'react-native';
import { fireEvent, render } from '@testing-library/react-native';
import { tokens } from '@/view/theme';
import { ServerWaitBanner } from '@/view/components/serverWaitBanner';

describe('ServerWaitBanner (Issue #185)', () => {
  it('não renderiza nada quando não há lentidão nem erro', async () => {
    const screen = await render(<ServerWaitBanner isSlow={false} error={null} />);
    expect(screen.toJSON()).toBeNull();
  });

  it('renderiza aviso progressivo de lentidão com botão Cancelar', async () => {
    const onCancel = jest.fn();
    const screen = await render(
      <ServerWaitBanner isSlow error={null} onCancel={onCancel} />
    );

    expect(
      screen.getByText('O servidor está demorando mais que o normal...')
    ).toBeTruthy();

    await fireEvent.press(screen.getByLabelText('Cancelar'));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('renderiza banner de erro com botão Tentar novamente quando onRetry é fornecido', async () => {
    const onRetry = jest.fn();
    const screen = await render(
      <ServerWaitBanner
        isSlow={false}
        error="O servidor demorou para responder. Verifique sua internet e tente novamente."
        onRetry={onRetry}
      />
    );

    expect(
      screen.getByText(
        'O servidor demorou para responder. Verifique sua internet e tente novamente.'
      )
    ).toBeTruthy();

    await fireEvent.press(screen.getByLabelText('Tentar novamente'));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
  it('usa o StatusBannerCard do Design System com título em cada estado', async () => {
    const slow = await render(<ServerWaitBanner isSlow error={null} />);
    expect(slow.getByText('Aguardando o servidor')).toBeTruthy();
    expect(
      slow.getByLabelText(
        'Aguardando o servidor. O servidor está demorando mais que o normal...'
      )
    ).toBeTruthy();

    const failed = await render(
      <ServerWaitBanner isSlow={false} error="Sala não encontrada." />
    );
    expect(failed.getByText('Não deu certo')).toBeTruthy();
    expect(failed.getByLabelText('Não deu certo. Sala não encontrada.')).toBeTruthy();
  });

  it('em jogada lenta mostra a mensagem própria e omite Cancelar quando não há onCancel', async () => {
    const screen = await render(
      <ServerWaitBanner
        isSlow
        slowMessage="Sua jogada está demorando para chegar ao servidor..."
        error={null}
      />
    );

    expect(
      screen.getByText('Sua jogada está demorando para chegar ao servidor...')
    ).toBeTruthy();
    expect(screen.queryByLabelText('Cancelar')).toBeNull();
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

    it('entra com mola spatial (escala e posição) e mola effects (opacidade)', async () => {
      const springSpy = jest.spyOn(Animated, 'spring');
      const screen = await render(
        <ServerWaitBanner isSlow error={null} reduceMotion={false} />
      );

      const { spatial, effects } = tokens.semantic.motion.spring;
      expect(springSpy).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ toValue: tokens.semantic.motion.scale.rest, ...spatial, useNativeDriver: true })
      );
      expect(springSpy).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ toValue: 0, ...spatial, useNativeDriver: true })
      );
      expect(springSpy).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ toValue: 1, ...effects, useNativeDriver: true })
      );
      expect(springSpy).toHaveBeenCalledTimes(3);
      // Ponto de partida da entrada (o mock de Animated.parallel não executa as molas):
      // invisível, levemente comprimido e acima da posição final.
      expect(motionStyle(screen)).toEqual({
        opacity: 0,
        translateY: -tokens.semantic.space.sm,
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
      expect(springSpy).toHaveBeenCalledTimes(3);

      await screen.rerender(
        <ServerWaitBanner
          isSlow={false}
          error="O servidor demorou para responder."
          reduceMotion={false}
        />
      );
      expect(springSpy).toHaveBeenCalledTimes(6);
      expect(screen.getByText('O servidor demorou para responder.')).toBeTruthy();
    });
  });
});
