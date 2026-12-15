import { useCallback, useEffect, useRef, useState } from 'react';
import { soundPreferenceUseCases } from '@/di/container';
import {
  DEFAULT_SOUND_PREFERENCE,
  type SoundPreference,
} from '@/model/entities/soundPreference';
import { DomainError } from '@/model/errors';
import type { ISoundPreferenceUseCases } from '@/usecase/iSoundPreferenceUseCases';

export type SoundPreferenceState = {
  preference: SoundPreference;
  soundEnabled: boolean;
  loading: boolean;
  error: string | null;
};

export type SoundPreferenceActions = {
  handleSetSoundEnabled: (enabled: boolean) => Promise<boolean>;
  handleToggleSound: () => Promise<boolean>;
  handleDismissError: () => void;
  handleRetry: () => Promise<void>;
};

export function useSoundPreferenceViewModel(
  useCase: ISoundPreferenceUseCases = soundPreferenceUseCases
): [SoundPreferenceState, SoundPreferenceActions] {
  const [preference, setPreference] = useState<SoundPreference>(
    DEFAULT_SOUND_PREFERENCE
  );
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const isMountedRef = useRef<boolean>(true);
  const hasUserUpdatedRef = useRef<boolean>(false);

  const loadSoundPreference = useCallback(async () => {
    setError(null);
    try {
      const loaded = await useCase.getSoundPreference();
      if (isMountedRef.current && !hasUserUpdatedRef.current) {
        setPreference(loaded);
      }
    } catch (err: unknown) {
      if (isMountedRef.current && !hasUserUpdatedRef.current) {
        if (err instanceof DomainError) {
          setError(err.message);
        } else {
          setError(
            'Não foi possível carregar a preferência de som. Tente novamente.'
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
    void loadSoundPreference();
    return () => {
      isMountedRef.current = false;
    };
  }, [loadSoundPreference]);

  const handleDismissError = useCallback(() => {
    setError(null);
  }, []);

  const handleRetry = useCallback(async () => {
    hasUserUpdatedRef.current = false;
    await loadSoundPreference();
  }, [loadSoundPreference]);

  const handleSetSoundEnabled = useCallback(
    async (enabled: boolean): Promise<boolean> => {
      hasUserUpdatedRef.current = true;
      setError(null);
      try {
        const saved = await useCase.setSoundEnabled(enabled);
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
              'Não foi possível salvar a preferência de som. Tente novamente.'
            );
          }
        }
        return false;
      }
    },
    [useCase]
  );

  const handleToggleSound = useCallback(async (): Promise<boolean> => {
    return handleSetSoundEnabled(!preference.enabled);
  }, [handleSetSoundEnabled, preference.enabled]);

  const state: SoundPreferenceState = {
    preference,
    soundEnabled: preference.enabled,
    loading,
    error,
  };

  const actions: SoundPreferenceActions = {
    handleSetSoundEnabled,
    handleToggleSound,
    handleDismissError,
    handleRetry,
  };

  return [state, actions];
}
