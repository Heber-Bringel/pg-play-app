import { MemoryMultiplayerRoomService } from '@/infra/services/memoryMultiplayerRoomService';
import { CloudflareMultiplayerRoomService } from '@/infra/services/cloudflareMultiplayerRoomService';
import {
  ADEDONHA_LETTER_REVEAL_SECONDS,
  ADEDONHA_MIN_STOP_ELAPSED_SECONDS,
} from '@/model/entities/multiplayerSession';
import { AuthError, ConflictError, DataSourceError, ValidationError } from '@/model/errors';
import { AdedonhaUseCases } from '@/usecase/adedonhaUseCases';


describe('AdedonhaUseCases — Regras de Negócio da Adedonha Bíblica (UC08)', () => {
  it('deve carregar a sala padrão, sugerir colunas bíblicas e permitir adicionar/remover colunas (RF21)', async () => {
    const roomService = new MemoryMultiplayerRoomService();
    const useCases = new AdedonhaUseCases(roomService);

    expect(useCases.getSuggestedColumns().length).toBeGreaterThanOrEqual(5);

    const initialRoom = await useCases.getRoom();
    expect(initialRoom.code).toBe('PG2026');
    expect(initialRoom.config.columns).toHaveLength(3);

    const withAdded = await useCases.addColumn(
      initialRoom.id,
      'Milagre ou Parábola'
    );
    expect(withAdded.config.columns).toContain('Milagre ou Parábola');

    const afterRemove = await useCases.removeColumn(
      initialRoom.id,
      'Milagre ou Parábola'
    );
    expect(afterRemove.config.columns).toHaveLength(3);
  });

  it('deve lançar ValidationError ao adicionar coluna curta, duplicada ou remover a última coluna (RF21)', async () => {
    const roomService = new MemoryMultiplayerRoomService();
    const useCases = new AdedonhaUseCases(roomService);
    const room = await useCases.getRoom();

    await expect(useCases.addColumn(room.id, 'A')).rejects.toThrow(
      ValidationError
    );
    await expect(
      useCases.addColumn(room.id, 'personagem biblico')
    ).rejects.toThrow(ValidationError);

    await useCases.removeColumn(room.id, 'Livro da Bíblia');
    await useCases.removeColumn(room.id, 'Cidade, Monte ou Rio Bíblico');
    await expect(
      useCases.removeColumn(room.id, 'Personagem Bíblico')
    ).rejects.toThrow(ValidationError);
  });

  it('deve sortear letra na Roleta Expressiva sem repetir letras usadas e filtrando K, W, Y (RF21)', async () => {
    const roomService = new MemoryMultiplayerRoomService();
    const useCases = new AdedonhaUseCases(roomService);
    const room = await useCases.getRoom();

    const available = useCases.getAvailableLetters(room);
    expect(available).not.toContain('K');
    expect(available).not.toContain('W');
    expect(available).not.toContain('Y');

    const spunRoom = await useCases.spinRoulette(room.id, 'D');
    expect(spunRoom.currentLetter).toBe('D');
    expect(spunRoom.phase).toBe('filling');
    expect(spunRoom.usedLetters).toContain('D');

    await expect(useCases.spinRoulette(room.id, 'D')).rejects.toThrow(
      ValidationError
    );
    await expect(useCases.spinRoulette(room.id, 'K')).rejects.toThrow(
      ValidationError
    );
  });

  it('deve validar instantaneamente a letra inicial ignorando acentos e habilitar o botão ADEDONHA! (RF22)', () => {
    const roomService = new MemoryMultiplayerRoomService();
    const useCases = new AdedonhaUseCases(roomService);

    expect(useCases.validateAnswerInitial('Davi', 'D')).toBeNull();
    expect(useCases.validateAnswerInitial('Áquila', 'A')).toBeNull();
    expect(useCases.validateAnswerInitial('Moisés', 'D')).toBe(
      'A resposta deve começar com a letra D'
    );

    const columns = ['Personagem Bíblico', 'Livro da Bíblia'];
    expect(
      useCases.canTriggerStop(
        columns,
        { 'Personagem Bíblico': 'Davi', 'Livro da Bíblia': '' },
        'D'
      )
    ).toBe(false);

    expect(
      useCases.canTriggerStop(
        columns,
        { 'Personagem Bíblico': 'Davi', 'Livro da Bíblia': 'Daniel' },
        'D'
      )
    ).toBe(true);
  });

  it('deve acionar ADEDONHA!, pré-classificar respostas (+10 única, +5 repetida), levantar dúvida e julgar pelo Moderador (RF22, RF23)', async () => {
    const roomService = new MemoryMultiplayerRoomService();
    const useCases = new AdedonhaUseCases(roomService);
    const room = await useCases.getRoom();

    await useCases.spinRoulette(room.id, 'D');

    const baseNow = Date.now();
    const nowSpy = jest
      .spyOn(Date, 'now')
      .mockReturnValue(
        baseNow +
          (ADEDONHA_LETTER_REVEAL_SECONDS + ADEDONHA_MIN_STOP_ELAPSED_SECONDS + 1) *
            1000
      );
    let tallyRoom!: Awaited<ReturnType<typeof useCases.triggerAdedonha>>;
    try {
      await expect(
        useCases.triggerAdedonha(room.id, 'player-host', {
          'Personagem Bíblico': 'Davi',
          'Livro da Bíblia': 'Malaquias',
          'Cidade, Monte ou Rio Bíblico': 'Damasco',
        })
      ).rejects.toThrow(ValidationError);

      tallyRoom = await useCases.triggerAdedonha(room.id, 'player-host', {
        'Personagem Bíblico': 'Débora',
        'Livro da Bíblia': 'Daniel',
        'Cidade, Monte ou Rio Bíblico': 'Damasco',
      });
    } finally {
      nowSpy.mockRestore();
    }

    expect(tallyRoom.phase).toBe('tally');
    expect(tallyRoom.stopTriggeredBy).toBe('Líder do PG');

    const deboraSub = tallyRoom.submissions.find(
      (s) => s.playerId === 'player-host' && s.columnName === 'Personagem Bíblico'
    );
    expect(deboraSub?.status).toBe('unique');
    expect(deboraSub?.points).toBe(10);

    const danielBookSub = tallyRoom.submissions.find(
      (s) => s.playerId === 'player-host' && s.columnName === 'Livro da Bíblia'
    );
    expect(danielBookSub?.status).toBe('repeated');
    expect(danielBookSub?.points).toBe(5);

    await expect(
      useCases.raiseDoubt(room.id, deboraSub!.id, 'player-host')
    ).rejects.toThrow(ValidationError);

    const afterDoubt = await useCases.raiseDoubt(
      room.id,
      deboraSub!.id,
      'player-2'
    );
    const doubted = afterDoubt.submissions.find((s) => s.id === deboraSub!.id);
    expect(doubted?.doubtCount).toBe(1);
    expect(doubted?.doubtPlayerIds).toContain('player-2');

    await expect(
      useCases.raiseDoubt(room.id, deboraSub!.id, 'player-2')
    ).rejects.toThrow(ValidationError);

    const afterJudge = await useCases.judgeSubmission(
      room.id,
      deboraSub!.id,
      'invalid'
    );
    const invalidated = afterJudge.submissions.find(
      (s) => s.id === deboraSub!.id
    );
    expect(invalidated?.status).toBe('invalid');
    expect(invalidated?.points).toBe(0);

    const nextCol1 = await useCases.advanceTallyColumn(room.id);
    expect(nextCol1.currentTallyColumnIndex).toBe(1);

    const nextCol2 = await useCases.advanceTallyColumn(room.id);
    expect(nextCol2.currentTallyColumnIndex).toBe(2);

    const summaryRoom = await useCases.advanceTallyColumn(room.id);
    expect(summaryRoom.phase).toBe('round_summary');

    const awards = useCases.getAwards(summaryRoom);
    expect(awards.generalChampion).not.toBeNull();
    expect(awards.fastestHand?.nickname).toBe('Líder do PG');

    const nextRoundRoom = await useCases.advanceToNextRound(room.id);
    expect(nextRoundRoom.currentRound).toBe(2);
    expect(nextRoundRoom.phase).toBe('lobby');
  });

  it('deve criar/entrar em sala, encerrar por tempo esgotado e validar erros do CloudflareMultiplayerRoomService', async () => {
    const roomService = new MemoryMultiplayerRoomService();
    const useCases = new AdedonhaUseCases(roomService);

    await expect(useCases.createRoom('A')).rejects.toThrow(ValidationError);
    const created = await useCases.createRoom('Moderador PG');
    expect(created.players[0].nickname).toBe('Moderador PG');

    await expect(useCases.joinRoom('12', 'João')).rejects.toThrow(
      ValidationError
    );
    const joined = await useCases.joinRoom(created.code, 'Rebeca');
    expect(joined.players.some((p) => p.nickname === 'Rebeca')).toBe(true);

    await useCases.spinRoulette(created.id);
    const timedOut = await useCases.finishRoundByTimeOut(
      created.id,
      'player-host',
      {}
    );
    expect(timedOut.phase).toBe('tally');

    const unconfiguredCloudflare = new CloudflareMultiplayerRoomService({
      baseUrl: '',
    });
    await expect(unconfiguredCloudflare.getAdedonhaRoom()).rejects.toThrow(
      ValidationError
    );

    const unconfiguredCreate = new CloudflareMultiplayerRoomService({
      baseUrl: '',
    });
    await expect(unconfiguredCreate.createAdedonhaRoom('Ana')).rejects.toThrow(
      AuthError
    );

    const configuredWithoutTransport = new CloudflareMultiplayerRoomService(
      { baseUrl: 'https://pg-play.example.workers.dev' },
      (async () => {
        throw new Error('network failed');
      }) as unknown as typeof fetch
    );
    await expect(
      configuredWithoutTransport.getAdedonhaRoom('PG2026')
    ).rejects.toThrow(DataSourceError);

    const serverSnapshot = await roomService.getAdedonhaRoom(created.id);
    const configuredWithServer = new CloudflareMultiplayerRoomService(
      { baseUrl: 'https://pg-play.example.workers.dev' },
      (async () => ({
        ok: true,
        status: 200,
        json: async () => ({ room: serverSnapshot }),
      })) as unknown as typeof fetch,
      undefined,
      undefined,
      null
    );
    const synced = await configuredWithServer.getAdedonhaRoom(created.id);
    expect(synced.id).toBe(created.id);

    const listener = jest.fn();
    const unsubscribe = useCases.subscribeToRoom(created.id, listener);
    await useCases.addColumn(created.id, 'Milagre Bíblico');
    expect(listener).toHaveBeenCalledTimes(1);
    unsubscribe();

    const localId = await useCases.getLocalPlayerId(created.id);
    const rebeca = joined.players.find((p) => p.nickname === 'Rebeca');
    expect(localId).toBe(rebeca?.id);
  });

  it('deve executar o fluxo de contagem regressiva de 5s (stop_countdown) e finalizar apuração', async () => {
    const roomService = new MemoryMultiplayerRoomService();
    const useCases = new AdedonhaUseCases(roomService);
    const room = await useCases.createRoom('Heber');
    await useCases.spinRoulette(room.id, 'D');

    const unlockOffsetMs =
      (ADEDONHA_LETTER_REVEAL_SECONDS + ADEDONHA_MIN_STOP_ELAPSED_SECONDS + 1) *
      1000;
    const nowSpy = jest
      .spyOn(Date, 'now')
      .mockReturnValue(Date.now() + unlockOffsetMs);
    let countdownRoom!: Awaited<ReturnType<typeof useCases.startStopCountdown>>;
    try {
      countdownRoom = await useCases.startStopCountdown(
        room.id,
        'player-host',
        {
          'Personagem Bíblico': 'Davi',
          'Livro da Bíblia': 'Daniel',
          'Cidade, Monte ou Rio Bíblico': 'Damasco',
        }
      );
    } finally {
      nowSpy.mockRestore();
    }
    expect(countdownRoom.phase).toBe('stop_countdown');
    expect(countdownRoom.stopTriggeredBy).toBe('Heber');

    await useCases.submitAnswers(room.id, 'player-2', {
      'Personagem Bíblico': 'Débora',
      'Livro da Bíblia': 'Deuteronômio',
      'Cidade, Monte ou Rio Bíblico': 'Dã',
    });

    const tallyRoom = await useCases.finalizeStopCountdown(room.id);
    expect(tallyRoom.phase).toBe('tally');
    expect(
      tallyRoom.submissions.some(
        (s) => s.playerId === 'player-2' && s.answerText === 'Débora'
      )
    ).toBe(true);
  });

  it('deve remover participante convidado, reiniciar partida (revanche) e pular openRoundFilling quando spin já retorna filling', async () => {
    const roomService = new MemoryMultiplayerRoomService();
    const useCases = new AdedonhaUseCases(roomService);
    const created = await useCases.createRoom('Heber');

    await expect(useCases.removePlayer(created.id, '   ')).rejects.toThrow(
      ValidationError
    );
    await expect(
      useCases.removePlayer(created.id, 'player-host')
    ).rejects.toThrow(ValidationError);

    const afterRemove = await useCases.removePlayer(created.id, 'player-2');
    expect(afterRemove.players.some((p) => p.id === 'player-2')).toBe(false);

    await useCases.spinRoulette(created.id, 'D');
    const nowSpy = jest
      .spyOn(Date, 'now')
      .mockReturnValue(
        Date.now() +
          (ADEDONHA_LETTER_REVEAL_SECONDS + ADEDONHA_MIN_STOP_ELAPSED_SECONDS + 1) *
            1000
      );
    try {
      await useCases.triggerAdedonha(created.id, 'player-host', {
        'Personagem Bíblico': 'Davi',
        'Livro da Bíblia': 'Daniel',
        'Cidade, Monte ou Rio Bíblico': 'Damasco',
      });
    } finally {
      nowSpy.mockRestore();
    }

    const restarted = await useCases.restartMatch(created.id);
    expect(restarted.phase).toBe('lobby');
    expect(restarted.currentRound).toBe(1);
    expect(restarted.usedLetters).toEqual([]);
    expect(restarted.submissions).toEqual([]);
    expect(restarted.players.every((p) => p.score === 0)).toBe(true);

    const openSpy = jest.spyOn(roomService, 'openRoundFilling');
    jest
      .spyOn(roomService, 'spinAlphabetRoulette')
      .mockResolvedValueOnce({ ...restarted, phase: 'filling', currentLetter: 'E' });
    const fastSpin = await useCases.spinRoulette(created.id, 'E');
    expect(fastSpin.phase).toBe('filling');
    expect(openSpy).not.toHaveBeenCalled();
  });

  it('deve combinar pacotes temáticos, impedir desmarcar o último, aceitar até 15 colunas e novas durações/rodadas (Spec 059)', async () => {
    const roomService = new MemoryMultiplayerRoomService();
    const useCases = new AdedonhaUseCases(roomService);
    const room = await useCases.createRoom('Ana');

    // Padrão inicia apenas com Bíblico
    expect(room.config.selectedPacks).toEqual(['Bíblico']);

    // Não permite desmarcar o último pacote ativo
    await expect(useCases.togglePack(room.id, 'Bíblico')).rejects.toThrow(
      ValidationError
    );

    // Combina com Adedonha Clássica e Entretenimento & Cultura
    const withClassica = await useCases.togglePack(room.id, 'Adedonha Clássica');
    expect(withClassica.config.selectedPacks).toEqual([
      'Bíblico',
      'Adedonha Clássica',
    ]);
    expect(withClassica.config.columns).toContain('Nome');
    expect(withClassica.config.columns).toContain('CEP / Lugar');
    expect(withClassica.config.columns).toContain('Animal');
    const suggested = useCases.getSuggestedColumns(withClassica.config.selectedPacks);
    expect(suggested).toContain('Personagem Bíblico');
    expect(suggested).toContain('Animal');
    expect(suggested).toContain('CEP / Lugar');

    // Coluna personalizada é preservada quando desmarca o pacote Bíblico
    const withCustom = await useCases.addColumn(room.id, 'Versículo Favorito');
    expect(withCustom.config.columns).toContain('Versículo Favorito');
    const onlyClassica = await useCases.togglePack(room.id, 'Bíblico');
    expect(onlyClassica.config.selectedPacks).toEqual(['Adedonha Clássica']);
    expect(onlyClassica.config.columns).not.toContain('Personagem Bíblico');
    expect(onlyClassica.config.columns).toContain('Nome');
    expect(onlyClassica.config.columns).toContain('Versículo Favorito');

    const withCulture = await useCases.togglePack(
      room.id,
      'Entretenimento & Cultura'
    );
    expect(withCulture.config.columns).toContain('Filme ou Série');
    const allSuggested = useCases.getSuggestedColumns(
      withCulture.config.selectedPacks
    );
    expect(allSuggested).toContain('Filme ou Série');

    // Permite adicionar até 15 colunas e bloqueia a 16ª
    for (let idx = withCulture.config.columns.length + 1; idx <= 15; idx += 1) {
      const updated = await useCases.addColumn(room.id, `Coluna Extra ${idx}`);
      expect(updated.config.columns).toHaveLength(idx);
    }
    await expect(useCases.addColumn(room.id, 'Coluna 16')).rejects.toThrow(
      ValidationError
    );

    // Aceita novas opções de duração (45s) e rodadas (3)
    const reconfigured = await useCases.updateConfig(room.id, {
      roundDurationSeconds: 45,
      totalRounds: 3,
    });
    expect(reconfigured.config.roundDurationSeconds).toBe(45);
    expect(reconfigured.config.totalRounds).toBe(3);
  });

  it('sorteia letra de forma aleatória sobre as disponíveis quando preferredLetter não é informado', async () => {
    const roomService = new MemoryMultiplayerRoomService();
    const randomValues = [0.5, 0.99];
    let callIdx = 0;
    const useCases = new AdedonhaUseCases(
      roomService,
      () => randomValues[callIdx++] ?? 0.25
    );

    const room = await useCases.createRoom('Moderador');
    const availableFirst = useCases.getAvailableLetters(room);
    const expectedFirst = availableFirst[Math.floor(0.5 * availableFirst.length)];

    const firstSpin = await useCases.spinRoulette(room.id);
    expect(firstSpin.currentLetter).toBe(expectedFirst);
    expect(firstSpin.currentLetter).not.toBe('A');

    // Na rodada seguinte a lista disponível já exclui a primeira letra sorteada e respeita excludeHardLetters.
    const availableSecond = useCases.getAvailableLetters(firstSpin);
    expect(availableSecond).not.toContain(expectedFirst);
    expect(availableSecond).not.toContain('K');
    const expectedSecond = availableSecond[Math.floor(0.99 * availableSecond.length)];

    await useCases.finishRoundByTimeOut(room.id, room.hostId, {});
    const afterTally = await useCases.advanceTallyColumn(room.id);
    // Avança todas as colunas até round_summary para ir à próxima rodada
    let summary = afterTally;
    while (summary.phase === 'tally') {
      summary = await useCases.advanceTallyColumn(room.id);
    }
    const nextRoundRoom = await useCases.advanceToNextRound(room.id);
    const secondSpin = await useCases.spinRoulette(nextRoundRoom.id);
    expect(secondSpin.currentLetter).toBe(expectedSecond);
    expect(secondSpin.currentLetter).not.toBe(firstSpin.currentLetter);
  });

  it('deve coletar respostas de 5 jogadores via startTimeOutCountdown sem GET redundante em submitAnswers (#194)', async () => {
    const roomService = new MemoryMultiplayerRoomService();
    const useCases = new AdedonhaUseCases(roomService);
    const room = await useCases.createRoom('Moderador-Heber');
    const rBruno = await useCases.joinRoom(room.code, 'Bruno');
    const rCarla = await useCases.joinRoom(room.code, 'Carla');
    const rDavi = await useCases.joinRoom(room.code, 'Davi');
    // A sala padrão já vem com player-host, player-2 (Ana) e player-3 (Lucas);
    // aqui usamos os 5 primeiros jogadores para o cenário.
    const brunoId = rBruno.players.find((p) => p.nickname === 'Bruno')!.id;
    const carlaId = rCarla.players.find((p) => p.nickname === 'Carla')!.id;
    const daviId = rDavi.players.find((p) => p.nickname === 'Davi')!.id;

    await useCases.spinRoulette(room.id, 'D');

    const getRoomSpy = jest.spyOn(roomService, 'getAdedonhaRoom');
    const countdownRoom = await useCases.startTimeOutCountdown(
      room.id,
      'player-host',
      {
        'Personagem Bíblico': 'Davi',
        'Livro da Bíblia': 'Daniel',
        'Cidade, Monte ou Rio Bíblico': 'Damasco',
      }
    );
    expect(countdownRoom.phase).toBe('stop_countdown');
    expect(countdownRoom.stopTriggeredBy).toBeNull();

    // submitAnswers não faz GET redundante antes do POST
    getRoomSpy.mockClear();
    await useCases.submitAnswers(room.id, brunoId, {
      'Personagem Bíblico': 'Débora',
      'Livro da Bíblia': 'Deuteronômio',
      'Cidade, Monte ou Rio Bíblico': 'Derbe',
    });
    await useCases.submitAnswers(room.id, carlaId, {
      'Personagem Bíblico': 'Dalila',
      'Livro da Bíblia': 'Daniel',
      'Cidade, Monte ou Rio Bíblico': 'Dã',
    });
    await useCases.submitAnswers(room.id, daviId, {
      'Personagem Bíblico': 'Daniel',
      'Livro da Bíblia': 'Daniel',
      'Cidade, Monte ou Rio Bíblico': 'Damasco',
    });
    expect(getRoomSpy).not.toHaveBeenCalled();

    const tallied = await useCases.finalizeStopCountdown(room.id);
    expect(tallied.phase).toBe('tally');
    expect(tallied.submissions.some((s) => s.playerId === brunoId)).toBe(true);
    expect(tallied.submissions.some((s) => s.playerId === carlaId)).toBe(true);
    expect(tallied.submissions.some((s) => s.playerId === daviId)).toBe(true);
  });

  it('bloqueia startStopCountdown antes dos 15s e preserva respostas do perdedor na corrida (#189)', async () => {
    const roomService = new MemoryMultiplayerRoomService();
    const useCases = new AdedonhaUseCases(roomService);
    const room = await useCases.createRoom('Heber');
    await useCases.spinRoulette(room.id, 'D');

    // Antes dos 15s mínimos, startStopCountdown falha com ConflictError
    await expect(
      useCases.startStopCountdown(room.id, 'player-host', {
        'Personagem Bíblico': 'Davi',
        'Livro da Bíblia': 'Daniel',
        'Cidade, Monte ou Rio Bíblico': 'Damasco',
      })
    ).rejects.toThrow(ConflictError);

    const afterMinMs =
      Date.now() +
      (ADEDONHA_LETTER_REVEAL_SECONDS + ADEDONHA_MIN_STOP_ELAPSED_SECONDS + 1) *
        1000;
    const nowSpy = jest.spyOn(Date, 'now').mockReturnValue(afterMinMs);
    try {
      const winnerRoom = await useCases.startStopCountdown(
        room.id,
        'player-2',
        {
          'Personagem Bíblico': 'Débora',
          'Livro da Bíblia': 'Deuteronômio',
          'Cidade, Monte ou Rio Bíblico': 'Derbe',
        }
      );
      expect(winnerRoom.stopTriggeredBy).toBe('Ana');

      // Segundo jogador tenta gritar logo depois: vencedor continua 'Ana' e respostas de 'player-host' são salvas
      const loserRoom = await useCases.startStopCountdown(
        room.id,
        'player-host',
        {
          'Personagem Bíblico': 'Davi',
          'Livro da Bíblia': 'Daniel',
          'Cidade, Monte ou Rio Bíblico': 'Damasco',
        }
      );
      expect(loserRoom.stopTriggeredBy).toBe('Ana');
      expect(
        loserRoom.submissions.some(
          (s) => s.playerId === 'player-host' && s.answerText === 'Davi'
        )
      ).toBe(true);
    } finally {
      nowSpy.mockRestore();
    }
  });

  it('aplica trava de 15s via phaseEndsAt mesmo quando o servidor não envia stopAvailableAt e recupera fase presa em roulette (#189)', async () => {
    const roomService = new MemoryMultiplayerRoomService();
    const useCases = new AdedonhaUseCases(roomService);
    const room = await useCases.createRoom('Heber');
    const filling = await useCases.spinRoulette(room.id, 'B');

    // Simula Worker legado sem `stopAvailableAt`
    const legacyRoom = { ...filling, stopAvailableAt: undefined };
    jest.spyOn(roomService, 'getAdedonhaRoom').mockResolvedValueOnce(legacyRoom);

    await expect(
      useCases.startStopCountdown(room.id, 'player-host', {
        'Personagem Bíblico': 'Barnabé',
        'Livro da Bíblia': 'Baruque',
        'Cidade, Monte ou Rio Bíblico': 'Belém',
      })
    ).rejects.toThrow(ConflictError);

    // Simula sala presa em 'roulette' e recuperação via ensureRoundFillingOpen
    const rouletteRoom = await roomService.spinAlphabetRoulette(room.id, 'C');
    expect(rouletteRoom.phase).toBe('roulette');
    const recovered = await useCases.ensureRoundFillingOpen(room.id);
    expect(recovered.phase).toBe('filling');
  });

  it('calcula ranking determinístico, delta da rodada, variação de posição e empate em getRoundStandings (#223)', () => {
    const useCases = new AdedonhaUseCases(new MemoryMultiplayerRoomService());
    const standings = useCases.getRoundStandings({
      id: 'room-tie',
      code: 'TIE123',
      gameType: 'adedonha',
      hostId: 'p1',
      phase: 'round_summary',
      version: 4,
      phaseEndsAt: null,
      config: {
        columns: ['Personagem Bíblico', 'Livro da Bíblia'],
        roundDurationSeconds: 90,
        totalRounds: 3,
        excludeHardLetters: true,
      },
      currentRound: 2,
      currentLetter: 'M',
      usedLetters: ['A', 'M'],
      currentTallyColumnIndex: 0,
      stopTriggeredBy: 'Ana',
      players: [
        {
          id: 'p1',
          nickname: 'Mod',
          isHost: true,
          score: 30,
          stopCount: 1,
          uniqueAnswersCount: 2,
        },
        {
          id: 'p2',
          nickname: 'Ana',
          isHost: false,
          score: 40,
          stopCount: 1,
          uniqueAnswersCount: 3,
        },
        {
          id: 'p3',
          nickname: 'Bruno',
          isHost: false,
          score: 30,
          stopCount: 0,
          uniqueAnswersCount: 3,
        },
      ],
      submissions: [
        // Rodada 1 (ignorada no delta da rodada 2)
        {
          id: 's1',
          roomId: 'room-tie',
          roundNumber: 1,
          playerId: 'p1',
          playerNickname: 'Mod',
          columnName: 'Personagem Bíblico',
          answerText: 'Abraão',
          status: 'unique',
          doubtCount: 0,
          points: 20,
        },
        // Rodada 2
        {
          id: 's2',
          roomId: 'room-tie',
          roundNumber: 2,
          playerId: 'p2',
          playerNickname: 'Ana',
          columnName: 'Personagem Bíblico',
          answerText: 'Moisés',
          status: 'unique',
          doubtCount: 0,
          points: 20,
        },
        {
          id: 's3',
          roomId: 'room-tie',
          roundNumber: 2,
          playerId: 'p1',
          playerNickname: 'Mod',
          columnName: 'Personagem Bíblico',
          answerText: 'Mateus',
          status: 'unique',
          doubtCount: 0,
          points: 10,
        },
        {
          id: 's4',
          roomId: 'room-tie',
          roundNumber: 2,
          playerId: 'p3',
          playerNickname: 'Bruno',
          columnName: 'Personagem Bíblico',
          answerText: 'Marcos',
          status: 'repeated',
          doubtCount: 0,
          points: 5,
        },
      ],
    });

    // Ana (40) em 1º; empate em 30 pts -> Bruno (3 únicas) antes de Mod (2 únicas)
    expect(standings.rankedPlayers.map((p) => p.id)).toEqual(['p2', 'p3', 'p1']);
    expect(standings.hasTie).toBe(true);
    expect(standings.tieBreakCriterion).toContain('respostas únicas');
    expect(standings.summaryByPlayerId.p2).toMatchObject({
      roundPointsDelta: 20,
      rankDelta: 1,
      isTied: false,
    });
    expect(standings.summaryByPlayerId.p3.isTied).toBe(true);
    expect(standings.summaryByPlayerId.p1.isTied).toBe(true);
  });
});
