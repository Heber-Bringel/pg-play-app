import type {
  CidadeDormeConfig,
  CidadeDormePhase,
  CidadeDormeRole,
  CidadeDormeRoom,
  RoomConnectionEvent,
} from '@/model/entities/multiplayerSession';

export interface ICidadeDormeRoomService {
  getCidadeDormeRoom(
    roomId?: string,
    viewerPlayerId?: string
  ): Promise<CidadeDormeRoom>;
  createCidadeDormeRoom(hostNickname: string): Promise<CidadeDormeRoom>;
  joinCidadeDormeRoom(code: string, nickname: string): Promise<CidadeDormeRoom>;
  leaveCidadeDormeRoom(roomId: string, playerId: string): Promise<void>;
  updateCidadeDormeConfig(
    roomId: string,
    partialConfig: Partial<CidadeDormeConfig>
  ): Promise<CidadeDormeRoom>;
  saveCidadeDormeRoom(room: CidadeDormeRoom): Promise<CidadeDormeRoom>;
  startCidadeDormeMatch(
    roomId: string,
    assignedRolesByPlayerId: Record<string, CidadeDormeRole>,
    narratorCaption: string
  ): Promise<CidadeDormeRoom>;
  markCidadeDormePlayerReady(
    roomId: string,
    playerId: string,
    options?: {
      markCompanionsReady?: boolean;
      nightTurnEndsAt?: string | null;
      nightCaption?: string;
    }
  ): Promise<CidadeDormeRoom>;
  submitCidadeDormeNightAction(
    roomId: string,
    actorPlayerId: string,
    kind: 'night_assassin' | 'night_angel' | 'night_detective',
    targetPlayerId: string | null
  ): Promise<CidadeDormeRoom>;
  submitCidadeDormeVote(
    roomId: string,
    voterPlayerId: string,
    targetPlayerIdOrSkip: string
  ): Promise<CidadeDormeRoom>;
  resolveCidadeDormeDawn(
    roomId: string,
    options?: {
      debateEndsAt?: string | null;
    }
  ): Promise<CidadeDormeRoom>;
  advanceCidadeDormeNightTurn(
    roomId: string,
    options?: {
      expectedPhase?: CidadeDormePhase;
      expectedRound?: number;
      nowMs?: number;
    }
  ): Promise<CidadeDormeRoom>;
  tallyCidadeDormeVotes(roomId: string): Promise<CidadeDormeRoom>;
  subscribeToCidadeDormeRoom(
    roomId: string,
    onRoomUpdated: (room: CidadeDormeRoom) => void,
    onConnectionChange?: (event: RoomConnectionEvent) => void
  ): () => void;
}
