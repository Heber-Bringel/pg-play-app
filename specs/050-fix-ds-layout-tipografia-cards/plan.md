# 🏗️ Plano de Implementação Técnica (`plan.md`): Correções Visuais Críticas e Padronização do Design System (`#136` e `#137`)

- **Branch:** `fix/050-ds-layout-tipografia-cards`
- **Data:** 2026-12-03
- **Especificação de Origem:** `specs/050-fix-ds-layout-tipografia-cards/spec.md`
- **Constituição de Referência:** `.specify/memory/constitution.md`

---

## 1. Resumo Técnico

As correções das Issues `#136` e `#137` atuam estritamente na camada de apresentação (`src/view/` e `src/app/_layout.tsx`) e na suíte de testes (`tests/`), sem alterar regras de negócio (`usecase/`), estado reativo (`viewmodel/`) ou contratos/dados (`model/`, `infra/`, `di/`). O protótipo foi validado e aprovado no Figma Desktop (`pg-play-app`, página `10 · Issues #136 e #137 · Layout, Tipografia e Cards`), preservando integralmente o `HangmanFigure` seguro para a Play Store.

---

## 2. Verificação Constitucional (*Constitution Check*)

- [x] **Artigo I (SDD)**: Especificação `spec.md` completa e protótipo aprovado no Figma antes da implementação em `src/`.
- [x] **Artigo II (MVVM 7 Pastas)**: Todos os arquivos criados/alterados residem nas pastas oficiais (`src/view/`, `src/app/_layout.tsx` e `tests/`).
- [x] **Artigo II (Rotas Finas e View Burra)**: Nenhuma regra de negócio, `try/catch` ou navegação adicionada em `src/view/`.
- [x] **Artigo II (Vocabulário)**: Nenhum uso de `Repository` ou `Connector`.
- [x] **Artigo III (Design System)**: Zero cores literais fora de `src/view/theme.ts`, zero números mágicos, zero avisos em `npm run check:ds`.
- [x] **Artigo IV (Testabilidade e Qualidade)**: `npm run check` será validado com 0 erros e 0 avisos antes de cada commit/PR.

---

## 3. Mapeamento de Arquivos nas Camadas do MVVM

```text
src/
├─ view/
│  ├─ theme.ts                              # Peso sem faux-bold na Web + card.bgSuccess/borderSuccess/bgHighlight/borderHighlight
│  ├─ components/
│  │  ├─ versiculoOptionTile.tsx            # NOVO: componente extraído de versiculo.tsx (zera DS-COMPONENTE-PADRAO)
│  │  ├─ encounterPodium.tsx                # quickActionMuted alinhado em font.tag
│  │  └─ expressiveTextField.tsx            # helperText em font.body
│  ├─ quem-sou-eu.tsx                       # playingTopBar sem corte + faixa dedicada de equipe + tipografia corrigida
│  ├─ versiculo.tsx                         # margem 16dp, instrução A–D, actionStack vertical, VersiculoOptionTile, tipografia
│  ├─ welcome.tsx                           # margem 16dp + emptyOuterCard padding 24dp
│  ├─ index.tsx                             # margem 16dp + centerScreen padding 16dp
│  ├─ teams.tsx                             # margem 16dp, cards 28dp/24dp, teamScore font.tag, helperNotice font.body
│  ├─ scoreboard.tsx                        # margem 16dp + padding em loading/error
│  ├─ mimica.tsx                            # packsCard 28dp/24dp, topo alinhado no playing, tokens de feedback, tipografia
│  ├─ quiz.tsx                              # packsCard 28dp/24dp, packsCaption font.body, passTurnTeamName font.title
│  ├─ forca.tsx                             # TopBar Padrão 5 centralizada + botão refresh outlined (HangmanFigure intacto)
│  ├─ termometro.tsx                        # configCard 28dp/24dp + tipografia alinhada
│  └─ desenho.tsx                           # sectionCaption/infoText em font.body + infoFeedbackText em font.tag
└─ app/
   └─ _layout.tsx                           # Remove 500Medium/600SemiBold + adiciona font-synthesis: none no Head
```

---

## 4. Inventário do Design System (`PG Play Expressive`)

| Elemento da Tela | Componente (`@/view/components/`) | Tokens Semânticos (`@/view/theme`) |
| :--- | :--- | :--- |
| Alternativas do Versículo | `VersiculoOptionTile` *(novo)* | `option.bg.*`, `option.border.*`, `option.minHeight`, `option.radius`, `font.label`, `space.sm`, `space.lg` |
| Barra superior da Forca | `ExpressiveButton` (`outlined`) | `space.sm`, `space['2xl']`, `font.subtitle`, `font.caption`, `color.onSurface` |
| Card de feedback da Mímica | `View` (`wordCardHit` / `wordCardSkip`) | `card.bgSuccess`, `card.borderSuccess`, `card.bgHighlight`, `card.borderHighlight`, `card.radius`, `card.padding` |
| Margens e cards globais | `ScrollView`, cards de setup/equipes | `space.md` (`16 dp`), `card.radius` (`28 dp`), `card.padding` (`24 dp`) |
| Barra rápida do pódio | `EncounterPodium` | `font.tag` (`14 dp Bold`) em `Ver placar completo` e `Zerar` |
| Hierarquia de formulários e avisos | `ExpressiveTextField` e banners | `font.body` (`16 dp Regular`), `font.label` (`16 dp Bold`), `font.tag` (`14 dp Bold`), `font.title` (`24 dp ExtraBold`) |

---

## 5. Estratégia de Testes (`tests/`)

- `tests/tokens.test.ts`: validar `createTokens('light'|'dark', 'web')` com `weight: '400'` e novos tokens `card.bgSuccess`, `card.borderSuccess`, `card.bgHighlight`, `card.borderHighlight`.
- `tests/components/rootLayoutTransitions.test.tsx`: validar que `useFonts` carrega exclusivamente os 3 pesos usados (`400Regular`, `700Bold`, `800ExtraBold`).
- `tests/components/versiculoOptionTile.test.tsx`: testar renderização, acessibilidade, seleção e estado eliminado (`disabled`).
- `tests/components/encounterPodium.test.tsx`: validar igualdade de escala tipográfica na barra `quickStrip`.
- `tests/mocks/versiculoScreen.mock.test.tsx`: validar instrução A–D no setup e fluxo de jogo sem regressões.
- `tests/integration/quemSouEu.integration.test.tsx` / `tests/mocks/`: validar exibição da tag da equipe na fase `playing` do `Quem Sou Eu?`.
