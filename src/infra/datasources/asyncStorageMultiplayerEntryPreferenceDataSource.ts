import AsyncStorage from '@react-native-async-storage/async-storage';
import type { IMultiplayerEntryPreferenceDataSource } from '@/model/datasources/iMultiplayerEntryPreferenceDataSource';
import {
  DEFAULT_MULTIPLAYER_ENTRY_PREFERENCE,
  type MultiplayerEntryPreference,
  type MultiplayerGameKey,
} from '@/model/entities/multiplayerEntryPreference';
import { DataSourceError } from '@/model/errors';

const MULTIPLAYER_ENTRY_PREFERENCE_STORAGE_KEY =
  '@pgplay:multiplayer-entry-preference:v1';

const VALID_GAME_KEYS: readonly MultiplayerGameKey[] = [
  'adedonha',
  'cidade-dorme',
  'desenho',
];

function parseStoredEntryPreference(
  raw: string | null
): MultiplayerEntryPreference {
  if (!raw) {
    return {
      lastNickname: DEFAULT_MULTIPLAYER_ENTRY_PREFERENCE.lastNickname,
      lastPinByGame: {},
    };
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      return {
        lastNickname: DEFAULT_MULTIPLAYER_ENTRY_PREFERENCE.lastNickname,
        lastPinByGame: {},
      };
    }
    const record = parsed as Record<string, unknown>;
    const lastNickname =
      typeof record.lastNickname === 'string' ? record.lastNickname : '';
    const lastPinByGame: Partial<Record<MultiplayerGameKey, string>> = {};
    if (
      typeof record.lastPinByGame === 'object' &&
      record.lastPinByGame !== null &&
      !Array.isArray(record.lastPinByGame)
    ) {
      const pinRecord = record.lastPinByGame as Record<string, unknown>;
      for (const key of VALID_GAME_KEYS) {
        if (typeof pinRecord[key] === 'string' && pinRecord[key].trim()) {
          lastPinByGame[key] = pinRecord[key];
        }
      }
    }
    return { lastNickname, lastPinByGame };
  } catch {
    return {
      lastNickname: DEFAULT_MULTIPLAYER_ENTRY_PREFERENCE.lastNickname,
      lastPinByGame: {},
    };
  }
}

export class AsyncStorageMultiplayerEntryPreferenceDataSource
  implements IMultiplayerEntryPreferenceDataSource
{
  async getEntryPreference(): Promise<MultiplayerEntryPreference> {
    let raw: string | null;
    try {
      raw = await AsyncStorage.getItem(MULTIPLAYER_ENTRY_PREFERENCE_STORAGE_KEY);
    } catch (err: unknown) {
      throw new DataSourceError(
        'Não foi possível carregar os dados salvos de entrada multiplayer.',
        { code: 'STORAGE', cause: err }
      );
    }
    return parseStoredEntryPreference(raw);
  }

  async setEntryPreference(
    preference: MultiplayerEntryPreference
  ): Promise<void> {
    const payload: MultiplayerEntryPreference = {
      lastNickname: preference.lastNickname,
      lastPinByGame: { ...preference.lastPinByGame },
    };
    try {
      await AsyncStorage.setItem(
        MULTIPLAYER_ENTRY_PREFERENCE_STORAGE_KEY,
        JSON.stringify(payload)
      );
    } catch (err: unknown) {
      throw new DataSourceError(
        'Não foi possível salvar os dados de entrada multiplayer.',
        { code: 'STORAGE', cause: err }
      );
    }
  }
}
