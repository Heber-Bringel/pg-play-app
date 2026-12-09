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
}
