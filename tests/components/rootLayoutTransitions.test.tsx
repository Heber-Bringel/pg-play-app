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
const mockUseFonts = jest.fn(
  (_fonts: Record<string, number>): [boolean, Error | null] => [true, null]
);

jest.mock('@expo-google-fonts/plus-jakarta-sans', () => ({
  useFonts: (fonts: Record<string, number>) => mockUseFonts(fonts),
  PlusJakartaSans_400Regular: 1,
  PlusJakartaSans_700Bold: 2,
  PlusJakartaSans_800ExtraBold: 3,
}));
const mockUseThemePref = jest.fn(() => [
  { preference: 'light', error: null as string | null },
  {
    handleSetThemePreference: jest.fn(),
    handleDismissError: jest.fn(),
    handleRetry: jest.fn(),
  },
]);
const mockUseSoundPref = jest.fn(() => [
  { soundEnabled: true, error: null as string | null },
  {
    handleSetSoundEnabled: jest.fn(),
    handleDismissError: jest.fn(),
    handleRetry: jest.fn(),
  },
]);

jest.mock('@/viewmodel/useThemePreferenceViewModel', () => ({
  useThemePreferenceViewModel: () => mockUseThemePref(),
}));
jest.mock('@/viewmodel/useSoundPreferenceViewModel', () => ({
  useSoundPreferenceViewModel: () => mockUseSoundPref(),
}));

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { SafeAreaView } = require('react-native-safe-area-context') as {
  SafeAreaView: React.ComponentType<{ edges?: string[] }>;
};
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { Stack } = require('expo-router') as {
  Stack: React.ComponentType<StackProps> & {
    Screen: React.ComponentType<ScreenProps>;
  };
};
// eslint-disable-next-line @typescript-eslint/no-require-imports
const splashScreen = require('expo-splash-screen') as {
  preventAutoHideAsync: jest.Mock;
  hideAsync: jest.Mock;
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

  beforeEach(() => {
    mockUseFonts.mockClear();
    mockUseThemePref.mockReturnValue([
      { preference: 'light', error: null },
      {
        handleSetThemePreference: jest.fn(),
        handleDismissError: jest.fn(),
        handleRetry: jest.fn(),
      },
    ]);
    mockUseSoundPref.mockReturnValue([
      { soundEnabled: true, error: null },
      {
        handleSetSoundEnabled: jest.fn(),
        handleDismissError: jest.fn(),
        handleRetry: jest.fn(),
      },
    ]);
  });

  it('mantém o splash nativo enquanto as fontes carregam e o esconde depois (spec 082, RF-02)', () => {
    expect(splashScreen.preventAutoHideAsync).toHaveBeenCalled();

    splashScreen.hideAsync.mockClear();
    mockUseFonts.mockReturnValueOnce([false, null]);
    const pending = renderLayout();
    expect(pending.toJSON()).toBeNull();
    expect(splashScreen.hideAsync).not.toHaveBeenCalled();

    const ready = renderLayout();
    expect(ready.toJSON()).not.toBeNull();
    expect(splashScreen.hideAsync).toHaveBeenCalledTimes(1);
  });

  it('não prende o app no splash quando a fonte falha ao carregar (spec 082)', () => {
    splashScreen.hideAsync.mockClear();
    mockUseFonts.mockReturnValueOnce([false, new Error('falha de rede')]);

    const tree = renderLayout();

    expect(tree.toJSON()).not.toBeNull();
    expect(splashScreen.hideAsync).toHaveBeenCalledTimes(1);
  });

  it('desliga a animação de pilha em todas as rotas', () => {
    const tree = renderLayout();
    const stack = tree.root.findByType(Stack);
    expect(stack.props.screenOptions?.animation).toBe('none');
  });

  it('não sobrescreve a animação rota a rota', () => {
    const tree = renderLayout();
    expect(tree.root.findAllByType(Stack.Screen)).toHaveLength(0);
  });

  it('carrega apenas os 3 pesos de fonte efetivamente usados (#136)', () => {
    renderLayout();
    expect(mockUseFonts).toHaveBeenCalledWith({
      PlusJakartaSans_400Regular: 1,
      PlusJakartaSans_700Bold: 2,
      PlusJakartaSans_800ExtraBold: 3,
    });
  });

  it('protege top, left e right na raiz e delega a borda inferior para superfícies edge-to-edge (#160)', () => {
    const tree = renderLayout();
    const safeArea = tree.root.findByType(SafeAreaView);
    expect(safeArea.props.edges).toEqual(['top', 'left', 'right']);
  });

  it('exibe FeedbackBanner global quando há erro de preferência de tema ou som (#187)', () => {
    mockUseSoundPref.mockReturnValue([
      {
        soundEnabled: true,
        error: 'Não foi possível salvar a preferência de som. Tente novamente.',
      },
      {
        handleSetSoundEnabled: jest.fn(),
        handleDismissError: jest.fn(),
        handleRetry: jest.fn(),
      },
    ]);
    const tree = renderLayout();
    const banner = tree.root.findByProps({
      testID: 'root-preference-error-banner',
    });
    expect(banner.props.message).toBe(
      'Não foi possível salvar a preferência de som. Tente novamente.'
    );
  });
});
