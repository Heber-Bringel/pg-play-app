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
      const onTick = jest.fn(() => calls.push('tick'));
      const onLocked = jest.fn(() => calls.push('lock'));

      await render(
        <AdedonhaLetterReel
          availableLetters={LETTERS}
          finalLetter="M"
          reduceMotion={false}
          onTick={onTick}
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
      // No mock a corrida termina na hora: trava e depois assenta.
      expect(onLocked).toHaveBeenCalledTimes(1);
      expect(calls).toEqual(['lock', 'settled']);
      // As peças ficam ocultas do leitor de tela (só o rótulo do rolo é anunciado).
      const target = screen.getByTestId('adedonha-letter-reel-target', { includeHiddenElements: true });
      expect(target).toBeTruthy();
      expect(screen.getByLabelText('Sorteando a letra da rodada')).toBeTruthy();
    });

    it('toca um "tique" a cada letra que cruza o centro, com intervalo mínimo entre eles', async () => {
      const onTick = jest.fn();
      // Relógio controlado a partir do horário real (sem voltar no tempo).
      const base = Date.now();
      const nowSpy = jest.spyOn(Date, 'now').mockReturnValue(base);
      await render(
        <AdedonhaLetterReel availableLetters={LETTERS} finalLetter="M" reduceMotion={false} onTick={onTick} />
      );
      const strip = screen.getByTestId('adedonha-letter-reel-strip', { includeHiddenElements: true });
      const translateX = [].concat(strip.props.style).reduce(
        (acc: { setValue: (v: number) => void } | undefined, style: { transform?: Array<{ translateX?: { setValue: (v: number) => void } }> } | null) =>
          style?.transform?.[0]?.translateX ?? acc,
        undefined
      )!;
      const { space, motion } = tokens.semantic;
      const step = space.container + space.sm;
      const startX = 2 * step;

      await act(async () => {
        translateX.setValue(startX - step);
      }); // 1 letra passou
      expect(onTick).toHaveBeenCalledTimes(1);

      nowSpy.mockReturnValue(base + motion.duration.short / 3 - 1);
      await act(async () => {
        translateX.setValue(startX - 2 * step);
      }); // rápido demais: sem tique
      expect(onTick).toHaveBeenCalledTimes(1);

      nowSpy.mockReturnValue(base + motion.duration.short);
      await act(async () => {
        translateX.setValue(startX - 3 * step);
      });
      expect(onTick).toHaveBeenCalledTimes(2);

      await act(async () => {
        translateX.setValue(startX - 3 * step - step / 4);
      }); // mesma letra no centro
      expect(onTick).toHaveBeenCalledTimes(2);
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

    it('com "Reduzir movimento" já aparece parado na letra sorteada', async () => {
      const timingSpy = jest.spyOn(Animated, 'timing');
      const springSpy = jest.spyOn(Animated, 'spring');
      const onSettled = jest.fn();
      const onTick = jest.fn();

      await render(
        <AdedonhaLetterReel availableLetters={LETTERS} finalLetter="M" reduceMotion onTick={onTick} onSettled={onSettled} />
      );

      expect(onTick).not.toHaveBeenCalled();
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
  });
});
