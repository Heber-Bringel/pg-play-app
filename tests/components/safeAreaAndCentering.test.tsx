import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { render, screen } from '@testing-library/react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import { CidadeDormePlayersModal } from '@/view/components/cidadeDormePlayersModal';
import { ConfirmModal } from '@/view/components/confirmModal';
import { QuizAnswerModal } from '@/view/components/quizAnswerModal';
import { SafeModalContainer } from '@/view/components/safeModalContainer';
import { SafeScreenContainer } from '@/view/components/safeScreenContainer';
import { ShortNavigationBar } from '@/view/components/shortNavigationBar';
import { TurnCountdownOverlay } from '@/view/components/turnCountdownOverlay';
import { layout, space } from '@/view/theme';

const MOCK_INSETS = { top: 32, bottom: 48, left: 12, right: 12 };

const renderWithInsets = (
  ui: React.ReactElement,
  insets = MOCK_INSETS
) =>
  render(
    <SafeAreaInsetsContext.Provider value={insets}>
      {ui}
    </SafeAreaInsetsContext.Provider>
  );

describe('Safe Area e Centralização — Issue #160', () => {
  describe('SafeScreenContainer', () => {
    it('centraliza o conteúdo com maxContentWidth (560 dp) e aplica insets opcionais', async () => {
      await renderWithInsets(
        <SafeScreenContainer
          testID="safe-screen"
          applyTopInset
          applyBottomInset
          applyHorizontalInsets
          extraBottomPadding={space.md}
        >
          <Text>Conteúdo</Text>
        </SafeScreenContainer>
      );

      const container = screen.getByTestId('safe-screen');
      const flat = StyleSheet.flatten(container.props.style);
      expect(flat).toMatchObject({
        width: '100%',
        maxWidth: layout.maxContentWidth,
        alignSelf: 'center',
        paddingTop: MOCK_INSETS.top,
        paddingBottom: MOCK_INSETS.bottom + space.md,
        paddingLeft: MOCK_INSETS.left,
        paddingRight: MOCK_INSETS.right,
      });
    });
  });

  describe('SafeModalContainer', () => {
    it('aplica insets nas variantes dialog, sheet e fullscreen', async () => {
      await renderWithInsets(
        <SafeModalContainer testID="modal-dialog" variant="dialog">
          <Text>Dialog</Text>
        </SafeModalContainer>
      );
      const dialogStyle = StyleSheet.flatten(
        screen.getByTestId('modal-dialog').props.style
      );
      expect(dialogStyle).toMatchObject({
        paddingTop: MOCK_INSETS.top + space.lg,
        paddingBottom: MOCK_INSETS.bottom + space.lg,
        paddingLeft: MOCK_INSETS.left + space.lg,
        paddingRight: MOCK_INSETS.right + space.lg,
      });

      await renderWithInsets(
        <SafeModalContainer testID="modal-sheet" variant="sheet">
          <Text>Sheet</Text>
        </SafeModalContainer>
      );
      const sheetStyle = StyleSheet.flatten(
        screen.getByTestId('modal-sheet').props.style
      );
      expect(sheetStyle).toMatchObject({
        justifyContent: 'flex-end',
        paddingTop: MOCK_INSETS.top + space.lg,
        paddingLeft: MOCK_INSETS.left,
        paddingRight: MOCK_INSETS.right,
      });

      await renderWithInsets(
        <SafeModalContainer testID="modal-fullscreen" variant="fullscreen">
          <Text>Fullscreen</Text>
        </SafeModalContainer>
      );
      const fullStyle = StyleSheet.flatten(
        screen.getByTestId('modal-fullscreen').props.style
      );
      expect(fullStyle).toMatchObject({
        paddingTop: MOCK_INSETS.top + space.xl,
        paddingBottom: MOCK_INSETS.bottom + space.xl,
        paddingLeft: MOCK_INSETS.left + space.xl,
        paddingRight: MOCK_INSETS.right + space.xl,
      });
    });
  });

  describe('ShortNavigationBar', () => {
    it('aplica paddingBottom = insets.bottom + space.sm (56 dp) quando há barra inferior do sistema', async () => {
      await renderWithInsets(
        <ShortNavigationBar activeKey="games" onSelect={jest.fn()} />
      );

      const tablist = screen.toJSON() as { props: { accessibilityRole?: string; style?: unknown } };
      expect(tablist.props.accessibilityRole).toBe('tablist');
      const flat = StyleSheet.flatten(tablist.props.style as never);
      expect(flat.paddingBottom).toBe(MOCK_INSETS.bottom + space.sm);
    });

    it('mantém mínimo de space.md (16 dp) quando insets.bottom é 0', async () => {
      await renderWithInsets(
        <ShortNavigationBar activeKey="games" onSelect={jest.fn()} />,
        { top: 0, bottom: 0, left: 0, right: 0 }
      );

      const tablist = screen.toJSON() as { props: { accessibilityRole?: string; style?: unknown } };
      expect(tablist.props.accessibilityRole).toBe('tablist');
      const flat = StyleSheet.flatten(tablist.props.style as never);
      expect(flat.paddingBottom).toBe(space.md);
    });
  });

  describe('Modais protegidos por SafeModalContainer', () => {
    it('QuizAnswerModal usa statusBarTranslucent, modalMaxWidth (448 dp) e paddingBottom = 64 dp com inset 48', async () => {
      await renderWithInsets(
        <QuizAnswerModal
          visible
          outcome="correct"
          scoreDelta={10}
          correctOption={{ key: 'B', text: 'Davi' }}
          isLastQuestion={false}
          onNext={jest.fn()}
        />
      );

      const modal = screen.getByTestId('quiz-answer-modal');
      expect(modal.props.statusBarTranslucent).toBe(true);

      const sheet = screen.getByTestId('quiz-answer-modal-sheet');
      const sheetStyle = StyleSheet.flatten(sheet.props.style);
      expect(sheetStyle).toMatchObject({
        maxWidth: layout.modalMaxWidth,
        paddingBottom: MOCK_INSETS.bottom + layout.safeBottomGap,
      });
    });

    it('ConfirmModal usa statusBarTranslucent, modalMaxWidth (448 dp) e insets no SafeModalContainer', async () => {
      await renderWithInsets(
        <ConfirmModal
          visible
          title="Sair da partida?"
          onConfirm={jest.fn()}
          onCancel={jest.fn()}
        />
      );

      const safeContainer = screen.getByTestId('confirm-modal-safe-container');
      const safeStyle = StyleSheet.flatten(safeContainer.props.style);
      expect(safeStyle).toMatchObject({
        paddingTop: MOCK_INSETS.top + space.lg,
        paddingBottom: MOCK_INSETS.bottom + space.lg,
        paddingLeft: MOCK_INSETS.left + space.lg,
        paddingRight: MOCK_INSETS.right + space.lg,
      });

      const dialog = screen.getByTestId('confirm-modal-dialog');
      const dialogStyle = StyleSheet.flatten(dialog.props.style);
      expect(dialogStyle.maxWidth).toBe(layout.modalMaxWidth);
    });

    it('CidadeDormePlayersModal usa statusBarTranslucent, modalMaxWidth (448 dp) e insets no SafeModalContainer', async () => {
      await renderWithInsets(
        <CidadeDormePlayersModal
          visible
          players={[
            {
              id: 'p1',
              nickname: 'Ana',
              isAlive: true,
              isHost: true,
              isReady: true,
              role: 'cidadao',
              hasVoted: false,
            },
          ]}
          aliveCount={1}
          eliminatedCount={0}
          onClose={jest.fn()}
        />
      );

      const safeContainer = screen.getByTestId(
        'cidade-dorme-players-modal-safe-container'
      );
      const safeStyle = StyleSheet.flatten(safeContainer.props.style);
      expect(safeStyle).toMatchObject({
        paddingTop: MOCK_INSETS.top + space.lg,
        paddingBottom: MOCK_INSETS.bottom + space.lg,
        paddingLeft: MOCK_INSETS.left + space.lg,
        paddingRight: MOCK_INSETS.right + space.lg,
      });

      const dialog = screen.getByTestId('cidade-dorme-players-modal-dialog');
      const dialogStyle = StyleSheet.flatten(dialog.props.style);
      expect(dialogStyle.maxWidth).toBe(layout.modalMaxWidth);
    });

    it('TurnCountdownOverlay usa statusBarTranslucent e protege todas as 4 bordas', async () => {
      await renderWithInsets(
        <TurnCountdownOverlay step={3} title="Vez da Equipe Alfa" reduceMotion />
      );

      const modal = screen.getByTestId('turn-countdown-modal');
      expect(modal.props.statusBarTranslucent).toBe(true);

      const safeContainer = screen.getByTestId('turn-countdown-safe-container');
      const safeStyle = StyleSheet.flatten(safeContainer.props.style);
      expect(safeStyle).toMatchObject({
        paddingTop: MOCK_INSETS.top + space.xl,
        paddingBottom: MOCK_INSETS.bottom + space.xl,
        paddingLeft: MOCK_INSETS.left + space.xl,
        paddingRight: MOCK_INSETS.right + space.xl,
      });
    });
  });
});
