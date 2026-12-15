import AsyncStorage from '@react-native-async-storage/async-storage';
import { AsyncStorageSoundPreferenceDataSource } from '@/infra/datasources/asyncStorageSoundPreferenceDataSource';
import { AsyncStorageTeamDataSource } from '@/infra/datasources/asyncStorageTeamDataSource';
import { AsyncStorageThemePreferenceDataSource } from '@/infra/datasources/asyncStorageThemePreferenceDataSource';
import { HelloAoBiblePhraseDataSource } from '@/infra/datasources/helloAoBiblePhraseDataSource';
import { MemoryGameCatalogDataSource } from '@/infra/datasources/memoryGameCatalogDataSource';
import { MemoryMultiplayerRoomService } from '@/infra/services/memoryMultiplayerRoomService';
import { CloudflareMultiplayerRoomService } from '@/infra/services/cloudflareMultiplayerRoomService';
import {
  ConflictError,
  DataSourceError,
  DomainError,
  TimeoutError,
  ValidationError,
  toErrorVisualKind,
  toMultiplayerFieldTarget,
} from '@/model/errors';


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

  it('CloudflareMultiplayerRoomService não expõe termos técnicos ao falhar credenciais, rede ou HTTP 500', async () => {
    const noCreds = new CloudflareMultiplayerRoomService({
      baseUrl: '',
    });
    const noCredsErr = await captureDomainError(() =>
      noCreds.createAdedonhaRoom('Ana')
    );
    expectFriendlyMessage(noCredsErr.message);

    const failNetwork = new CloudflareMultiplayerRoomService(
      { baseUrl: 'https://example.invalid' },
      (async () => {
        throw new Error('Cloudflare Worker Durable Object stack error');
      }) as unknown as typeof fetch
    );
    const netErr = await captureDomainError(() =>
      failNetwork.createCidadeDormeRoom('Lucas')
    );
    expectFriendlyMessage(netErr.message);

    const failHttp = new CloudflareMultiplayerRoomService(
      { baseUrl: 'https://example.invalid' },
      (async () => ({
        ok: false,
        status: 500,
        json: async () => ({
          error: 'Cloudflare Durable Object RPC internal stack error',
        }),
      })) as unknown as typeof fetch
    );
    const httpErr = await captureDomainError(() =>
      failHttp.getAdedonhaRoom('room-1')
    );
    expectFriendlyMessage(httpErr.message);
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

  it('HelloAoBiblePhraseDataSource, MemoryGameCatalogDataSource e MemoryMultiplayerRoomService usam linguagem natural', async () => {
    const fetchSpy = jest
      .spyOn(globalThis, 'fetch' as never)
      .mockResolvedValue({ ok: false, status: 503 } as never);
    const verseDs = new HelloAoBiblePhraseDataSource();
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

  it('TimeoutError em CloudflareMultiplayerRoomService e HelloAoBiblePhraseDataSource usa mensagem amigável', async () => {
    const abortError = new Error('Aborted');
    abortError.name = 'AbortError';

    const cfTimeoutService = new CloudflareMultiplayerRoomService(
      { baseUrl: 'https://example.invalid' },
      (async () => {
        throw abortError;
      }) as unknown as typeof fetch,
      undefined,
      100,
      null
    );
    const cfTimeoutErr = await captureDomainError(() =>
      cfTimeoutService.createAdedonhaRoom('Ana')
    );
    expect(cfTimeoutErr).toBeInstanceOf(TimeoutError);
    expect(cfTimeoutErr.code).toBe('TIMEOUT');
    expectFriendlyMessage(cfTimeoutErr.message);

    const fetchSpy = jest
      .spyOn(globalThis, 'fetch' as never)
      .mockRejectedValue(abortError as never);
    const verseNoFallback = new HelloAoBiblePhraseDataSource();
    const verseTimeoutErr = await captureDomainError(() =>
      verseNoFallback.listPhrases(['Evangelhos'], 'por_onbv')
    );
    expect(verseTimeoutErr).toBeInstanceOf(TimeoutError);
    expect(verseTimeoutErr.code).toBe('TIMEOUT');
    expectFriendlyMessage(verseTimeoutErr.message);
    fetchSpy.mockRestore();
  });

  it('preserva instanceof de DomainError, classifica ErrorVisualKind e alvo multiplayer e bloqueia hijack em memória (#187/#198)', async () => {
    const dupErr = new ConflictError(
      'O apelido "Ana" já está em uso nesta sala. Escolha outro apelido e tente novamente.',
      { code: 'DUPLICATE_NICKNAME' }
    );
    expect(dupErr).toBeInstanceOf(Error);
    expect(dupErr).toBeInstanceOf(DomainError);
    expect(dupErr).toBeInstanceOf(ConflictError);
    expect(toErrorVisualKind(dupErr)).toBe('conflict');
    expect(toMultiplayerFieldTarget(dupErr)).toBe('nickname');

    const netErr = new DataSourceError('Sem internet.', { code: 'CONNECTION' });
    expect(toErrorVisualKind(netErr)).toBe('connection');

    const localErr = new DataSourceError('Falha local.');
    expect(localErr.code).toBe('UNKNOWN');
    expect(toErrorVisualKind(localErr)).toBe('generic');

    const valPin = new ValidationError('Informe um código PIN válido.');
    expect(toMultiplayerFieldTarget(valPin)).toBe('pin');

    const finishedErr = new ConflictError(
      'Esta partida já terminou. Aguarde o Moderador abrir uma nova rodada e tente novamente.',
      { code: 'ROOM_FINISHED' }
    );
    expect(toErrorVisualKind(finishedErr)).toBe('conflict');
    expect(toMultiplayerFieldTarget(finishedErr)).toBe('general');
    expect(finishedErr.message).not.toContain('Sala de Espera');

    const memoryService = new MemoryMultiplayerRoomService();
    const adRoom = await memoryService.createAdedonhaRoom('Ana');
    await expect(
      memoryService.joinAdedonhaRoom(adRoom.code, 'ána')
    ).rejects.toMatchObject({
      code: 'DUPLICATE_NICKNAME',
    });

    const cdRoom = await memoryService.createCidadeDormeRoom('Lucas');
    await expect(
      memoryService.joinCidadeDormeRoom(cdRoom.code, 'LUCAS')
    ).rejects.toMatchObject({
      code: 'DUPLICATE_NICKNAME',
    });
  });
});
