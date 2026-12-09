import type { MultiplayerEntryPreference } from '@/model/entities/multiplayerEntryPreference';

export interface IMultiplayerEntryPreferenceDataSource {
  getEntryPreference(): Promise<MultiplayerEntryPreference>;
  setEntryPreference(preference: MultiplayerEntryPreference): Promise<void>;
}
