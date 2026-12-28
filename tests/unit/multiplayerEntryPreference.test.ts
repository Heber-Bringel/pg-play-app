import AsyncStorage from '@react-native-async-storage/async-storage';
import { AsyncStorageMultiplayerEntryPreferenceDataSource } from '@/infra/datasources/asyncStorageMultiplayerEntryPreferenceDataSource';
import { MemoryMultiplayerEntryPreferenceDataSource } from '@/infra/datasources/memoryMultiplayerEntryPreferenceDataSource';
import { DataSourceError } from '@/model/errors';
import { MultiplayerEntryPreferenceUseCases } from '@/usecase/multiplayerEntryPreferenceUseCases';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

describe('MultiplayerEntryPreference (Issue #191)', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('persiste último apelido compartilhado e PIN independente por jogo em memória', async () => {
    const dataSource = new MemoryMultiplayerEntryPreferenceDataSource();
    const useCases = new MultiplayerEntryPreferenceUseCases(dataSource);

    expect(await useCases.getEntryPreference()).toEqual({
      lastNickname: '',
      lastPinByGame: {},
    });

    await useCases.saveEntryPreference('desenho', '  Davi  ', 'nb7j38');
    await useCases.saveEntryPreference('adedonha', 'Davi', 'ad1234');

    expect(await useCases.getEntryPreference()).toEqual({
      lastNickname: 'Davi',
      lastPinByGame: {
        desenho: 'NB7J38',
        adedonha: 'AD1234',
      },
    });
  });

  it('remove apenas o PIN do jogo informado preservando apelido e os demais PINs', async () => {
    const dataSource = new MemoryMultiplayerEntryPreferenceDataSource({
      lastNickname: 'Davi',
      lastPinByGame: {
        desenho: 'NB7J38',
        adedonha: 'AD1234',
        'cidade-dorme': 'CD9988',
      },
    });
    const useCases = new MultiplayerEntryPreferenceUseCases(dataSource);

    const afterClear = await useCases.clearRoomPin('desenho');
    expect(afterClear).toEqual({
      lastNickname: 'Davi',
      lastPinByGame: {
        adedonha: 'AD1234',
        'cidade-dorme': 'CD9988',
      },
    });
    expect(await useCases.getEntryPreference()).toEqual(afterClear);

    await useCases.clearRoomPin('adedonha');
    expect(await useCases.getEntryPreference()).toEqual({
      lastNickname: 'Davi',
      lastPinByGame: { 'cidade-dorme': 'CD9988' },
    });
  });

  it('persiste e lê via AsyncStorage com fallback resiliente para JSON inválido', async () => {
    const dataSource = new AsyncStorageMultiplayerEntryPreferenceDataSource();
    const useCases = new MultiplayerEntryPreferenceUseCases(dataSource);

    await useCases.saveEntryPreference('cidade-dorme', 'Carla', 'cd9988');
    expect(await useCases.getEntryPreference()).toEqual({
      lastNickname: 'Carla',
      lastPinByGame: { 'cidade-dorme': 'CD9988' },
    });

    await AsyncStorage.setItem(
      '@pgplay:multiplayer-entry-preference:v1',
      '{json-invalido'
    );
    expect(await dataSource.getEntryPreference()).toEqual({
      lastNickname: '',
      lastPinByGame: {},
    });

    const spy = jest
      .spyOn(AsyncStorage, 'getItem')
      .mockRejectedValueOnce(new Error('disk failure'));
    await expect(dataSource.getEntryPreference()).rejects.toThrow(
      DataSourceError
    );
    spy.mockRestore();
  });
});
