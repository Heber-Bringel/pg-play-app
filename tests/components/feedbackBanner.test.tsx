import React from 'react';
import { AccessibilityInfo, Animated, StyleSheet } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { FeedbackBanner } from '@/view/components/feedbackBanner';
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

describe('FeedbackBanner — componente padronizado de erro/aviso (#187)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('exibe ícone explícito (wifi-off vs alert-circle), borda e accessibilityLiveRegion="assertive"', async () => {
    const { rerender } = await render(
      <FeedbackBanner
        testID="fb-conn"
        title="Sem conexão"
        message="Verifique sua internet e tente novamente."
        kind="connection"
      />
    );

    const banner = screen.getByTestId('fb-conn');
    expect(banner.props.accessibilityRole).toBe('alert');
    expect(banner.props.accessibilityLiveRegion).toBe('assertive');

    const flatStyle = StyleSheet.flatten(banner.props.style);
    expect(flatStyle.backgroundColor).toBe(tokens.component.banner.error.bg);
    expect(flatStyle.borderColor).toBe(tokens.component.banner.error.border);
    expect(flatStyle.borderWidth).toBe(tokens.semantic.border.thin);

    expect(screen.getByText('Sem conexão')).toBeTruthy();
    expect(hasMaterialIcon(screen.toJSON(), 'wifi-off')).toBe(true);

    await rerender(
      <FeedbackBanner
        testID="fb-conn"
        message="Selecione ao menos um pacote."
        tone="warning"
        themeMode="dark"
      />
    );

    const warningStyle = StyleSheet.flatten(
      screen.getByTestId('fb-conn').props.style
    );
    expect(warningStyle.backgroundColor).toBe(
      darkTokens.component.banner.warning.bg
    );
    expect(warningStyle.borderColor).toBe(
      darkTokens.component.banner.warning.border
    );
    expect(hasMaterialIcon(screen.toJSON(), 'alert-outline')).toBe(true);
  });

  it('executa ações de recuperação (Tentar novamente, Continuar offline e Fechar) com alvos >= 48 dp', async () => {
    const onRetry = jest.fn();
    const onOffline = jest.fn();
    const onDismiss = jest.fn();

    await render(
      <FeedbackBanner
        message="Não foi possível conectar à sala online."
        kind="connection"
        primaryActionLabel="Tentar novamente"
        onPrimaryAction={onRetry}
        secondaryActionLabel="Continuar offline"
        onSecondaryAction={onOffline}
        onDismiss={onDismiss}
      />
    );

    const retryBtn = screen.getByLabelText('Tentar novamente');
    const offlineBtn = screen.getByLabelText('Continuar offline');
    const dismissBtn = screen.getByLabelText('Fechar aviso');

    expect(StyleSheet.flatten(retryBtn.props.style).minHeight).toBeGreaterThanOrEqual(48);
    expect(StyleSheet.flatten(offlineBtn.props.style).minHeight).toBeGreaterThanOrEqual(48);
    expect(StyleSheet.flatten(dismissBtn.props.style).minHeight).toBeGreaterThanOrEqual(48);

    await fireEvent.press(retryBtn);
    await fireEvent.press(offlineBtn);
    await fireEvent.press(dismissBtn);

    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(onOffline).toHaveBeenCalledTimes(1);
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('respeita useReduceMotion mantendo entrada instantânea (0 ms)', async () => {
    jest
      .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
      .mockResolvedValueOnce(true);
    const timingSpy = jest.spyOn(Animated, 'timing');

    await render(
      <FeedbackBanner
        testID="fb-reduced"
        message="Erro com movimento reduzido"
        reduceMotion
      />
    );

    expect(timingSpy).not.toHaveBeenCalled();
    const style = StyleSheet.flatten(
      screen.getByTestId('fb-reduced').props.style
    );
    expect((style.opacity as { val: number }).val).toBe(1);
  });

  it('suporta tone="info" com ícone customizado e accessibilityLiveRegion="polite" (#203)', async () => {
    await render(
      <FeedbackBanner
        testID="fb-info"
        tone="info"
        icon="crown"
        title="Moderação transferida"
        message="Heber saiu da sala e Carla assumiu a moderação."
        onDismiss={jest.fn()}
      />
    );

    const banner = screen.getByTestId('fb-info');
    expect(banner.props.accessibilityRole).toBe('summary');
    expect(banner.props.accessibilityLiveRegion).toBe('polite');

    const flatStyle = StyleSheet.flatten(banner.props.style);
    expect(flatStyle.backgroundColor).toBe(tokens.component.banner.info.bg);
    expect(flatStyle.borderColor).toBe(tokens.component.banner.info.border);
    expect(hasMaterialIcon(screen.toJSON(), 'crown')).toBe(true);
    expect(screen.getByText('Moderação transferida')).toBeTruthy();
  });
});
