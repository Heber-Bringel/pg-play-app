import React from 'react';
import renderer, { act } from 'react-test-renderer';

// Transições do layout raiz (issue #100): Início, Equipes e Placar ficam no
// mesmo nível da barra inferior. A pilha não anima (sem slide nem fade) e o
// conteúdo entra com o "fade through" do FadeThroughView.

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

describe('RootLayout — transições da barra inferior (#100)', () => {
  const renderLayout = () => {
    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<layoutModule.RootLayout />);
    });
    return tree;
  };

  it('registra Início, Equipes e Placar sem animação de pilha', () => {
    const tree = renderLayout();

    const screens = tree.root
      .findAllByType(Stack.Screen)
      .map((screen) => screen.props as ScreenProps);

    expect(screens.map((screen) => screen.name)).toEqual([
      'index',
      'teams',
      'scoreboard',
    ]);
    for (const screen of screens) {
      expect(screen.options?.animation).toBe('none');
    }
  });

  it('mantém a transição padrão para as telas de jogo', () => {
    const tree = renderLayout();

    const stack = tree.root.findByType(Stack);
    expect(stack.props.screenOptions?.animation).toBeUndefined();
    const names = tree.root
      .findAllByType(Stack.Screen)
      .map((screen) => (screen.props as ScreenProps).name);
    expect(names).not.toContain('mimica');
    expect(layoutModule.BOTTOM_NAV_ROUTES).toEqual(['index', 'teams', 'scoreboard']);
  });
});
