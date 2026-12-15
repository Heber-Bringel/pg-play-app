import React from 'react';
import renderer, { act } from 'react-test-renderer';
import {
  PROGRESSIVE_LOADING_DELAY_MS,
  PROGRESSIVE_SLOW_THRESHOLD_MS,
  useProgressiveRequestViewModel,
  useSlowPendingFlag,
} from '@/viewmodel/useProgressiveRequestViewModel';

function createDeferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function renderProgressiveHook() {
  let latestState!: ReturnType<typeof useProgressiveRequestViewModel>[0];
  let latestActions!: ReturnType<typeof useProgressiveRequestViewModel>[1];

  const Host = () => {
    const [state, actions] = useProgressiveRequestViewModel();
    latestState = state;
    latestActions = actions;
    return null;
  };

  let tree!: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(React.createElement(Host));
  });

  return {
    get state() {
      return latestState;
    },
    get actions() {
      return latestActions;
    },
    unmount: () => {
      act(() => {
        tree.unmount();
      });
    },
  };
}

describe('useProgressiveRequestViewModel (Issue #185)', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('resposta rápida (< 300 ms) não exibe loading nem banner de lentidão', async () => {
    const hook = renderProgressiveHook();
    const deferred = createDeferred<string>();
    const onSuccess = jest.fn();

    let runPromise!: ReturnType<typeof hook.actions.run<string>>;
    act(() => {
      runPromise = hook.actions.run(() => deferred.promise, { onSuccess });
    });

    expect(hook.state.isRunning).toBe(true);
    expect(hook.state.isLoadingVisible).toBe(false);
    expect(hook.state.isSlow).toBe(false);

    act(() => {
      jest.advanceTimersByTime(PROGRESSIVE_LOADING_DELAY_MS - 50);
    });
    expect(hook.state.isLoadingVisible).toBe(false);

    await act(async () => {
      deferred.resolve('ok');
      await runPromise;
    });

    expect(onSuccess).toHaveBeenCalledWith('ok');
    expect(hook.state.isRunning).toBe(false);
    expect(hook.state.isLoadingVisible).toBe(false);
    expect(hook.state.isSlow).toBe(false);
    expect(hook.state.canRetry).toBe(false);
    hook.unmount();
  });

  it('exibe loading após 300 ms e banner de lentidão após 4 s', async () => {
    const hook = renderProgressiveHook();
    const deferred = createDeferred<string>();

    let runPromise!: ReturnType<typeof hook.actions.run<string>>;
    act(() => {
      runPromise = hook.actions.run(() => deferred.promise);
    });

    act(() => {
      jest.advanceTimersByTime(PROGRESSIVE_LOADING_DELAY_MS);
    });
    expect(hook.state.isLoadingVisible).toBe(true);
    expect(hook.state.isSlow).toBe(false);

    act(() => {
      jest.advanceTimersByTime(
        PROGRESSIVE_SLOW_THRESHOLD_MS - PROGRESSIVE_LOADING_DELAY_MS
      );
    });
    expect(hook.state.isLoadingVisible).toBe(true);
    expect(hook.state.isSlow).toBe(true);

    await act(async () => {
      deferred.resolve('finalizado');
      await runPromise;
    });

    expect(hook.state.isRunning).toBe(false);
    expect(hook.state.isLoadingVisible).toBe(false);
    expect(hook.state.isSlow).toBe(false);
    hook.unmount();
  });

  it('cancel() encerra espera imediatamente e descarta resposta tardia via requestSeq', async () => {
    const hook = renderProgressiveHook();
    const deferred = createDeferred<string>();
    const onSuccess = jest.fn();
    const onError = jest.fn();

    let runPromise!: ReturnType<typeof hook.actions.run<string>>;
    act(() => {
      runPromise = hook.actions.run(() => deferred.promise, {
        onSuccess,
        onError,
      });
    });

    act(() => {
      jest.advanceTimersByTime(PROGRESSIVE_SLOW_THRESHOLD_MS);
    });
    expect(hook.state.isSlow).toBe(true);

    act(() => {
      hook.actions.cancel();
    });

    expect(hook.state.isRunning).toBe(false);
    expect(hook.state.isLoadingVisible).toBe(false);
    expect(hook.state.isSlow).toBe(false);

    let outcome: Awaited<typeof runPromise> | undefined;
    await act(async () => {
      deferred.resolve('resposta-tardia');
      outcome = await runPromise;
    });

    expect(outcome).toEqual({ status: 'cancelled' });
    expect(onSuccess).not.toHaveBeenCalled();
    expect(onError).not.toHaveBeenCalled();
    hook.unmount();
  });

  it('habilita canRetry após erro e reexecuta a operação ao chamar retry()', async () => {
    const hook = renderProgressiveHook();
    let attempt = 0;
    const onSuccess = jest.fn();
    const onError = jest.fn();

    const operation = jest.fn(async () => {
      attempt += 1;
      if (attempt === 1) {
        throw new Error('falha transitória');
      }
      return 'sucesso-na-segunda';
    });

    await act(async () => {
      await hook.actions.run(operation, { onSuccess, onError });
    });

    expect(onError).toHaveBeenCalledTimes(1);
    expect(onSuccess).not.toHaveBeenCalled();
    expect(hook.state.canRetry).toBe(true);

    await act(async () => {
      await hook.actions.retry();
    });

    expect(operation).toHaveBeenCalledTimes(2);
    expect(onSuccess).toHaveBeenCalledWith('sucesso-na-segunda');
    expect(hook.state.canRetry).toBe(false);
    hook.unmount();
  });
  it('chama onLateSuccess quando a operação cancelada termina com sucesso depois', async () => {
    const hook = renderProgressiveHook();
    const deferred = createDeferred<string>();
    const onSuccess = jest.fn();
    const onLateSuccess = jest.fn();

    let runPromise!: ReturnType<typeof hook.actions.run<string>>;
    act(() => {
      runPromise = hook.actions.run(() => deferred.promise, {
        onSuccess,
        onLateSuccess,
      });
    });

    act(() => {
      hook.actions.cancel();
    });

    let outcome: Awaited<typeof runPromise> | undefined;
    await act(async () => {
      deferred.resolve('sala-criada-no-servidor');
      outcome = await runPromise;
    });

    expect(outcome).toEqual({ status: 'cancelled' });
    expect(onSuccess).not.toHaveBeenCalled();
    expect(onLateSuccess).toHaveBeenCalledWith('sala-criada-no-servidor');
    hook.unmount();
  });

  it('sai do carregamento com erro (e permite tentar de novo) se o onSuccess falhar', async () => {
    const hook = renderProgressiveHook();
    const onError = jest.fn();

    let outcome: Awaited<ReturnType<typeof hook.actions.run<string>>> | undefined;
    await act(async () => {
      outcome = await hook.actions.run(async () => 'ok', {
        onSuccess: () => {
          throw new Error('falha ao aplicar o estado');
        },
        onError,
      });
    });

    expect(outcome?.status).toBe('error');
    expect(onError).toHaveBeenCalledTimes(1);
    expect(hook.state.isRunning).toBe(false);
    expect(hook.state.isLoadingVisible).toBe(false);
    expect(hook.state.canRetry).toBe(true);
    hook.unmount();
  });

  it('mantém o objeto de ações estável entre renderizações', async () => {
    const hook = renderProgressiveHook();
    const firstActions = hook.actions;

    await act(async () => {
      await hook.actions.run(async () => 'ok');
    });

    expect(hook.actions).toBe(firstActions);
    hook.unmount();
  });
});

describe('useSlowPendingFlag (Issue #185 — jogadas durante a partida)', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('fica true só depois de 4 s pendente e volta a false quando a jogada termina', () => {
    let latest = false;
    const Host = ({ pending }: { pending: boolean }) => {
      latest = useSlowPendingFlag(pending);
      return null;
    };

    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(React.createElement(Host, { pending: true }));
    });
    expect(latest).toBe(false);

    act(() => {
      jest.advanceTimersByTime(PROGRESSIVE_SLOW_THRESHOLD_MS - 1);
    });
    expect(latest).toBe(false);

    act(() => {
      jest.advanceTimersByTime(1);
    });
    expect(latest).toBe(true);

    act(() => {
      tree.update(React.createElement(Host, { pending: false }));
    });
    expect(latest).toBe(false);

    act(() => {
      tree.unmount();
    });
  });
});
