import type {
  MultiplayerEntryPreference,
  MultiplayerGameKey,
} from '@/model/entities/multiplayerEntryPreference';

export interface IMultiplayerEntryPreferenceUseCases {
  getEntryPreference(): Promise<MultiplayerEntryPreference>;
  saveEntryPreference(
    gameKey: MultiplayerGameKey,
    nickname: string,
    roomCode?: string
  ): Promise<MultiplayerEntryPreference>;
  /** Remove o PIN salvo do jogo, preservando apelido e os PINs dos demais jogos. */
  clearRoomPin(gameKey: MultiplayerGameKey): Promise<MultiplayerEntryPreference>;
}
