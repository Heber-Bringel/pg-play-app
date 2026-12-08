import { useCallback, useRef, useState } from 'react';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { pgPlayUseCases } from '@/di/container';
import type { ErrorVisualKind } from '@/model/entities/errorFeedback';
import type { GameModalityFilter, Minigame } from '@/model/entities/minigame';
import type { Team } from '@/model/entities/team';
import { DomainError, toErrorVisualKind } from '@/model/errors';
import type { IPgPlayUseCases } from '@/usecase/iPgPlayUseCases';

export type HubNavKey = 'games' | 'teams' | 'scoreboard';

export type HubState = {
  games: Minigame[];
  allGamesCount: number;
  searchQuery: string;
  selectedModality: GameModalityFilter;
  leaderTeam: Team | null;
  totalTeams: number;
  loading: boolean;
  error: string | null;
  errorVisualKind: ErrorVisualKind | null;
  filterError: string | null;
};

export type HubActions = {
  setSearchQuery: (query: string) => Promise<void>;
  setSelectedModality: (modality: GameModalityFilter) => Promise<void>;
  handleClearFilters: () => Promise<void>;
  handleSelectGame: (game: Minigame) => void;
  handleOpenTeams: () => void;
  handleOpenScoreboard: () => void;
  handleSelectNav: (key: HubNavKey) => void;
  handleDismissFilterError: () => void;
  handleRetry: () => Promise<void>;
};

export function useHubViewModel(
  useCase: IPgPlayUseCases = pgPlayUseCases
): [HubState, HubActions] {
  const router = useRouter();
  const params = useLocalSearchParams<{ modality?: string }>();
  const initialModality: GameModalityFilter =
    params.modality === 'Multi-Celular' || params.modality === '1 Celular'
      ? params.modality
      : 'Todos';

  const [games, setGames] = useState<Minigame[]>([]);
  const [allGamesCount, setAllGamesCount] = useState<number>(0);
  const [searchQuery, setSearchQueryState] = useState<string>('');
  const [selectedModality, setSelectedModalityState] =
    useState<GameModalityFilter>(initialModality);
  const [leaderTeam, setLeaderTeam] = useState<Team | null>(null);
  const [totalTeams, setTotalTeams] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [errorVisualKind, setErrorVisualKind] =
    useState<ErrorVisualKind | null>(null);
  const [filterError, setFilterError] = useState<string | null>(null);

  const filterRequestRef = useRef<number>(0);
  const hasLoadedRef = useRef<boolean>(false);
  const activeQueryRef = useRef<string>(searchQuery);
  activeQueryRef.current = searchQuery;
  const activeModalityRef = useRef<GameModalityFilter>(selectedModality);
  activeModalityRef.current = selectedModality;

  const loadHub = useCallback(
    async (showLoading = false, modalityOverride?: GameModalityFilter) => {
      if (showLoading || !hasLoadedRef.current) {
        setLoading(true);
      }
      setError(null);
      setErrorVisualKind(null);
      setFilterError(null);
      const targetModality = modalityOverride ?? initialModality;
      const targetQuery = modalityOverride ? activeQueryRef.current : '';
      try {
        const [allCatalog, filteredCatalog] = await Promise.all([
          useCase.listMinigames('', 'Todos'),
          targetModality === 'Todos' && targetQuery === ''
            ? Promise.resolve(null)
            : useCase.listMinigames(targetQuery, targetModality),
        ]);
        hasLoadedRef.current = true;
        setGames(filteredCatalog ?? allCatalog);
        setAllGamesCount(allCatalog.length);

        try {
          const scoreboard = await useCase.getScoreboard();
          setTotalTeams(scoreboard.length);
          setLeaderTeam(scoreboard.length > 0 ? scoreboard[0] : null);
        } catch {
          // Falha ao ler equipes/placar não bloqueia o catálogo de minigames.
        }
      } catch (err: unknown) {
        if (err instanceof DomainError) {
          setError(err.message);
          setErrorVisualKind(toErrorVisualKind(err));
        } else {
          setError(
            'Não foi possível carregar o catálogo de jogos agora. Tente novamente.'
          );
          setErrorVisualKind('generic');
        }
      } finally {
        setLoading(false);
      }
    },
    [initialModality, useCase]
  );

  useFocusEffect(
    useCallback(() => {
      void loadHub(
        false,
        hasLoadedRef.current ? activeModalityRef.current : undefined
      );
    }, [loadHub])
  );

  const applyFilters = useCallback(
    async (query: string, modality: GameModalityFilter) => {
      const requestId = ++filterRequestRef.current;
      try {
        const filtered = await useCase.listMinigames(query, modality);
        if (requestId === filterRequestRef.current) {
          setGames(filtered);
          setFilterError(null);
        }
      } catch (err: unknown) {
        if (requestId === filterRequestRef.current) {
          if (err instanceof DomainError) {
            setFilterError(err.message);
          } else {
            setFilterError(
              'Não foi possível filtrar os minigames agora. Tente novamente.'
            );
          }
        }
      }
    },
    [useCase]
  );

  const setSearchQuery = useCallback(
    async (query: string) => {
      setSearchQueryState(query);
      await applyFilters(query, selectedModality);
    },
    [applyFilters, selectedModality]
  );

  const setSelectedModality = useCallback(
    async (modality: GameModalityFilter) => {
      setSelectedModalityState(modality);
      await applyFilters(searchQuery, modality);
    },
    [applyFilters, searchQuery]
  );

  const handleClearFilters = useCallback(async () => {
    setSearchQueryState('');
    setSelectedModalityState('Todos');
    await applyFilters('', 'Todos');
  }, [applyFilters]);

  const handleSelectGame = useCallback(
    (game: Minigame) => {
      if (!game.available) {
        return;
      }
      router.push(game.route);
    },
    [router]
  );

  const handleOpenTeams = useCallback(() => {
    router.push('/teams');
  }, [router]);

  const handleOpenScoreboard = useCallback(() => {
    router.push('/scoreboard');
  }, [router]);

  const handleSelectNav = useCallback(
    (key: HubNavKey) => {
      if (key === 'games') {
        return;
      }
      if (key === 'teams') {
        router.replace('/teams');
        return;
      }
      if (key === 'scoreboard') {
        router.replace('/scoreboard');
      }
    },
    [router]
  );

  const handleDismissFilterError = useCallback(() => {
    setFilterError(null);
  }, []);

  const handleRetry = useCallback(async () => {
    await loadHub(true, activeModalityRef.current);
  }, [loadHub]);

  const state: HubState = {
    games,
    allGamesCount,
    searchQuery,
    selectedModality,
    leaderTeam,
    totalTeams,
    loading,
    error,
    errorVisualKind,
    filterError,
  };

  const actions: HubActions = {
    setSearchQuery,
    setSelectedModality,
    handleClearFilters,
    handleSelectGame,
    handleOpenTeams,
    handleOpenScoreboard,
    handleSelectNav,
    handleDismissFilterError,
    handleRetry,
  };

  return [state, actions];
}
