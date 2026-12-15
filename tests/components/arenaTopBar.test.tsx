import React from 'react';
import { StyleSheet } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { ArenaTopBar } from '@/view/components/arenaTopBar';
import { ExpressiveTag } from '@/view/components/expressiveTag';
import { darkTokens, tokens } from '@/view/theme';

describe('ArenaTopBar (Padrão 5 · Issue #138)', () => {
  it('renderiza botão padrão Sair à esquerda (>= 48dp) e aciona onExit', async () => {
    const onExit = jest.fn();

    await render(<ArenaTopBar testID="arena-top" onExit={onExit} />);

    const exitBtn = screen.getByLabelText('Sair');
    expect(exitBtn).toBeTruthy();
    const btnStyle = StyleSheet.flatten(exitBtn.props.style);
    expect(btnStyle.minHeight).toBeGreaterThanOrEqual(tokens.semantic.space['2xl']);

    await fireEvent.press(exitBtn);
    expect(onExit).toHaveBeenCalledTimes(1);
  });

  it('renderiza variante Voltar e slot direito opcional', async () => {
    const onExit = jest.fn();

    await render(
      <ArenaTopBar
        exitLabel="Voltar"
        onExit={onExit}
        rightSlot={<ExpressiveTag label="Rodada 1/3" tone="action" />}
      />
    );

    const backBtn = screen.getByLabelText('Voltar');
    expect(backBtn).toBeTruthy();
    expect(screen.getByText('Rodada 1/3')).toBeTruthy();

    await fireEvent.press(backBtn);
    expect(onExit).toHaveBeenCalledTimes(1);
  });

  it('trunca título longo em 1 linha sem position absolute para não sobrepor o botão Sair', async () => {
    const longTitle = 'Os Mensageiros da Esperança e Comunhão do Pequeno Grupo';

    await render(
      <ArenaTopBar
        testID="arena-top"
        onExit={jest.fn()}
        title={longTitle}
        subtitle="Rodada 1 de 3"
        rightSlot={<ExpressiveTag label="Ação" tone="neutral" />}
      />
    );

    const center = screen.getByTestId('arena-top-center');
    const centerStyle = StyleSheet.flatten(center.props.style);
    expect(centerStyle.position).not.toBe('absolute');
    expect(centerStyle).toMatchObject({
      flex: 1,
      flexShrink: 1,
      minWidth: 0,
    });

    const titleNode = screen.getByText(longTitle);
    expect(titleNode.props.numberOfLines).toBe(1);
    expect(titleNode.props.ellipsizeMode).toBe('tail');

    const subtitleNode = screen.getByText('Rodada 1 de 3');
    expect(subtitleNode.props.numberOfLines).toBe(1);
    expect(subtitleNode.props.ellipsizeMode).toBe('tail');
  });

  it('aplica tokens de modo escuro quando themeMode="dark"', async () => {
    await render(
      <ArenaTopBar
        onExit={jest.fn()}
        title="Equipe Ágape"
        themeMode="dark"
      />
    );

    const titleNode = screen.getByText('Equipe Ágape');
    const flattened = StyleSheet.flatten(titleNode.props.style);
    expect(flattened.color).toBe(darkTokens.semantic.color.onSurface);
    expect(titleNode.props.allowFontScaling).toBe(true);
  });

  it('renderiza espaçador simétrico não-acessível quando há title sem rightSlot', async () => {
    await render(
      <ArenaTopBar testID="arena-top" onExit={jest.fn()} title="Jogo da Forca" />
    );

    const spacer = screen.getByTestId('arena-top-right-spacer', {
      includeHiddenElements: true,
    });
    expect(spacer.props.accessible).toBe(false);
    const spacerStyle = StyleSheet.flatten(spacer.props.style);
    expect(spacerStyle.width).toBe(tokens.semantic.space['2xl']);
    expect(spacerStyle.flexShrink).toBe(0);
  });

  it('permite flexShrink no rightSlot quando não há title nem subtitle', async () => {
    await render(
      <ArenaTopBar
        testID="arena-top"
        onExit={jest.fn()}
        rightSlot={
          <ExpressiveTag
            label="Equipe Muito Longa de Teste"
            tone="action"
          />
        }
      />
    );

    const rightContainer = screen.getByTestId('arena-top-right');
    const rightStyle = StyleSheet.flatten(rightContainer.props.style);
    expect(rightStyle.flexShrink).toBe(1);
    expect(rightStyle.minWidth).toBe(0);
  });

  it('suporta exitSize="compact", exitLabel="Início" e centerAccessory', async () => {
    const onExit = jest.fn();

    await render(
      <ArenaTopBar
        testID="arena-top"
        exitLabel="Início"
        exitSize="compact"
        onExit={onExit}
        title="Noite 1 · Assassino"
        centerAccessory={<ExpressiveTag label="Etapa 2/4" tone="neutral" />}
      />
    );

    const hubBtn = screen.getByLabelText('Início');
    expect(hubBtn).toBeTruthy();
    const titleNode = screen.getByText('Noite 1 · Assassino');
    const titleStyle = StyleSheet.flatten(titleNode.props.style);
    expect(titleStyle.fontSize).toBe(tokens.semantic.font.tag.size);
    expect(screen.getByText('Etapa 2/4')).toBeTruthy();

    await fireEvent.press(hubBtn);
    expect(onExit).toHaveBeenCalledTimes(1);
  });

  it('iguala a largura do espaçador direito à largura medida do leftSlot para centralizar o título (#172)', async () => {
    await render(
      <ArenaTopBar testID="arena-top" onExit={jest.fn()} title="Jogo da Forca" />
    );

    const leftMeasure = screen.getByTestId('arena-top-left-measure');
    await fireEvent(leftMeasure, 'layout', {
      nativeEvent: { layout: { width: 108, height: 48, x: 0, y: 0 } },
    });

    const spacer = screen.getByTestId('arena-top-right-spacer', {
      includeHiddenElements: true,
    });
    const spacerStyle = StyleSheet.flatten(spacer.props.style);
    expect(spacerStyle.width).toBe(108);
  });

  it('equilibra minWidth entre leftSlot e rightSlot compacto para manter centralização real (#172)', async () => {
    await render(
      <ArenaTopBar
        testID="arena-top"
        onExit={jest.fn()}
        title="Equipe 1"
        subtitle="Rodada 1 de 1"
        rightSlot={<ExpressiveTag label="↻" tone="neutral" />}
      />
    );

    const leftMeasure = screen.getByTestId('arena-top-left-measure');
    const rightMeasure = screen.getByTestId('arena-top-right-measure');
    await fireEvent(leftMeasure, 'layout', {
      nativeEvent: { layout: { width: 108, height: 48, x: 0, y: 0 } },
    });
    await fireEvent(rightMeasure, 'layout', {
      nativeEvent: { layout: { width: 48, height: 48, x: 0, y: 0 } },
    });

    const rightContainer = screen.getByTestId('arena-top-right');
    const rightStyle = StyleSheet.flatten(rightContainer.props.style);
    expect(rightStyle.minWidth).toBe(108);
  });
});
