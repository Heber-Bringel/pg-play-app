import AsyncStorage from '@react-native-async-storage/async-storage';
import { AsyncStorageSoundPreferenceDataSource } from '@/infra/datasources/asyncStorageSoundPreferenceDataSource';
import { AsyncStorageTeamDataSource } from '@/infra/datasources/asyncStorageTeamDataSource';
import { AsyncStorageThemePreferenceDataSource } from '@/infra/datasources/asyncStorageThemePreferenceDataSource';
import { HelloAoVerseDataSource } from '@/infra/datasources/helloAoVerseDataSource';
import { MemoryGameCatalogDataSource } from '@/infra/datasources/memoryGameCatalogDataSource';
import type { SupabaseClient } from '@supabase/supabase-js';
import { MemoryMultiplayerRoomService } from '@/infra/services/memoryMultiplayerRoomService';
import { SupabaseAdedonhaRoomService } from '@/infra/services/supabaseAdedonhaRoomService';
import { SupabaseCidadeDormeRoomService } from '@/infra/services/supabaseCidadeDormeRoomService';
import { SupabaseDesenhoRoomService } from '@/infra/services/supabaseDesenhoRoomService';
import {
  SupabaseMultiplayerRoomService,
  type SupabaseServiceConfig,
} from '@/infra/services/supabaseMultiplayerRoomService';
import { SupabaseMultiplayerSessionService } from '@/infra/services/supabaseMultiplayerSessionService';
import type { IMultiplayerRoomService } from '@/model/services/iMultiplayerRoomService';
import { DomainError } from '@/model/errors';

function createSupabaseRoomService(
  config: SupabaseServiceConfig,
  delegateService?: IMultiplayerRoomService,
  customClient?: SupabaseClient
): SupabaseMultiplayerRoomService {
  const sessionService = new SupabaseMultiplayerSessionService(
    config,
    customClient
  );
  const getClient = () => sessionService.getClient();
  return new SupabaseMultiplayerRoomService(
    {
      sessionService,
      adedonhaService: new SupabaseAdedonhaRoomService(sessionService, getClient),
      cidadeDormeService: new SupabaseCidadeDormeRoomService(
        sessionService,
        getClient
      ),
      desenhoService: new SupabaseDesenhoRoomService(sessionService, getClient),
    },
    delegateService
  );
}

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
}));

const FORBIDDEN_TECHNICAL_PATTERNS = [
  /supabase/i,
  /cloudflare/i,
  /\brpc\b/i,
  /\banon\b/i,
  /sess[ãa]o an[ôo]nima/i,
  /\bapi\b/i,
  /em mem[óo]ria/i,
  /armazenamento/i,
  /submiss[ãa]o/i,
  /banco de/i,
  /\bstack\b/i,
];

function expectFriendlyMessage(message: string): void {
  expect(message.trim().length).toBeGreaterThan(10);
  for (const pattern of FORBIDDEN_TECHNICAL_PATTERNS) {
    expect(message).not.toMatch(pattern);
  }
}

async function captureDomainError(
  fn: () => Promise<unknown>
): Promise<DomainError> {
  try {
    await fn();
  } catch (err: unknown) {
    expect(err).toBeInstanceOf(DomainError);
    return err as DomainError;
  }
  throw new Error('Era esperado lançar DomainError.');
}

describe('Mensagens de erro amigáveis e sem jargões técnicos (Spec 060 / #153)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('SupabaseMultiplayerRoomService não expõe termos técnicos ao falhar credenciais, auth anônima ou RPC', async () => {
    const noCreds = createSupabaseRoomService({
      supabaseUrl: '',
      supabaseAnonKey: '',
    });
    const noCredsErr = await captureDomainError(() =>
      noCreds.createAdedonhaRoom('Ana')
    );
    expectFriendlyMessage(noCredsErr.message);

    const fakeClient = {
      auth: {
        getSession: async () => ({ data: { session: null }, error: null }),
        signInAnonymously: async () => ({
          data: { user: null },
          error: { message: 'Supabase anon signIn failed' },
        }),
      },
      rpc: async () => ({
        data: null,
        error: { code: '42501', message: 'Supabase RLS stack error' },
      }),
    };

    const failAuth = createSupabaseRoomService(
      { supabaseUrl: 'https://example.invalid', supabaseAnonKey: 'k' },
      undefined,
      fakeClient as never
    );
    const authErr = await captureDomainError(() =>
      failAuth.createCidadeDormeRoom('Lucas')
    );
    expectFriendlyMessage(authErr.message);

    const fakeRpcFailClient = {
      auth: {
        getSession: async () => ({
          data: { session: { user: { id: 'u1' } } },
          error: null,
        }),
      },
      rpc: async () => ({
        data: null,
        error: { code: 'XX000', message: 'postgres RPC internal stack error' },
      }),
    };
    const failRpc = createSupabaseRoomService(
      { supabaseUrl: 'https://example.invalid', supabaseAnonKey: 'k' },
      undefined,
      fakeRpcFailClient as never
    );
    const rpcErr = await captureDomainError(() =>
      failRpc.getAdedonhaRoom('room-1')
    );
    expectFriendlyMessage(rpcErr.message);
  });

  it('AsyncStorage DataSources preservam erro em cause sem vazar err.message cru ou "armazenamento"', async () => {
    (AsyncStorage.getItem as jest.Mock).mockRejectedValue(
      new Error('SQLITE_FULL: database disk image is full in storage')
    );

    const teamDs = new AsyncStorageTeamDataSource();
    const soundDs = new AsyncStorageSoundPreferenceDataSource();
    const themeDs = new AsyncStorageThemePreferenceDataSource();

    for (const op of [
      () => teamDs.listTeams(),
      () => soundDs.getSoundPreference(),
      () => themeDs.getThemePreference(),
    ]) {
      const err = await captureDomainError(op);
      expectFriendlyMessage(err.message);
      expect(err.message).not.toContain('SQLITE_FULL');
      expect(err.cause).toBeInstanceOf(Error);
    }
  });

  it('HelloAoVerseDataSource, MemoryGameCatalogDataSource e MemoryMultiplayerRoomService usam linguagem natural', async () => {
    const fetchSpy = jest
      .spyOn(globalThis, 'fetch' as never)
      .mockResolvedValue({ ok: false, status: 503 } as never);
    const verseDs = new HelloAoVerseDataSource();
    const verseErr = await captureDomainError(() =>
      (
        verseDs as unknown as {
          fetchChapter: (
            translationId: 'por_onbv',
            bookId: string,
            chapter: number
          ) => Promise<unknown>;
        }
      ).fetchChapter('por_onbv', 'PSA', 23)
    );
    expectFriendlyMessage(verseErr.message);
    expect(verseErr.message).not.toContain('503');
    fetchSpy.mockRestore();

    const memoryService = new MemoryMultiplayerRoomService();
    const room = await memoryService.getAdedonhaRoom();
    const doubtErr = await captureDomainError(() =>
      memoryService.raiseDoubt(room.id, 'inexistente', 'player-2')
    );
    expectFriendlyMessage(doubtErr.message);

    const catalogDs = MemoryGameCatalogDataSource.withExternalContent({
      openContent: {
        listMimicaCards: async () => {
          throw new Error('raw failure');
        },
        listForcaPuzzles: async () => [],
        listQuizQuestions: async () => [],
        listDesenhoCards: async () => [],
        listQuemSouEuCards: async () => [],
      },
    });
    const catalogErr = await captureDomainError(() =>
      catalogDs.listMimicaCards()
    );
    expectFriendlyMessage(catalogErr.message);
  });
});
