import type {
  DesenhoCategory,
  DrawingElement,
} from '@/model/entities/drawingChallenge';
import type {
  AdedonhaConfig,
  AdedonhaPhase,
  AdedonhaRoom,
  AdedonhaSubmission,
  AdedonhaTallyVerdict,
  CidadeDormeConfig,
  CidadeDormePhase,
  CidadeDormeRole,
  CidadeDormeRoom,
  DesenhoConfig,
  DesenhoRoom,
} from '@/model/entities/multiplayerSession';
import type { IAdedonhaRoomService } from '@/model/services/iAdedonhaRoomService';
import type { ICidadeDormeRoomService } from '@/model/services/iCidadeDormeRoomService';
import type { IDesenhoRoomService } from '@/model/services/iDesenhoRoomService';
import type {
  IMultiplayerRoomService,
  StartDesenhoTurnInput,
  SubmitDesenhoGuessResult,
} from '@/model/services/iMultiplayerRoomService';
import type { IMultiplayerSessionService } from '@/model/services/iMultiplayerSessionService';

export type SupabaseServiceConfig = {
  supabaseUrl: string;
  supabaseAnonKey: string;
};

export type SupabaseMultiplayerRoomServices = {
  sessionService: IMultiplayerSessionService;
  adedonhaService: IAdedonhaRoomService;
  cidadeDormeService: ICidadeDormeRoomService;
  desenhoService: IDesenhoRoomService;
};

export class SupabaseMultiplayerRoomService implements IMultiplayerRoomService {
  private readonly sessionService: IMultiplayerSessionService;
  private readonly adedonhaService: IAdedonhaRoomService;
  private readonly cidadeDormeService: ICidadeDormeRoomService;
  private readonly desenhoService: IDesenhoRoomService;
  private readonly delegateService?: IMultiplayerRoomService;

  constructor(
    services: SupabaseMultiplayerRoomServices,
    delegateService?: IMultiplayerRoomService
  ) {
    this.sessionService = services.sessionService;
    this.adedonhaService = services.adedonhaService;
    this.cidadeDormeService = services.cidadeDormeService;
    this.desenhoService = services.desenhoService;
    this.delegateService = delegateService;
  }

  private async withDelegate<T>(
    fallbackMessage: string,
    runDelegate: (delegate: IMultiplayerRoomService) => Promise<T>,
    runLocal: () => Promise<T>
  ): Promise<T> {
    if (!this.delegateService) {
      return runLocal();
    }
    this.sessionService.ensureCredentials();
    try {
      return await runDelegate(this.delegateService);
    } catch (err: unknown) {
      return this.sessionService.wrapError(err, fallbackMessage);
    }
  }

  getLocalPlayerId(roomId?: string): Promise<string | null> {
    if (this.delegateService) {
      this.sessionService.ensureCredentials();
      return this.delegateService.getLocalPlayerId(roomId);
    }
    return this.sessionService.getLocalPlayerId(roomId);
  }

  subscribeToRoom(
    roomId: string,
    onRoomUpdated: (room: AdedonhaRoom) => void
  ): () => void {
    if (this.delegateService) {
      this.sessionService.ensureCredentials();
      return this.delegateService.subscribeToRoom(roomId, onRoomUpdated);
    }
    return this.adedonhaService.subscribeToRoom(roomId, onRoomUpdated);
  }

  getAdedonhaRoom(roomId?: string): Promise<AdedonhaRoom> {
    return this.withDelegate(
      'Não foi possível conectar à sala agora. Verifique sua internet e tente novamente.',
      (d) => d.getAdedonhaRoom(roomId),
      () => this.adedonhaService.getAdedonhaRoom(roomId)
    );
  }

  createAdedonhaRoom(
    hostNickname: string,
    initialColumns?: string[]
  ): Promise<AdedonhaRoom> {
    return this.withDelegate(
      'Não foi possível criar a sala agora. Verifique sua internet e tente novamente.',
      (d) => d.createAdedonhaRoom(hostNickname, initialColumns),
      () => this.adedonhaService.createAdedonhaRoom(hostNickname, initialColumns)
    );
  }

  joinAdedonhaRoom(code: string, nickname: string): Promise<AdedonhaRoom> {
    return this.withDelegate(
      'Não foi possível entrar na sala agora. Confira o código e tente novamente.',
      (d) => d.joinAdedonhaRoom(code, nickname),
      () => this.adedonhaService.joinAdedonhaRoom(code, nickname)
    );
  }

  leaveAdedonhaRoom(roomId: string, playerId: string): Promise<void> {
    if (this.delegateService) {
      this.sessionService.ensureCredentials();
      return this.delegateService.leaveAdedonhaRoom(roomId, playerId);
    }
    return this.adedonhaService.leaveAdedonhaRoom(roomId, playerId);
  }

  removeAdedonhaPlayer(
    roomId: string,
    playerId: string
  ): Promise<AdedonhaRoom> {
    if (this.delegateService) {
      this.sessionService.ensureCredentials();
      return this.delegateService.removeAdedonhaPlayer(roomId, playerId);
    }
    return this.adedonhaService.removeAdedonhaPlayer(roomId, playerId);
  }

  updateAdedonhaColumns(
    roomId: string,
    columns: string[]
  ): Promise<AdedonhaRoom> {
    if (this.delegateService) {
      this.sessionService.ensureCredentials();
      return this.delegateService.updateAdedonhaColumns(roomId, columns);
    }
    return this.adedonhaService.updateAdedonhaColumns(roomId, columns);
  }

  updateAdedonhaConfig(
    roomId: string,
    partialConfig: Partial<Omit<AdedonhaConfig, 'columns'>>
  ): Promise<AdedonhaRoom> {
    if (this.delegateService) {
      this.sessionService.ensureCredentials();
      return this.delegateService.updateAdedonhaConfig(roomId, partialConfig);
    }
    return this.adedonhaService.updateAdedonhaConfig(roomId, partialConfig);
  }

  spinAlphabetRoulette(
    roomId: string,
    drawnLetter: string
  ): Promise<AdedonhaRoom> {
    if (this.delegateService) {
      this.sessionService.ensureCredentials();
      return this.delegateService.spinAlphabetRoulette(roomId, drawnLetter);
    }
    return this.adedonhaService.spinAlphabetRoulette(roomId, drawnLetter);
  }

  openRoundFilling(
    roomId: string,
    expectedPhase?: AdedonhaPhase
  ): Promise<AdedonhaRoom> {
    if (this.delegateService) {
      this.sessionService.ensureCredentials();
      return this.delegateService.openRoundFilling(roomId, expectedPhase);
    }
    return this.adedonhaService.openRoundFilling(roomId, expectedPhase);
  }

  submitPlayerAnswers(
    roomId: string,
    playerId: string,
    answers: Record<string, string>
  ): Promise<AdedonhaRoom> {
    if (this.delegateService) {
      this.sessionService.ensureCredentials();
      return this.delegateService.submitPlayerAnswers(
        roomId,
        playerId,
        answers
      );
    }
    return this.adedonhaService.submitPlayerAnswers(roomId, playerId, answers);
  }

  triggerAdedonhaStop(
    roomId: string,
    playerId: string
  ): Promise<AdedonhaRoom> {
    if (this.delegateService) {
      this.sessionService.ensureCredentials();
      return this.delegateService.triggerAdedonhaStop(roomId, playerId);
    }
    return this.adedonhaService.triggerAdedonhaStop(roomId, playerId);
  }

  startTallyPhase(
    roomId: string,
    classifiedSubmissions: AdedonhaSubmission[],
    expectedPhase?: AdedonhaPhase
  ): Promise<AdedonhaRoom> {
    if (this.delegateService) {
      this.sessionService.ensureCredentials();
      return this.delegateService.startTallyPhase(
        roomId,
        classifiedSubmissions,
        expectedPhase
      );
    }
    return this.adedonhaService.startTallyPhase(
      roomId,
      classifiedSubmissions,
      expectedPhase
    );
  }

  raiseDoubt(
    roomId: string,
    submissionId: string,
    playerId: string
  ): Promise<AdedonhaRoom> {
    if (this.delegateService) {
      this.sessionService.ensureCredentials();
      return this.delegateService.raiseDoubt(roomId, submissionId, playerId);
    }
    return this.adedonhaService.raiseDoubt(roomId, submissionId, playerId);
  }

  judgeSubmission(
    roomId: string,
    submissionId: string,
    verdict: AdedonhaTallyVerdict,
    points: number
  ): Promise<AdedonhaRoom> {
    if (this.delegateService) {
      this.sessionService.ensureCredentials();
      return this.delegateService.judgeSubmission(
        roomId,
        submissionId,
        verdict,
        points
      );
    }
    return this.adedonhaService.judgeSubmission(
      roomId,
      submissionId,
      verdict,
      points
    );
  }

  advanceTallyColumn(roomId: string): Promise<AdedonhaRoom> {
    if (this.delegateService) {
      this.sessionService.ensureCredentials();
      return this.delegateService.advanceTallyColumn(roomId);
    }
    return this.adedonhaService.advanceTallyColumn(roomId);
  }

  advanceToNextRound(
    roomId: string,
    expectedPhase?: AdedonhaPhase
  ): Promise<AdedonhaRoom> {
    if (this.delegateService) {
      this.sessionService.ensureCredentials();
      return this.delegateService.advanceToNextRound(roomId, expectedPhase);
    }
    return this.adedonhaService.advanceToNextRound(roomId, expectedPhase);
  }

  restartAdedonhaMatch(roomId: string): Promise<AdedonhaRoom> {
    if (this.delegateService) {
      this.sessionService.ensureCredentials();
      return this.delegateService.restartAdedonhaMatch(roomId);
    }
    return this.adedonhaService.restartAdedonhaMatch(roomId);
  }

  getCidadeDormeRoom(
    roomId?: string,
    viewerPlayerId?: string
  ): Promise<CidadeDormeRoom> {
    return this.withDelegate(
      'Não foi possível conectar à sala agora. Verifique sua internet e tente novamente.',
      (d) => d.getCidadeDormeRoom(roomId, viewerPlayerId),
      () => this.cidadeDormeService.getCidadeDormeRoom(roomId, viewerPlayerId)
    );
  }

  createCidadeDormeRoom(hostNickname: string): Promise<CidadeDormeRoom> {
    return this.withDelegate(
      'Não foi possível criar a sala agora. Verifique sua internet e tente novamente.',
      (d) => d.createCidadeDormeRoom(hostNickname),
      () => this.cidadeDormeService.createCidadeDormeRoom(hostNickname)
    );
  }

  joinCidadeDormeRoom(
    code: string,
    nickname: string
  ): Promise<CidadeDormeRoom> {
    return this.withDelegate(
      'Não foi possível entrar na sala de Cidade Dorme.',
      (d) => d.joinCidadeDormeRoom(code, nickname),
      () => this.cidadeDormeService.joinCidadeDormeRoom(code, nickname)
    );
  }

  leaveCidadeDormeRoom(roomId: string, playerId: string): Promise<void> {
    if (this.delegateService) {
      this.sessionService.ensureCredentials();
      return this.delegateService.leaveCidadeDormeRoom(roomId, playerId);
    }
    return this.cidadeDormeService.leaveCidadeDormeRoom(roomId, playerId);
  }

  updateCidadeDormeConfig(
    roomId: string,
    partialConfig: Partial<CidadeDormeConfig>
  ): Promise<CidadeDormeRoom> {
    if (this.delegateService) {
      this.sessionService.ensureCredentials();
      return this.delegateService.updateCidadeDormeConfig(
        roomId,
        partialConfig
      );
    }
    return this.cidadeDormeService.updateCidadeDormeConfig(
      roomId,
      partialConfig
    );
  }

  saveCidadeDormeRoom(room: CidadeDormeRoom): Promise<CidadeDormeRoom> {
    if (this.delegateService) {
      this.sessionService.ensureCredentials();
      return this.delegateService.saveCidadeDormeRoom(room);
    }
    return this.cidadeDormeService.saveCidadeDormeRoom(room);
  }

  startCidadeDormeMatch(
    roomId: string,
    assignedRolesByPlayerId: Record<string, CidadeDormeRole>,
    narratorCaption: string
  ): Promise<CidadeDormeRoom> {
    if (this.delegateService) {
      this.sessionService.ensureCredentials();
      return this.delegateService.startCidadeDormeMatch(
        roomId,
        assignedRolesByPlayerId,
        narratorCaption
      );
    }
    return this.cidadeDormeService.startCidadeDormeMatch(
      roomId,
      assignedRolesByPlayerId,
      narratorCaption
    );
  }

  markCidadeDormePlayerReady(
    roomId: string,
    playerId: string,
    options?: {
      markCompanionsReady?: boolean;
      nightTurnEndsAt?: string | null;
      nightCaption?: string;
    }
  ): Promise<CidadeDormeRoom> {
    if (this.delegateService) {
      this.sessionService.ensureCredentials();
      return this.delegateService.markCidadeDormePlayerReady(
        roomId,
        playerId,
        options
      );
    }
    return this.cidadeDormeService.markCidadeDormePlayerReady(
      roomId,
      playerId,
      options
    );
  }

  submitCidadeDormeNightAction(
    roomId: string,
    actorPlayerId: string,
    kind: 'night_assassin' | 'night_angel' | 'night_detective',
    targetPlayerId: string | null
  ): Promise<CidadeDormeRoom> {
    if (this.delegateService) {
      this.sessionService.ensureCredentials();
      return this.delegateService.submitCidadeDormeNightAction(
        roomId,
        actorPlayerId,
        kind,
        targetPlayerId
      );
    }
    return this.cidadeDormeService.submitCidadeDormeNightAction(
      roomId,
      actorPlayerId,
      kind,
      targetPlayerId
    );
  }

  submitCidadeDormeVote(
    roomId: string,
    voterPlayerId: string,
    targetPlayerIdOrSkip: string
  ): Promise<CidadeDormeRoom> {
    if (this.delegateService) {
      this.sessionService.ensureCredentials();
      return this.delegateService.submitCidadeDormeVote(
        roomId,
        voterPlayerId,
        targetPlayerIdOrSkip
      );
    }
    return this.cidadeDormeService.submitCidadeDormeVote(
      roomId,
      voterPlayerId,
      targetPlayerIdOrSkip
    );
  }

  resolveCidadeDormeDawn(
    roomId: string,
    options?: {
      debateEndsAt?: string | null;
    }
  ): Promise<CidadeDormeRoom> {
    if (this.delegateService) {
      this.sessionService.ensureCredentials();
      return this.delegateService.resolveCidadeDormeDawn(roomId, options);
    }
    return this.cidadeDormeService.resolveCidadeDormeDawn(roomId, options);
  }

  advanceCidadeDormeNightTurn(
    roomId: string,
    options?: {
      expectedPhase?: CidadeDormePhase;
      expectedRound?: number;
      nowMs?: number;
    }
  ): Promise<CidadeDormeRoom> {
    if (this.delegateService) {
      this.sessionService.ensureCredentials();
      return this.delegateService.advanceCidadeDormeNightTurn(roomId, options);
    }
    return this.cidadeDormeService.advanceCidadeDormeNightTurn(roomId, options);
  }

  tallyCidadeDormeVotes(roomId: string): Promise<CidadeDormeRoom> {
    if (this.delegateService) {
      this.sessionService.ensureCredentials();
      return this.delegateService.tallyCidadeDormeVotes(roomId);
    }
    return this.cidadeDormeService.tallyCidadeDormeVotes(roomId);
  }

  subscribeToCidadeDormeRoom(
    roomId: string,
    onRoomUpdated: (room: CidadeDormeRoom) => void
  ): () => void {
    if (this.delegateService) {
      this.sessionService.ensureCredentials();
      return this.delegateService.subscribeToCidadeDormeRoom(
        roomId,
        onRoomUpdated
      );
    }
    return this.cidadeDormeService.subscribeToCidadeDormeRoom(
      roomId,
      onRoomUpdated
    );
  }

  getDesenhoRoom(
    roomId?: string,
    viewerPlayerId?: string
  ): Promise<DesenhoRoom> {
    if (this.delegateService) {
      this.sessionService.ensureCredentials();
      return this.delegateService.getDesenhoRoom(roomId, viewerPlayerId);
    }
    return this.desenhoService.getDesenhoRoom(roomId, viewerPlayerId);
  }

  createDesenhoRoom(
    hostNickname: string,
    initialCategories?: DesenhoCategory[]
  ): Promise<DesenhoRoom> {
    if (this.delegateService) {
      this.sessionService.ensureCredentials();
      return this.delegateService.createDesenhoRoom(
        hostNickname,
        initialCategories
      );
    }
    return this.desenhoService.createDesenhoRoom(
      hostNickname,
      initialCategories
    );
  }

  joinDesenhoRoom(code: string, nickname: string): Promise<DesenhoRoom> {
    if (this.delegateService) {
      this.sessionService.ensureCredentials();
      return this.delegateService.joinDesenhoRoom(code, nickname);
    }
    return this.desenhoService.joinDesenhoRoom(code, nickname);
  }

  leaveDesenhoRoom(roomId: string, playerId: string): Promise<void> {
    if (this.delegateService) {
      this.sessionService.ensureCredentials();
      return this.delegateService.leaveDesenhoRoom(roomId, playerId);
    }
    return this.desenhoService.leaveDesenhoRoom(roomId, playerId);
  }

  updateDesenhoConfig(
    roomId: string,
    partialConfig: Partial<DesenhoConfig>
  ): Promise<DesenhoRoom> {
    if (this.delegateService) {
      this.sessionService.ensureCredentials();
      return this.delegateService.updateDesenhoConfig(roomId, partialConfig);
    }
    return this.desenhoService.updateDesenhoConfig(roomId, partialConfig);
  }

  startDesenhoTurn(
    roomId: string,
    input: StartDesenhoTurnInput
  ): Promise<DesenhoRoom> {
    if (this.delegateService) {
      this.sessionService.ensureCredentials();
      return this.delegateService.startDesenhoTurn(roomId, input);
    }
    return this.desenhoService.startDesenhoTurn(roomId, input);
  }

  addDesenhoElement(
    roomId: string,
    drawerId: string,
    element: DrawingElement
  ): Promise<DesenhoRoom> {
    if (this.delegateService) {
      this.sessionService.ensureCredentials();
      return this.delegateService.addDesenhoElement(roomId, drawerId, element);
    }
    return this.desenhoService.addDesenhoElement(roomId, drawerId, element);
  }

  undoDesenhoElement(roomId: string, drawerId: string): Promise<DesenhoRoom> {
    if (this.delegateService) {
      this.sessionService.ensureCredentials();
      return this.delegateService.undoDesenhoElement(roomId, drawerId);
    }
    return this.desenhoService.undoDesenhoElement(roomId, drawerId);
  }

  clearDesenhoCanvas(roomId: string, drawerId: string): Promise<DesenhoRoom> {
    if (this.delegateService) {
      this.sessionService.ensureCredentials();
      return this.delegateService.clearDesenhoCanvas(roomId, drawerId);
    }
    return this.desenhoService.clearDesenhoCanvas(roomId, drawerId);
  }

  submitDesenhoGuess(
    roomId: string,
    playerId: string,
    text: string
  ): Promise<SubmitDesenhoGuessResult> {
    if (this.delegateService) {
      this.sessionService.ensureCredentials();
      return this.delegateService.submitDesenhoGuess(roomId, playerId, text);
    }
    return this.desenhoService.submitDesenhoGuess(roomId, playerId, text);
  }

  finishDesenhoTurn(
    roomId: string,
    reason?: 'timeout' | 'all_guessed' | 'drawer_left'
  ): Promise<DesenhoRoom> {
    if (this.delegateService) {
      this.sessionService.ensureCredentials();
      return this.delegateService.finishDesenhoTurn(roomId, reason);
    }
    return this.desenhoService.finishDesenhoTurn(roomId, reason);
  }

  finishDesenhoMatch(roomId: string): Promise<DesenhoRoom> {
    if (this.delegateService) {
      this.sessionService.ensureCredentials();
      return this.delegateService.finishDesenhoMatch(roomId);
    }
    return this.desenhoService.finishDesenhoMatch(roomId);
  }

  restartDesenhoLobby(roomId: string): Promise<DesenhoRoom> {
    if (this.delegateService) {
      this.sessionService.ensureCredentials();
      return this.delegateService.restartDesenhoLobby(roomId);
    }
    return this.desenhoService.restartDesenhoLobby(roomId);
  }

  subscribeToDesenhoRoom(
    roomId: string,
    onRoomUpdated: (room: DesenhoRoom) => void
  ): () => void {
    if (this.delegateService) {
      this.sessionService.ensureCredentials();
      return this.delegateService.subscribeToDesenhoRoom(roomId, onRoomUpdated);
    }
    return this.desenhoService.subscribeToDesenhoRoom(roomId, onRoomUpdated);
  }
}
