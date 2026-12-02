import React from 'react';
import renderer, { act } from 'react-test-renderer';

// Transições do layout raiz (issue #100, spec 040): a pilha não anima em
// nenhuma rota (sem slide nem fade) e cada tela entra com o "fade through"
// do FadeThroughView.

type ScreenProps = { name: string; options?: { animation?: string } };
type StackProps = {
  children?: React.ReactNode;
  screenOptions?: { animation?: string };
};

jest.mock('expo-router', () => {
  const MockReact = jest.requireActual<typeof import('react')>('react');
  const Screen = (_props: ScreenProps) => null;
  const Stack = Object.assign(
    ({ children }: StackProps) =>
      MockReact.createElement(MockReact.Fragment, null, children),
    { Screen }
  );
  return { Stack };
});
jest.mock('expo-router/head', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('expo-status-bar', () => ({ StatusBar: () => null }));
jest.mock('@expo-google-fonts/plus-jakarta-sans', () => ({
  useFonts: () => [true, null],
  PlusJakartaSans_400Regular: 1,
  PlusJakartaSans_500Medium: 1,
  PlusJakartaSans_600SemiBold: 1,
  PlusJakartaSans_700Bold: 1,
  PlusJakartaSans_800ExtraBold: 1,
}));
jest.mock('@/viewmodel/useThemePreferenceViewModel', () => ({
  useThemePreferenceViewModel: () => [
    { preference: 'light' },
    { handleSetThemePreference: jest.fn() },
  ],
}));
jest.mock('@/viewmodel/useSoundPreferenceViewModel', () => ({
  useSoundPreferenceViewModel: () => [
    { soundEnabled: true },
    { handleSetSoundEnabled: jest.fn() },
  ],
}));

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { Stack } = require('expo-router') as {
  Stack: React.ComponentType<StackProps> & {
    Screen: React.ComponentType<ScreenProps>;
  };
};
// eslint-disable-next-line @typescript-eslint/no-require-imports
const layoutModule = require('@/app/_layout') as typeof import('@/app/_layout');

describe('RootLayout — transição padronizada entre todas as telas (spec 040)', () => {
  const renderLayout = () => {
    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<layoutModule.RootLayout />);
    });
    return tree;
  };

  it('desliga a animação de pilha em todas as rotas', () => {
    const tree = renderLayout();
    const stack = tree.root.findByType(Stack);
    expect(stack.props.screenOptions?.animation).toBe('none');
  });

  it('não sobrescreve a animação rota a rota', () => {
    const tree = renderLayout();
    expect(tree.root.findAllByType(Stack.Screen)).toHaveLength(0);
  });
});
