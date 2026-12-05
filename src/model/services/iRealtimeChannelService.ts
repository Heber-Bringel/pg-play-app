export type RealtimeGameKind = 'adedonha' | 'cidade-dorme' | 'desenho';

export type RealtimeRoomEvent = {
  type: 'room_updated';
  roomId: string;
  game: RealtimeGameKind;
  sentAt: string;
  senderId?: string;
  event?: string;
  payload?: unknown;
};

export interface IRealtimeChannelService {
  isSupported(): boolean;
  subscribeRoom(
    roomId: string,
    game: RealtimeGameKind,
    playerId: string,
    onEvent: (event: RealtimeRoomEvent) => void
  ): () => void;
  publishRoomUpdated(
    roomId: string,
    game: RealtimeGameKind,
    senderId?: string,
    extra?: { event?: string; payload?: unknown }
  ): boolean;
}
