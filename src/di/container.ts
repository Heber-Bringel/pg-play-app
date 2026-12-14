import { AsyncStorageMatchSettingsDataSource } from '@/infra/datasources/asyncStorageMatchSettingsDataSource';
import { AsyncStorageMultiplayerEntryPreferenceDataSource } from '@/infra/datasources/asyncStorageMultiplayerEntryPreferenceDataSource';
import { AsyncStorageSoundPreferenceDataSource } from '@/infra/datasources/asyncStorageSoundPreferenceDataSource';
import { AsyncStorageTeamDataSource } from '@/infra/datasources/asyncStorageTeamDataSource';
import { AsyncStorageThemePreferenceDataSource } from '@/infra/datasources/asyncStorageThemePreferenceDataSource';
import { CompositePhraseDataSource } from '@/infra/datasources/compositePhraseDataSource';
import { HelloAoBiblePhraseDataSource } from '@/infra/datasources/helloAoBiblePhraseDataSource';
import { MemoryGameCatalogDataSource } from '@/infra/datasources/memoryGameCatalogDataSource';
import { MemoryIbgeForcaDataSource } from '@/infra/datasources/memoryIbgeForcaDataSource';
import { MemoryOpenContentDataSource } from '@/infra/datasources/memoryOpenContentDataSource';
import { MemoryQuemSouEuDataSource } from '@/infra/datasources/memoryQuemSouEuDataSource';
import { MemorySayingPhraseDataSource } from '@/infra/datasources/memorySayingPhraseDataSource';
import { MemoryBiblePhraseDataSource } from '@/infra/datasources/memoryBiblePhraseDataSource';
import { CloudflareMultiplayerRoomService } from '@/infra/services/cloudflareMultiplayerRoomService';
import { ExpoAudioSoundService } from '@/infra/services/expoAudioSoundService';
import { ExpoHapticService } from '@/infra/services/expoHapticService';
import { ExpoScreenOrientationService } from '@/infra/services/expoScreenOrientationService';
import { ExpoSensorsTiltSensorService } from '@/infra/services/expoSensorsTiltSensorService';
import { ExpoSpeechNarratorAudioService } from '@/infra/services/expoSpeechNarratorAudioService';
import { MemoryMultiplayerRoomService } from '@/infra/services/memoryMultiplayerRoomService';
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
import { HostModerationUseCases } from '@/usecase/hostModerationUseCases';
import { MultiplayerEntryPreferenceUseCases } from '@/usecase/multiplayerEntryPreferenceUseCases';
import type { IAdedonhaUseCases } from '@/usecase/iAdedonhaUseCases';
import type { ICidadeDormeUseCases } from '@/usecase/iCidadeDormeUseCases';
import type { IDesenhoUseCases } from '@/usecase/iDesenhoUseCases';
import type { IGameFeedbackUseCases } from '@/usecase/iGameFeedbackUseCases';
import type { IHostModerationUseCases } from '@/usecase/iHostModerationUseCases';
import type { IMultiplayerEntryPreferenceUseCases } from '@/usecase/iMultiplayerEntryPreferenceUseCases';
import type { IPgPlayUseCases } from '@/usecase/iPgPlayUseCases';
import type { IContentPackUseCases } from '@/usecase/iContentPackUseCases';
import type { IQuemSouEuUseCases } from '@/usecase/iQuemSouEuUseCases';
import type { ISoundPreferenceUseCases } from '@/usecase/iSoundPreferenceUseCases';
import type { IThemePreferenceUseCases } from '@/usecase/iThemePreferenceUseCases';
import { BIBLE_PHRASE_PACKS } from '@/model/entities/phraseChallenge';
import type { IFraseUseCases } from '@/usecase/iFraseUseCases';
import { PgPlayUseCases } from '@/usecase/pgPlayUseCases';
import { ContentPackUseCases } from '@/usecase/contentPackUseCases';
import { QuemSouEuUseCases } from '@/usecase/quemSouEuUseCases';
import { SoundPreferenceUseCases } from '@/usecase/soundPreferenceUseCases';
import { ThemePreferenceUseCases } from '@/usecase/themePreferenceUseCases';
import { FraseUseCases } from '@/usecase/fraseUseCases';

// Equipes e placar persistem no aparelho (RF04–RF06); MemoryTeamDataSource segue para testes.
const teamDataSource = new AsyncStorageTeamDataSource();
const themePreferenceDataSource = new AsyncStorageThemePreferenceDataSource();
const soundPreferenceDataSource = new AsyncStorageSoundPreferenceDataSource();
const multiplayerEntryPreferenceDataSource =
  new AsyncStorageMultiplayerEntryPreferenceDataSource();
// Pacotes não-bíblicos: manual → IBGE → Wikidata (CC0), gerados offline (Spec 041 — RF28).
const openContentDataSource = new MemoryOpenContentDataSource();
const gameCatalogDataSource = MemoryGameCatalogDataSource.withExternalContent({
  ibge: new MemoryIbgeForcaDataSource(),
  openContent: openContentDataSource,
});
const phraseDataSource = new CompositePhraseDataSource([
  {
    packs: ['Ditados Populares'],
    dataSource: new MemorySayingPhraseDataSource(),
  },
  {
    packs: BIBLE_PHRASE_PACKS,
    dataSource: new HelloAoBiblePhraseDataSource(new MemoryBiblePhraseDataSource()),
  },
]);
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

// `||` (e não `??`) para que uma variável vazia no .env caia na URL alternativa.
const cloudflareMultiplayerUrl =
  process.env.EXPO_PUBLIC_CLOUDFLARE_MULTIPLAYER_URL?.trim() ||
  process.env.EXPO_PUBLIC_CLOUDFLARE_SIGNALING_URL?.trim() ||
  '';

const multiplayerRoomService: IMultiplayerRoomService = cloudflareMultiplayerUrl
  ? new CloudflareMultiplayerRoomService({
      baseUrl: cloudflareMultiplayerUrl,
    })
  : new MemoryMultiplayerRoomService();

export const isOnlineMultiplayerEnabled: boolean = Boolean(
  cloudflareMultiplayerUrl
);

export const pgPlayUseCases: IPgPlayUseCases = new PgPlayUseCases(
  teamDataSource,
  gameCatalogDataSource,
  matchSettingsDataSource
);

// Seleção de pacotes comum a todos os jogos (RF28, issue #236).
export const contentPackUseCases: IContentPackUseCases =
  new ContentPackUseCases();

export const adedonhaUseCases: IAdedonhaUseCases = new AdedonhaUseCases(
  multiplayerRoomService
);

export const cidadeDormeUseCases: ICidadeDormeUseCases =
  new CidadeDormeUseCases(multiplayerRoomService, narratorAudioService);

export const fraseUseCases: IFraseUseCases = new FraseUseCases(
  phraseDataSource,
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

export const desenhoUseCases: IDesenhoUseCases = new DesenhoUseCases(
  multiplayerRoomService,
  gameCatalogDataSource
);

export const multiplayerEntryPreferenceUseCases: IMultiplayerEntryPreferenceUseCases =
  new MultiplayerEntryPreferenceUseCases(multiplayerEntryPreferenceDataSource);

export const hostModerationUseCases: IHostModerationUseCases =
  new HostModerationUseCases();
