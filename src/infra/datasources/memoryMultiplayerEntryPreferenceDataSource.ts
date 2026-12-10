import type { IMultiplayerEntryPreferenceDataSource } from '@/model/datasources/iMultiplayerEntryPreferenceDataSource';
import {
  DEFAULT_MULTIPLAYER_ENTRY_PREFERENCE,
  type MultiplayerEntryPreference,
} from '@/model/entities/multiplayerEntryPreference';

function cloneEntryPreference(
  pref: MultiplayerEntryPreference
): MultiplayerEntryPreference {
  return {
    lastNickname: pref.lastNickname,
    lastPinByGame: { ...pref.lastPinByGame },
  };
}

export class MemoryMultiplayerEntryPreferenceDataSource
  implements IMultiplayerEntryPreferenceDataSource
{
  private preference: MultiplayerEntryPreference;

  constructor(
    initialPreference: MultiplayerEntryPreference = DEFAULT_MULTIPLAYER_ENTRY_PREFERENCE
  ) {
    this.preference = cloneEntryPreference(initialPreference);
  }

  async getEntryPreference(): Promise<MultiplayerEntryPreference> {
    return cloneEntryPreference(this.preference);
  }

  async setEntryPreference(
    preference: MultiplayerEntryPreference
  ): Promise<void> {
    this.preference = cloneEntryPreference(preference);
  }
}
