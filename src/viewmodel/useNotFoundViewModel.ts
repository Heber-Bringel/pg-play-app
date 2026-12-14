import { useCallback } from 'react';
import { useRouter } from 'expo-router';

export type NotFoundState = {
  title: string;
  description: string;
};

export type NotFoundActions = {
  handleGoHome: () => void;
};

export function useNotFoundViewModel(): [NotFoundState, NotFoundActions] {
  const router = useRouter();

  const handleGoHome = useCallback(() => {
    router.replace('/hub');
  }, [router]);

  const state: NotFoundState = {
    title: 'Página não encontrada',
    description:
      'Não encontramos esse endereço no aplicativo. Volte para a tela inicial para escolher um jogo.',
  };

  const actions: NotFoundActions = {
    handleGoHome,
  };

  return [state, actions];
}
