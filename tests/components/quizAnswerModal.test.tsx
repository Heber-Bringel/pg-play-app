import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { QuizAnswerModal } from '@/view/components/quizAnswerModal';

describe('QuizAnswerModal — Bottom Sheet Expressivo de Resposta do Quiz (#91)', () => {
  const sampleCorrectOption = { key: 'B' as const, text: 'Noé' };

  it('não renderiza conteúdo quando visible é false', async () => {
    await render(
      <QuizAnswerModal
        visible={false}
        outcome={null}
        scoreDelta={0}
        correctOption={sampleCorrectOption}
        explanation="Noé construiu a arca em Gênesis 6."
        isLastQuestion={false}
        onNext={jest.fn()}
      />,
    );

    expect(screen.queryByText(/Resposta Correta/i)).toBeNull();
    expect(screen.queryByLabelText('Próxima Pergunta')).toBeNull();
  });

  it('exibe cabeçalho de acerto, alternativa correta, explicação e aciona onNext', async () => {
    const onNext = jest.fn();
    await render(
      <QuizAnswerModal
        visible
        outcome="correct"
        scoreDelta={10}
        correctOption={sampleCorrectOption}
        explanation="Noé construiu a arca conforme Gênesis 6."
        isLastQuestion={false}
        onNext={onNext}
      />,
    );

    const modalNode = screen.getByTestId('quiz-answer-modal');
    expect(modalNode.props.animationType).toBe('slide');

    expect(screen.getByText('Resposta Correta! (+10 pts)')).toBeTruthy();
    expect(screen.getByText('Alternativa Correta')).toBeTruthy();
    expect(screen.getByText('B · Noé')).toBeTruthy();
    expect(screen.getByText('Noé construiu a arca conforme Gênesis 6.')).toBeTruthy();

    const nextBtn = screen.getByLabelText('Próxima Pergunta');
    await fireEvent.press(nextBtn);
    expect(onNext).toHaveBeenCalledTimes(1);
  });

  it('exibe cabeçalho de erro ("Não foi dessa vez...") e destaca a alternativa correta', async () => {
    await render(
      <QuizAnswerModal
        visible
        outcome="wrong"
        scoreDelta={0}
        correctOption={sampleCorrectOption}
        explanation="A arca foi construída por Noé."
        isLastQuestion={false}
        onNext={jest.fn()}
      />,
    );

    expect(screen.getByText('Não foi dessa vez... (0 pts)')).toBeTruthy();
    expect(screen.getByText('B · Noé')).toBeTruthy();
    expect(screen.getByText('A arca foi construída por Noé.')).toBeTruthy();
  });

  it('exibe cabeçalho de tempo esgotado quando outcome é timeout (RF26)', async () => {
    await render(
      <QuizAnswerModal
        visible
        outcome="timeout"
        scoreDelta={0}
        correctOption={sampleCorrectOption}
        isLastQuestion={false}
        onNext={jest.fn()}
      />,
    );

    expect(screen.getByText('Tempo Esgotado! (0 pts)')).toBeTruthy();
    expect(screen.getByText('B · Noé')).toBeTruthy();
    expect(screen.queryByText('Explicação')).toBeNull();
  });

  it('respeita reduceMotion (animationType="none"), modo escuro e rótulo "Ver Resultado" na última pergunta', async () => {
    const onNext = jest.fn();
    await render(
      <QuizAnswerModal
        visible
        outcome="correct"
        scoreDelta={10}
        correctOption={sampleCorrectOption}
        isLastQuestion
        reduceMotion
        themeMode="dark"
        onNext={onNext}
      />,
    );

    const modalNode = screen.getByTestId('quiz-answer-modal');
    expect(modalNode.props.animationType).toBe('none');

    expect(screen.queryByLabelText('Próxima Pergunta')).toBeNull();
    const finishBtn = screen.getByLabelText('Ver Resultado');
    await fireEvent.press(finishBtn);
    expect(onNext).toHaveBeenCalledTimes(1);
  });
});
