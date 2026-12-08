import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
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
});
