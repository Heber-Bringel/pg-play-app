import { authorizeRoomAction } from '../../cloudflare/realtime-signaling/src/roomAuth';
import {
  createCidadeDormeState,
  joinCidadeDormeState,
  projectCidadeDormeForViewer,
  startCidadeDormeMatchState,
} from '../../cloudflare/realtime-signaling/src/cidadeDormeEngine';
import {
  createDesenhoState,
  joinDesenhoState,
  projectDesenhoForViewer,
  startDesenhoTurnState,
} from '../../cloudflare/realtime-signaling/src/desenhoEngine';
import { RoomEngineError } from '../../cloudflare/realtime-signaling/src/roomTypes';

function captureEngineError(fn: () => unknown): RoomEngineError {
  try {
    fn();
  } catch (err: unknown) {
    if (err instanceof RoomEngineError) return err;
    throw err;
  }
  throw new Error('Era esperado um RoomEngineError.');
}

const PLAYERS = ['host', 'p2', 'p3'];

describe('Segurança das salas no Durable Object (Spec 069 / RNF11)', () => {
  describe('authorizeRoomAction — identidade apenas pelo X-Player-Token', () => {
    it('recusa ações sem token válido ou de jogador que já saiu da sala (401)', () => {
      const semToken = captureEngineError(() =>
        authorizeRoomAction({
          gameType: 'cidade_dorme',
          action: 'submitVote',
          body: { voterPlayerId: 'p2' },
          actorId: undefined,
          hostId: 'host',
          playerIds: PLAYERS,
        })
      );
      expect(semToken.status).toBe(401);

      const removido = captureEngineError(() =>
        authorizeRoomAction({
          gameType: 'adedonha',
          action: 'submitAnswers',
          body: {},
          actorId: 'ex-jogador',
          hostId: 'host',
          playerIds: PLAYERS,
        })
      );
      expect(removido.status).toBe(401);
    });

    it('impede que um jogador aja em nome de outro, mesmo enviando o id no corpo (403)', () => {
      const casos: Array<{
        gameType: 'adedonha' | 'cidade_dorme' | 'desenho';
        action: string;
        body: Record<string, unknown>;
      }> = [
        { gameType: 'adedonha', action: 'triggerStop', body: { playerId: 'p3' } },
        { gameType: 'adedonha', action: 'raiseDoubt', body: { playerId: 'p3' } },
        {
          gameType: 'cidade_dorme',
          action: 'submitNightAction',
          body: { actorPlayerId: 'p3' },
        },
        {
          gameType: 'cidade_dorme',
          action: 'submitVote',
          body: { voterPlayerId: 'p3' },
        },
        { gameType: 'desenho', action: 'addElement', body: { drawerId: 'p3' } },
        { gameType: 'desenho', action: 'submitGuess', body: { playerId: 'p3' } },
      ];

      for (const caso of casos) {
        const err = captureEngineError(() =>
          authorizeRoomAction({
            ...caso,
            actorId: 'p2',
            hostId: 'host',
            playerIds: PLAYERS,
          })
        );
        expect(err.status).toBe(403);
      }
    });

    it('reserva ações de moderação ao moderador (403 para os demais)', () => {
      const casos: Array<{
        gameType: 'adedonha' | 'cidade_dorme' | 'desenho';
        action: string;
      }> = [
        { gameType: 'adedonha', action: 'removePlayer' },
        { gameType: 'adedonha', action: 'judgeSubmission' },
        { gameType: 'cidade_dorme', action: 'startMatch' },
        { gameType: 'cidade_dorme', action: 'saveRoom' },
        { gameType: 'desenho', action: 'startTurn' },
        { gameType: 'desenho', action: 'restartLobby' },
      ];

      for (const caso of casos) {
        const err = captureEngineError(() =>
          authorizeRoomAction({
            ...caso,
            body: {},
            actorId: 'p2',
            hostId: 'host',
            playerIds: PLAYERS,
          })
        );
        expect(err.status).toBe(403);

        expect(
          authorizeRoomAction({
            ...caso,
            body: {},
            actorId: 'host',
            hostId: 'host',
            playerIds: PLAYERS,
          })
        ).toBe('host');
      }
    });

    it('permite jogadas próprias e ações de temporizador disparadas por qualquer jogador', () => {
      expect(
        authorizeRoomAction({
          gameType: 'cidade_dorme',
          action: 'submitVote',
          body: { voterPlayerId: 'p2' },
          actorId: 'p2',
          hostId: 'host',
          playerIds: PLAYERS,
        })
      ).toBe('p2');

      for (const caso of [
        { gameType: 'desenho' as const, action: 'finishTurn' },
        { gameType: 'cidade_dorme' as const, action: 'advanceNightTurn' },
        { gameType: 'cidade_dorme' as const, action: 'resolveDawn' },
      ]) {
        expect(
          authorizeRoomAction({
            ...caso,
            body: {},
            actorId: 'p3',
            hostId: 'host',
            playerIds: PLAYERS,
          })
        ).toBe('p3');
      }
    });
  });

  describe('Projeção para convidado (sem token)', () => {
    it('Cidade Dorme: convidado não herda a visão do moderador e não vê nenhum papel', () => {
      let state = createCidadeDormeState('CD2026', 'host', 'Douglas');
      state = joinCidadeDormeState(state, 'p2', 'Ana').state;
      state = joinCidadeDormeState(state, 'p3', 'Lucas').state;
      state = joinCidadeDormeState(state, 'p4', 'Marta').state;
      state = joinCidadeDormeState(state, 'p5', 'Pedro').state;
      state = startCidadeDormeMatchState(
        state,
        {
          host: 'assassino',
          p2: 'anjo',
          p3: 'detetive',
          p4: 'cidadao',
          p5: 'cidadao',
        },
        'Papéis distribuídos!'
      );

      const guestView = projectCidadeDormeForViewer(state, undefined);
      expect(guestView.players.every((p) => p.role === null)).toBe(true);
      expect(guestView.allyAssassinIds).toEqual([]);
      expect(guestView.detectiveVerdict).toBeNull();

      // O próprio moderador autenticado continua vendo o seu papel
      const hostView = projectCidadeDormeForViewer(state, 'host');
      expect(hostView.players.find((p) => p.id === 'host')?.role).toBe(
        'assassino'
      );
    });

    it('Desenho: convidado não vê a palavra secreta quando o moderador é o desenhista', () => {
      let state = createDesenhoState('DR2026', 'host', 'Douglas');
      state = joinDesenhoState(state, 'p2', 'Heber').state;
      state = startDesenhoTurnState(state, {
        drawerId: 'host',
        drawerOrder: ['host', 'p2'],
        currentDrawerIndex: 0,
        currentRound: 1,
        cardId: 'c1',
        secretWord: 'Girafa',
        category: 'Animais',
        usedCardIds: ['c1'],
        phaseEndsAt: new Date(Date.now() + 90_000).toISOString(),
        expectedPhase: 'lobby',
      });

      expect(projectDesenhoForViewer(state, undefined).currentSecretWord).toBeNull();
      expect(projectDesenhoForViewer(state, 'host').currentSecretWord).toBe(
        'Girafa'
      );
    });
  });
});
