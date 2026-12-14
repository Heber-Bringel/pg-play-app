import React from 'react';
import { render, screen } from '@testing-library/react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import { WelcomeSplashOverlay } from '@/view/components/welcomeSplashOverlay';
import { tokens } from '@/view/theme';

// Spec 082 (RF-03): a tela vive dentro da área segura recortada pela pilha
// (src/app/_layout.tsx). O overlay precisa devolver essa faixa para cobrir a
// barra de status, senão o fundo claro aparece acima do splash.
const INSETS = { top: 47, right: 0, bottom: 34, left: 0 };

const flattenStyle = (style: unknown): Record<string, number> =>
  Array.isArray(style)
    ? Object.assign({}, ...style.map(flattenStyle))
    : ((style ?? {}) as Record<string, number>);

const renderOverlay = async () =>
  render(
    <SafeAreaInsetsContext.Provider value={INSETS}>
      <WelcomeSplashOverlay visible onFinish={jest.fn()} themeMode="light" />
    </SafeAreaInsetsContext.Provider>
  );

describe('WelcomeSplashOverlay — cobertura da área segura (spec 082)', () => {
  it('cobre a faixa da barra de status com deslocamentos negativos', async () => {
    await renderOverlay();

    const overlay = screen.getByLabelText(
      'Abrindo PG PLAY, Minigames para Pequenos Grupos'
    );
    const style = flattenStyle(overlay.props.style);

    expect(style.top).toBe(-INSETS.top);
    expect(style.left).toBe(-INSETS.left);
    expect(style.right).toBe(-INSETS.right);
  });

  it('recua o conteúdo abaixo do notch sem duplicar o inset', async () => {
    await renderOverlay();

    const overlay = screen.getByLabelText(
      'Abrindo PG PLAY, Minigames para Pequenos Grupos'
    );
    const style = flattenStyle(overlay.props.style);

    // O recuo vale uma vez: o overlay desenha sob o notch (top negativo) e
    // devolve o espaço ao conteúdo pelo padding.
    expect(style.paddingTop).toBe(
      tokens.semantic.space['2xl'] + INSETS.top
    );
    expect(style.paddingBottom).toBe(
      tokens.semantic.space['2xl'] + INSETS.bottom
    );
  });

  it('não renderiza nada quando invisível', async () => {
    await render(
      <SafeAreaInsetsContext.Provider value={INSETS}>
        <WelcomeSplashOverlay
          visible={false}
          onFinish={jest.fn()}
          themeMode="light"
        />
      </SafeAreaInsetsContext.Provider>
    );

    expect(
      screen.queryByLabelText('Abrindo PG PLAY, Minigames para Pequenos Grupos')
    ).toBeNull();
  });
});
