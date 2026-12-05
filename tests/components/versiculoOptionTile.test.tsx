import React from 'react';
import { StyleSheet } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { VersiculoOptionTile } from '@/view/components/versiculoOptionTile';
import { darkTokens, tokens } from '@/view/theme';

describe('VersiculoOptionTile (RNTL)', () => {
  it('renderiza letra, texto da opção e dispara onPress quando disponível', async () => {
    const onPress = jest.fn();

    await render(
      <VersiculoOptionTile
        letter="B"
        option="fortalece"
        isSelected={false}
        isEliminated={false}
        onPress={onPress}
      />
    );

    const btn = screen.getByLabelText('Opção B: fortalece');
    expect(btn.props.accessibilityRole).toBe('button');
    expect(btn.props.accessibilityState).toEqual({
      selected: false,
      disabled: false,
    });
    expect(screen.getByText('B')).toBeTruthy();
    expect(screen.getByText('fortalece')).toBeTruthy();
    const tileStyle = StyleSheet.flatten(btn.props.style);
    expect(tileStyle.width).toBe('100%');
    expect(tileStyle.minHeight).toBeGreaterThanOrEqual(
      tokens.component.option.minHeight
    );

    const letterText = screen.getByText('B');
    const optionText = screen.getByText('fortalece');
    expect(letterText.props.allowFontScaling).toBe(true);
    expect(letterText.props.maxFontSizeMultiplier).toBe(
      tokens.semantic.typography.maxScale
    );
    expect(optionText.props.allowFontScaling).toBe(true);
    expect(optionText.props.maxFontSizeMultiplier).toBe(
      tokens.semantic.typography.maxScale
    );

    await fireEvent.press(btn);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('aplica tokens de seleção quando isSelected é verdadeiro', async () => {
    await render(
      <VersiculoOptionTile
        letter="B"
        option="fortalece"
        isSelected
        isEliminated={false}
        onPress={jest.fn()}
      />
    );

    const btn = screen.getByLabelText('Opção B: fortalece');
    expect(btn.props.accessibilityState).toEqual({
      selected: true,
      disabled: false,
    });
    const flatStyle = StyleSheet.flatten(btn.props.style);
    expect(flatStyle.backgroundColor).toBe(tokens.component.option.bg.selected);
    expect(flatStyle.borderColor).toBe(tokens.component.option.border.selected);
  });

  it('desabilita toque e aplica tokens desabilitados quando eliminada pela dica', async () => {
    const onPress = jest.fn();

    await render(
      <VersiculoOptionTile
        letter="A"
        option="sustenta"
        isSelected={false}
        isEliminated
        onPress={onPress}
      />
    );

    const btn = screen.getByLabelText('Opção A: sustenta');
    expect(btn.props.disabled).toBe(true);
    expect(btn.props.onPress).toBeUndefined();
    expect(btn.props.accessibilityState).toEqual({
      selected: false,
      disabled: true,
    });
    const flatStyle = StyleSheet.flatten(btn.props.style);
    expect(flatStyle.backgroundColor).toBe(tokens.component.option.bg.disabled);
    expect(flatStyle.borderColor).toBe(tokens.component.option.border.disabled);
  });

  it('aplica tokens do tema escuro quando themeMode="dark"', async () => {
    await render(
      <VersiculoOptionTile
        letter="D"
        option="acompanha"
        isSelected={false}
        isEliminated={false}
        themeMode="dark"
        onPress={jest.fn()}
      />
    );

    const tile = screen.getByLabelText('Opção D: acompanha');
    expect(tile.props.accessibilityRole).toBe('button');
    const tileStyle = StyleSheet.flatten(tile.props.style);
    expect(tileStyle.backgroundColor).toBe(
      darkTokens.component.option.bg.default
    );
    expect(tileStyle.borderColor).toBe(
      darkTokens.component.option.border.default
    );
  });
});
