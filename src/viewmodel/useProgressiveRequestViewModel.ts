import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

export const PROGRESSIVE_LOADING_DELAY_MS = 300;
export const PROGRESSIVE_SLOW_THRESHOLD_MS = 4_000;

export type ProgressiveRequestOptions = {
  loadingDelayMs?: number;
  slowThresholdMs?: number;
};

export type ProgressiveRequestOutcome<T> =
  | { status: 'success'; value: T }
  | { status: 'error'; error: unknown }
  | { status: 'cancelled' };

export type ProgressiveRequestRunCallbacks<T> = {
  onSuccess?: (value: T) => void | Promise<void>;
  onError?: (error: unknown) => void;
  /**
   * Chamado quando a operação termina com sucesso DEPOIS de ser cancelada
   * (ou substituída por outra tentativa). Use para desfazer efeitos que já
   * aconteceram no servidor, como sair de uma sala criada ou em que o
   * jogador entrou enquanto a espera era cancelada na tela.
   */
  onLateSuccess?: (value: T) => void | Promise<void>;
};

export type ProgressiveRequestState = {
  isRunning: boolean;
  isLoadingVisible: boolean;
  isSlow: boolean;
  canRetry: boolean;
};

export type ProgressiveRequestActions = {
  run: <T>(
    operation: () => Promise<T>,
    callbacks?: ProgressiveRequestRunCallbacks<T>
  ) => Promise<ProgressiveRequestOutcome<T>>;
  cancel: () => void;
  retry: () => Promise<void>;
  clearRetry: () => void;
};

export function useProgressiveRequestViewModel(
  options: ProgressiveRequestOptions = {}
): [ProgressiveRequestState, ProgressiveRequestActions] {
  const {
    loadingDelayMs = PROGRESSIVE_LOADING_DELAY_MS,
    slowThresholdMs = PROGRESSIVE_SLOW_THRESHOLD_MS,
  } = options;

  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [isLoadingVisible, setIsLoadingVisible] = useState<boolean>(false);
  const [isSlow, setIsSlow] = useState<boolean>(false);
  const [canRetry, setCanRetry] = useState<boolean>(false);

  const requestSeqRef = useRef<number>(0);
  const activeSeqRef = useRef<number | null>(null);
  const loadingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const slowTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isMountedRef = useRef<boolean>(true);
  const lastRetryRef = useRef<(() => Promise<void>) | null>(null);

  const clearTimers = useCallback(() => {
    if (loadingTimerRef.current !== null) {
      clearTimeout(loadingTimerRef.current);
      loadingTimerRef.current = null;
    }
    if (slowTimerRef.current !== null) {
      clearTimeout(slowTimerRef.current);
      slowTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      clearTimers();
      activeSeqRef.current = null;
    };
  }, [clearTimers]);

  const cancel = useCallback(() => {
    requestSeqRef.current += 1;
    activeSeqRef.current = null;
    clearTimers();
    if (isMountedRef.current) {
      setIsRunning(false);
      setIsLoadingVisible(false);
      setIsSlow(false);
      setCanRetry(false);
    }
  }, [clearTimers]);

  const clearRetry = useCallback(() => {
    lastRetryRef.current = null;
    if (isMountedRef.current) {
      setCanRetry(false);
    }
  }, []);

  const run = useCallback(
    async <T,>(
      operation: () => Promise<T>,
      callbacks?: ProgressiveRequestRunCallbacks<T>
    ): Promise<ProgressiveRequestOutcome<T>> => {
      requestSeqRef.current += 1;
      const seq = requestSeqRef.current;
      activeSeqRef.current = seq;
      clearTimers();

      lastRetryRef.current = async () => {
        await run(operation, callbacks);
      };

      if (isMountedRef.current) {
        setIsRunning(true);
        setIsLoadingVisible(false);
        setIsSlow(false);
        setCanRetry(false);
      }

      loadingTimerRef.current = setTimeout(() => {
        loadingTimerRef.current = null;
        if (isMountedRef.current && activeSeqRef.current === seq) {
          setIsLoadingVisible(true);
        }
      }, loadingDelayMs);

      slowTimerRef.current = setTimeout(() => {
        slowTimerRef.current = null;
        if (isMountedRef.current && activeSeqRef.current === seq) {
          setIsLoadingVisible(true);
          setIsSlow(true);
        }
      }, slowThresholdMs);

      const isStale = () =>
        !isMountedRef.current || activeSeqRef.current !== seq;

      const finishWithError = (err: unknown): ProgressiveRequestOutcome<T> => {
        clearTimers();
        activeSeqRef.current = null;
        callbacks?.onError?.(err);
        if (isMountedRef.current && activeSeqRef.current === null) {
          setIsRunning(false);
          setIsLoadingVisible(false);
          setIsSlow(false);
          setCanRetry(true);
        }
        return { status: 'error', error: err };
      };

      let value: T;
      try {
        value = await operation();
      } catch (err: unknown) {
        if (isStale()) {
          return { status: 'cancelled' };
        }
        return finishWithError(err);
      }

      if (isStale()) {
        // A tela já desistiu desta tentativa: desfaz o que aconteceu no servidor.
        if (callbacks?.onLateSuccess) {
          try {
            await callbacks.onLateSuccess(value);
          } catch {
            // Compensação é melhor esforço; não há tela esperando por ela.
          }
        }
        return { status: 'cancelled' };
      }

      // Mantém a tentativa ativa enquanto o onSuccess roda: se ele falhar, a
      // tela sai do carregamento com erro em vez de ficar travada.
      try {
        if (callbacks?.onSuccess) {
          await callbacks.onSuccess(value);
        }
      } catch (err: unknown) {
        if (isStale()) {
          return { status: 'cancelled' };
        }
        return finishWithError(err);
      }

      if (isStale()) {
        return { status: 'cancelled' };
      }
      clearTimers();
      activeSeqRef.current = null;
      lastRetryRef.current = null;
      setIsRunning(false);
      setIsLoadingVisible(false);
      setIsSlow(false);
      setCanRetry(false);
      return { status: 'success', value };
    },
    [clearTimers, loadingDelayMs, slowThresholdMs]
  );

  const retry = useCallback(async () => {
    const fn = lastRetryRef.current;
    if (fn) {
      await fn();
    }
  }, []);

  // Objeto estável: as ViewModels usam estas ações em listas de dependências.
  const actions = useMemo<ProgressiveRequestActions>(
    () => ({ run, cancel, retry, clearRetry }),
    [run, cancel, retry, clearRetry]
  );

  return [
    {
      isRunning,
      isLoadingVisible,
      isSlow,
      canRetry,
    },
    actions,
  ];
}

/**
 * Indica lentidão em ações que já têm o próprio estado de "pendente" (jogadas
 * durante a partida): fica `true` quando a ação passa do limiar de 4 s.
 */
export function useSlowPendingFlag(
  isPending: boolean,
  slowThresholdMs: number = PROGRESSIVE_SLOW_THRESHOLD_MS
): boolean {
  const [isSlow, setIsSlow] = useState<boolean>(false);

  useEffect(() => {
    if (!isPending) {
      setIsSlow(false);
      return undefined;
    }
    const timerId = setTimeout(() => setIsSlow(true), slowThresholdMs);
    return () => {
      clearTimeout(timerId);
      setIsSlow(false);
    };
  }, [isPending, slowThresholdMs]);

  return isSlow;
}
