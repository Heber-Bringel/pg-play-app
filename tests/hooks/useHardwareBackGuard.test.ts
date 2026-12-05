import React from 'react';
import { BackHandler } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import { useHardwareBackGuard } from '@/view/components/useHardwareBackGuard';

describe('useHardwareBackGuard', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('registra o listener apenas quando habilitado, intercepta o voltar e remove no cleanup', () => {
    const removeMock = jest.fn();
    let capturedCallback: (() => boolean) | null = null;
    const addSpy = jest
      .spyOn(BackHandler, 'addEventListener')
      .mockImplementation((_eventName, callback) => {
        capturedCallback = callback as () => boolean;
        return { remove: removeMock };
      });

    const onBackPress = jest.fn();
    const Host = ({ enabled }: { enabled: boolean }) => {
      useHardwareBackGuard(enabled, onBackPress);
      return null;
    };

    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(React.createElement(Host, { enabled: false }));
    });
    expect(addSpy).not.toHaveBeenCalled();

    act(() => {
      tree.update(React.createElement(Host, { enabled: true }));
    });
    expect(addSpy).toHaveBeenCalledTimes(1);
    expect(capturedCallback).not.toBeNull();

    const handled = capturedCallback!();
    expect(handled).toBe(true);
    expect(onBackPress).toHaveBeenCalledTimes(1);

    act(() => {
      tree.unmount();
    });
    expect(removeMock).toHaveBeenCalledTimes(1);
  });
});
