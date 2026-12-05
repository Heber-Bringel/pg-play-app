import { useEffect, useRef } from 'react';
import { BackHandler } from 'react-native';

// Intercepta o botão/gesto físico Voltar no Android enquanto uma partida ou
// sala está ativa, evitando perda acidental de progresso em jogos presenciais.
export const useHardwareBackGuard = (
  enabled: boolean,
  onBackPress: () => void
): void => {
  const onBackPressRef = useRef(onBackPress);
  onBackPressRef.current = onBackPress;

  useEffect(() => {
    if (!enabled) {
      return undefined;
    }

    const subscription = BackHandler?.addEventListener?.(
      'hardwareBackPress',
      () => {
        onBackPressRef.current();
        return true;
      }
    );

    return () => {
      subscription?.remove();
    };
  }, [enabled]);
};
