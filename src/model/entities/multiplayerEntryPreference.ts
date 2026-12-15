export type MultiplayerGameKey = 'adedonha' | 'cidade-dorme' | 'desenho';

export type MultiplayerEntryPreference = {
  lastNickname: string;
  lastPinByGame: Partial<Record<MultiplayerGameKey, string>>;
};

export const DEFAULT_MULTIPLAYER_ENTRY_PREFERENCE: MultiplayerEntryPreference = {
  lastNickname: '',
  lastPinByGame: {},
};
