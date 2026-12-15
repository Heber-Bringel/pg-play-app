import { useCallback, useRef, useState } from 'react';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { pgPlayUseCases } from '@/di/container';
import type { ErrorVisualKind } from '@/model/entities/errorFeedback';
import type { GameModalityFilter, Minigame } from '@/model/entities/minigame';
import { DomainError, toErrorVisualKind } from '@/model/errors';
import type { IPgPlayUseCases } from '@/usecase/iPgPlayUseCases';

export type HubNavKey = 'games' | 'teams' | 'scoreboard';

export type HubState = {
  games: Minigame[];
  selectedModality: GameModalityFilter;
  loading: boolean;
  error: string | null;
  errorVisualKind: ErrorVisualKind | null;
  filterError: string | null;
};

export type HubActions = {
  setSelectedModality: (modality: GameModalityFilter) => Promise<void>;
  handleClearFilters: () => Promise<void>;
  handleSelectGame: (game: Minigame) => void;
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
  const [selectedModality, setSelectedModalityState] =
    useState<GameModalityFilter>(initialModality);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [errorVisualKind, setErrorVisualKind] =
    useState<ErrorVisualKind | null>(null);
  const [filterError, setFilterError] = useState<string | null>(null);

  const filterRequestRef = useRef<number>(0);
  const hasLoadedRef = useRef<boolean>(false);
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
      try {
        const catalog = await useCase.listMinigames('', targetModality);
        hasLoadedRef.current = true;
        setGames(catalog);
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
    async (modality: GameModalityFilter) => {
      const requestId = ++filterRequestRef.current;
      try {
        const filtered = await useCase.listMinigames('', modality);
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

  const setSelectedModality = useCallback(
    async (modality: GameModalityFilter) => {
      setSelectedModalityState(modality);
      await applyFilters(modality);
    },
    [applyFilters]
  );

  const handleClearFilters = useCallback(async () => {
    setSelectedModalityState('Todos');
    await applyFilters('Todos');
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
    selectedModality,
    loading,
    error,
    errorVisualKind,
    filterError,
  };

  const actions: HubActions = {
    setSelectedModality,
    handleClearFilters,
    handleSelectGame,
    handleSelectNav,
    handleDismissFilterError,
    handleRetry,
  };

  return [state, actions];
}
