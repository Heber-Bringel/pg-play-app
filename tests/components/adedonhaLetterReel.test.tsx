import React from 'react';
import { Animated } from 'react-native';
import { act, render, screen } from '@testing-library/react-native';
import type { AdedonhaRoom } from '@/model/entities/multiplayerSession';
import {
  AdedonhaLetterReel,
  buildAdedonhaReelSequence,
  REEL_LAPS,
  REEL_PULSE_SCALE,
} from '@/view/components/adedonhaLetterReel';
import { AdedonhaFillingSection } from '@/view/components/adedonhaFillingSection';
import { tokens } from '@/view/theme';

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'L', 'M', 'N', 'O'];

function makeFillingRoom(currentLetter = 'M'): AdedonhaRoom {
  return {
    id: 'PG2026',
    code: 'PG2026',
    gameType: 'adedonha',
    hostId: 'p1',
    phase: 'filling',
    version: 3,
    phaseEndsAt: null,
    config: {
      columns: ['Personagem Bíblico', 'Livro da Bíblia'],
      selectedPacks: ['Bíblico'],
      roundDurationSeconds: 90,
      totalRounds: 5,
      excludeHardLetters: true,
    },
    currentRound: 1,
    currentLetter,
    usedLetters: [currentLetter],
    currentTallyColumnIndex: 0,
    stopTriggeredBy: null,
    players: [
      { id: 'p1', nickname: 'Douglas', isHost: true, score: 0, stopCount: 0, uniqueAnswersCount: 0 },
    ],
    submissions: [],
  };
}

const sectionProps = {
  answers: {},
  fieldErrors: {},
  canTriggerAdedonha: false,
  secondsRemaining: 90,
  isCurrentPlayerHost: true,
  onChangeAnswer: jest.fn(),
  onTriggerAdedonha: jest.fn().mockResolvedValue(undefined),
  onFinalizeStopNow: jest.fn().mockResolvedValue(undefined),
  onTimeOut: jest.fn().mockResolvedValue(undefined),
};

describe('Roleta da Adedonha · rolo deitado (Issue #209)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  describe('buildAdedonhaReelSequence', () => {
    it('dá as voltas completas e coloca a letra sorteada no centro da janela', () => {
      const { letters, targetIndex } = buildAdedonhaReelSequence(['a', 'B', 'C', 'D', 'B'], 'c');

      // Sem repetidas e em maiúsculas: A B C D (4 letras) × 2 voltas + A B C + 2 peças à direita.
      expect(letters).toEqual(['A', 'B', 'C', 'D', 'A', 'B', 'C', 'D', 'A', 'B', 'C', 'D', 'A']);
      expect(targetIndex).toBe(4 * REEL_LAPS + 2);
      expect(letters[targetIndex]).toBe('C');
    });

    it('inclui a letra sorteada mesmo quando ela não está na lista', () => {
      const { letters, targetIndex } = buildAdedonhaReelSequence(['A', 'B'], 'M');
      expect(letters[targetIndex]).toBe('M');
      expect(letters.slice(0, 3)).toEqual(['A', 'B', 'M']);
    });
  });

  describe('AdedonhaLetterReel', () => {
    it('corre de lado com a curva de desaceleração, trava e pulsa com spring.spatial', async () => {
      const timingSpy = jest.spyOn(Animated, 'timing');
      const springSpy = jest.spyOn(Animated, 'spring');
      const onSettled = jest.fn();
      const calls: string[] = [];
      const onSpinStart = jest.fn(() => calls.push('spin'));
      const onLocked = jest.fn(() => calls.push('lock'));

      await render(
        <AdedonhaLetterReel
          availableLetters={LETTERS}
          finalLetter="M"
          reduceMotion={false}
          onSpinStart={onSpinStart}
          onLocked={onLocked}
          onSettled={() => {
            calls.push('settled');
            onSettled();
          }}
        />
      );

      const { space, motion } = tokens.semantic;
      const { targetIndex } = buildAdedonhaReelSequence(LETTERS, 'M');
      const finalX = -(targetIndex - 2) * (space.container + space.sm);

      expect(timingSpy).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          toValue: finalX - space.lg,
          duration: motion.duration.long * 4,
          easing: expect.any(Function),
          useNativeDriver: true,
        })
      );
      expect(springSpy).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ toValue: finalX, ...motion.spring.spatial, useNativeDriver: true })
      );
      expect(springSpy).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ toValue: REEL_PULSE_SCALE, ...motion.spring.spatial })
      );
      expect(onSettled).toHaveBeenCalledTimes(1);
      // Som de giro no arranque, depois a trava e só então assenta.
      expect(onSpinStart).toHaveBeenCalledTimes(1);
      expect(onLocked).toHaveBeenCalledTimes(1);
      expect(calls).toEqual(['spin', 'lock', 'settled']);
      // As peças ficam ocultas do leitor de tela (só o rótulo do rolo é anunciado).
      const target = screen.getByTestId('adedonha-letter-reel-target', { includeHiddenElements: true });
      expect(target).toBeTruthy();
      expect(screen.getByLabelText('Sorteando a letra da rodada')).toBeTruthy();
    });

    it('em janela estreita (modal em tela pequena) mantém a moldura no centro', async () => {
      await render(<AdedonhaLetterReel availableLetters={LETTERS} finalLetter="M" reduceMotion />);
      const reel = screen.getByTestId('adedonha-letter-reel');

      await act(async () => {
        reel.props.onLayout({ nativeEvent: { layout: { width: 300, height: 62, x: 0, y: 0 } } });
      });

      const { space, border } = tokens.semantic;
      const frame = screen.getByTestId('adedonha-letter-reel-center-frame', { includeHiddenElements: true });
      const left = [].concat(frame.props.style).reduce(
        (acc: number | undefined, style: { left?: number } | null) => style?.left ?? acc,
        undefined
      );
      expect(left).toBe(300 / 2 - space.container / 2 - border.focus);
    });

    it('não repete o som de giro quando onLayout ajusta a largura em tela estreita', async () => {
      const onSpinStart = jest.fn();
      const screen = await render(
        <AdedonhaLetterReel availableLetters={LETTERS} finalLetter="M" onSpinStart={onSpinStart} />
      );

      expect(onSpinStart).toHaveBeenCalledTimes(1);

      await act(async () => {
        screen.getByTestId('adedonha-letter-reel').props.onLayout({
          nativeEvent: { layout: { width: 260 } },
        });
      });

      expect(onSpinStart).toHaveBeenCalledTimes(1);
    });

    it('com "Reduzir movimento" já aparece parado na letra sorteada', async () => {
      const timingSpy = jest.spyOn(Animated, 'timing');
      const springSpy = jest.spyOn(Animated, 'spring');
      const onSettled = jest.fn();
      const onSpinStart = jest.fn();

      await render(
        <AdedonhaLetterReel availableLetters={LETTERS} finalLetter="M" reduceMotion onSpinStart={onSpinStart} onSettled={onSettled} />
      );

      expect(onSpinStart).not.toHaveBeenCalled();
      expect(timingSpy).not.toHaveBeenCalled();
      expect(springSpy).not.toHaveBeenCalled();
      expect(onSettled).toHaveBeenCalledTimes(1);
    });
  });

  describe('AdedonhaFillingSection', () => {
    it('mostra o rolo com "?" no selo e, depois de travar, a letra cai no selo LETRA', async () => {
      jest.useFakeTimers();
      const onRouletteLock = jest.fn();
      const onLetterReveal = jest.fn();
      await render(
        <AdedonhaFillingSection
          {...sectionProps}
          room={makeFillingRoom('M')}
          availableLetters={LETTERS}
          reduceMotion={false}
          onRouletteLock={onRouletteLock}
          onLetterReveal={onLetterReveal}
        />
      );

      // Sons: trava e revelação (o rolo trava na hora no mock).
      expect(onRouletteLock).toHaveBeenCalledTimes(1);
      expect(onLetterReveal).toHaveBeenCalledTimes(1);

      // O sorteio abre em modal, por cima da tela.
      expect(screen.getByTestId('adedonha-roulette-modal')).toBeTruthy();
      expect(screen.getByTestId('adedonha-roulette-animation')).toBeTruthy();
      expect(screen.getByText('Sorteando a letra...')).toBeTruthy();
      expect(screen.getByLabelText('Sorteando a letra da rodada')).toBeTruthy();
      expect(screen.getByLabelText('Letra da rodada: aguardando a roleta')).toBeTruthy();
      expect(screen.getByText('?')).toBeTruthy();

      // O rolo trava (no mock, na hora) e a letra ganha destaque com explosão de partículas.
      expect(
        screen.getByTestId('adedonha-letter-celebration', { includeHiddenElements: true })
      ).toBeTruthy();
      // Depois da celebração, segura motion.duration.medium antes de o modal fechar.
      await act(async () => {
        jest.advanceTimersByTime(tokens.semantic.motion.duration.medium);
      });

      expect(screen.queryByTestId('adedonha-roulette-modal')).toBeNull();
      expect(screen.queryByTestId('adedonha-roulette-animation')).toBeNull();
      expect(screen.getByLabelText('Letra sorteada: M')).toBeTruthy();
    });

    it('com "Reduzir movimento" não mostra o rolo e a letra aparece direto', async () => {
      const onLetterReveal = jest.fn();
      await render(
        <AdedonhaFillingSection
          {...sectionProps}
          room={makeFillingRoom('M')}
          availableLetters={LETTERS}
          reduceMotion
          onLetterReveal={onLetterReveal}
        />
      );

      // Sem animação, o início da rodada ainda é marcado com som/vibração.
      expect(onLetterReveal).toHaveBeenCalledTimes(1);
      expect(screen.queryByTestId('adedonha-roulette-animation')).toBeNull();
      expect(screen.getByLabelText('Letra sorteada: M')).toBeTruthy();
    });

    it('oculta a letra nos placeholders/helperText/campos bloqueados durante o giro e transita roulette -> filling sem duplo disparo (Issue #196 / Spec 074)', async () => {
      jest.useFakeTimers();
      const onRouletteSpin = jest.fn();
      const rouletteRoom = {
        ...makeFillingRoom('D'),
        phase: 'roulette' as const,
        currentRound: 2,
      };
      const screen = await render(
        <AdedonhaFillingSection
          {...sectionProps}
          room={rouletteRoom}
          availableLetters={LETTERS}
          onRouletteSpin={onRouletteSpin}
        />
      );

      // Durante o giro: zero vazamento da letra D nos placeholders/helperText e inputs bloqueados
      expect(screen.getByLabelText('Letra da rodada: aguardando a roleta')).toBeTruthy();
      expect(screen.queryByPlaceholderText(/Começa com D/)).toBeNull();
      expect(
        screen.getAllByPlaceholderText('Sorteando a letra da rodada...').length
      ).toBeGreaterThan(0);
      for (const input of screen.getAllByPlaceholderText(
        'Sorteando a letra da rodada...'
      )) {
        expect(input.props.editable).toBe(false);
      }

      // Transição roulette -> filling com mesma roundKey (2:D) não duplica onRouletteSpin
      await screen.rerender(
        <AdedonhaFillingSection
          {...sectionProps}
          room={{ ...rouletteRoom, phase: 'filling' }}
          availableLetters={LETTERS}
          onRouletteSpin={onRouletteSpin}
        />
      );
      expect(onRouletteSpin).toHaveBeenCalledTimes(1);

      // Após a celebração e tempo médio: letra D aparece no selo e campos liberam edição
      await act(async () => {
        jest.advanceTimersByTime(tokens.semantic.motion.duration.medium);
      });
      expect(screen.getByLabelText('Letra sorteada: D')).toBeTruthy();
      for (const input of screen.getAllByPlaceholderText('Começa com D...')) {
        expect(input.props.editable).toBe(true);
      }
    });

    it('usa fallback determinístico na última letra disponível em buildAdedonhaReelSequence (Issue #196 / Spec 074)', () => {
      const seqA = buildAdedonhaReelSequence(['Z'], 'Z');
      const seqB = buildAdedonhaReelSequence(['Z'], 'Z');
      expect(seqA).toEqual(seqB);
      expect(seqA.letters[seqA.targetIndex]).toBe('Z');
      expect(new Set(seqA.letters).size).toBeGreaterThan(5);
    });
  });
});
