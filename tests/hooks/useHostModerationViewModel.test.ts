import React from 'react';
import renderer, { act } from 'react-test-renderer';
import {
  buildExitConfirmDescription,
  buildHostTransferNotice,
  resolveHostNickname,
  resolveNextHostNickname,
  useHostModerationViewModel,
  type HostModerationActions,
  type HostModerationParams,
  type HostModerationRoom,
  type HostModerationState,
} from '@/viewmodel/useHostModerationViewModel';

function renderHostModerationHook(initialParams: HostModerationParams) {
  let latestState!: HostModerationState;
  let latestActions!: HostModerationActions;

  const Host = ({ params }: { params: HostModerationParams }) => {
    const [state, actions] = useHostModerationViewModel(params);
    latestState = state;
    latestActions = actions;
    return null;
  };

  let tree!: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(
      React.createElement(Host, { params: initialParams })
    );
  });

  return {
    getState: () => latestState,
    getActions: () => latestActions,
    update: (nextParams: HostModerationParams) => {
      act(() => {
        tree.update(React.createElement(Host, { params: nextParams }));
      });
    },
    unmount: () => {
      act(() => {
        tree.unmount();
      });
    },
  };
}

describe('useHostModerationViewModel — transferência de moderação (#203)', () => {
  const initialRoom: HostModerationRoom = {
    id: 'room-203',
    hostId: 'p1',
    players: [
      { id: 'p1', nickname: 'Heber' },
      { id: 'p2', nickname: 'Carla' },
      { id: 'p3', nickname: 'Lucas' },
    ],
  };

  it('resolve moderador atual, próximo moderador e descrições do modal de saída', () => {
    expect(resolveHostNickname(initialRoom)).toBe('Heber');
    expect(resolveNextHostNickname(initialRoom)).toBe('Carla');

    expect(
      buildExitConfirmDescription({
        isCurrentPlayerHost: true,
        nextHostNickname: 'Carla',
        defaultDescription: 'Você será desconectado.',
      })
    ).toBe(
      'Ao sair, a moderação da sala será transferida automaticamente para Carla.'
    );

    expect(
      buildExitConfirmDescription({
        isCurrentPlayerHost: true,
        nextHostNickname: null,
        defaultDescription: 'Você será desconectado.',
      })
    ).toBe(
      'Como você é o único participante na sala, ela será encerrada ao sair.'
    );

    expect(
      buildExitConfirmDescription({
        isCurrentPlayerHost: false,
        nextHostNickname: 'Carla',
        defaultDescription: 'Você será desconectado.',
      })
    ).toBe('Você será desconectado.');

    expect(
      buildHostTransferNotice({
        previousHostNickname: 'Heber',
        newHostNickname: 'Carla',
        isCurrentPlayerNewHost: true,
      })
    ).toBe('Heber saiu da sala e você assumiu a moderação.');

    expect(
      buildHostTransferNotice({
        previousHostNickname: 'Heber',
        newHostNickname: 'Carla',
        isCurrentPlayerNewHost: false,
      })
    ).toBe('Heber saiu da sala e Carla assumiu a moderação.');
  });

  it('não exibe aviso ao entrar na sala e notifica o novo moderador promovido com modal atualizado', () => {
    const harness = renderHostModerationHook({
      room: initialRoom,
      isCurrentPlayerHost: false,
      defaultExitDescription: 'Você será desconectado desta partida multiplayer.',
    });

    expect(harness.getState().hostNickname).toBe('Heber');
    expect(harness.getState().nextHostNickname).toBe('Carla');
    expect(harness.getState().hostTransferNotice).toBeNull();
    expect(harness.getState().exitConfirmDescription).toBe(
      'Você será desconectado desta partida multiplayer.'
    );

    const promotedRoom: HostModerationRoom = {
      id: 'room-203',
      hostId: 'p2',
      players: [
        { id: 'p2', nickname: 'Carla' },
        { id: 'p3', nickname: 'Lucas' },
      ],
    };

    harness.update({
      room: promotedRoom,
      isCurrentPlayerHost: true,
      defaultExitDescription: 'Você será desconectado desta partida multiplayer.',
    });

    expect(harness.getState().hostNickname).toBe('Carla');
    expect(harness.getState().nextHostNickname).toBe('Lucas');
    expect(harness.getState().hostTransferNotice).toBe(
      'Heber saiu da sala e você assumiu a moderação.'
    );
    expect(harness.getState().exitConfirmDescription).toBe(
      'Ao sair, a moderação da sala será transferida automaticamente para Lucas.'
    );

    act(() => {
      harness.getActions().handleDismissHostTransferNotice();
    });
    expect(harness.getState().hostTransferNotice).toBeNull();

    harness.unmount();
  });

  it('notifica os convidados com o nome do novo moderador quando o anfitrião sai', () => {
    const harness = renderHostModerationHook({
      room: initialRoom,
      isCurrentPlayerHost: false,
      defaultExitDescription: 'A rodada continua para os outros jogadores da sala.',
    });

    const promotedRoom: HostModerationRoom = {
      id: 'room-203',
      hostId: 'p2',
      players: [
        { id: 'p2', nickname: 'Carla' },
        { id: 'p3', nickname: 'Lucas' },
      ],
    };

    harness.update({
      room: promotedRoom,
      isCurrentPlayerHost: false,
      defaultExitDescription: 'A rodada continua para os outros jogadores da sala.',
    });

    expect(harness.getState().hostNickname).toBe('Carla');
    expect(harness.getState().hostTransferNotice).toBe(
      'Heber saiu da sala e Carla assumiu a moderação.'
    );

    harness.unmount();
  });
});
