import React from 'react';
import { act, render } from '@testing-library/react-native';
import type { AdedonhaRoom } from '@/model/entities/multiplayerSession';
import { AdedonhaFillingSection } from '@/view/components/adedonhaFillingSection';
import { AdedonhaLobbySection } from '@/view/components/adedonhaLobbySection';
import { AdedonhaSummarySection } from '@/view/components/adedonhaSummarySection';
import { AdedonhaTallySection } from '@/view/components/adedonhaTallySection';

function createBaseRoom(overrides: Partial<AdedonhaRoom> = {}): AdedonhaRoom {
  return {
    id: 'room-223',
    code: 'AWY35A',
    gameType: 'adedonha',
    hostId: 'p1',
    phase: 'finished',
    version: 10,
    phaseEndsAt: null,
    config: {
      columns: ['Personagem Bíblico', 'Livro da Bíblia'],
      roundDurationSeconds: 90,
      totalRounds: 5,
      excludeHardLetters: true,
    },
    currentRound: 5,
    currentLetter: 'L',
    usedLetters: ['I', 'G', 'A', 'F', 'L'],
    currentTallyColumnIndex: 0,
    stopTriggeredBy: 'Mod',
    players: [
      {
        id: 'p1',
        nickname: 'Mod',
        isHost: true,
        isConnected: true,
        score: 115,
        stopCount: 5,
        uniqueAnswersCount: 8,
      },
      {
        id: 'p2',
        nickname: 'Ana',
        isHost: false,
        isConnected: true,
        score: 85,
        stopCount: 0,
        uniqueAnswersCount: 4,
      },
      {
        id: 'p3',
        nickname: 'Bruno',
        isHost: false,
        isConnected: false,
        score: 85,
        stopCount: 0,
        uniqueAnswersCount: 3,
      },
    ],
    submissions: [],
    ...overrides,
  };
}

type JsonNode = {
  type?: string;
  props?: { name?: string };
  children?: unknown[] | null;
};

const countMaterialIcon = (node: unknown, iconName: string): number => {
  if (Array.isArray(node)) {
    return node.reduce<number>(
      (total, child) => total + countMaterialIcon(child, iconName),
      0
    );
  }
  if (!node || typeof node !== 'object') {
    return 0;
  }
  const json = node as JsonNode;
  const own =
    json.type === 'MaterialCommunityIcons' && json.props?.name === iconName ? 1 : 0;
  return own + (Array.isArray(json.children) ? countMaterialIcon(json.children, iconName) : 0);
};

describe('Adedonha — Momentos, celebração, grito e transições (#223)', () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it('Classificação Final mostra o número da posição em todas as linhas, sem coroa nem mão (#248)', async () => {
    const room = createBaseRoom({ phase: 'finished' });
    const screen = await render(
      <AdedonhaSummarySection
        room={room}
        currentPlayerId="p3"
        awards={{
          generalChampion: room.players[0],
          fastestHand: room.players[1],
          rareVocabulary: room.players[0],
        }}
        rankedPlayers={room.players}
        reduceMotion
        isCurrentPlayerHost={false}
        onAdvanceToNextRound={jest.fn(async () => {})}
        onGoToScoreboard={jest.fn()}
      />
    );

    expect(screen.getByText('Classificação Final')).toBeTruthy();
    expect(screen.getByText('1º')).toBeTruthy();
    expect(screen.getByText('2º')).toBeTruthy();
    expect(screen.getByText('3º')).toBeTruthy();
    expect(screen.getByText('Mod')).toBeTruthy();
    expect(screen.getByText('Bruno (Você)')).toBeTruthy();
    expect(screen.queryByText(/^\dº · /)).toBeNull();
    expect(screen.getByText(/Mão Mais Rápida/)).toBeTruthy();

    // Só a etiqueta "Campeão Geral" do banner de vitória mantém a coroa.
    expect(screen.getByText('Campeão Geral')).toBeTruthy();
    expect(countMaterialIcon(screen.toJSON(), 'crown')).toBe(1);
    expect(countMaterialIcon(screen.toJSON(), 'hand-back-right')).toBe(0);
  });

  it('exibe confete, revelação escalonada, count-up, desempate e mensagem ao último colocado no pódio', async () => {
    jest.useFakeTimers();
    const room = createBaseRoom({ phase: 'finished' });
    const { getByTestId, getByText, queryByTestId, rerender } = await render(
      <AdedonhaSummarySection
        room={room}
        currentPlayerId="p3"
        awards={{
          generalChampion: room.players[0],
          fastestHand: room.players[0],
          rareVocabulary: room.players[0],
        }}
        rankedPlayers={room.players}
        roundSummaryByPlayerId={{
          p1: { playerId: 'p1', roundPointsDelta: 25, rankDelta: 0, isTied: false },
          p2: { playerId: 'p2', roundPointsDelta: 15, rankDelta: 1, isTied: true },
          p3: { playerId: 'p3', roundPointsDelta: 10, rankDelta: -1, isTied: true },
        }}
        hasTie
        tieBreakCriterion="Desempate: maior pontuação → mais respostas únicas → mais gritos ADEDONHA!"
        reduceMotion={false}
        isCurrentPlayerHost={false}
        onAdvanceToNextRound={jest.fn(async () => {})}
        onGoToScoreboard={jest.fn()}
      />
    );

    expect(
      getByTestId('adedonha-podium-celebration', { includeHiddenElements: true })
    ).toBeTruthy();
    expect(getByTestId('adedonha-victory-banner')).toBeTruthy();
    expect(getByTestId('adedonha-victory-sound-indicator')).toBeTruthy();
    expect(getByTestId('adedonha-tiebreak-note')).toBeTruthy();
    expect(getByTestId('adedonha-last-place-message')).toBeTruthy();
    expect(getByText('+25 nesta rodada')).toBeTruthy();
    expect(getByText('↑ +1')).toBeTruthy();
    expect(getByText('↓ -1')).toBeTruthy();

    await act(async () => {
      jest.advanceTimersByTime(1000);
    });
    expect(getByText('115 pts')).toBeTruthy();

    // Com Reduzir movimento ativo: sem partículas e pontuação já no valor final
    await rerender(
      <AdedonhaSummarySection
        room={room}
        currentPlayerId="p3"
        awards={{
          generalChampion: room.players[0],
          fastestHand: room.players[0],
          rareVocabulary: room.players[0],
        }}
        rankedPlayers={room.players}
        hasTie
        reduceMotion
        isCurrentPlayerHost={false}
        onAdvanceToNextRound={jest.fn(async () => {})}
        onGoToScoreboard={jest.fn()}
      />
    );
    expect(
      queryByTestId('adedonha-podium-celebration', {
        includeHiddenElements: true,
      })
    ).toBeNull();
    expect(getByText('115 pts')).toBeTruthy();
  });

  it('exibe overlay escuro, bloqueia campos e mostra placa STOP! ADEDONHA!, autor e contador 00:0X na parada', async () => {
    const room = createBaseRoom({
      phase: 'stop_countdown',
      stopTriggeredBy: 'Mod',
    });

    const {
      getByTestId,
      getByText,
      getByLabelText,
      queryByTestId,
      rerender,
    } = await render(
      <AdedonhaFillingSection
        room={room}
        currentPlayerId="p1"
        answers={{ 'Personagem Bíblico': 'Lázaro', 'Livro da Bíblia': 'Lucas' }}
        fieldErrors={{}}
        canTriggerAdedonha
        secondsRemaining={3}
        isCurrentPlayerHost
        reduceMotion={false}
        onChangeAnswer={jest.fn()}
        onTriggerAdedonha={jest.fn(async () => {})}
        onFinalizeStopNow={jest.fn(async () => {})}
        onTimeOut={jest.fn(async () => {})}
      />
    );

    // Campos por baixo do overlay ficam imediatamente bloqueados
    const characterInput = getByLabelText('Personagem Bíblico');
    expect(characterInput.props.editable).toBe(false);

    // Overlay, placa octogonal, linhas de impacto e confetes
    expect(getByTestId('adedonha-stop-modal')).toBeTruthy();
    expect(getByTestId('adedonha-stop-animation')).toBeTruthy();
    expect(getByTestId('adedonha-stop-octagon')).toBeTruthy();
    expect(
      getByTestId('adedonha-stop-impact-lines', { includeHiddenElements: true })
    ).toBeTruthy();
    expect(
      getByTestId('adedonha-stop-confetti', { includeHiddenElements: true })
    ).toBeTruthy();
    expect(getByText('STOP!')).toBeTruthy();
    expect(getByText('ADEDONHA!')).toBeTruthy();

    // Autor e transição inferior para apuração
    expect(getByText('MOD PAROU A RODADA!')).toBeTruthy();
    expect(getByText('Você gritou ADEDONHA!')).toBeTruthy();
    expect(getByText('Contando as respostas...')).toBeTruthy();
    expect(getByText('Encerramento em 00:03')).toBeTruthy();
    expect(getByTestId('adedonha-stop-countdown-bar')).toBeTruthy();
    expect(getByTestId('adedonha-stop-timer-pulse')).toBeTruthy();
    expect(getByTestId('adedonha-stop-sound-indicator')).toBeTruthy();
    expect(getByText('Tique final')).toBeTruthy();

    // Com Reduzir movimento ativo: oculta linhas de impacto e confetes, mantendo a placa e o contador
    await rerender(
      <AdedonhaFillingSection
        room={room}
        currentPlayerId="p1"
        answers={{ 'Personagem Bíblico': 'Lázaro', 'Livro da Bíblia': 'Lucas' }}
        fieldErrors={{}}
        canTriggerAdedonha
        secondsRemaining={3}
        isCurrentPlayerHost
        reduceMotion
        onChangeAnswer={jest.fn()}
        onTriggerAdedonha={jest.fn(async () => {})}
        onFinalizeStopNow={jest.fn(async () => {})}
        onTimeOut={jest.fn(async () => {})}
      />
    );
    expect(
      queryByTestId('adedonha-stop-impact-lines', {
        includeHiddenElements: true,
      })
    ).toBeNull();
    expect(
      queryByTestId('adedonha-stop-confetti', { includeHiddenElements: true })
    ).toBeNull();
    expect(getByTestId('adedonha-stop-octagon')).toBeTruthy();
  });

  it('exibe toast de entrada, Online, Offline e Entrando... com rótulos acessíveis no lobby', async () => {
    const room = createBaseRoom({
      phase: 'lobby',
      players: [
        { ...createBaseRoom().players[0], isConnected: true },
        { ...createBaseRoom().players[1], isConnected: false },
        { ...createBaseRoom().players[2], isConnected: false },
      ],
    });
    const { getByTestId, getByText, getByLabelText } = await render(
      <AdedonhaLobbySection
        availablePacks={['Adedonha Clássica', 'Entretenimento & Cultura', 'Bíblico']}
        room={room}
        currentPlayerId="p1"
        isCurrentPlayerHost
        suggestedColumns={['Personagem Bíblico']}
        lastJoinedPlayerName="Bruno"
        recentlyJoinedPlayerIds={['p3']}
        reduceMotion
        onSpinRoulette={jest.fn(async () => {})}
        onAddColumn={jest.fn(async () => true)}
        onRemoveColumn={jest.fn(async () => {})}
        onUpdateConfig={jest.fn(async () => {})}
        onRemovePlayer={jest.fn(async () => {})}
      />
    );

    expect(getByTestId('adedonha-lobby-join-toast')).toBeTruthy();
    expect(getByText('Bruno entrou na sala')).toBeTruthy();
    expect(getByText('Online')).toBeTruthy();
    expect(getByText('Offline')).toBeTruthy();
    expect(getByText('Entrando...')).toBeTruthy();
    expect(getByLabelText('Ana: desconectado')).toBeTruthy();
    expect(getByLabelText('Remover participante Ana')).toBeTruthy();
  });

  it('oculta o botão interno da apuração quando hideFooter está ativo para o rodapé fixo', async () => {
    const room = createBaseRoom({ phase: 'tally' });
    const { queryByText, getByTestId } = await render(
      <AdedonhaTallySection
        room={room}
        currentPlayerId="p1"
        currentTallyColumnName="Personagem Bíblico"
        submissions={[
          {
            id: 'sub-1',
            roomId: room.id,
            roundNumber: 5,
            playerId: 'p1',
            playerNickname: 'Mod',
            columnName: 'Personagem Bíblico',
            answerText: 'Lucas',
            status: 'unique',
            doubtCount: 0,
            points: 10,
          },
        ]}
        isCurrentPlayerHost
        reduceMotion
        hideFooter
        onRaiseDoubt={jest.fn(async () => {})}
        onJudgeSubmission={jest.fn(async () => {})}
        onAdvanceTallyColumn={jest.fn(async () => {})}
      />
    );

    expect(getByTestId('adedonha-tally-card-0')).toBeTruthy();
    expect(queryByText('Confirmar e Próxima Coluna')).toBeNull();
  });
});
