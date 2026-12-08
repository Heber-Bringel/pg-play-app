import { MemoryMultiplayerRoomService } from '@/infra/services/memoryMultiplayerRoomService';
import { SupabaseAdedonhaRoomService } from '@/infra/services/supabaseAdedonhaRoomService';
import { SupabaseCidadeDormeRoomService } from '@/infra/services/supabaseCidadeDormeRoomService';
import { SupabaseDesenhoRoomService } from '@/infra/services/supabaseDesenhoRoomService';
import {
  SupabaseMultiplayerRoomService,
  type SupabaseServiceConfig,
} from '@/infra/services/supabaseMultiplayerRoomService';
import { SupabaseMultiplayerSessionService } from '@/infra/services/supabaseMultiplayerSessionService';
import type { IMultiplayerRoomService } from '@/model/services/iMultiplayerRoomService';
import { AuthError, DataSourceError, ValidationError } from '@/model/errors';
import { AdedonhaUseCases } from '@/usecase/adedonhaUseCases';

function createSupabaseRoomService(
  config: SupabaseServiceConfig,
  delegateService?: IMultiplayerRoomService
): SupabaseMultiplayerRoomService {
  const sessionService = new SupabaseMultiplayerSessionService(config);
  const getClient = () => sessionService.getClient();
  return new SupabaseMultiplayerRoomService(
    {
      sessionService,
      adedonhaService: new SupabaseAdedonhaRoomService(sessionService, getClient),
      cidadeDormeService: new SupabaseCidadeDormeRoomService(
        sessionService,
        getClient
      ),
      desenhoService: new SupabaseDesenhoRoomService(sessionService, getClient),
    },
    delegateService
  );
}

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

    await expect(
      useCases.triggerAdedonha(room.id, 'player-host', {
        'Personagem Bíblico': 'Davi',
        'Livro da Bíblia': 'Malaquias',
        'Cidade, Monte ou Rio Bíblico': 'Damasco',
      })
    ).rejects.toThrow(ValidationError);

    const tallyRoom = await useCases.triggerAdedonha(room.id, 'player-host', {
      'Personagem Bíblico': 'Débora',
      'Livro da Bíblia': 'Daniel',
      'Cidade, Monte ou Rio Bíblico': 'Damasco',
    });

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

  it('deve criar/entrar em sala, encerrar por tempo esgotado e validar erros do SupabaseMultiplayerRoomService', async () => {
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

    const unconfiguredSupabase = createSupabaseRoomService({
      supabaseUrl: '',
      supabaseAnonKey: '',
    });
    await expect(unconfiguredSupabase.getAdedonhaRoom()).rejects.toThrow(
      AuthError
    );

    const configuredWithoutTransport = createSupabaseRoomService({
      supabaseUrl: 'https://example.supabase.co',
      supabaseAnonKey: 'anon-key',
    });
    await expect(configuredWithoutTransport.getAdedonhaRoom()).rejects.toThrow(
      DataSourceError
    );

    const configuredWithTransport = createSupabaseRoomService(
      {
        supabaseUrl: 'https://example.supabase.co',
        supabaseAnonKey: 'anon-key',
      },
      roomService
    );
    const synced = await configuredWithTransport.getAdedonhaRoom(created.id);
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

    const countdownRoom = await useCases.startStopCountdown(
      room.id,
      'player-host',
      {
        'Personagem Bíblico': 'Davi',
        'Livro da Bíblia': 'Daniel',
        'Cidade, Monte ou Rio Bíblico': 'Damasco',
      }
    );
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
    await useCases.triggerAdedonha(created.id, 'player-host', {
      'Personagem Bíblico': 'Davi',
      'Livro da Bíblia': 'Daniel',
      'Cidade, Monte ou Rio Bíblico': 'Damasco',
    });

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
});
