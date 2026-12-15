import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import type {
  DesenhoAwards,
  DesenhoPlayer,
} from '@/model/entities/multiplayerSession';
import { DesenhoPodiumSection } from '@/view/components/desenhoPodiumSection';

const PLAYERS: DesenhoPlayer[] = [
  {
    id: 'p1',
    nickname: 'Ana',
    isHost: false,
    score: 50,
    drawingScore: 10,
    firstGuessCount: 2,
    hasGuessedCurrentTurn: false,
  },
  {
    id: 'p2',
    nickname: 'Lucas',
    isHost: true,
    score: 35,
    drawingScore: 25,
    firstGuessCount: 0,
    hasGuessedCurrentTurn: false,
  },
  {
    id: 'p3',
    nickname: 'Pedro',
    isHost: false,
    score: 20,
    drawingScore: 5,
    firstGuessCount: 0,
    hasGuessedCurrentTurn: false,
  },
];

const AWARDS: DesenhoAwards = {
  generalChampion: PLAYERS[0],
  bestArtist: PLAYERS[1],
  eagleEye: PLAYERS[0],
};

describe('DesenhoPodiumSection — Pódio em degraus e prêmios (Issue #154)', () => {
  it('deve renderizar degraus 2º-1º-3º, destaque (Você), métricas dos prêmios e controles do Moderador', async () => {
    const onRestartLobby = jest.fn();
    const onExitRoom = jest.fn();

    const screen = await render(
      <DesenhoPodiumSection
        rankedPlayers={PLAYERS}
        awards={AWARDS}
        currentPlayerId="p2"
        isCurrentPlayerHost
        onRestartLobby={onRestartLobby}
        onExitRoom={onExitRoom}
      />
    );

    expect(screen.getByTestId('desenho-podium-steps')).toBeTruthy();
    expect(screen.getByTestId('desenho-podium-slot-1')).toBeTruthy();
    expect(screen.getByTestId('desenho-podium-slot-2')).toBeTruthy();
    expect(screen.getByTestId('desenho-podium-slot-3')).toBeTruthy();

    // Pódio e Classificação Completa mostram o jogador local.
    expect(screen.getAllByText('Lucas (Você)')).toHaveLength(2);
    // #248: Classificação Completa com forma da posição e barra até o 1º.
    expect(screen.getAllByTestId('rank-progress-bar', { includeHiddenElements: true })).toHaveLength(3);
    expect(screen.getAllByTestId('rank-shape-badge-1')).toHaveLength(2);
    // #248: os Destaques da Sala não repetem o 1º do pódio.
    expect(screen.queryByText(/^Campeão:/)).toBeNull();
    expect(screen.queryByText('50 pontos no placar geral')).toBeNull();
    expect(screen.getByText('Campeão Geral: Ana com 50 pts!')).toBeTruthy();
    expect(screen.getByText('Melhor Artista: Lucas (Você)')).toBeTruthy();
    expect(screen.getByText('25 pts desenhando')).toBeTruthy();
    expect(screen.getByText('Olho de Águia: Ana')).toBeTruthy();
    expect(screen.getByText('2x primeiro a acertar')).toBeTruthy();

    await fireEvent.press(screen.getByText('Jogar Novamente'));
    expect(onRestartLobby).toHaveBeenCalledTimes(1);

    await fireEvent.press(screen.getByText('Voltar ao Início'));
    expect(onExitRoom).toHaveBeenCalledTimes(1);
  });

  it('oculta Destaques da Sala quando não há Melhor Artista nem Olho de Águia (#248)', async () => {
    const screen = await render(
      <DesenhoPodiumSection
        rankedPlayers={PLAYERS}
        awards={{ generalChampion: PLAYERS[0], bestArtist: null, eagleEye: null }}
        currentPlayerId="p2"
        isCurrentPlayerHost={false}
        onRestartLobby={jest.fn()}
        onExitRoom={jest.fn()}
      />
    );

    expect(screen.queryByText('Destaques da Sala')).toBeNull();
    expect(screen.getByText('Campeão Geral: Ana com 50 pts!')).toBeTruthy();
  });

  it('deve exibir estado Reiniciando... quando isRestartingLobby=true e aviso de espera para convidados', async () => {
    const hostLoading = await render(
      <DesenhoPodiumSection
        rankedPlayers={PLAYERS}
        awards={AWARDS}
        currentPlayerId="p2"
        isCurrentPlayerHost
        isRestartingLobby
        onRestartLobby={jest.fn()}
        onExitRoom={jest.fn()}
      />
    );
    expect(hostLoading.getByText('Reiniciando...')).toBeTruthy();

    const guestView = await render(
      <DesenhoPodiumSection
        rankedPlayers={PLAYERS}
        awards={AWARDS}
        currentPlayerId="p1"
        isCurrentPlayerHost={false}
        onRestartLobby={jest.fn()}
        onExitRoom={jest.fn()}
      />
    );
    expect(guestView.queryByText('Jogar Novamente')).toBeNull();
    expect(
      guestView.getByText('Aguardando o Moderador iniciar uma nova partida...')
    ).toBeTruthy();
  });
});
