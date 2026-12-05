import { useEffect, useRef } from 'react';
import { AppState, type AppStateStatus } from 'react-native';

// Dispara uma ação de pausa/proteção quando o aplicativo vai para segundo
// plano (background/inactive) durante turnos cronometrados em 1 celular.
export const useAppBackgroundPause = (
  enabled: boolean,
  onBackground: () => void
): void => {
  const onBackgroundRef = useRef(onBackground);
  onBackgroundRef.current = onBackground;

  useEffect(() => {
    if (!enabled) {
      return undefined;
    }

    const subscription = AppState?.addEventListener?.(
      'change',
      (nextState: AppStateStatus) => {
        if (nextState === 'background' || nextState === 'inactive') {
          onBackgroundRef.current();
        }
      }
    );

    return () => {
      subscription?.remove();
    };
  }, [enabled]);
};
