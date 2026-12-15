import React from 'react';
import { Text } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import type { AdedonhaRoom } from '@/model/entities/multiplayerSession';
import { AdedonhaFillingSection } from '@/view/components/adedonhaFillingSection';
import { AdedonhaLobbySection } from '@/view/components/adedonhaLobbySection';
import { MultiplayerEntrySection } from '@/view/components/multiplayerEntrySection';

/** Posição de cada texto na árvore renderizada (ordem visual de cima para baixo). */
const orderOf = (labels: string[]) => {
  const json = JSON.stringify(screen.toJSON());
  return labels.map((label) => json.indexOf(label));
};

const SLOW = 'O servidor está demorando mais que o normal para responder.';

function makeRoom(phase: AdedonhaRoom['phase']): AdedonhaRoom {
  return {
    id: 'PG2026',
    code: 'PG2026',
    gameType: 'adedonha',
    hostId: 'p1',
    phase,
    version: 1,
    phaseEndsAt: null,
    config: {
      columns: ['Personagem Bíblico'],
      selectedPacks: ['Bíblico'],
      roundDurationSeconds: 90,
      totalRounds: 5,
      excludeHardLetters: true,
    },
    currentRound: 1,
    currentLetter: phase === 'lobby' ? null : 'M',
    usedLetters: phase === 'lobby' ? [] : ['M'],
    currentTallyColumnIndex: 0,
    stopTriggeredBy: null,
    players: [
      { id: 'p1', nickname: 'Douglas', isHost: true, score: 0, stopCount: 0, uniqueAnswersCount: 0 },
    ],
    submissions: [],
  };
}

describe('Avisos de espera/erro junto ao botão tocado (Issue #185)', () => {
  const entryProps = {
    gameTitle: 'Adedonha · Sala Multiplayer',
    gameDescription: 'Descrição',
    playersTag: '2 a 16 jogadores',
    gameIcon: 'alphabetical-variant' as const,
    onExitArena: jest.fn(),
    onCreateRoom: jest.fn().mockResolvedValue(true),
    onJoinRoom: jest.fn().mockResolvedValue(true),
  };

  it('na entrada, o aviso aparece logo abaixo do botão Criar/Entrar (e não no topo)', async () => {
    await render(
      <MultiplayerEntrySection {...entryProps} isRealtimeEnabled loading isLoadingVisible isSlow error={null} />
    );

    const [title, button, banner] = orderOf(['Identificação na Sala', 'Conectando...', SLOW]);
    expect(title).toBeGreaterThan(-1);
    expect(banner).toBeGreaterThan(button);
    expect(button).toBeGreaterThan(title);
  });

  it('na entrada, se o toque foi na partida de exemplo, o aviso aparece abaixo desse botão', async () => {
    const onJoinDemoRoom = jest.fn().mockResolvedValue(false);
    await render(
      <MultiplayerEntrySection
        {...entryProps}
        isRealtimeEnabled={false}
        demoButtonLabel="Jogar partida de exemplo"
        onJoinDemoRoom={onJoinDemoRoom}
        error="Não foi possível carregar a partida de exemplo."
      />
    );

    await fireEvent.press(screen.getByLabelText('Jogar partida de exemplo'));
    const [primary, demo, error] = orderOf([
      'Criar Sala (Moderador)',
      'Jogar partida de exemplo',
      'Não foi possível carregar a partida de exemplo.',
    ]);
    expect(error).toBeGreaterThan(demo);
    expect(demo).toBeGreaterThan(primary);
  });

  it('nas seções da arena, o aviso fica abaixo da ação da fase', async () => {
    const feedback = <Text>AVISO-DA-ACAO</Text>;

    await render(
      <AdedonhaLobbySection
        availablePacks={['Adedonha Clássica', 'Entretenimento & Cultura', 'Bíblico']}
        room={makeRoom('lobby')}
        currentPlayerId="p1"
        isCurrentPlayerHost
        isSettingsOpen={false}
        pinCopied={false}
        pendingAction="spin"
        suggestedColumns={[]}
        selectedPacks={['Bíblico']}
        availableLetters={['A', 'B']}
        feedback={feedback}
        onSpinRoulette={jest.fn().mockResolvedValue(undefined)}
        onAddColumn={jest.fn().mockResolvedValue(undefined)}
        onRemoveColumn={jest.fn().mockResolvedValue(undefined)}
        onTogglePack={jest.fn().mockResolvedValue(undefined)}
        onRemovePlayer={jest.fn().mockResolvedValue(undefined)}
        onUpdateConfig={jest.fn().mockResolvedValue(undefined)}
        onCopyPin={jest.fn()}
        onCloseSettings={jest.fn()}
      />
    );
    const [spin, aviso] = orderOf(['Girando roleta...', 'AVISO-DA-ACAO']);
    expect(spin).toBeGreaterThan(-1);
    expect(aviso).toBeGreaterThan(spin);
    screen.unmount();

    await render(
      <AdedonhaFillingSection
        room={makeRoom('filling')}
        answers={{}}
        fieldErrors={{}}
        canTriggerAdedonha
        secondsRemaining={90}
        isCurrentPlayerHost
        reduceMotion
        pendingAction="stop"
        feedback={feedback}
        onChangeAnswer={jest.fn()}
        onTriggerAdedonha={jest.fn().mockResolvedValue(undefined)}
        onFinalizeStopNow={jest.fn().mockResolvedValue(undefined)}
        onTimeOut={jest.fn().mockResolvedValue(undefined)}
      />
    );
    const [stop, aviso2] = orderOf(['Enviando respostas...', 'AVISO-DA-ACAO']);
    expect(stop).toBeGreaterThan(-1);
    expect(aviso2).toBeGreaterThan(stop);
  });
});
