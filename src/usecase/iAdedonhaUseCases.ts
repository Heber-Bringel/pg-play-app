import type {
  AdedonhaAwards,
  AdedonhaConfig,
  AdedonhaPack,
  AdedonhaRoom,
  AdedonhaRoundStandings,
  AdedonhaTallyVerdict,
  RoomConnectionEvent,
} from '@/model/entities/multiplayerSession';

export interface IAdedonhaUseCases {
  getSuggestedColumns(selectedPacks?: AdedonhaPack[]): string[];
  getLocalPlayerId(roomId?: string): Promise<string | null>;
  getRoom(roomId?: string): Promise<AdedonhaRoom>;
  createRoom(
    hostNickname: string,
    initialColumns?: string[]
  ): Promise<AdedonhaRoom>;
  joinRoom(code: string, nickname: string): Promise<AdedonhaRoom>;
  leaveRoom(roomId: string, playerId: string): Promise<void>;
  removePlayer(roomId: string, playerId: string): Promise<AdedonhaRoom>;
  subscribeToRoom(
    roomId: string,
    onRoomUpdated: (room: AdedonhaRoom) => void,
    onConnectionChange?: (event: RoomConnectionEvent) => void
  ): () => void;
  /** Reconecta agora a assinatura em tempo real da sala ("Tentar novamente"). */
  reconnectToRoom(roomId: string): void;
  addColumn(roomId: string, columnName: string): Promise<AdedonhaRoom>;
  removeColumn(roomId: string, columnName: string): Promise<AdedonhaRoom>;
  togglePack(roomId: string, pack: AdedonhaPack): Promise<AdedonhaRoom>;
  updateConfig(
    roomId: string,
    partialConfig: Partial<Omit<AdedonhaConfig, 'columns'>>
  ): Promise<AdedonhaRoom>;
  getAvailableLetters(room: AdedonhaRoom): string[];
  spinRoulette(
    roomId: string,
    preferredLetter?: string
  ): Promise<AdedonhaRoom>;
  ensureRoundFillingOpen(roomId: string): Promise<AdedonhaRoom>;
  validateAnswerInitial(
    answer: string,
    roundLetter: string | null
  ): string | null;
  canTriggerStop(
    columns: string[],
    answers: Record<string, string>,
    roundLetter: string | null
  ): boolean;
  triggerAdedonha(
    roomId: string,
    playerId: string,
    answers: Record<string, string>
  ): Promise<AdedonhaRoom>;
  submitAnswers(
    roomId: string,
    playerId: string,
    answers: Record<string, string>
  ): Promise<AdedonhaRoom>;
  startStopCountdown(
    roomId: string,
    playerId: string,
    answers: Record<string, string>
  ): Promise<AdedonhaRoom>;
  startTimeOutCountdown(
    roomId: string,
    playerId: string,
    answers: Record<string, string>
  ): Promise<AdedonhaRoom>;
  finalizeStopCountdown(roomId: string): Promise<AdedonhaRoom>;
  finishRoundByTimeOut(
    roomId: string,
    playerId: string,
    answers: Record<string, string>
  ): Promise<AdedonhaRoom>;
  raiseDoubt(
    roomId: string,
    submissionId: string,
    playerId: string
  ): Promise<AdedonhaRoom>;
  previewJudgeSubmission(
    room: AdedonhaRoom,
    submissionId: string,
    verdict: AdedonhaTallyVerdict
  ): AdedonhaRoom;
  judgeSubmission(
    roomId: string,
    submissionId: string,
    verdict: AdedonhaTallyVerdict,
    answerText?: string
  ): Promise<AdedonhaRoom>;
  advanceTallyColumn(roomId: string): Promise<AdedonhaRoom>;
  advanceToNextRound(roomId: string): Promise<AdedonhaRoom>;
  restartMatch(roomId: string): Promise<AdedonhaRoom>;
  getAwards(room: AdedonhaRoom): AdedonhaAwards;
  getRoundStandings(room: AdedonhaRoom): AdedonhaRoundStandings;
}
