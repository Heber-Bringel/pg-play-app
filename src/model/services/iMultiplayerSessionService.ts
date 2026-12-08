export interface IMultiplayerSessionService {
  ensureCredentials(): void;
  ensureAuthenticatedUserId(): Promise<string>;
  rotateAnonymousUserId(): Promise<string>;
  getCachedUserId(): string | null;
  getLocalPlayerId(roomId?: string): Promise<string | null>;
  wrapError(err: unknown, fallbackMessage: string): never;
  generatePinCode(): string;
  getActiveRoomId(): string | null;
  setActiveRoomId(roomId: string | null): void;
}
