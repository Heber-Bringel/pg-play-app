import React from 'react';
import { Animated, StyleSheet } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { ErrorStateCard } from '@/view/components/errorStateCard';
import { darkTokens, tokens } from '@/view/theme';

type JsonNode = {
  type?: string;
  props?: Record<string, unknown>;
  children?: unknown[];
};

const hasMaterialIcon = (node: unknown, iconName: string): boolean => {
  if (Array.isArray(node)) {
    return node.some((child) => hasMaterialIcon(child, iconName));
  }
  if (!node || typeof node !== 'object') {
    return false;
  }
  const json = node as JsonNode;
  if (json.type === 'MaterialCommunityIcons' && json.props?.name === iconName) {
    return true;
  }
  return Array.isArray(json.children)
    ? json.children.some((child) => hasMaterialIcon(child, iconName))
    : false;
};

describe('ErrorStateCard — card bloqueante padronizado (#187)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('renderiza título acolhedor, ícone wifi-off em conexão e ações com alvos >= 48 dp', async () => {
    const onRetry = jest.fn();
    const onBack = jest.fn();

    await render(
      <ErrorStateCard
        testID="error-card"
        title="Não conseguimos carregar a sala"
        description="Verifique sua internet e tente novamente."
        kind="connection"
        onRetry={onRetry}
        secondaryActionLabel="Voltar aos Jogos"
        onSecondaryAction={onBack}
      />
    );

    expect(screen.getByText('Não conseguimos carregar a sala')).toBeTruthy();
    expect(
      screen.getByText('Verifique sua internet e tente novamente.')
    ).toBeTruthy();
    expect(hasMaterialIcon(screen.toJSON(), 'wifi-off')).toBe(true);

    const alertNode = screen.getByRole('alert');
    expect(alertNode.props.accessibilityLiveRegion).toBe('assertive');

    const cardStyle = StyleSheet.flatten(
      screen.getByTestId('error-card').props.style
    );
    expect(cardStyle.borderColor).toBe(tokens.component.banner.error.border);

    const retryBtn = screen.getByLabelText('Tentar novamente');
    const backBtn = screen.getByLabelText('Voltar aos Jogos');
    expect(StyleSheet.flatten(retryBtn.props.style).minHeight).toBeGreaterThanOrEqual(48);
    expect(StyleSheet.flatten(backBtn.props.style).minHeight).toBeGreaterThanOrEqual(48);

    await fireEvent.press(retryBtn);
    await fireEvent.press(backBtn);
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('aplica tema escuro e entrada instantânea com reduceMotion', async () => {
    const timingSpy = jest.spyOn(Animated, 'timing');

    await render(
      <ErrorStateCard
        testID="error-card-dark"
        title="Algo deu errado"
        description="Tente novamente em instantes."
        themeMode="dark"
        reduceMotion
      />
    );

    expect(timingSpy).not.toHaveBeenCalled();
    expect(hasMaterialIcon(screen.toJSON(), 'alert-circle')).toBe(true);
    const cardStyle = StyleSheet.flatten(
      screen.getByTestId('error-card-dark').props.style
    );
    expect(cardStyle.borderColor).toBe(
      darkTokens.component.banner.error.border
    );
  });
});
