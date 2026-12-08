import { AsyncStorageMatchSettingsDataSource } from '@/infra/datasources/asyncStorageMatchSettingsDataSource';
import { AsyncStorageSoundPreferenceDataSource } from '@/infra/datasources/asyncStorageSoundPreferenceDataSource';
import { AsyncStorageTeamDataSource } from '@/infra/datasources/asyncStorageTeamDataSource';
import { AsyncStorageThemePreferenceDataSource } from '@/infra/datasources/asyncStorageThemePreferenceDataSource';
import { HelloAoVerseDataSource } from '@/infra/datasources/helloAoVerseDataSource';
import { MemoryGameCatalogDataSource } from '@/infra/datasources/memoryGameCatalogDataSource';
import { MemoryIbgeForcaDataSource } from '@/infra/datasources/memoryIbgeForcaDataSource';
import { MemoryOpenContentDataSource } from '@/infra/datasources/memoryOpenContentDataSource';
import { MemoryQuemSouEuDataSource } from '@/infra/datasources/memoryQuemSouEuDataSource';
import { MemoryVerseDataSource } from '@/infra/datasources/memoryVerseDataSource';
import { ExpoAudioSoundService } from '@/infra/services/expoAudioSoundService';
import { ExpoHapticService } from '@/infra/services/expoHapticService';
import { ExpoScreenOrientationService } from '@/infra/services/expoScreenOrientationService';
import { ExpoSensorsTiltSensorService } from '@/infra/services/expoSensorsTiltSensorService';
import { ExpoSpeechNarratorAudioService } from '@/infra/services/expoSpeechNarratorAudioService';
import { CloudflareRealtimeChannelClient } from '@/infra/services/cloudflareRealtimeChannelClient';
import { MemoryMultiplayerRoomService } from '@/infra/services/memoryMultiplayerRoomService';
import { SupabaseAdedonhaRoomService } from '@/infra/services/supabaseAdedonhaRoomService';
import { SupabaseCidadeDormeRoomService } from '@/infra/services/supabaseCidadeDormeRoomService';
import { SupabaseDesenhoRoomService } from '@/infra/services/supabaseDesenhoRoomService';
import { SupabaseMultiplayerRoomService } from '@/infra/services/supabaseMultiplayerRoomService';
import { SupabaseMultiplayerSessionService } from '@/infra/services/supabaseMultiplayerSessionService';
import type { IHapticService } from '@/model/services/iHapticService';
import type { IMultiplayerRoomService } from '@/model/services/iMultiplayerRoomService';
import type { INarratorAudioService } from '@/model/services/iNarratorAudioService';
import type { IScreenOrientationService } from '@/model/services/iScreenOrientationService';
import type { ISoundService } from '@/model/services/iSoundService';
import type { ITiltSensorService } from '@/model/services/iTiltSensorService';
import { AdedonhaUseCases } from '@/usecase/adedonhaUseCases';
import { CidadeDormeUseCases } from '@/usecase/cidadeDormeUseCases';
import { DesenhoUseCases } from '@/usecase/desenhoUseCases';
import { GameFeedbackUseCases } from '@/usecase/gameFeedbackUseCases';
import type { IAdedonhaUseCases } from '@/usecase/iAdedonhaUseCases';
import type { ICidadeDormeUseCases } from '@/usecase/iCidadeDormeUseCases';
import type { IDesenhoUseCases } from '@/usecase/iDesenhoUseCases';
import type { IGameFeedbackUseCases } from '@/usecase/iGameFeedbackUseCases';
import type { IPgPlayUseCases } from '@/usecase/iPgPlayUseCases';
import type { IQuemSouEuUseCases } from '@/usecase/iQuemSouEuUseCases';
import type { ISoundPreferenceUseCases } from '@/usecase/iSoundPreferenceUseCases';
import type { ITermometroUseCases } from '@/usecase/iTermometroUseCases';
import type { IThemePreferenceUseCases } from '@/usecase/iThemePreferenceUseCases';
import type { IVersiculoUseCases } from '@/usecase/iVersiculoUseCases';
import { PgPlayUseCases } from '@/usecase/pgPlayUseCases';
import { QuemSouEuUseCases } from '@/usecase/quemSouEuUseCases';
import { SoundPreferenceUseCases } from '@/usecase/soundPreferenceUseCases';
import { TermometroUseCases } from '@/usecase/termometroUseCases';
import { ThemePreferenceUseCases } from '@/usecase/themePreferenceUseCases';
import { VersiculoUseCases } from '@/usecase/versiculoUseCases';

// Equipes e placar persistem no aparelho (RF04–RF06); MemoryTeamDataSource segue para testes.
const teamDataSource = new AsyncStorageTeamDataSource();
const themePreferenceDataSource = new AsyncStorageThemePreferenceDataSource();
const soundPreferenceDataSource = new AsyncStorageSoundPreferenceDataSource();
// Pacotes não-bíblicos: manual → IBGE → Wikidata (CC0), gerados offline (Spec 041 — RF28).
const openContentDataSource = new MemoryOpenContentDataSource();
const gameCatalogDataSource = MemoryGameCatalogDataSource.withExternalContent({
  ibge: new MemoryIbgeForcaDataSource(),
  openContent: openContentDataSource,
});
const verseDataSource = new HelloAoVerseDataSource(new MemoryVerseDataSource());
const matchSettingsDataSource = new AsyncStorageMatchSettingsDataSource();
const quemSouEuDataSource = new MemoryQuemSouEuDataSource(
  undefined,
  openContentDataSource
);
const tiltSensorService: ITiltSensorService =
  new ExpoSensorsTiltSensorService();
const screenOrientationService: IScreenOrientationService =
  new ExpoScreenOrientationService();
const hapticService: IHapticService = new ExpoHapticService();
const soundService: ISoundService = new ExpoAudioSoundService();
const narratorAudioService: INarratorAudioService =
  new ExpoSpeechNarratorAudioService();

const supabaseUrl = (process.env.EXPO_PUBLIC_SUPABASE_URL ?? '').trim();
const supabaseAnonKey = (
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? ''
).trim();
const cloudflareSignalingUrl = (
  process.env.EXPO_PUBLIC_CLOUDFLARE_SIGNALING_URL ?? ''
).trim();

const cloudflareRealtimeClient = cloudflareSignalingUrl
  ? new CloudflareRealtimeChannelClient({
      signalingUrl: cloudflareSignalingUrl,
    })
  : undefined;

const createSupabaseMultiplayerRoomService = (): IMultiplayerRoomService => {
  const sessionService = new SupabaseMultiplayerSessionService({
    supabaseUrl,
    supabaseAnonKey,
  });
  const getClient = () => sessionService.getClient();
  return new SupabaseMultiplayerRoomService({
    sessionService,
    adedonhaService: new SupabaseAdedonhaRoomService(
      sessionService,
      getClient,
      cloudflareRealtimeClient
    ),
    cidadeDormeService: new SupabaseCidadeDormeRoomService(
      sessionService,
      getClient,
      cloudflareRealtimeClient
    ),
    desenhoService: new SupabaseDesenhoRoomService(
      sessionService,
      getClient,
      cloudflareRealtimeClient
    ),
  });
};

const multiplayerRoomService: IMultiplayerRoomService =
  supabaseUrl && supabaseAnonKey
    ? createSupabaseMultiplayerRoomService()
    : new MemoryMultiplayerRoomService();

export const isSupabaseMultiplayerEnabled: boolean = Boolean(
  supabaseUrl && supabaseAnonKey
);

export const pgPlayUseCases: IPgPlayUseCases = new PgPlayUseCases(
  teamDataSource,
  gameCatalogDataSource,
  matchSettingsDataSource
);

export const adedonhaUseCases: IAdedonhaUseCases = new AdedonhaUseCases(
  multiplayerRoomService
);

export const cidadeDormeUseCases: ICidadeDormeUseCases =
  new CidadeDormeUseCases(multiplayerRoomService, narratorAudioService);

export const versiculoUseCases: IVersiculoUseCases = new VersiculoUseCases(
  verseDataSource,
  teamDataSource
);

export const quemSouEuUseCases: IQuemSouEuUseCases = new QuemSouEuUseCases(
  quemSouEuDataSource,
  teamDataSource,
  tiltSensorService,
  screenOrientationService
);

// Feedback tátil e sonoro nos jogos de 1 celular (issues #77 e #84).
export const gameFeedbackUseCases: IGameFeedbackUseCases =
  new GameFeedbackUseCases(
    hapticService,
    soundService,
    soundPreferenceDataSource
  );

export const themePreferenceUseCases: IThemePreferenceUseCases =
  new ThemePreferenceUseCases(themePreferenceDataSource);

export const soundPreferenceUseCases: ISoundPreferenceUseCases =
  new SoundPreferenceUseCases(soundPreferenceDataSource);

export const termometroUseCases: ITermometroUseCases =
  new TermometroUseCases();

export const desenhoUseCases: IDesenhoUseCases = new DesenhoUseCases(
  multiplayerRoomService,
  gameCatalogDataSource
);
