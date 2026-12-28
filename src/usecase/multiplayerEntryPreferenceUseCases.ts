import type { IMultiplayerEntryPreferenceDataSource } from '@/model/datasources/iMultiplayerEntryPreferenceDataSource';
import {
  DEFAULT_MULTIPLAYER_ENTRY_PREFERENCE,
  type MultiplayerEntryPreference,
  type MultiplayerGameKey,
} from '@/model/entities/multiplayerEntryPreference';
import type { IMultiplayerEntryPreferenceUseCases } from '@/usecase/iMultiplayerEntryPreferenceUseCases';

export class MultiplayerEntryPreferenceUseCases
  implements IMultiplayerEntryPreferenceUseCases
{
  constructor(
    private readonly entryPreferenceDataSource: IMultiplayerEntryPreferenceDataSource
  ) {}

  async getEntryPreference(): Promise<MultiplayerEntryPreference> {
    const stored = await this.entryPreferenceDataSource.getEntryPreference();
    if (typeof stored !== 'object' || stored === null) {
      return {
        lastNickname: DEFAULT_MULTIPLAYER_ENTRY_PREFERENCE.lastNickname,
        lastPinByGame: {},
      };
    }
    return {
      lastNickname:
        typeof stored.lastNickname === 'string'
          ? stored.lastNickname.trim().slice(0, 20)
          : '',
      lastPinByGame:
        typeof stored.lastPinByGame === 'object' &&
        stored.lastPinByGame !== null
          ? { ...stored.lastPinByGame }
          : {},
    };
  }

  async saveEntryPreference(
    gameKey: MultiplayerGameKey,
    nickname: string,
    roomCode?: string
  ): Promise<MultiplayerEntryPreference> {
    const current = await this.getEntryPreference();
    const cleanNickname = nickname.trim().slice(0, 20);
    const cleanCode = (roomCode ?? '').trim().toUpperCase().slice(0, 6);

    const nextPinByGame: Partial<Record<MultiplayerGameKey, string>> = {
      ...current.lastPinByGame,
    };
    if (cleanCode.length >= 4) {
      nextPinByGame[gameKey] = cleanCode;
    }

    const next: MultiplayerEntryPreference = {
      lastNickname: cleanNickname || current.lastNickname,
      lastPinByGame: nextPinByGame,
    };

    await this.entryPreferenceDataSource.setEntryPreference(next);
    return next;
  }

  async clearRoomPin(
    gameKey: MultiplayerGameKey
  ): Promise<MultiplayerEntryPreference> {
    const current = await this.getEntryPreference();
    const nextPinByGame: Partial<Record<MultiplayerGameKey, string>> = {
      ...current.lastPinByGame,
    };
    delete nextPinByGame[gameKey];
    const next: MultiplayerEntryPreference = {
      lastNickname: current.lastNickname,
      lastPinByGame: nextPinByGame,
    };
    await this.entryPreferenceDataSource.setEntryPreference(next);
    return next;
  }
}
