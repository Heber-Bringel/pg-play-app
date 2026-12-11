import {
  resolveAdedonhaStopUnlockMs,
  type AdedonhaAwards,
  type AdedonhaConfig,
  type AdedonhaPack,
  type AdedonhaPlayer,
  type AdedonhaPlayerRoundSummary,
  type AdedonhaRoom,
  type AdedonhaRoundStandings,
  type AdedonhaSubmission,
  type AdedonhaTallyVerdict,
  type RoomConnectionEvent,
} from '@/model/entities/multiplayerSession';
import { ConflictError, ValidationError } from '@/model/errors';
import type { IMultiplayerRoomService } from '@/model/services/iMultiplayerRoomService';
import type { IAdedonhaUseCases } from '@/usecase/iAdedonhaUseCases';

export const ADEDONHA_UNIQUE_POINTS = 10;
export const ADEDONHA_REPEATED_POINTS = 5;
export const ADEDONHA_INVALID_POINTS = 0;
export const ADEDONHA_MAX_COLUMNS = 15;
const DEFAULT_COLUMNS_PER_PACK = 3;

export const ADEDONHA_TIE_BREAK_CRITERION =
  'Desempate: maior pontuação → mais respostas únicas → mais gritos ADEDONHA!';

export const ALL_ADEDONHA_PACKS: AdedonhaPack[] = [
  'Bíblico',
  'Adedonha Clássica',
  'Entretenimento & Cultura',
];

export const ADEDONHA_COLUMNS_BY_PACK: Record<AdedonhaPack, string[]> = {
  Bíblico: [
    'Personagem Bíblico',
    'Livro da Bíblia',
    'Cidade, Monte ou Rio Bíblico',
    'Rei, Profeta ou Apóstolo',
    'Objeto, Alimento ou Animal na Bíblia',
    'Milagre ou Parábola',
    'Atributo de Deus / Palavra de Fé',
  ],
  'Adedonha Clássica': [
    'Nome',
    'CEP / Lugar',
    'Animal',
    'Fruta ou Comida',
    'Objeto',
    'Profissão',
    'Cor',
    'Verbo',
  ],
  'Entretenimento & Cultura': [
    'Filme ou Série',
    'Música ou Banda',
    'Esporte ou Jogo',
    'Marca Famosa',
    'Adjetivo',
    'Parte do Corpo',
    'Meio de Transporte',
  ],
};

export const SUGGESTED_BIBLICAL_COLUMNS: string[] =
  ADEDONHA_COLUMNS_BY_PACK['Bíblico'];

const FULL_ALPHABET: string[] = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const HARD_LETTERS: Set<string> = new Set(['K', 'W', 'Y']);

export function normalizeBiblicalText(text: string): string {
  return text
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .toUpperCase();
}

export class AdedonhaUseCases implements IAdedonhaUseCases {
  constructor(
    private readonly roomService: IMultiplayerRoomService,
    private readonly randomFn: () => number = Math.random
  ) {}

  getSuggestedColumns(selectedPacks?: AdedonhaPack[]): string[] {
    const activePacks =
      selectedPacks && selectedPacks.length > 0 ? selectedPacks : ['Bíblico'];
    const seen = new Set<string>();
    const combined: string[] = [];

    for (const pack of activePacks) {
      const packColumns = ADEDONHA_COLUMNS_BY_PACK[pack as AdedonhaPack];
      if (!packColumns) continue;
      for (const column of packColumns) {
        const key = normalizeBiblicalText(column);
        if (!seen.has(key)) {
          seen.add(key);
          combined.push(column);
        }
      }
    }
    return combined;
  }

  async getLocalPlayerId(roomId?: string): Promise<string | null> {
    return this.roomService.getLocalPlayerId(roomId);
  }

  subscribeToRoom(
    roomId: string,
    onRoomUpdated: (room: AdedonhaRoom) => void,
    onConnectionChange?: (event: RoomConnectionEvent) => void
  ): () => void {
    return this.roomService.subscribeToRoom(
      roomId,
      onRoomUpdated,
      onConnectionChange
    );
  }

  reconnectToRoom(roomId: string): void {
    this.roomService.reconnectRoom(roomId);
  }

  async getRoom(roomId?: string): Promise<AdedonhaRoom> {
    return this.roomService.getAdedonhaRoom(roomId);
  }

  async createRoom(
    hostNickname: string,
    initialColumns?: string[]
  ): Promise<AdedonhaRoom> {
    const cleanHost = hostNickname.trim();
    if (cleanHost.length < 2) {
      throw new ValidationError(
        'Digite um apelido com pelo menos 2 letras para o Moderador.'
      );
    }
    if (cleanHost.length > 20) {
      throw new ValidationError(
        'Use um apelido de até 20 caracteres para o Moderador.'
      );
    }
    if (initialColumns !== undefined && initialColumns.length === 0) {
      throw new ValidationError(
        'A sala deve iniciar com pelo menos 1 coluna bíblica.'
      );
    }
    return this.roomService.createAdedonhaRoom(cleanHost, initialColumns);
  }

  async joinRoom(code: string, nickname: string): Promise<AdedonhaRoom> {
    const cleanCode = code.trim().toUpperCase();
    const cleanNickname = nickname.trim();
    if (cleanCode.length < 4) {
      throw new ValidationError('Informe um código PIN válido para a sala.');
    }
    if (cleanNickname.length < 2) {
      throw new ValidationError(
        'Digite um apelido com pelo menos 2 letras para entrar na sala.'
      );
    }
    if (cleanNickname.length > 20) {
      throw new ValidationError(
        'Use um apelido de até 20 caracteres para entrar na sala.'
      );
    }
    return this.roomService.joinAdedonhaRoom(cleanCode, cleanNickname);
  }

  async leaveRoom(roomId: string, playerId: string): Promise<void> {
    if (!roomId.trim() || !playerId.trim()) {
      return;
    }
    await this.roomService.leaveAdedonhaRoom(roomId, playerId);
  }

  async removePlayer(roomId: string, playerId: string): Promise<AdedonhaRoom> {
    if (!playerId.trim()) {
      throw new ValidationError('Selecione um participante válido para remover.');
    }
    return this.roomService.removeAdedonhaPlayer(roomId, playerId.trim());
  }

  async addColumn(roomId: string, columnName: string): Promise<AdedonhaRoom> {
    const cleanColumn = columnName.trim();
    if (cleanColumn.length < 2) {
      throw new ValidationError(
        'O nome da coluna deve ter pelo menos 2 caracteres.'
      );
    }
    if (cleanColumn.length > 40) {
      throw new ValidationError(
        'O nome da coluna deve ter no máximo 40 caracteres.'
      );
    }

    const room = await this.roomService.getAdedonhaRoom(roomId);
    if (room.config.columns.length >= ADEDONHA_MAX_COLUMNS) {
      throw new ValidationError(
        `A partida permite no máximo ${ADEDONHA_MAX_COLUMNS} colunas por rodada.`
      );
    }

    const normalizedNew = normalizeBiblicalText(cleanColumn);
    const alreadyExists = room.config.columns.some(
      (col) => normalizeBiblicalText(col) === normalizedNew
    );
    if (alreadyExists) {
      throw new ValidationError('Esta coluna já foi adicionada à partida.');
    }

    const updatedColumns = [...room.config.columns, cleanColumn];
    return this.roomService.updateAdedonhaColumns(room.id, updatedColumns);
  }

  async removeColumn(
    roomId: string,
    columnName: string
  ): Promise<AdedonhaRoom> {
    const room = await this.roomService.getAdedonhaRoom(roomId);
    if (room.config.columns.length <= 1) {
      throw new ValidationError(
        'A partida precisa manter pelo menos 1 coluna ativa.'
      );
    }

    const normalizedTarget = normalizeBiblicalText(columnName);
    const updatedColumns = room.config.columns.filter(
      (col) => normalizeBiblicalText(col) !== normalizedTarget
    );

    if (updatedColumns.length === room.config.columns.length) {
      throw new ValidationError('Coluna não encontrada na configuração atual.');
    }

    return this.roomService.updateAdedonhaColumns(room.id, updatedColumns);
  }

  async togglePack(roomId: string, pack: AdedonhaPack): Promise<AdedonhaRoom> {
    const room = await this.roomService.getAdedonhaRoom(roomId);
    const currentPacks: AdedonhaPack[] =
      room.config.selectedPacks && room.config.selectedPacks.length > 0
        ? [...room.config.selectedPacks]
        : ['Bíblico'];

    const isActive = currentPacks.includes(pack);
    if (isActive && currentPacks.length <= 1) {
      throw new ValidationError(
        'Mantenha pelo menos 1 pacote temático selecionado.'
      );
    }

    const nextSet = new Set<AdedonhaPack>(currentPacks);
    if (isActive) {
      nextSet.delete(pack);
    } else {
      nextSet.add(pack);
    }
    const nextPacks = ALL_ADEDONHA_PACKS.filter((item) => nextSet.has(item));

    let nextColumns = [...room.config.columns];
    if (isActive) {
      const removedPackSet = new Set(
        (ADEDONHA_COLUMNS_BY_PACK[pack] ?? []).map((col) =>
          normalizeBiblicalText(col)
        )
      );
      const remainingPacksSet = new Set(
        nextPacks.flatMap((activePack) =>
          (ADEDONHA_COLUMNS_BY_PACK[activePack] ?? []).map((col) =>
            normalizeBiblicalText(col)
          )
        )
      );
      nextColumns = nextColumns.filter((col) => {
        const key = normalizeBiblicalText(col);
        return !removedPackSet.has(key) || remainingPacksSet.has(key);
      });
      if (nextColumns.length === 0) {
        const fallbackPack = nextPacks[0];
        const fallbackColumns = ADEDONHA_COLUMNS_BY_PACK[fallbackPack] ?? [];
        nextColumns = fallbackColumns.slice(0, DEFAULT_COLUMNS_PER_PACK);
      }
    } else {
      const existingKeys = new Set(
        nextColumns.map((col) => normalizeBiblicalText(col))
      );
      const packAdditions = (ADEDONHA_COLUMNS_BY_PACK[pack] ?? []).slice(
        0,
        DEFAULT_COLUMNS_PER_PACK
      );
      for (const candidate of packAdditions) {
        if (nextColumns.length >= ADEDONHA_MAX_COLUMNS) {
          break;
        }
        const key = normalizeBiblicalText(candidate);
        if (!existingKeys.has(key)) {
          existingKeys.add(key);
          nextColumns.push(candidate);
        }
      }
    }

    const updatedConfigRoom = await this.roomService.updateAdedonhaConfig(
      room.id,
      {
        selectedPacks: nextPacks,
      }
    );

    const columnsChanged =
      nextColumns.length !== updatedConfigRoom.config.columns.length ||
      nextColumns.some(
        (col, idx) => col !== updatedConfigRoom.config.columns[idx]
      );

    if (columnsChanged) {
      return this.roomService.updateAdedonhaColumns(room.id, nextColumns);
    }

    return updatedConfigRoom;
  }

  async updateConfig(
    roomId: string,
    partialConfig: Partial<Omit<AdedonhaConfig, 'columns'>>
  ): Promise<AdedonhaRoom> {
    return this.roomService.updateAdedonhaConfig(roomId, partialConfig);
  }

  getAvailableLetters(room: AdedonhaRoom): string[] {
    const usedSet = new Set(room.usedLetters.map((l) => l.toUpperCase()));
    return FULL_ALPHABET.filter((letter) => {
      if (usedSet.has(letter)) return false;
      if (room.config.excludeHardLetters && HARD_LETTERS.has(letter)) {
        return false;
      }
      return true;
    });
  }

  async spinRoulette(
    roomId: string,
    preferredLetter?: string
  ): Promise<AdedonhaRoom> {
    const room = await this.roomService.getAdedonhaRoom(roomId);
    if (room.config.columns.length === 0) {
      throw new ValidationError(
        'Configure pelo menos 1 coluna bíblica antes de girar a roleta.'
      );
    }

    const available = this.getAvailableLetters(room);
    if (available.length === 0) {
      throw new ValidationError(
        'Todas as letras disponíveis já foram sorteadas nesta partida.'
      );
    }

    let chosenLetter: string;
    if (preferredLetter !== undefined) {
      const cleanPreferred = normalizeBiblicalText(preferredLetter);
      if (!cleanPreferred || cleanPreferred.length !== 1) {
        throw new ValidationError('Letra informada para o sorteio é inválida.');
      }
      if (room.usedLetters.includes(cleanPreferred)) {
        throw new ValidationError(
          `A letra ${cleanPreferred} já foi sorteada em uma rodada anterior.`
        );
      }
      if (room.config.excludeHardLetters && HARD_LETTERS.has(cleanPreferred)) {
        throw new ValidationError(
          `A letra ${cleanPreferred} está desativada pelo filtro de letras difíceis.`
        );
      }
      chosenLetter = cleanPreferred;
    } else {
      const clampedRandom = Math.min(0.999999999999, Math.max(0, this.randomFn()));
      const randomIndex = Math.floor(clampedRandom * available.length);
      chosenLetter = available[randomIndex];
    }

    const spun = await this.roomService.spinAlphabetRoulette(
      room.id,
      chosenLetter
    );
    if (spun.phase === 'filling') {
      return spun;
    }
    try {
      return await this.roomService.openRoundFilling(room.id, 'roulette');
    } catch (err: unknown) {
      if (err instanceof ConflictError) {
        return this.roomService.getAdedonhaRoom(room.id);
      }
      if (!(err instanceof ValidationError)) {
        await new Promise<void>((resolve) => setTimeout(resolve, 350));
        try {
          return await this.roomService.openRoundFilling(room.id, 'roulette');
        } catch (retryErr: unknown) {
          if (retryErr instanceof ConflictError) {
            return this.roomService.getAdedonhaRoom(room.id);
          }
          throw retryErr;
        }
      }
      throw err;
    }
  }

  async ensureRoundFillingOpen(roomId: string): Promise<AdedonhaRoom> {
    if (!roomId.trim()) {
      throw new ValidationError('Sala inválida para iniciar o preenchimento.');
    }
    try {
      return await this.roomService.openRoundFilling(roomId, 'roulette');
    } catch (err: unknown) {
      if (err instanceof ConflictError) {
        return this.roomService.getAdedonhaRoom(roomId);
      }
      throw err;
    }
  }

  validateAnswerInitial(
    answer: string,
    roundLetter: string | null
  ): string | null {
    const trimmed = answer.trim();
    if (!trimmed || !roundLetter) {
      return null;
    }

    const normalizedAnswer = normalizeBiblicalText(trimmed);
    const normalizedLetter = normalizeBiblicalText(roundLetter);

    if (!normalizedAnswer.startsWith(normalizedLetter)) {
      return `A resposta deve começar com a letra ${normalizedLetter}`;
    }

    return null;
  }

  canTriggerStop(
    columns: string[],
    answers: Record<string, string>,
    roundLetter: string | null
  ): boolean {
    if (!roundLetter || columns.length === 0) {
      return false;
    }

    return columns.every((col) => {
      const value = (answers[col] ?? '').trim();
      if (value.length < 2) return false;
      return this.validateAnswerInitial(value, roundLetter) === null;
    });
  }

  private validateStopAnswers(
    room: AdedonhaRoom,
    answers: Record<string, string>
  ): void {
    if (!room.currentLetter) {
      throw new ValidationError(
        'Sorteie uma letra na Roleta Expressiva antes de acionar ADEDONHA!'
      );
    }

    for (const column of room.config.columns) {
      const rawAnswer = (answers[column] ?? '').trim();
      if (rawAnswer.length < 2) {
        throw new ValidationError(
          `Preencha a coluna "${column}" antes de pedir ADEDONHA!`
        );
      }
      const initialError = this.validateAnswerInitial(
        rawAnswer,
        room.currentLetter
      );
      if (initialError) {
        throw new ValidationError(`${column}: ${initialError}`);
      }
    }
  }

  async submitAnswers(
    roomId: string,
    playerId: string,
    answers: Record<string, string>
  ): Promise<AdedonhaRoom> {
    if (!roomId.trim()) {
      throw new ValidationError('Nenhuma rodada ativa para enviar respostas.');
    }
    return this.roomService.submitPlayerAnswers(roomId, playerId, answers);
  }

  private assertMinStopElapsed(room: AdedonhaRoom): void {
    if (room.phase !== 'filling') return;
    const unlockMs = resolveAdedonhaStopUnlockMs(room);
    if (unlockMs === null) return;
    const nowMs = Date.now();
    if (nowMs < unlockMs) {
      const waitSeconds = Math.max(1, Math.ceil((unlockMs - nowMs) / 1000));
      throw new ConflictError(
        `Aguarde mais ${waitSeconds}s antes de gritar ADEDONHA!`
      );
    }
  }

  async startStopCountdown(
    roomId: string,
    playerId: string,
    answers: Record<string, string>
  ): Promise<AdedonhaRoom> {
    const room = await this.roomService.getAdedonhaRoom(roomId);
    this.validateStopAnswers(room, answers);
    this.assertMinStopElapsed(room);
    await this.roomService.submitPlayerAnswers(room.id, playerId, answers);
    return this.roomService.triggerAdedonhaStop(room.id, playerId, 'stop');
  }

  async startTimeOutCountdown(
    roomId: string,
    playerId: string,
    answers: Record<string, string>
  ): Promise<AdedonhaRoom> {
    if (!roomId.trim()) {
      throw new ValidationError('Nenhuma rodada em andamento para encerrar.');
    }
    try {
      await this.roomService.submitPlayerAnswers(roomId, playerId, answers);
    } catch (err: unknown) {
      if (!(err instanceof ConflictError)) {
        throw err;
      }
    }
    try {
      return await this.roomService.triggerAdedonhaStop(
        roomId,
        playerId,
        'timeout'
      );
    } catch (err: unknown) {
      if (err instanceof ConflictError) {
        return this.roomService.getAdedonhaRoom(roomId);
      }
      throw err;
    }
  }

  async finalizeStopCountdown(roomId: string): Promise<AdedonhaRoom> {
    if (!roomId.trim()) {
      throw new ValidationError('Nenhuma rodada em andamento para apurar.');
    }
    const room = await this.roomService.getAdedonhaRoom(roomId);
    if (room.phase === 'tally') {
      return room;
    }
    if (!room.currentLetter) {
      throw new ValidationError('Nenhuma rodada em andamento para apurar.');
    }
    const classified = this.classifySubmissions(
      room.submissions ?? [],
      room.currentRound,
      room.currentLetter
    );
    try {
      return await this.roomService.startTallyPhase(
        room.id,
        classified,
        'stop_countdown'
      );
    } catch (err: unknown) {
      if (err instanceof ConflictError) {
        return this.roomService.getAdedonhaRoom(room.id);
      }
      throw err;
    }
  }

  async triggerAdedonha(
    roomId: string,
    playerId: string,
    answers: Record<string, string>
  ): Promise<AdedonhaRoom> {
    const room = await this.roomService.getAdedonhaRoom(roomId);
    this.validateStopAnswers(room, answers);
    this.assertMinStopElapsed(room);

    await this.roomService.submitPlayerAnswers(room.id, playerId, answers);
    const stoppedRoom = await this.roomService.triggerAdedonhaStop(
      room.id,
      playerId
    );
    const classified = this.classifySubmissions(
      stoppedRoom.submissions,
      stoppedRoom.currentRound,
      stoppedRoom.currentLetter
    );
    return this.roomService.startTallyPhase(room.id, classified);
  }

  async finishRoundByTimeOut(
    roomId: string,
    playerId: string,
    answers: Record<string, string>
  ): Promise<AdedonhaRoom> {
    const room = await this.roomService.getAdedonhaRoom(roomId);
    if (!room.currentLetter) {
      throw new ValidationError('Nenhuma rodada em andamento para encerrar.');
    }

    const afterSubmit = await this.roomService.submitPlayerAnswers(
      room.id,
      playerId,
      answers
    );
    const classified = this.classifySubmissions(
      afterSubmit.submissions,
      afterSubmit.currentRound,
      afterSubmit.currentLetter
    );
    return this.roomService.startTallyPhase(room.id, classified);
  }

  async raiseDoubt(
    roomId: string,
    submissionId: string,
    playerId: string
  ): Promise<AdedonhaRoom> {
    if (!submissionId.trim()) {
      throw new ValidationError(
        'Não foi possível localizar essa resposta. Tente novamente.'
      );
    }
    if (!playerId.trim()) {
      throw new ValidationError(
        'Não foi possível identificar o participante. Entre novamente na sala.'
      );
    }
    return this.roomService.raiseDoubt(
      roomId,
      submissionId.trim(),
      playerId.trim()
    );
  }

  previewJudgeSubmission(
    room: AdedonhaRoom,
    submissionId: string,
    verdict: AdedonhaTallyVerdict
  ): AdedonhaRoom {
    const target = room.submissions.find((s) => s.id === submissionId);
    if (!target) {
      return room;
    }
    if (verdict === 'valid' && target.answerText.trim().length === 0) {
      return room;
    }

    const withVerdict = room.submissions.map((s) =>
      s.id === submissionId
        ? {
            ...s,
            status: (verdict === 'valid' ? 'unique' : 'invalid') as AdedonhaSubmission['status'],
            points:
              verdict === 'valid'
                ? ADEDONHA_UNIQUE_POINTS
                : ADEDONHA_INVALID_POINTS,
          }
        : s
    );

    const targetColumnKey = normalizeBiblicalText(target.columnName);
    const frequencyByWord = new Map<string, number>();
    for (const sub of withVerdict) {
      if (
        sub.roundNumber !== target.roundNumber ||
        normalizeBiblicalText(sub.columnName) !== targetColumnKey ||
        sub.status === 'invalid' ||
        sub.answerText.trim().length === 0
      ) {
        continue;
      }
      const normWord = normalizeBiblicalText(sub.answerText);
      frequencyByWord.set(normWord, (frequencyByWord.get(normWord) ?? 0) + 1);
    }

    const recalculatedSubmissions = withVerdict.map((sub) => {
      if (
        sub.roundNumber !== target.roundNumber ||
        normalizeBiblicalText(sub.columnName) !== targetColumnKey
      ) {
        return sub;
      }
      if (sub.status === 'invalid' || sub.answerText.trim().length === 0) {
        return {
          ...sub,
          status: 'invalid' as const,
          points: ADEDONHA_INVALID_POINTS,
        };
      }
      const normWord = normalizeBiblicalText(sub.answerText);
      const count = frequencyByWord.get(normWord) ?? 0;
      if (count <= 1) {
        return {
          ...sub,
          status: 'unique' as const,
          points: ADEDONHA_UNIQUE_POINTS,
        };
      }
      return {
        ...sub,
        status: 'repeated' as const,
        points: ADEDONHA_REPEATED_POINTS,
      };
    });

    const recalculatedPlayers = room.players.map((player) => {
      const playerSubs = recalculatedSubmissions.filter(
        (s) => s.playerId === player.id
      );
      return {
        ...player,
        score: playerSubs.reduce((acc, s) => acc + s.points, 0),
        uniqueAnswersCount: playerSubs.filter((s) => s.status === 'unique')
          .length,
      };
    });

    return {
      ...room,
      submissions: recalculatedSubmissions,
      players: recalculatedPlayers,
    };
  }

  async judgeSubmission(
    roomId: string,
    submissionId: string,
    verdict: AdedonhaTallyVerdict,
    answerText?: string
  ): Promise<AdedonhaRoom> {
    const cleanSubmissionId = submissionId.trim();
    if (!cleanSubmissionId) {
      throw new ValidationError(
        'Não foi possível localizar essa resposta para o veredito. Tente novamente.'
      );
    }

    if (verdict === 'valid') {
      let resolvedAnswer = answerText;
      if (resolvedAnswer === undefined) {
        const currentRoom = await this.roomService.getAdedonhaRoom(roomId);
        resolvedAnswer = currentRoom.submissions.find(
          (s) => s.id === cleanSubmissionId
        )?.answerText;
      }

      if (resolvedAnswer !== undefined && resolvedAnswer.trim().length === 0) {
        throw new ValidationError(
          'Não é possível validar uma resposta em branco.'
        );
      }
    }

    return this.roomService.judgeSubmission(
      roomId,
      cleanSubmissionId,
      verdict
    );
  }

  async advanceTallyColumn(roomId: string): Promise<AdedonhaRoom> {
    return this.roomService.advanceTallyColumn(roomId);
  }

  async advanceToNextRound(roomId: string): Promise<AdedonhaRoom> {
    try {
      return await this.roomService.advanceToNextRound(roomId);
    } catch (err: unknown) {
      if (err instanceof ConflictError) {
        return this.roomService.getAdedonhaRoom(roomId);
      }
      throw err;
    }
  }

  async restartMatch(roomId: string): Promise<AdedonhaRoom> {
    return this.roomService.restartAdedonhaMatch(roomId);
  }

  getAwards(room: AdedonhaRoom): AdedonhaAwards {
    if (room.players.length === 0) {
      return {
        generalChampion: null,
        fastestHand: null,
        rareVocabulary: null,
      };
    }

    const byScore: AdedonhaPlayer[] = [...room.players].sort(
      (a, b) => b.score - a.score
    );
    const byStop: AdedonhaPlayer[] = [...room.players].sort(
      (a, b) => b.stopCount - a.stopCount || b.score - a.score
    );
    const byUnique: AdedonhaPlayer[] = [...room.players].sort(
      (a, b) =>
        b.uniqueAnswersCount - a.uniqueAnswersCount || b.score - a.score
    );

    return {
      generalChampion: byScore[0] ?? null,
      fastestHand: byStop[0] ?? null,
      rareVocabulary: byUnique[0] ?? null,
    };
  }

  getRoundStandings(room: AdedonhaRoom): AdedonhaRoundStandings {
    if (room.players.length === 0) {
      return {
        rankedPlayers: [],
        summaryByPlayerId: {},
        hasTie: false,
        tieBreakCriterion: ADEDONHA_TIE_BREAK_CRITERION,
      };
    }

    const roundPointsByPlayer = new Map<string, number>();
    for (const sub of room.submissions) {
      if (sub.roundNumber !== room.currentRound) continue;
      roundPointsByPlayer.set(
        sub.playerId,
        (roundPointsByPlayer.get(sub.playerId) ?? 0) + sub.points
      );
    }

    const rankedPlayers = [...room.players].sort(
      (a, b) =>
        b.score - a.score ||
        b.uniqueAnswersCount - a.uniqueAnswersCount ||
        b.stopCount - a.stopCount ||
        a.nickname.localeCompare(b.nickname)
    );

    const scoreCounts = new Map<number, number>();
    for (const player of rankedPlayers) {
      scoreCounts.set(player.score, (scoreCounts.get(player.score) ?? 0) + 1);
    }

    const previousIndexByPlayerId = new Map<string, number>();
    if (room.currentRound > 1) {
      const prevRanked = [...room.players].sort((a, b) => {
        const prevA = Math.max(0, a.score - (roundPointsByPlayer.get(a.id) ?? 0));
        const prevB = Math.max(0, b.score - (roundPointsByPlayer.get(b.id) ?? 0));
        return (
          prevB - prevA ||
          b.uniqueAnswersCount - a.uniqueAnswersCount ||
          b.stopCount - a.stopCount ||
          a.nickname.localeCompare(b.nickname)
        );
      });
      prevRanked.forEach((p, idx) => {
        previousIndexByPlayerId.set(p.id, idx);
      });
    }

    const summaryByPlayerId: Record<string, AdedonhaPlayerRoundSummary> = {};
    let hasTie = false;

    rankedPlayers.forEach((player, currentIndex) => {
      const roundPointsDelta = roundPointsByPlayer.get(player.id) ?? 0;
      const previousIndex = previousIndexByPlayerId.get(player.id);
      const rankDelta =
        previousIndex === undefined ? 0 : previousIndex - currentIndex;
      const isTied = (scoreCounts.get(player.score) ?? 0) > 1;
      if (isTied) {
        hasTie = true;
      }
      summaryByPlayerId[player.id] = {
        playerId: player.id,
        roundPointsDelta,
        rankDelta,
        isTied,
      };
    });

    return {
      rankedPlayers,
      summaryByPlayerId,
      hasTie,
      tieBreakCriterion: ADEDONHA_TIE_BREAK_CRITERION,
    };
  }

  private classifySubmissions(
    submissions: AdedonhaSubmission[],
    roundNumber: number,
    roundLetter: string | null
  ): AdedonhaSubmission[] {
    const targetLetter = roundLetter
      ? normalizeBiblicalText(roundLetter)
      : '';

    const frequencyByColumnAndWord = new Map<string, number>();

    for (const sub of submissions) {
      if (sub.roundNumber !== roundNumber) continue;
      const normWord = normalizeBiblicalText(sub.answerText);
      const isValidInitial =
        normWord.length >= 2 &&
        targetLetter.length === 1 &&
        normWord.startsWith(targetLetter);

      if (isValidInitial) {
        const key = `${normalizeBiblicalText(sub.columnName)}::${normWord}`;
        frequencyByColumnAndWord.set(
          key,
          (frequencyByColumnAndWord.get(key) ?? 0) + 1
        );
      }
    }

    return submissions.map((sub) => {
      if (sub.roundNumber !== roundNumber) {
        return { ...sub };
      }

      const normWord = normalizeBiblicalText(sub.answerText);
      const isValidInitial =
        normWord.length >= 2 &&
        targetLetter.length === 1 &&
        normWord.startsWith(targetLetter);

      if (!isValidInitial) {
        return {
          ...sub,
          status: 'invalid',
          points: ADEDONHA_INVALID_POINTS,
        };
      }

      const key = `${normalizeBiblicalText(sub.columnName)}::${normWord}`;
      const count = frequencyByColumnAndWord.get(key) ?? 0;

      if (count === 1) {
        return {
          ...sub,
          status: 'unique',
          points: ADEDONHA_UNIQUE_POINTS,
        };
      }

      return {
        ...sub,
        status: 'repeated',
        points: ADEDONHA_REPEATED_POINTS,
      };
    });
  }
}
