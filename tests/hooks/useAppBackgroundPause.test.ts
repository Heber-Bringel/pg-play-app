import React from 'react';
import { AppState, type AppStateStatus } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import { useAppBackgroundPause } from '@/view/components/useAppBackgroundPause';

describe('useAppBackgroundPause', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('dispara onBackground apenas em background/inactive quando habilitado e remove listener ao desmontar', () => {
    const removeMock = jest.fn();
    let capturedListener: ((status: AppStateStatus) => void) | null = null;
    const addSpy = jest
      .spyOn(AppState, 'addEventListener')
      .mockImplementation((_eventName, listener) => {
        capturedListener = listener as (status: AppStateStatus) => void;
        return { remove: removeMock };
      });

    const onBackground = jest.fn();
    const Host = ({ enabled }: { enabled: boolean }) => {
      useAppBackgroundPause(enabled, onBackground);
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
    expect(capturedListener).not.toBeNull();

    act(() => {
      capturedListener!('active');
    });
    expect(onBackground).not.toHaveBeenCalled();

    act(() => {
      capturedListener!('inactive');
      capturedListener!('background');
    });
    expect(onBackground).toHaveBeenCalledTimes(2);

    act(() => {
      tree.unmount();
    });
    expect(removeMock).toHaveBeenCalledTimes(1);
  });
});
