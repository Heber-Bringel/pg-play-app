import type {
  CidadeDormeConfig,
  CidadeDormePhase,
  CidadeDormeRole,
  CidadeDormeRoom,
  CidadeDormeVoiceProfile,
  CidadeDormeVotingProgress,
  RoomConnectionEvent,
} from '@/model/entities/multiplayerSession';

export type CidadeDormeRoleMetadata = {
  role: CidadeDormeRole;
  title: string;
  alignmentLabel: string;
  description: string;
  icon: string;
};

export interface ICidadeDormeUseCases {
  getLocalPlayerId(roomId?: string): Promise<string | null>;
  subscribeToRoom(
    roomId: string,
    onRoomUpdated: (room: CidadeDormeRoom) => void,
    onConnectionChange?: (event: RoomConnectionEvent) => void
  ): () => void;
  /** Reconecta agora a assinatura em tempo real da sala ("Tentar novamente"). */
  reconnectToRoom(roomId: string): void;
  getRoom(roomId?: string): Promise<CidadeDormeRoom>;
  createRoom(hostNickname: string): Promise<CidadeDormeRoom>;
  joinRoom(code: string, nickname: string): Promise<CidadeDormeRoom>;
  leaveRoom(roomId: string, playerId: string): Promise<void>;
  removePlayer(roomId: string, playerId: string): Promise<CidadeDormeRoom>;
  updateConfig(
    roomId: string,
    partialConfig: Partial<CidadeDormeConfig>
  ): Promise<CidadeDormeRoom>;
  getRoleMetadata(role: CidadeDormeRole): CidadeDormeRoleMetadata;
  startMatch(
    roomId: string,
    preferredRoles?: CidadeDormeRole[]
  ): Promise<CidadeDormeRoom>;
  confirmPlayerReady(
    roomId: string,
    playerId: string,
    markCompanionsReady?: boolean
  ): Promise<CidadeDormeRoom>;
  submitAssassinTarget(
    roomId: string,
    actorPlayerId: string,
    targetPlayerId: string
  ): Promise<CidadeDormeRoom>;
  submitAngelProtection(
    roomId: string,
    actorPlayerId: string,
    protectedPlayerId: string | null
  ): Promise<CidadeDormeRoom>;
  submitDetectiveInvestigation(
    roomId: string,
    actorPlayerId: string,
    suspectPlayerId: string | null
  ): Promise<CidadeDormeRoom>;
  advanceToDawn(roomId: string): Promise<CidadeDormeRoom>;
  autoAdvanceNightTurn(
    roomId: string,
    expectedPhase?: CidadeDormePhase,
    expectedRound?: number
  ): Promise<CidadeDormeRoom>;
  startVotingPhase(roomId: string): Promise<CidadeDormeRoom>;
  /** Quantos vivos já votaram e quem ainda falta, sem expor os votos (#192). */
  getVotingProgress(room: CidadeDormeRoom): CidadeDormeVotingProgress;
  /** O Moderador abriu a votação antes do cronômetro do debate zerar (#192). */
  isDebateEndedEarly(room: CidadeDormeRoom): boolean;
  /** Descreve o desfecho real da apuração (eliminação, empate, Pular Voto e abstenções) (#199). */
  formatVoteOutcome(room: CidadeDormeRoom): string | null;
  castVote(
    roomId: string,
    voterPlayerId: string,
    targetPlayerIdOrSkip: string
  ): Promise<CidadeDormeRoom>;
  tallyVotes(roomId: string): Promise<CidadeDormeRoom>;
  startNextNight(roomId: string): Promise<CidadeDormeRoom>;
  restartMatch(
    roomId: string,
    preferredRoles?: CidadeDormeRole[]
  ): Promise<CidadeDormeRoom>;
  speakNarratorCaption(
    caption: string,
    voice: CidadeDormeVoiceProfile
  ): Promise<void>;
  stopNarratorAudio(): Promise<void>;
}
