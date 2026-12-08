import React from 'react';
import { StyleSheet } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import { ExpressiveTag } from '@/view/components/expressiveTag';
import { ForcaPlaySection } from '@/view/components/forcaPlaySection';
import { ForcaResultSection } from '@/view/components/forcaResultSection';
import { ForcaSetupSection } from '@/view/components/forcaSetupSection';
import { HangmanFigure } from '@/view/components/hangmanFigure';
import { LetterKey } from '@/view/components/letterKey';
import { ThemeProvider, tokens } from '@/view/theme';

const SAMPLE_PUZZLE = {
  id: 'forca-1',
  word: 'INDONÉSIA',
  hint: 'País do Sudeste Asiático',
  category: 'Países e Cidades' as const,
  difficulty: 'medio' as const,
};

const normalizeChar = (char: string): string =>
  char
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase();

describe('Seções Modularizadas da Forca (Issue #164)', () => {
  it('ForcaSetupSection renderiza pacotes, regras, aviso e aciona callbacks', () => {
    const onToggleCategory = jest.fn();
    const onSelectDifficulty = jest.fn();
    const onSelectAttempts = jest.fn();
    const onSelectRounds = jest.fn();
    const onStartMatch = jest.fn();

    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <ThemeProvider mode="light">
          <ForcaSetupSection
            categories={['Bíblico', 'Países e Cidades']}
            selectedCategories={['Bíblico']}
            categoryWarning="Selecione ao menos 1 pacote."
            difficulty="medio"
            difficultyChips={[
              { value: 'misto', label: 'Misto' },
              { value: 'medio', label: 'Médio' },
            ]}
            maxAttempts={6}
            attemptsOptions={[5, 6, 8]}
            totalRounds={2}
            roundsOptions={[1, 2, 3]}
            onToggleCategory={onToggleCategory}
            onSelectDifficulty={onSelectDifficulty}
            onSelectAttempts={onSelectAttempts}
            onSelectRounds={onSelectRounds}
            onStartMatch={onStartMatch}
          />
        </ThemeProvider>
      );
    });

    const startBtn = tree.root.findByProps({
      accessibilityLabel: 'Começar Partida',
    });
    act(() => {
      startBtn.props.onPress();
    });
    expect(onStartMatch).toHaveBeenCalledTimes(1);

    const pkgChip = tree.root.findByProps({
      accessibilityLabel: 'Pacote Países e Cidades',
    });
    act(() => {
      pkgChip.props.onPress();
    });
    expect(onToggleCategory).toHaveBeenCalledWith('Países e Cidades');
  });

  it('ForcaPlaySection renderiza pass-turn e playing com tag centralizada e LetterKey', () => {
    const onStartTurn = jest.fn();
    const onGuessLetter = jest.fn();

    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <ThemeProvider mode="light">
          <ForcaPlaySection
            mode="pass-turn"
            teamName="Equipe 1"
            teamInitial="1"
            currentRound={1}
            totalRounds={2}
            currentPuzzle={SAMPLE_PUZZLE}
            remainingAttempts={6}
            maxAttempts={6}
            guessedLetters={[]}
            wordGroups={[]}
            isCompactWord={false}
            maskedWordAccessibilityLabel="Palavra secreta"
            keyboardRows={[['A', 'I', 'Z']]}
            normalizeLetter={normalizeChar}
            onStartTurn={onStartTurn}
            onGuessLetter={onGuessLetter}
          />
        </ThemeProvider>
      );
    });

    const passTag = tree.root.findByType(ExpressiveTag);
    expect(passTag.props.align).toBe('center');

    act(() => {
      tree.update(
        <ThemeProvider mode="light">
          <ForcaPlaySection
            mode="playing"
            teamName="Equipe 1"
            teamInitial="1"
            currentRound={1}
            totalRounds={2}
            currentPuzzle={SAMPLE_PUZZLE}
            remainingAttempts={5}
            maxAttempts={6}
            guessedLetters={['I', 'Z']}
            wordGroups={[
              SAMPLE_PUZZLE.word.split('').map((ch, idx) => ({
                letter: {
                  original: ch,
                  normalized: normalizeChar(ch),
                  revealed: ch === 'I',
                  isSpecial: false,
                },
                index: idx,
              })),
            ]}
            isCompactWord
            maskedWordAccessibilityLabel="Palavra secreta: I"
            keyboardRows={[['A', 'I', 'Z']]}
            normalizeLetter={normalizeChar}
            onStartTurn={onStartTurn}
            onGuessLetter={onGuessLetter}
          />
        </ThemeProvider>
      );
    });

    const keys = tree.root.findAllByType(LetterKey);
    expect(keys.find((k) => k.props.letter === 'A')?.props.status).toBe(
      'available'
    );
    expect(keys.find((k) => k.props.letter === 'I')?.props.status).toBe('hit');
    expect(keys.find((k) => k.props.letter === 'Z')?.props.status).toBe('miss');
  });

  it('ForcaResultSection renderiza derrota com HangmanFigure compact, card.borderError e modo finished', () => {
    const onNextWord = jest.fn();
    const onGoToScoreboard = jest.fn();

    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <ThemeProvider mode="light">
          <ForcaResultSection
            mode="word-result"
            wordWon={false}
            currentPuzzle={SAMPLE_PUZZLE}
            resultWordSegments={['INDONÉSIA']}
            isCompactResultWord
            earnedPoints={0}
            bonusPoints={0}
            remainingText="0 tentativas restantes"
            maxAttempts={6}
            sortedTeams={[
              { id: 't1', name: 'Equipe 1', score: 30 },
              { id: 't2', name: 'Equipe 2', score: 0 },
            ]}
            leaderScore={30}
            nextWordLabel="Passar para Equipe 2"
            onNextWord={onNextWord}
            onGoToScoreboard={onGoToScoreboard}
          />
        </ThemeProvider>
      );
    });

    expect(tree.root.findByType(HangmanFigure).props.compact).toBe(true);
    const errorCards = tree.root.findAll((node) => {
      const flat = StyleSheet.flatten(node.props?.style);
      return flat?.borderColor === tokens.component.card.borderError;
    });
    expect(errorCards.length).toBeGreaterThan(0);

    act(() => {
      tree.update(
        <ThemeProvider mode="light">
          <ForcaResultSection
            mode="finished"
            wordWon
            currentPuzzle={SAMPLE_PUZZLE}
            resultWordSegments={['INDONÉSIA']}
            isCompactResultWord
            earnedPoints={40}
            bonusPoints={10}
            remainingText="2 tentativas restantes"
            maxAttempts={6}
            sortedTeams={[]}
            leaderScore={0}
            nextWordLabel="Ver Placar Final"
            onNextWord={onNextWord}
            onGoToScoreboard={onGoToScoreboard}
          />
        </ThemeProvider>
      );
    });

    const scoreboardBtn = tree.root.findByProps({
      accessibilityLabel: 'Ir para o Placar Final',
    });
    act(() => {
      scoreboardBtn.props.onPress();
    });
    expect(onGoToScoreboard).toHaveBeenCalledTimes(1);
  });
});
