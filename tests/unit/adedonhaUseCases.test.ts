import { MemoryMultiplayerRoomService } from '@/infra/services/memoryMultiplayerRoomService';
import { CloudflareMultiplayerRoomService } from '@/infra/services/cloudflareMultiplayerRoomService';
import {
  ADEDONHA_LETTER_REVEAL_SECONDS,
  ADEDONHA_MIN_STOP_ELAPSED_SECONDS,
} from '@/model/entities/multiplayerSession';
import { AuthError, ConflictError, DataSourceError, ValidationError } from '@/model/errors';
import { ADEDONHA_COLUMNS_BY_PACK, AdedonhaUseCases } from '@/usecase/adedonhaUseCases';


describe('AdedonhaUseCases — Regras de Negócio da Adedonha (UC08)', () => {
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
      useCases.addColumn(room.id, 'nome')
    ).rejects.toThrow(ValidationError);

    await useCases.removeColumn(room.id, 'CEP / Lugar');
    await useCases.removeColumn(room.id, 'Animal');
    await expect(
      useCases.removeColumn(room.id, 'Nome')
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

    const columns = ['Nome', 'CEP / Lugar'];
    expect(
      useCases.canTriggerStop(
        columns,
        { 'Nome': 'Davi', 'CEP / Lugar': '' },
        'D'
      )
    ).toBe(false);

    expect(
      useCases.canTriggerStop(
        columns,
        { 'Nome': 'Davi', 'CEP / Lugar': 'Diadema' },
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
          'Nome': 'Davi',
          'CEP / Lugar': 'Manaus',
          'Animal': 'Damasco',
        })
      ).rejects.toThrow(ValidationError);

      tallyRoom = await useCases.triggerAdedonha(room.id, 'player-host', {
        'Nome': 'Débora',
        'CEP / Lugar': 'Diadema',
        'Animal': 'Damasco',
      });
    } finally {
      nowSpy.mockRestore();
    }

    expect(tallyRoom.phase).toBe('tally');
    expect(tallyRoom.stopTriggeredBy).toBe('Líder do PG');

    const deboraSub = tallyRoom.submissions.find(
      (s) => s.playerId === 'player-host' && s.columnName === 'Nome'
    );
    expect(deboraSub?.status).toBe('unique');
    expect(deboraSub?.points).toBe(10);

    const danielBookSub = tallyRoom.submissions.find(
      (s) => s.playerId === 'player-host' && s.columnName === 'CEP / Lugar'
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
          'Nome': 'Davi',
          'CEP / Lugar': 'Diadema',
          'Animal': 'Damasco',
        }
      );
    } finally {
      nowSpy.mockRestore();
    }
    expect(countdownRoom.phase).toBe('stop_countdown');
    expect(countdownRoom.stopTriggeredBy).toBe('Heber');

    await useCases.submitAnswers(room.id, 'player-2', {
      'Nome': 'Débora',
      'CEP / Lugar': 'Dinamarca',
      'Animal': 'Dã',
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
        'Nome': 'Davi',
        'CEP / Lugar': 'Diadema',
        'Animal': 'Damasco',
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

  it('participantes simulados respondem às categorias padrão com a letra sorteada (#234)', async () => {
    const roomService = new MemoryMultiplayerRoomService();
    const useCases = new AdedonhaUseCases(roomService);
    const room = await useCases.createRoom('Ana');
    await useCases.spinRoulette(room.id, 'P');
    await roomService.openRoundFilling(room.id);
    const answered = await roomService.submitPlayerAnswers(room.id, 'player-host', {
      Nome: 'Priscila',
      'CEP / Lugar': 'Picos',
      Animal: 'Pavão',
    });

    const simulated = answered.submissions.filter((s) => s.playerId !== 'player-host');
    expect(simulated).toHaveLength(6);
    expect(simulated.map((s) => s.answerText)).toEqual(
      expect.arrayContaining(['Patrícia', 'Pedro', 'Piripiri', 'Portugal', 'Pato', 'Panda'])
    );
  });

  it('não sugere categoria bíblica com o pacote Bíblico desmarcado (#234)', () => {
    const useCases = new AdedonhaUseCases(new MemoryMultiplayerRoomService());
    const neutras = [
      ...useCases.getSuggestedColumns(),
      ...useCases.getSuggestedColumns(['Adedonha Clássica', 'Entretenimento & Cultura']),
    ];
    for (const column of neutras) {
      expect(ADEDONHA_COLUMNS_BY_PACK['Bíblico']).not.toContain(column);
    }
  });

  it('só com o pacote Bíblico, mantém as 3 categorias iniciais e as 7 sugestões de antes (#234)', async () => {
    const useCases = new AdedonhaUseCases(new MemoryMultiplayerRoomService());
    const room = await useCases.createRoom('Ana');
    await useCases.togglePack(room.id, 'Bíblico');
    const onlyBiblico = await useCases.togglePack(room.id, 'Adedonha Clássica');

    expect(onlyBiblico.config.selectedPacks).toEqual(['Bíblico']);
    expect(onlyBiblico.config.columns).toEqual([
      'Personagem Bíblico',
      'Livro da Bíblia',
      'Cidade, Monte ou Rio Bíblico',
    ]);
    expect(
      useCases.getSuggestedColumns(onlyBiblico.config.selectedPacks)
    ).toHaveLength(7);
  });

  it('deve combinar pacotes temáticos, impedir desmarcar o último, aceitar até 15 colunas e novas durações/rodadas (Spec 059)', async () => {
    const roomService = new MemoryMultiplayerRoomService();
    const useCases = new AdedonhaUseCases(roomService);
    const room = await useCases.createRoom('Ana');

    // Sala nova é uma Adedonha comum, sem nada bíblico (#234)
    expect(room.config.selectedPacks).toEqual(['Adedonha Clássica']);
    expect(room.config.columns).toEqual(['Nome', 'CEP / Lugar', 'Animal']);

    // Não permite desmarcar o último pacote ativo
    await expect(
      useCases.togglePack(room.id, 'Adedonha Clássica')
    ).rejects.toThrow(ValidationError);

    // Combina com o pacote Bíblico
    const withBiblico = await useCases.togglePack(room.id, 'Bíblico');
    expect(withBiblico.config.selectedPacks).toEqual([
      'Adedonha Clássica',
      'Bíblico',
    ]);
    expect(withBiblico.config.columns).toContain('Personagem Bíblico');
    const suggested = useCases.getSuggestedColumns(withBiblico.config.selectedPacks);
    expect(suggested).toContain('Personagem Bíblico');
    expect(suggested).toContain('CEP / Lugar');

    // Coluna personalizada é preservada quando desmarca o pacote Bíblico
    const withCustom = await useCases.addColumn(room.id, 'Versículo Favorito');
    expect(withCustom.config.columns).toContain('Versículo Favorito');
    const onlyClassica = await useCases.togglePack(room.id, 'Bíblico');
    expect(onlyClassica.config.selectedPacks).toEqual(['Adedonha Clássica']);
    expect(onlyClassica.config.columns).toEqual([
      'Nome',
      'CEP / Lugar',
      'Animal',
      'Versículo Favorito',
    ]);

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
        'Nome': 'Davi',
        'CEP / Lugar': 'Diadema',
        'Animal': 'Damasco',
      }
    );
    expect(countdownRoom.phase).toBe('stop_countdown');
    expect(countdownRoom.stopTriggeredBy).toBeNull();

    // submitAnswers não faz GET redundante antes do POST
    getRoomSpy.mockClear();
    await useCases.submitAnswers(room.id, brunoId, {
      'Nome': 'Débora',
      'CEP / Lugar': 'Dinamarca',
      'Animal': 'Derbe',
    });
    await useCases.submitAnswers(room.id, carlaId, {
      'Nome': 'Dalila',
      'CEP / Lugar': 'Diadema',
      'Animal': 'Dã',
    });
    await useCases.submitAnswers(room.id, daviId, {
      'Nome': 'Daniel',
      'CEP / Lugar': 'Diadema',
      'Animal': 'Damasco',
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
        'Nome': 'Davi',
        'CEP / Lugar': 'Diadema',
        'Animal': 'Damasco',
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
          'Nome': 'Débora',
          'CEP / Lugar': 'Dinamarca',
          'Animal': 'Derbe',
        }
      );
      expect(winnerRoom.stopTriggeredBy).toBe('Ana');

      // Segundo jogador tenta gritar logo depois: vencedor continua 'Ana' e respostas de 'player-host' são salvas
      const loserRoom = await useCases.startStopCountdown(
        room.id,
        'player-host',
        {
          'Nome': 'Davi',
          'CEP / Lugar': 'Diadema',
          'Animal': 'Damasco',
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
        'Nome': 'Barnabé',
        'CEP / Lugar': 'Belém',
        'Animal': 'Belém',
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
        columns: ['Nome', 'CEP / Lugar'],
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
          columnName: 'Nome',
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
          columnName: 'Nome',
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
          columnName: 'Nome',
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
          columnName: 'Nome',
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

  it('valida palavras repetidas automaticamente com normalização e recalcula em cascata ao julgar (#217)', async () => {
    const roomService = new MemoryMultiplayerRoomService();
    const useCases = new AdedonhaUseCases(roomService);
    const created = await useCases.createRoom('Host217', [
      'Nome',
      'Lugar Bíblico',
    ]);
    await useCases.joinRoom(created.code, 'Ana217');
    await useCases.joinRoom(created.code, 'Bruno217');
    const started = await useCases.spinRoulette(created.id, 'A');

    const p1 = started.players[0].id;
    const p2 = started.players[1].id;
    const p3 = started.players[2].id;

    await useCases.submitAnswers(started.id, p1, {
      'Nome': 'Abraão',
      'Lugar Bíblico': 'Abraão',
    });
    await useCases.submitAnswers(started.id, p2, {
      'Nome': '  abraao  ',
      'Lugar Bíblico': 'Antioquia',
    });
    const tally = await useCases.finishRoundByTimeOut(started.id, p3, {
      'Nome': 'ABRAÃO',
      'Lugar Bíblico': '',
    });

    const getPersonagem = (r: typeof tally, pid: string) =>
      r.submissions.find(
        (s) => s.columnName === 'Nome' && s.playerId === pid
      )!;
    const getLugar = (r: typeof tally, pid: string) =>
      r.submissions.find(
        (s) => s.columnName === 'Lugar Bíblico' && s.playerId === pid
      )!;

    // 1) Normalização: 3 duplicatas na mesma coluna -> todas repeated (+5)
    expect(getPersonagem(tally, p1).status).toBe('repeated');
    expect(getPersonagem(tally, p1).points).toBe(5);
    expect(getPersonagem(tally, p2).status).toBe('repeated');
    expect(getPersonagem(tally, p3).status).toBe('repeated');
    // Mesma palavra em outra coluna não interfere (Lugar Bíblico de p1 é única +10)
    expect(getLugar(tally, p1).status).toBe('unique');
    expect(getLugar(tally, p1).points).toBe(10);
    // Resposta em branco permanece invalid (0)
    expect(getLugar(tally, p3).status).toBe('invalid');
    expect(getLugar(tally, p3).points).toBe(0);

    // 2) Prévia otimista e julgamento: invalidar p3 mantém p1 e p2 como repeated (+5)
    const preview1 = useCases.previewJudgeSubmission(
      tally,
      getPersonagem(tally, p3).id,
      'invalid'
    );
    expect(getPersonagem(preview1, p1).status).toBe('repeated');
    expect(getPersonagem(preview1, p3).status).toBe('invalid');

    const afterInvalidP3 = await useCases.judgeSubmission(
      tally.id,
      getPersonagem(tally, p3).id,
      'invalid'
    );
    expect(getPersonagem(afterInvalidP3, p1).status).toBe('repeated');
    expect(getPersonagem(afterInvalidP3, p2).status).toBe('repeated');
    expect(getPersonagem(afterInvalidP3, p3).status).toBe('invalid');

    // 3) Promoção em cascata: invalidar p2 promove p1 automaticamente para unique (+10)
    const afterInvalidP2 = await useCases.judgeSubmission(
      tally.id,
      getPersonagem(afterInvalidP3, p2).id,
      'invalid'
    );
    expect(getPersonagem(afterInvalidP2, p1).status).toBe('unique');
    expect(getPersonagem(afterInvalidP2, p1).points).toBe(10);
    expect(
      afterInvalidP2.players.find((p) => p.id === p1)?.score
    ).toBe(20); // 10 (Personagem) + 10 (Lugar)
    expect(
      afterInvalidP2.players.find((p) => p.id === p2)?.score
    ).toBe(10); // 0 + 10 (Lugar)

    // 4) Rebaixamento em cascata: revalidar p2 rebaixa p1 e p2 para repeated (+5)
    const afterRevalidateP2 = await useCases.judgeSubmission(
      tally.id,
      getPersonagem(afterInvalidP2, p2).id,
      'valid'
    );
    expect(getPersonagem(afterRevalidateP2, p1).status).toBe('repeated');
    expect(getPersonagem(afterRevalidateP2, p1).points).toBe(5);
    expect(getPersonagem(afterRevalidateP2, p2).status).toBe('repeated');
    expect(getPersonagem(afterRevalidateP2, p2).points).toBe(5);
    expect(
      afterRevalidateP2.players.find((p) => p.id === p1)?.score
    ).toBe(15);
    expect(
      afterRevalidateP2.players.find((p) => p.id === p2)?.score
    ).toBe(15);

    // 5) Resposta em branco não pode ser validada
    await expect(
      useCases.judgeSubmission(tally.id, getLugar(tally, p3).id, 'valid')
    ).rejects.toThrow(ValidationError);
  });

  it('judgeSubmission valida resposta em branco no próprio Use Case sem acionar o roomService (#217)', async () => {
    const roomService = new MemoryMultiplayerRoomService();
    const room = await roomService.createAdedonhaRoom('HostSpy');
    const getRoomSpy = jest
      .spyOn(roomService, 'getAdedonhaRoom')
      .mockResolvedValue({
        ...room,
        phase: 'tally',
        submissions: [
          {
            id: 'sub-blank',
            roomId: room.id,
            roundNumber: 1,
            columnName: 'Nome',
            playerId: 'player-host',
            playerNickname: 'HostSpy',
            answerText: '   ',
            status: 'invalid',
            points: 0,
            doubtCount: 0,
          },
        ],
      });
    const judgeSpy = jest.spyOn(roomService, 'judgeSubmission').mockResolvedValue(room);
    const useCases = new AdedonhaUseCases(roomService);

    // 1) Com answerText explícito em branco: rejeita sem chamar getAdedonhaRoom nem judgeSubmission
    await expect(
      useCases.judgeSubmission(room.id, 'sub-blank', 'valid', '   ')
    ).rejects.toThrow(ValidationError);
    expect(getRoomSpy).not.toHaveBeenCalled();
    expect(judgeSpy).not.toHaveBeenCalled();

    // 2) Sem answerText (3 argumentos): consulta a sala e bloqueia antes de chamar roomService.judgeSubmission
    await expect(
      useCases.judgeSubmission(room.id, 'sub-blank', 'valid')
    ).rejects.toThrow(ValidationError);
    expect(getRoomSpy).toHaveBeenCalledWith(room.id);
    expect(judgeSpy).not.toHaveBeenCalled();

    // 3) Com veredito invalid e resposta em branco: permite delegar ao roomService
    await expect(
      useCases.judgeSubmission(room.id, 'sub-blank', 'invalid', '')
    ).resolves.toEqual(room);
    expect(judgeSpy).toHaveBeenCalledWith(room.id, 'sub-blank', 'invalid');
  });
});
