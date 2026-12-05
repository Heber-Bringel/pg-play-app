import React from 'react';
import { StyleSheet } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { VersiculoOptionTile } from '@/view/components/versiculoOptionTile';
import { darkTokens, tokens } from '@/view/theme';

describe('VersiculoOptionTile (UC10 · Issue #138)', () => {
  it('renderiza opção padrão acessível com alvo mínimo e aciona onPress', async () => {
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

    const tile = screen.getByLabelText('Opção B: fortalece');
    expect(tile.props.accessibilityRole).toBe('button');
    expect(tile.props.accessibilityState).toMatchObject({
      selected: false,
      disabled: false,
    });
    const tileStyle = StyleSheet.flatten(tile.props.style);
    expect(tileStyle.minHeight).toBeGreaterThanOrEqual(
      tokens.component.option.minHeight
    );
    expect(tileStyle.backgroundColor).toBe(tokens.component.option.bg.default);
    expect(tileStyle.borderColor).toBe(tokens.component.option.border.default);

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

    await fireEvent.press(tile);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('aplica tokens de seleção quando isSelected é verdadeiro', async () => {
    await render(
      <VersiculoOptionTile
        letter="A"
        option="sustenta"
        isSelected
        isEliminated={false}
        onPress={jest.fn()}
      />
    );

    const tile = screen.getByLabelText('Opção A: sustenta');
    expect(tile.props.accessibilityRole).toBe('button');
    expect(tile.props.accessibilityState).toMatchObject({
      selected: true,
      disabled: false,
    });
    const tileStyle = StyleSheet.flatten(tile.props.style);
    expect(tileStyle.backgroundColor).toBe(tokens.component.option.bg.selected);
    expect(tileStyle.borderColor).toBe(tokens.component.option.border.selected);
  });

  it('desabilita toque e aplica tokens de eliminada na dica 50/50', async () => {
    const onPress = jest.fn();

    await render(
      <VersiculoOptionTile
        letter="C"
        option="ilumina"
        isSelected={false}
        isEliminated
        onPress={onPress}
      />
    );

    const tile = screen.getByLabelText('Opção C: ilumina');
    expect(tile.props.accessibilityRole).toBe('button');
    expect(tile.props.disabled).toBe(true);
    expect(tile.props.accessibilityState).toMatchObject({
      selected: false,
      disabled: true,
    });
    const tileStyle = StyleSheet.flatten(tile.props.style);
    expect(tileStyle.backgroundColor).toBe(tokens.component.option.bg.disabled);
    expect(tileStyle.borderColor).toBe(tokens.component.option.border.disabled);
    expect(onPress).not.toHaveBeenCalled();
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
