import type {
  DesenhoCategory,
  DrawingElement,
} from '@/model/entities/drawingChallenge';
import type {
  DesenhoConfig,
  DesenhoPhase,
  DesenhoRoom,
  RoomConnectionEvent,
  DesenhoTurnEndReason,
} from '@/model/entities/multiplayerSession';

export type StartDesenhoTurnInput = {
  drawerId: string;
  drawerOrder: string[];
  currentDrawerIndex: number;
  currentRound: number;
  cardId: string;
  secretWord: string;
  category: DesenhoCategory;
  usedCardIds: string[];
  phaseEndsAt?: string;
  expectedPhase?: DesenhoPhase;
};

export type SubmitDesenhoGuessResult = {
  room: DesenhoRoom;
  isCorrect: boolean;
  isClose: boolean;
  pointsAwarded: number;
};

export interface IDesenhoRoomService {
  getDesenhoRoom(
    roomId?: string,
    viewerPlayerId?: string
  ): Promise<DesenhoRoom>;
  createDesenhoRoom(
    hostNickname: string,
    initialCategories?: DesenhoCategory[]
  ): Promise<DesenhoRoom>;
  joinDesenhoRoom(code: string, nickname: string): Promise<DesenhoRoom>;
  leaveDesenhoRoom(roomId: string, playerId: string): Promise<void>;
  updateDesenhoConfig(
    roomId: string,
    partialConfig: Partial<DesenhoConfig>
  ): Promise<DesenhoRoom>;
  startDesenhoTurn(
    roomId: string,
    input: StartDesenhoTurnInput
  ): Promise<DesenhoRoom>;
  addDesenhoElement(
    roomId: string,
    drawerId: string,
    element: DrawingElement
  ): Promise<DesenhoRoom>;
  undoDesenhoElement(roomId: string, drawerId: string): Promise<DesenhoRoom>;
  clearDesenhoCanvas(roomId: string, drawerId: string): Promise<DesenhoRoom>;
  submitDesenhoGuess(
    roomId: string,
    playerId: string,
    text: string
  ): Promise<SubmitDesenhoGuessResult>;
  nudgeDesenhoDrawer(roomId: string, playerId: string): Promise<DesenhoRoom>;
  finishDesenhoTurn(
    roomId: string,
    reason?: DesenhoTurnEndReason
  ): Promise<DesenhoRoom>;
  finishDesenhoMatch(roomId: string): Promise<DesenhoRoom>;
  restartDesenhoLobby(roomId: string): Promise<DesenhoRoom>;
  subscribeToDesenhoRoom(
    roomId: string,
    onRoomUpdated: (room: DesenhoRoom) => void,
    onConnectionChange?: (event: RoomConnectionEvent) => void
  ): () => void;
}
