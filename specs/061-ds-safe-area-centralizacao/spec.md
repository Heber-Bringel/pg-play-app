# 📋 Especificação de Funcionalidade (`spec.md`): ds-safe-area-centralizacao

- **Branch da Feature:** `feat/061-ds-safe-area-centralizacao`
- **Criado em:** 2026-12-07
- **Status:** Aprovado
- **Caso(s) de Uso / Requisito(s):** `RNF04`, `RNF07`, `RNF08`, `RNF10` (Fundação Design System & IHC) — Ref.: `docs/requisitos/requisitos-e-casos-de-uso-pg-play.md`
- **Issue vinculada:** `#160`

---

## 1. Cenários de Usuário & Testes de Aceitação *(Obrigatório)*

### História de Usuário 1 — Modais e Bottom Sheets livres das barras do sistema (Prioridade: P1)

Como participante ou líder de Pequeno Grupo jogando no celular (Android com botões virtuais ou gestos, e iOS com barra inicial), quero que todos os modais e bottom sheets (`QuizAnswerModal`, `ConfirmModal`, `CidadeDormePlayersModal` e `TurnCountdownOverlay`) respeitem a área segura (`SafeAreaInsets`) do aparelho, para que nenhum botão de ação (como `"Próxima Pergunta"`, `"Confirmar Saída"`, `"Fechar"`) fique encoberto ou bloqueado pelo sistema operacional.

**Por que esta prioridade:** `<Modal>` renderiza em uma janela nativa separada fora do `<SafeAreaView>` raiz de `src/app/_layout.tsx`. Sem leitura explícita de `useSafeAreaInsets()`, o botão Jumbo inferior colide diretamente com os botões nativos do sistema.

**Como testar independentemente:** Renderizar os componentes de modal dentro de `<SafeAreaInsetsContext.Provider>` com `insets` simulados (`top: 32, bottom: 48, left: 12, right: 12`) e verificar `statusBarTranslucent`, `paddingBottom`, `paddingTop`, `paddingLeft`, `paddingRight` e `maxWidth`.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que o usuário respondeu uma pergunta no Quiz e o `QuizAnswerModal` abre em um aparelho com `insets.bottom = 48`, **Quando** o bottom sheet é renderizado, **Então** o container aplica `paddingBottom = Math.max(card.padding, insets.bottom + layout.safeBottomGap)` (`64 dp`), mantendo o botão Jumbo totalmente acima da barra do sistema.
2. **Dado** que um diálogo (`ConfirmModal` ou `CidadeDormePlayersModal`) ou tela cheia (`TurnCountdownOverlay`) abre dentro de `<Modal>`, **Quando** há *notch* ou barras do sistema nas bordas (`top`, `bottom`, `left`, `right`), **Então** o `SafeModalContainer` aplica os *insets* somados aos espaçamentos do Design System e limita a largura do cartão do diálogo a `layout.modalMaxWidth` (`448 dp`).

---

### História de Usuário 2 — Barras inferiores fixas e rodapés em modo edge-to-edge (Prioridade: P1)

Como usuário navegando entre `Início`, `Equipes` e `Placar` (`ShortNavigationBar`) ou jogando em telas com rodapés fixos (`quiz.tsx` `fixedFooter`, `desenho.tsx` `guessDock`) e telas de rolagem sem barra inferior, quero que a superfície da barra inferior preencha até a borda da tela enquanto os botões e rótulos permanecem acima da zona segura inferior.

**Por que esta prioridade:** Em dispositivos Android *edge-to-edge* e iOS, uma `SafeAreaView` inferior no `_layout.tsx` cria uma faixa desconexa abaixo da barra de navegação, enquanto `paddingBottom` fixo sem `insets.bottom` coloca ícones e rótulos sob os gestos/botões nativos.

**Como testar independentemente:** Renderizar `RootLayout`, `ShortNavigationBar` e wrappers de rodapé com `insets.bottom = 48` e verificar as props de `edges` no `_layout.tsx` e os estilos calculados na barra inferior.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que o aplicativo está no navegador global (`ShortNavigationBar`), **Quando** o aparelho possui `insets.bottom = 48`, **Então** o fundo de `ShortNavigationBar` estende até a borda inferior com `paddingBottom = Math.max(insets.bottom + space.sm, space.md)` (`56 dp`), mantendo todos os alvos de `48 dp` livres de colisão.
2. **Dado** que o jogador está em uma tela sem `ShortNavigationBar` (ex.: `quiz.tsx`, `desenho.tsx`, `welcome.tsx`, `forca.tsx`, etc.), **Quando** a tela ou rodapé fixo é exibido, **Então** a área interativa recebe `insets.bottom` adicional no `paddingBottom`.

---

### História de Usuário 3 — Centralização responsiva em telas largas (Prioridade: P2)

Como usuário abrindo o **PG PLAY** em tablets, celulares dobráveis ou navegador Web, quero que o conteúdo de todas as 13 telas permaneça centralizado dentro de uma largura máxima ergonômica (`560 dp`), evitando que cabeçalhos, cards e botões Jumbo fiquem excessivamente esticados de ponta a ponta.

**Por que esta prioridade:** Melhora legibilidade (`RNF04`), mantém proporção visual fiel ao PG Play Expressive em qualquer largura de tela e padroniza margens simétricas sem alterar o comportamento em celulares padrão (`<= 560 dp`).

**Como testar independentemente:** Renderizar `SafeScreenContainer` e verificar `maxWidth: 560`, `width: '100%'` e `alignSelf: 'center'`.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** uma tela com largura maior que `560 dp` (ex.: tablet `768 px`), **Quando** qualquer uma das 13 telas em `src/view/*.tsx` é renderizada, **Então** o conteúdo principal centraliza com `maxWidth: layout.maxContentWidth` (`560 dp`), enquanto o fundo `color.surface` cobre `100%` da largura.

---

### Casos de Borda (Edge Cases)

- Quando o componente é renderizado fora de `<SafeAreaProvider>` (como em testes unitários isolados), `useSafeAreaInsetsSafe()` retorna `{ top: 0, right: 0, bottom: 0, left: 0 }` sem lançar exceção.
- Quando `insets.bottom` é `0` (dispositivos sem barra gestual/virtual sobreposta), `ShortNavigationBar` mantém o mínimo de `space.md` (`16 dp`) e `QuizAnswerModal` mantém o mínimo de `component.card.padding` (`24 dp`).
- No `WelcomeSplashOverlay`, os *insets* `top` e `bottom` protegem o conteúdo animado sem quebrar as formas geométricas de fundo (`position: 'absolute'`).

---

## 2. Requisitos da Funcionalidade *(Obrigatório)*

### Requisitos Não Funcionais / Arquiteturais (`RNF` / `DS`)
- **`DS-160-01`**: `src/view/theme.ts` deve exportar tokens semânticos em `semantic.layout` (`maxContentWidth: 560`, `modalMaxWidth: 448`, `safeBottomGap: space.md`), todos múltiplos de `8 dp` e sem números mágicos nas views/componentes.
- **`DS-160-02`**: Criar `useSafeAreaInsetsSafe`, `SafeScreenContainer` e `SafeModalContainer` em `src/view/components/` seguindo export nomeado, `useTheme()` e acessibilidade (`accessibilityViewIsModal`).
- **`DS-160-03`**: `src/app/_layout.tsx` protege `edges={['top', 'left', 'right']}` no nível raiz, delegando o `bottom` às superfícies *edge-to-edge* (`ShortNavigationBar`, rodapés fixos e telas).
- **`DS-160-04`**: Todos os modais (`ConfirmModal`, `QuizAnswerModal`, `CidadeDormePlayersModal`, `TurnCountdownOverlay`), `WelcomeSplashOverlay`, `ShortNavigationBar` e as 13 telas em `src/view/*.tsx` respeitam `SafeAreaInsets` e centralização responsiva.

### Entidades de Domínio Envolvidas (`src/model/entities/`)
- Nenhuma entidade de domínio alterada (alteração restrita à camada de apresentação `src/view/`, `src/app/_layout.tsx` e `tests/`).

---

## 3. Critérios de Sucesso e Acessibilidade *(Obrigatório)*

- **`CS-01` (IHC / Acessibilidade)**: Botões, abas da `ShortNavigationBar` e ações de modais nunca colidem com barras nativas do sistema operacional; alvos mínimos de `48 dp × 48 dp` (`64 dp` Jumbo) preservados.
- **`CS-02` (Design System & MVVM)**: `npm run check` (`check-arquitetura.mjs` + `check-design-system.mjs` + `tsc --noEmit` + `jest --passWithNoTests`) executa com **0 violações** e todos os testes passando.
