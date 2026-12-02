import React from 'react';
import { act, render, screen, fireEvent, waitFor } from '@testing-library/react-native';
import {
  PRE_GAME_GO_MS,
  PRE_GAME_STEP_MS,
} from '@/model/entities/preGameCountdown';
import QuizScreen from '@/view/quiz';

jest.mock('@react-native-async-storage/async-storage', () => {
  const store = new Map<string, string>();
  return {
    getItem: jest.fn(async (key: string) => store.get(key) ?? null),
    setItem: jest.fn(async (key: string, value: string) => {
      store.set(key, value);
    }),
  };
});

describe('QuizRound Integration (View + ViewModel + UseCase + MemoryDataSource)', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('executa passagem de turno ("Estou Pronto!") e exibe alternativas reais da rodada', async () => {
    await render(<QuizScreen />);

    await waitFor(() => {
      expect(screen.getByLabelText('Estou Pronto!')).toBeTruthy();
    });

    await fireEvent.press(screen.getByLabelText('Estou Pronto!'));

    // Contagem "3, 2, 1, VAI!" antes da pergunta (#99).
    expect(screen.getByText('Vez da equipe Tribo de Judá, vamos lá!')).toBeTruthy();
    expect(screen.getByText('3')).toBeTruthy();
    await act(async () => {
      jest.advanceTimersByTime(PRE_GAME_STEP_MS * 3 + PRE_GAME_GO_MS);
    });

    await waitFor(() => {
      expect(screen.getByText(/Pergunta 1\//i)).toBeTruthy();
    });

    const optionA = screen.getByLabelText(/^Alternativa A:/i);
    await fireEvent.press(optionA);

    await waitFor(() => {
      expect(screen.getByText('Alternativa Correta')).toBeTruthy();
      expect(screen.getByLabelText('Próxima Pergunta')).toBeTruthy();
    });

    await fireEvent.press(screen.getByLabelText('Próxima Pergunta'));

    await waitFor(() => {
      expect(screen.getByLabelText('Estou Pronto!')).toBeTruthy();
    });
  });
});
