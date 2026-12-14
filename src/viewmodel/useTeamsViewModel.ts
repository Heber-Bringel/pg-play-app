import { useCallback, useRef, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { pgPlayUseCases } from '@/di/container';
import type { ErrorVisualKind } from '@/model/entities/errorFeedback';
import type { Team } from '@/model/entities/team';
import {
  DomainError,
  ValidationError,
  toErrorVisualKind,
} from '@/model/errors';
import type { IPgPlayUseCases } from '@/usecase/iPgPlayUseCases';

export type TeamsNavKey = 'games' | 'teams' | 'scoreboard';

export type TeamsState = {
  teams: Team[];
  newTeamName: string;
  errorMessage: string | null;
  error: string | null;
  errorVisualKind: ErrorVisualKind | null;
  loadFailed: boolean;
  loading: boolean;
  canStartRound: boolean;
};

export type TeamsActions = {
  setNewTeamName: (name: string) => void;
  handleAddTeam: () => Promise<void>;
  handleRemoveTeam: (id: string) => Promise<void>;
  handleStartRound: () => void;
  handleSelectNav: (key: TeamsNavKey) => void;
  clearError: () => void;
  handleRetry: () => Promise<void>;
};

export function useTeamsViewModel(
  useCase: IPgPlayUseCases = pgPlayUseCases
): [TeamsState, TeamsActions] {
  const router = useRouter();

  const [teams, setTeams] = useState<Team[]>([]);
  const [newTeamName, setNewTeamNameState] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [errorVisualKind, setErrorVisualKind] =
    useState<ErrorVisualKind | null>(null);
  const [loadFailed, setLoadFailed] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const hasLoadedRef = useRef<boolean>(false);

  const clearError = useCallback(() => {
    setErrorMessage(null);
    setError(null);
    setErrorVisualKind(null);
  }, []);

  const loadTeams = useCallback(
    async (showLoading = false) => {
      if (showLoading || !hasLoadedRef.current) {
        setLoading(true);
      }
      setErrorMessage(null);
      setError(null);
      setErrorVisualKind(null);
      setLoadFailed(false);
      try {
        const list = await useCase.listTeams();
        hasLoadedRef.current = true;
        setTeams(list);
      } catch (err: unknown) {
        setLoadFailed(true);
        if (err instanceof DomainError) {
          setError(err.message);
          setErrorVisualKind(toErrorVisualKind(err));
        } else {
          setError(
            'Não foi possível carregar as equipes. Tente novamente em instantes.'
          );
          setErrorVisualKind('generic');
        }
      } finally {
        setLoading(false);
      }
    },
    [useCase]
  );

  useFocusEffect(
    useCallback(() => {
      void loadTeams(false);
    }, [loadTeams])
  );

  const setNewTeamName = useCallback((name: string) => {
    setNewTeamNameState(name);
    setErrorMessage(null);
  }, []);

  const handleAddTeam = useCallback(async () => {
    setErrorMessage(null);
    setError(null);
    setErrorVisualKind(null);
    try {
      const created = await useCase.addTeam(newTeamName);
      setTeams((prev) => [...prev, created]);
      setNewTeamNameState('');
    } catch (err: unknown) {
      if (err instanceof ValidationError) {
        setErrorMessage(err.message);
      } else if (err instanceof DomainError) {
        setError(err.message);
        setErrorVisualKind(toErrorVisualKind(err));
      } else {
        setError('Não foi possível salvar a equipe agora. Tente novamente.');
        setErrorVisualKind('generic');
      }
    }
  }, [useCase, newTeamName]);

  const handleRemoveTeam = useCallback(
    async (id: string) => {
      setError(null);
      setErrorVisualKind(null);
      try {
        const remaining = await useCase.removeTeam(id);
        setTeams(remaining);
      } catch (err: unknown) {
        if (err instanceof DomainError) {
          setError(err.message);
          setErrorVisualKind(toErrorVisualKind(err));
        } else {
          setError('Não foi possível remover a equipe agora. Tente novamente.');
          setErrorVisualKind('generic');
        }
      }
    },
    [useCase]
  );

  const handleStartRound = useCallback(() => {
    if (teams.length < 2) {
      setError('Adicione pelo menos 2 equipes para começar a rodada.');
      setErrorVisualKind('validation');
      return;
    }
    router.replace('/hub');
  }, [router, teams.length]);

  const handleSelectNav = useCallback(
    (key: TeamsNavKey) => {
      if (key === 'games') {
        router.replace('/hub');
        return;
      }
      if (key === 'scoreboard') {
        router.replace('/scoreboard');
      }
    },
    [router]
  );

  const handleRetry = useCallback(async () => {
    await loadTeams(true);
  }, [loadTeams]);

  const state: TeamsState = {
    teams,
    newTeamName,
    errorMessage,
    error,
    errorVisualKind,
    loadFailed,
    loading,
    canStartRound: teams.length >= 2,
  };

  const actions: TeamsActions = {
    setNewTeamName,
    handleAddTeam,
    handleRemoveTeam,
    handleStartRound,
    handleSelectNav,
    clearError,
    handleRetry,
  };

  return [state, actions];
}
