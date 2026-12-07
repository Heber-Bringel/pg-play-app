# 🏗️ Plano de Implementação Técnica (`plan.md`): Textura Lúdica e Sutil no Background das Telas

- **Branch:** `feat/067-ds-textura-background-ludica`
- **Data:** 2026-12-07
- **Especificação de Origem:** `specs/067-ds-textura-background-ludica/spec.md`
- **Constituição de Referência:** `.specify/memory/constitution.md`
- **Issue vinculada:** `#186`

---

## 1. Resumo Técnico

A solução adiciona tokens de componente (`backgroundPattern`) em `src/view/theme.ts` e cria o componente decorativo `PlayfulBackground` em `src/view/components/playfulBackground.tsx` com `react-native-svg`, renderizado atrás de todo conteúdo via `FadeThroughView` (utilizado por todas as 13 telas em `src/view/`), além dos retornos antecipados de erro em `index.tsx` / `scoreboard.tsx` e do container animado Dia/Noite em `cidade-dorme.tsx`. Não há alteração em `model`, `infra`, `usecase`, `di`, `viewmodel` ou `app`, e não há prop ou opção para desativar a textura.

---

## 2. Verificação Constitucional (*Constitution Check*)

*GATE OBRIGATÓRIO: Todos os itens abaixo devem estar marcados antes de gerar o `tasks.md` ou iniciar código.*

- [x] **Artigo I (SDD)**: A especificação `spec.md` está completa e validada com os requisitos `RF`/`RNF` e vínculo com a Issue `#186`.
- [x] **Artigo II (MVVM 7 Pastas)**: Todos os arquivos planejados em `src/` residem apenas em `src/view/` (e documentação em `design-system/` + testes em `tests/`), sem criar novas pastas.
- [x] **Artigo II (Rotas Finas e View Burra)**: *N/A para rotas novas* — nenhuma rota em `src/app/` é adicionada e os componentes continuam livres de `expo-router`, `usecase`, `infra` e `di`.
- [x] **Artigo II (Vocabulário)**: Nenhum arquivo, interface ou classe usa `Repository` ou `Connector`.
- [x] **Artigo III (Design System)**: Cores, opacidades e dimensões do `PlayfulBackground` vêm exclusivamente de `useTheme()` (`src/view/theme.ts`), sem cores literais ou números mágicos fora de `theme.ts`.
- [x] **Artigo IV (Testabilidade Offline)**: Validação completa via `tests/tokens.test.ts` (incluindo cálculo de contraste composto WCAG 2.1) e `tests/components/playfulBackground.test.tsx` usando `tests/__mocks__/react-native-svg.tsx`.

---

## 3. Mapeamento de Arquivos nas 7 Camadas do MVVM

*(Camadas `model/`, `infra/`, `usecase/`, `di/`, `viewmodel/` e `app/` não sofrem alterações.)*

```text
src/
└─ view/
   ├─ theme.ts                                      # Novo token component.backgroundPattern + export nomeado backgroundPattern
   ├─ components/
   │  ├─ playfulBackground.tsx                      # Novo componente SVG decorativo (pointerEvents="none", a11y oculta, sem opt-out)
   │  └─ fadeThroughView.tsx                        # Integra <PlayfulBackground /> no fundo de todas as telas (ready e !ready)
   ├─ index.tsx                                     # Garante PlayfulBackground no erro antecipado e remove fundo sólido interno redundante
   ├─ scoreboard.tsx                                # Garante PlayfulBackground no erro antecipado e remove fundo sólido interno redundante
   ├─ cidade-dorme.tsx                              # Integra PlayfulBackground no container Dia/Noite animado e limpa fundos internos
   └─ (welcome, teams, mimica, quiz, forca, adedonha, quem-sou-eu, versiculo, termometro, desenho).tsx
                                                    # Remove backgroundColor: color.surface redundante dentro de FadeThroughView para não cobrir a textura

design-system/
├─ 02-tokens.md                                     # Documentar tokens component.backgroundPattern.*
├─ 04-componentes/
│  └─ fundo-ludico.md                               # Especificação do componente PlayfulBackground (anatomia, contraste e a11y)
└─ README.md                                        # Atualizar mapa de arquivos (15 componentes documentados)

tests/
├─ tokens.test.ts                                   # Validar backgroundPattern.* e contraste WCAG 2.1 AA composto em Claro e Escuro
└─ components/
   └─ playfulBackground.test.tsx                    # Testar Claro/Escuro, props de acessibilidade/toque e integração no FadeThroughView
```

### Detalhes técnicos de implementação

1. **Tokens em `src/view/theme.ts`:**
   ```ts
   backgroundPattern: {
     primaryColor: semantic.color.action,
     secondaryColor: semantic.color.secondary,
     highlightColor: semantic.color.highlight,
     outlineColor: semantic.color.outline,
     primaryOpacity: isDark ? 0.09 : 0.06,
     secondaryOpacity: isDark ? 0.08 : 0.055,
     highlightOpacity: isDark ? 0.07 : 0.08,
     strokeOpacity: isDark ? 0.1 : 0.08,
     strokeWidth: semantic.border.thin,
     viewBox: '0 0 400 840',
   }
   ```
2. **Estrutura limpa em `PlayfulBackground` (`playfulBackground.tsx`):**
   - Retorna diretamente `<Svg>` com `StyleSheet.absoluteFill` (`preserveAspectRatio="xMidYMid slice"`), sem `<View>` wrapper extra — preservando o comportamento de índices de `<View>` nos testes existentes (como `cidadeDormeScreen.mock.test.tsx`).
   - Props restritas a `themeMode?: ThemeMode` e `testID?: string` (sem prop de desativar).
   - Acessibilidade: `pointerEvents="none"`, `accessible={false}`, `accessibilityElementsHidden`, `importantForAccessibility="no-hide-descendants"`.
   - Formas M3 Expressive distribuídas nas extremidades da tela (`viewBox="0 0 400 840"`), deixando o miolo respirar para leitura confortável de cards e textos:
     - Bolha orgânica suave no canto superior direito (`primaryColor` / `primaryOpacity`);
     - Arco/anel geométrico sutil próximo ao topo esquerdo (`outlineColor` / `strokeOpacity`);
     - Estrelas/diamantes arredondados de 4 pontas M3 (*sparkle*) sutis nos cantos laterais (`highlightColor` / `highlightOpacity`);
     - Pílula inclinada arredondada e forma orgânica na base esquerda (`secondaryColor` / `secondaryOpacity`) e contorno no canto inferior direito (`outlineColor` / `strokeOpacity`).
3. **Integração global via `FadeThroughView` (`fadeThroughView.tsx`) e ajuste das telas:**
   - Em `FadeThroughView`, ambos os estados (`!ready` e `ready`) aplicam `backgroundColor: activeTokens.semantic.color.surface` e renderizam `<PlayfulBackground />` como primeiro elemento de fundo, garantindo que todas as telas que usam `FadeThroughView` exibam a textura desde o carregamento até o conteúdo final, sem prop de opt-out.
   - Nas telas onde há um container imediatamente interno ao `<FadeThroughView>` (ex.: `styles.screen`, `styles.scroll`, `styles.root`) definindo `backgroundColor: color.surface`, esse fundo sólido duplicado será removido (ou mantido apenas quando houver flash semântico temporário, como `rootHitFlash`/`rootPassFlash` em `quem-sou-eu.tsx`, ou no root externo de erro em `index.tsx` e `scoreboard.tsx`, que também receberão `<PlayfulBackground />`).
   - Em `cidade-dorme.tsx`: `CidadeDormeRoomContent` possui `<Animated.View style={[styles.screen, { backgroundColor: animatedSurfaceColor }]}>` (inspecionado pelo teste como `findAllByType('View')[1]`). Como `PlayfulBackground` renderiza `<Svg>` (sem `<View>` extra) como primeiro filho desse `Animated.View`, os índices de `View` dos testes existentes permanecem exatamente iguais e a textura acompanha em tempo real a alternância `<ThemeProvider mode={state.isNightPhase ? 'dark' : 'light'}>`.

---

## 4. Inventário do Design System (`PG Play Expressive`)

| Elemento da Tela | Componente (`@/view/components/`) | Tokens Semânticos / Componente (`@/view/theme`) |
| :--- | :--- | :--- |
| Textura decorativa de fundo | `PlayfulBackground` | `component.backgroundPattern.{primaryColor, secondaryColor, highlightColor, outlineColor, primaryOpacity, secondaryOpacity, highlightOpacity, strokeOpacity, strokeWidth, viewBox}` |
| Fundo de superfície em transições | `FadeThroughView` | `semantic.color.surface`, `PlayfulBackground` |

---

## 5. Estratégia de Testes (`tests/`)

- **Testes de Tokens e Contraste (`tests/tokens.test.ts`):**
  - Validar exportação e valores de `backgroundPattern` em `tokens` (Claro) e `darkTokens` (Escuro).
  - Calcular a cor efetiva resultante via *alpha blending* (`fg * alpha + bg * (1 - alpha)`) sobre `semantic.color.surface` para cada cor da textura (`primaryColor`, `secondaryColor`, `highlightColor`, `outlineColor`) nos dois modos e validar `contrastRatio >= 4.5` para `onSurface`/`onSurfaceMuted` e `>= 3.0` para `outline`.
- **Testes de Componente (`tests/components/playfulBackground.test.tsx`):**
  - Renderizar `PlayfulBackground` em `light` e `dark`, verificando uso dos tokens `tokens.component.backgroundPattern` e `darkTokens.component.backgroundPattern`.
  - Verificar que não intercepta toques (`pointerEvents="none"`) e é oculto para leitores de tela (`accessible={false}`, `accessibilityElementsHidden`, `importantForAccessibility="no-hide-descendants"`).
  - Verificar que `FadeThroughView` renderiza `PlayfulBackground` automaticamente (tanto em `ready` quanto em `ready={false}`).
- **Portão final:** executar `npm run check` (`check-arquitetura.mjs`, `check-design-system.mjs`, `tsc --noEmit`, `jest`) com **0 violações** e toda a suíte verde.
