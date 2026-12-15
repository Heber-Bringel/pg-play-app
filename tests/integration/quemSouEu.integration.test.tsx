import React from 'react';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import * as Haptics from 'expo-haptics';
import QuemSouEuScreen from '@/view/quem-sou-eu';

jest.mock('@react-native-async-storage/async-storage', () => {
  const store = new Map<string, string>();
  return {
    getItem: jest.fn(async (key: string) => store.get(key) ?? null),
    setItem: jest.fn(async (key: string, value: string) => {
      store.set(key, value);
    }),
  };
});

const mockPush = jest.fn();
const mockReplace = jest.fn();
const mockDismissTo = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
    dismissTo: mockDismissTo,
    back: jest.fn(),
  }),
}));

describe('Integração Quem Sou Eu? (UC09)', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    mockPush.mockClear();
    mockReplace.mockClear();
    mockDismissTo.mockClear();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('impede desmarcar o último pacote e mostra o aviso junto dos chips (RF28)', async () => {
    const screen = await render(<QuemSouEuScreen />);
    await waitFor(() => {
      expect(screen.getByText('Preparar Partida')).toBeTruthy();
    });

    for (const chip of screen.getAllByLabelText(/^Pacote /)) {
      await fireEvent.press(chip);
    }

    expect(
      screen.getByText('Mantenha pelo menos 1 pacote selecionado.')
    ).toBeTruthy();
    expect(
      screen.getByLabelText('Pacote Personagens Históricos').props
        .accessibilityState
    ).toMatchObject({ selected: true });
  });

  it('renderiza tela de configuração com os 8 pacotes genéricos e inicia o fluxo até a carta na testa', async () => {
    const screen = await render(<QuemSouEuScreen />);

    await waitFor(() => {
      expect(screen.getByText('Preparar Partida')).toBeTruthy();
    });

    expect(screen.getByText('Famosos')).toBeTruthy();
    expect(screen.getByText('Animais')).toBeTruthy();
    expect(screen.getByText('Filmes e Séries')).toBeTruthy();
    expect(screen.getByText('Profissões')).toBeTruthy();
    expect(screen.getByText('Inclinação')).toBeTruthy();
    expect(screen.getByText('Botões')).toBeTruthy();
    expect(screen.queryByText('Inclinação + Botões')).toBeNull();

    // Modo Botões: os botões Jumbo aparecem durante o turno
    await fireEvent.press(screen.getByText('Botões'));
    await fireEvent.press(screen.getByText('Iniciar Partida'));

    await waitFor(() => {
      expect(screen.getByText('Estou Pronto!')).toBeTruthy();
    });

    await fireEvent.press(screen.getByText('Estou Pronto!'));

    await waitFor(() => {
      expect(screen.getByText('Posicione o celular na testa!')).toBeTruthy();
    });

    await act(async () => {
      jest.advanceTimersByTime(3000);
    });

    await waitFor(() => {
      expect(screen.getByText('Acertou! (+10 pts)')).toBeTruthy();
      expect(screen.getByText('Passar')).toBeTruthy();
      expect(screen.getByLabelText('Equipe Azul')).toBeTruthy();
    });

    await fireEvent.press(screen.getByText('Acertou! (+10 pts)'));

    await waitFor(() => {
      expect(screen.getByText('ACERTOU! +10 pts')).toBeTruthy();
    });
    // Vibração de largada no fim da contagem (#99) + vibração do acerto.
    expect(Haptics.notificationAsync).toHaveBeenCalledTimes(2);

    await act(async () => {
      jest.advanceTimersByTime(1000);
    });

    await fireEvent.press(screen.getByText('Passar'));

    await waitFor(() => {
      expect(screen.getByText('PASSOU')).toBeTruthy();
    });
    // Só um toque médio (o passe); os toques leves são os pulsos da contagem (#99).
    const mediumImpacts = (Haptics.impactAsync as jest.Mock).mock.calls.filter(
      ([style]) => style === Haptics.ImpactFeedbackStyle.Medium
    );
    expect(mediumImpacts).toHaveLength(1);
  });

  it('não duplica banners e sai ao Hub com replace no meio do turno (#230)', async () => {
    const screen = await render(<QuemSouEuScreen />);
    await waitFor(() => {
      expect(screen.getByText('Preparar Partida')).toBeTruthy();
    });
    await fireEvent.press(screen.getByText('Botões'));
    await fireEvent.press(screen.getByText('Iniciar Partida'));
    await waitFor(() => expect(screen.getByText('Estou Pronto!')).toBeTruthy());
    await fireEvent.press(screen.getByText('Estou Pronto!'));
    await act(async () => {
      jest.advanceTimersByTime(3000);
    });
    expect(screen.queryAllByTestId('quem-sou-eu-playing-error')).toHaveLength(0);

    await fireEvent.press(screen.getAllByLabelText('Sair')[0]);
    await waitFor(() =>
      expect(screen.getByText('Sair para o Início')).toBeTruthy()
    );
    await act(async () => {
      await fireEvent.press(screen.getByText('Sair para o Início'));
    });
    expect(mockDismissTo).not.toHaveBeenCalled();
    expect(mockReplace).toHaveBeenCalledWith('/hub');
  });
});
