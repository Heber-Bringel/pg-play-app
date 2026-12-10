import type {
  AdedonhaConfig,
  AdedonhaPhase,
  AdedonhaRoom,
  AdedonhaStopReason,
  AdedonhaSubmission,
  AdedonhaTallyVerdict,
  RoomConnectionEvent,
} from '@/model/entities/multiplayerSession';

export interface IAdedonhaRoomService {
  getAdedonhaRoom(roomId?: string): Promise<AdedonhaRoom>;
  createAdedonhaRoom(
    hostNickname: string,
    initialColumns?: string[]
  ): Promise<AdedonhaRoom>;
  joinAdedonhaRoom(code: string, nickname: string): Promise<AdedonhaRoom>;
  leaveAdedonhaRoom(roomId: string, playerId: string): Promise<void>;
  removeAdedonhaPlayer(roomId: string, playerId: string): Promise<AdedonhaRoom>;
  updateAdedonhaColumns(roomId: string, columns: string[]): Promise<AdedonhaRoom>;
  updateAdedonhaConfig(
    roomId: string,
    partialConfig: Partial<Omit<AdedonhaConfig, 'columns'>>
  ): Promise<AdedonhaRoom>;
  spinAlphabetRoulette(
    roomId: string,
    drawnLetter: string
  ): Promise<AdedonhaRoom>;
  openRoundFilling(
    roomId: string,
    expectedPhase?: AdedonhaPhase
  ): Promise<AdedonhaRoom>;
  submitPlayerAnswers(
    roomId: string,
    playerId: string,
    answers: Record<string, string>
  ): Promise<AdedonhaRoom>;
  triggerAdedonhaStop(
    roomId: string,
    playerId: string,
    reason?: AdedonhaStopReason
  ): Promise<AdedonhaRoom>;
  startTallyPhase(
    roomId: string,
    classifiedSubmissions?: AdedonhaSubmission[],
    expectedPhase?: AdedonhaPhase
  ): Promise<AdedonhaRoom>;
  raiseDoubt(
    roomId: string,
    submissionId: string,
    playerId: string
  ): Promise<AdedonhaRoom>;
  judgeSubmission(
    roomId: string,
    submissionId: string,
    verdict: AdedonhaTallyVerdict,
    points: number
  ): Promise<AdedonhaRoom>;
  advanceTallyColumn(roomId: string): Promise<AdedonhaRoom>;
  advanceToNextRound(
    roomId: string,
    expectedPhase?: AdedonhaPhase
  ): Promise<AdedonhaRoom>;
  restartAdedonhaMatch(roomId: string): Promise<AdedonhaRoom>;
  subscribeToRoom(
    roomId: string,
    onRoomUpdated: (room: AdedonhaRoom) => void,
    onConnectionChange?: (event: RoomConnectionEvent) => void
  ): () => void;
}
