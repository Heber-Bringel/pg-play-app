import React from 'react';
import { fireEvent, render, within } from '@testing-library/react-native';
import type {
  CidadeDormeRoom,
  CidadeDormeVotingProgress,
} from '@/model/entities/multiplayerSession';
import { CidadeDormeDaySection } from '@/view/components/cidadeDormeDaySection';

function createVotingRoom(overrides: Partial<CidadeDormeRoom> = {}): CidadeDormeRoom {
  return {
    id: 'room-cd-192',
    code: 'RVQF3E',
    gameType: 'cidade-dorme',
    hostId: 'p1',
    phase: 'day_voting',
    version: 5,
    phaseEndsAt: null,
    currentRound: 1,
    narratorCaption:
      'O Moderador encerrou o debate antecipadamente. Votem pelo celular em quem vocês acreditam ser o Assassino.',
    config: {
      assassinCount: 1,
      revealRoleOnDeath: true,
      narratorVoice: 'masculina',
      nightTurnSeconds: 15,
      dayDebateSeconds: 120,
    },
    players: [
      { id: 'p1', nickname: 'Moderador', isHost: true, isAlive: true, role: 'detetive', hasVoted: true, isReady: true },
      { id: 'p2', nickname: 'Carlos', isHost: false, isAlive: true, role: 'anjo', hasVoted: true, isReady: true },
      { id: 'p3', nickname: 'Ana', isHost: false, isAlive: true, role: 'cidadao', hasVoted: false, isReady: true },
      { id: 'p4', nickname: 'Bruno', isHost: false, isAlive: true, role: 'assassino', hasVoted: false, isReady: true },
      { id: 'p5', nickname: 'Davi', isHost: false, isAlive: true, role: 'cidadao', hasVoted: false, isReady: true },
    ],
    allyAssassinIds: [],
    nightTargetId: null,
    nightProtectedId: null,
    dawnReport: null,
    voteReport: null,
    detectiveVerdict: null,
    votesByPlayerId: { p1: 'p4', p2: 'p5' },
    winner: null,
    ...overrides,
  };
}

const PARTIAL: CidadeDormeVotingProgress = {
  votesCast: 2,
  aliveCount: 5,
  missingVoters: [
    { id: 'p3', nickname: 'Ana' },
    { id: 'p4', nickname: 'Bruno' },
    { id: 'p5', nickname: 'Davi' },
  ],
  isComplete: false,
};

const COMPLETE: CidadeDormeVotingProgress = {
  votesCast: 5,
  aliveCount: 5,
  missingVoters: [],
  isComplete: true,
};

describe('CidadeDormeDaySection — Votação com Timer, Pendentes e Confirmação Parcial (#192)', () => {
  const baseProps = {
    isCurrentPlayerHost: true,
    selectedVoteTargetId: null,
    secondsRemaining: 38,
    votingProgress: PARTIAL,
    isDebateEndedEarly: false,
    isVotingTimeUp: false,
    confirmingPartialTally: false,
    reduceMotion: true,
    pendingAction: null,
    onStartVotingPhase: jest.fn(async () => {}),
    onSelectVoteTarget: jest.fn(),
    onCastVote: jest.fn(async () => {}),
    onRequestTallyVotes: jest.fn(async () => {}),
    onCancelPartialTally: jest.fn(),
    onConfirmPartialTally: jest.fn(async () => {}),
    onStartNextNight: jest.fn(async () => {}),
    onRestartMatch: jest.fn(async () => {}),
    onExitArena: jest.fn(),
  };

  it('exibe timer, aviso de debate encerrado antes do tempo e quem falta votar sem revelar escolhas', async () => {
    const room = createVotingRoom();
    const screen = await render(
      <CidadeDormeDaySection
        {...baseProps}
        room={room}
        currentPlayer={room.players[2]}
        isCurrentPlayerHost={false}
        isDebateEndedEarly
      />
    );

    expect(screen.getByText('00:38')).toBeTruthy();
    expect(screen.getByText(/O Moderador encerrou o debate antes do tempo/)).toBeTruthy();
    const votingStatus = within(screen.getByTestId('cidade-dorme-voting-status'));
    expect(votingStatus.getByText('Acompanhamento da Votação')).toBeTruthy();
    expect(votingStatus.getByText('2/5 votos')).toBeTruthy();
    expect(votingStatus.getByText('Faltam votar:')).toBeTruthy();
    expect(votingStatus.getByText('Ana')).toBeTruthy();
    expect(votingStatus.getByText('Bruno')).toBeTruthy();
    expect(votingStatus.getByText('Davi')).toBeTruthy();
    expect(votingStatus.queryByText('Carlos')).toBeNull();
    expect(screen.queryByText(/votou em/i)).toBeNull();
    // Quem não é Moderador não vê o botão de apurar.
    expect(screen.queryByLabelText('Apurar Votos (2/5)')).toBeNull();
  });

  it('sem encerramento antecipado não mostra o aviso', async () => {
    const room = createVotingRoom();
    const screen = await render(
      <CidadeDormeDaySection {...baseProps} room={room} currentPlayer={room.players[2]} />
    );
    expect(screen.queryByText(/encerrou o debate antes do tempo/)).toBeNull();
  });

  it('o botão de apurar só pede a apuração; a confirmação vem da ViewModel', async () => {
    const onRequestTallyVotes = jest.fn(async () => {});
    const room = createVotingRoom();
    const screen = await render(
      <CidadeDormeDaySection
        {...baseProps}
        room={room}
        currentPlayer={room.players[0]}
        onRequestTallyVotes={onRequestTallyVotes}
      />
    );

    expect(screen.queryByText('Apurar com 2/5 votos?')).toBeNull();
    await fireEvent.press(screen.getByLabelText('Apurar Votos (2/5)'));
    expect(onRequestTallyVotes).toHaveBeenCalledTimes(1);
  });

  it('com a confirmação aberta lista quem falta e repassa Continuar/Apurar agora', async () => {
    const onCancelPartialTally = jest.fn();
    const onConfirmPartialTally = jest.fn(async () => {});
    const room = createVotingRoom();
    const screen = await render(
      <CidadeDormeDaySection
        {...baseProps}
        room={room}
        currentPlayer={room.players[0]}
        confirmingPartialTally
        onCancelPartialTally={onCancelPartialTally}
        onConfirmPartialTally={onConfirmPartialTally}
      />
    );

    expect(screen.getByText('Apurar com 2/5 votos?')).toBeTruthy();
    expect(
      screen.getByText(
        '3 jogadores ainda não votaram (Ana, Bruno, Davi). Deseja apurar a votação agora mesmo assim?'
      )
    ).toBeTruthy();

    await fireEvent.press(screen.getByLabelText('Continuar votação'));
    expect(onCancelPartialTally).toHaveBeenCalledTimes(1);

    await fireEvent.press(screen.getByLabelText('Apurar agora'));
    expect(onConfirmPartialTally).toHaveBeenCalledTimes(1);
  });

  it('com todos os votos mostra "Todos os jogadores votaram!"', async () => {
    const room = createVotingRoom();
    const screen = await render(
      <CidadeDormeDaySection
        {...baseProps}
        room={room}
        currentPlayer={room.players[0]}
        votingProgress={COMPLETE}
      />
    );

    expect(screen.getByText('Todos os jogadores votaram!')).toBeTruthy();
    expect(screen.getByLabelText('Apurar Votos (5/5)')).toBeTruthy();
    expect(screen.queryByText('Faltam votar:')).toBeNull();
  });

  it('com o tempo esgotado avisa os jogadores que falta o Moderador apurar', async () => {
    const room = createVotingRoom();
    const player = await render(
      <CidadeDormeDaySection
        {...baseProps}
        room={room}
        currentPlayer={room.players[2]}
        isCurrentPlayerHost={false}
        secondsRemaining={0}
        isVotingTimeUp
      />
    );
    expect(
      player.getByText('O tempo de votação acabou. Aguardando o Moderador apurar os votos.')
    ).toBeTruthy();

    const host = await render(
      <CidadeDormeDaySection
        {...baseProps}
        room={room}
        currentPlayer={room.players[0]}
        secondsRemaining={0}
        isVotingTimeUp
      />
    );
    expect(host.queryByText(/Aguardando o Moderador apurar/)).toBeNull();
  });
});
