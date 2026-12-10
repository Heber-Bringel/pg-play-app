import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { RoomConnectionBanner } from '@/view/components/roomConnectionBanner';

describe('RoomConnectionBanner (#207)', () => {
  it('não renderiza nada quando o estado é connected ou kicked sem mensagem', async () => {
    const { toJSON, rerender } = await render(
      <RoomConnectionBanner
        connectionStatus="connected"
        roomClosedMessage={null}
        onReturnToEntry={jest.fn()}
        onRetry={jest.fn()}
        reduceMotion
      />
    );
    expect(toJSON()).toBeNull();

    await rerender(
      <RoomConnectionBanner
        connectionStatus="kicked"
        roomClosedMessage={null}
        onReturnToEntry={jest.fn()}
        reduceMotion
      />
    );
    expect(toJSON()).toBeNull();
  });

  it('exibe pílula compacta de reconexão no estado reconnecting', async () => {
    const { getByTestId, getByText } = await render(
      <RoomConnectionBanner
        connectionStatus="reconnecting"
        roomClosedMessage={null}
        onReturnToEntry={jest.fn()}
        reduceMotion
      />
    );

    expect(getByTestId('room-reconnecting-banner')).toBeTruthy();
    expect(getByText('Reconectando à sala...')).toBeTruthy();
  });

  it('exibe banner de sem conexão com botão Tentar novamente no estado disconnected', async () => {
    const onRetry = jest.fn();
    const { getByTestId, getByText } = await render(
      <RoomConnectionBanner
        connectionStatus="disconnected"
        roomClosedMessage={null}
        onReturnToEntry={jest.fn()}
        onRetry={onRetry}
        reduceMotion
      />
    );

    expect(getByTestId('room-disconnected-banner')).toBeTruthy();
    expect(getByText('Sem conexão com a sala')).toBeTruthy();
    await fireEvent.press(getByText('Tentar novamente'));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('exibe banner de sala encerrada com botão Voltar para a entrada (inclusive em tema escuro)', async () => {
    const onReturnToEntry = jest.fn();
    const { getByTestId, getByText } = await render(
      <RoomConnectionBanner
        connectionStatus="closed"
        roomClosedMessage="A sala expirou por inatividade."
        onReturnToEntry={onReturnToEntry}
        themeMode="dark"
        reduceMotion
      />
    );

    expect(getByTestId('room-closed-banner')).toBeTruthy();
    expect(getByText('Sala encerrada')).toBeTruthy();
    expect(getByText('A sala expirou por inatividade.')).toBeTruthy();
    await fireEvent.press(getByText('Voltar para a entrada'));
    expect(onReturnToEntry).toHaveBeenCalledTimes(1);
  });
});
