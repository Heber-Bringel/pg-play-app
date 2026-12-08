import { useCallback, useEffect, useRef, useState } from 'react';
import { themePreferenceUseCases } from '@/di/container';
import type { ThemePreference } from '@/model/entities/themePreference';
import { DomainError } from '@/model/errors';
import type { IThemePreferenceUseCases } from '@/usecase/iThemePreferenceUseCases';

export type ThemePreferenceState = {
  preference: ThemePreference;
  loading: boolean;
  error: string | null;
};

export type ThemePreferenceActions = {
  handleSetThemePreference: (preference: ThemePreference) => Promise<boolean>;
  handleDismissError: () => void;
  handleRetry: () => Promise<void>;
};

export function useThemePreferenceViewModel(
  useCase: IThemePreferenceUseCases = themePreferenceUseCases
): [ThemePreferenceState, ThemePreferenceActions] {
  const [preference, setPreference] = useState<ThemePreference>('auto');
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const isMountedRef = useRef<boolean>(true);
  const hasUserUpdatedRef = useRef<boolean>(false);

  const loadThemePreference = useCallback(async () => {
    setError(null);
    try {
      const loaded = await useCase.getThemePreference();
      if (isMountedRef.current && !hasUserUpdatedRef.current) {
        setPreference(loaded);
      }
    } catch (err: unknown) {
      if (isMountedRef.current && !hasUserUpdatedRef.current) {
        if (err instanceof DomainError) {
          setError(err.message);
        } else {
          setError(
            'Não foi possível carregar a preferência de tema. Tente novamente.'
          );
        }
      }
    } finally {
      if (isMountedRef.current) {
        setLoading(false);
      }
    }
  }, [useCase]);

  useEffect(() => {
    isMountedRef.current = true;
    void loadThemePreference();
    return () => {
      isMountedRef.current = false;
    };
  }, [loadThemePreference]);

  const handleDismissError = useCallback(() => {
    setError(null);
  }, []);

  const handleRetry = useCallback(async () => {
    hasUserUpdatedRef.current = false;
    await loadThemePreference();
  }, [loadThemePreference]);

  const handleSetThemePreference = useCallback(
    async (next: ThemePreference): Promise<boolean> => {
      hasUserUpdatedRef.current = true;
      setError(null);
      try {
        const saved = await useCase.setThemePreference(next);
        if (isMountedRef.current) {
          setPreference(saved);
        }
        return true;
      } catch (err: unknown) {
        if (isMountedRef.current) {
          if (err instanceof DomainError) {
            setError(err.message);
          } else {
            setError(
              'Não foi possível salvar a preferência de tema. Tente novamente.'
            );
          }
        }
        return false;
      }
    },
    [useCase]
  );

  const state: ThemePreferenceState = {
    preference,
    loading,
    error,
  };

  const actions: ThemePreferenceActions = {
    handleSetThemePreference,
    handleDismissError,
    handleRetry,
  };

  return [state, actions];
}
