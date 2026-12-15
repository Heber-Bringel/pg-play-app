import React from 'react';
import { Animated, StyleSheet } from 'react-native';
import { render, screen } from '@testing-library/react-native';
import { FeedbackBurst } from '@/view/components/feedbackBurst';
import { tokens } from '@/view/theme';

const baseProps = {
  label: 'ACERTOU! +20 pts',
  accessibilityLabel: 'Acertou! Mais 20 pontos',
  icon: 'check-circle' as const,
  tone: 'success' as const,
  triggerKey: 1,
  durationMs: 900,
};

describe('FeedbackBurst — selo animado de acerto e pulo (#90)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('mostra o texto e anuncia o resultado ao leitor de tela', async () => {
    await render(<FeedbackBurst {...baseProps} reduceMotion />);

    expect(screen.getByText('ACERTOU! +20 pts')).toBeTruthy();
    const badge = screen.getByLabelText('Acertou! Mais 20 pontos');
    expect(badge.props.accessibilityLiveRegion).toBe('polite');
  });

  it('sobe e some na duração recebida quando o movimento é permitido', async () => {
    const timingSpy = jest.spyOn(Animated, 'timing');

    await render(<FeedbackBurst {...baseProps} />);

    expect(timingSpy).toHaveBeenCalled();
    const durations = timingSpy.mock.calls.map(([, config]) => config.duration);
    // Subida dura o tempo todo; o fade ocupa a segunda metade.
    expect(durations).toEqual(expect.arrayContaining([900, 450]));
  });

  it('usa fundo suave e borda quando o card por baixo já está colorido', async () => {
    await render(<FeedbackBurst {...baseProps} emphasis="soft" reduceMotion />);

    const badge = StyleSheet.flatten(
      screen.getByLabelText('Acertou! Mais 20 pontos').props.style
    );
    expect(badge.backgroundColor).toBe(tokens.semantic.color.successContainer);
    expect(badge.borderColor).toBe(tokens.semantic.color.onSuccessContainer);
    const label = StyleSheet.flatten(screen.getByText('ACERTOU! +20 pts').props.style);
    expect(label.color).toBe(tokens.semantic.color.onSuccessContainer);
  });

  it('não anima quando "Reduzir movimento" está ativo', async () => {
    const timingSpy = jest.spyOn(Animated, 'timing');

    await render(
      <FeedbackBurst
        {...baseProps}
        tone="highlight"
        icon="skip-next"
        label="PULOU -5 pts"
        accessibilityLabel="Pulou a palavra. Menos 5 pontos"
        reduceMotion
      />
    );

    expect(timingSpy).not.toHaveBeenCalled();
    expect(screen.getByText('PULOU -5 pts')).toBeTruthy();
  });
});
