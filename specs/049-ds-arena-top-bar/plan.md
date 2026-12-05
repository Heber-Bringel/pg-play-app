# 🏗️ Plano de Implementação Técnica (`plan.md`): ArenaTopBar e Auditoria do Design System

- **Branch:** `feat/049-ds-arena-top-bar`
- **Data:** 2026-12-04
- **Especificação de Origem:** `specs/049-ds-arena-top-bar/spec.md`
- **Constituição de Referência:** `.specify/memory/constitution.md`

---

## 1. Resumo Técnico

A solução cria o componente compartilhado `ArenaTopBar` em `src/view/components/arenaTopBar.tsx` (Padrão 5, layout flexível sem `position: 'absolute'`, `rightSlotFlexible` quando não há título central e `rightSpacer` simétrico quando há título sem `rightSlot`), adiciona truncamento seguro em `ExpressiveTag`, extrai `VersiculoOptionTile` para `src/view/components/versiculoOptionTile.tsx`, aplica `ArenaTopBar` no topo do `ScrollView` das arenas roláveis (e fixa em palcos sem rolagem de `quem-sou-eu.tsx`), corrige as violações de bordas semânticas diretas (`mimica.tsx`, `quem-sou-eu.tsx`) e margens laterais (`index.tsx`, `teams.tsx`, `scoreboard.tsx`, `welcome.tsx`, `versiculo.tsx`), unifica os títulos/textos de ranking para `"Ranking do Encontro"` e documenta o Padrão 5 e os novos componentes em `design-system/`. Sobre a `ShortNavigationBar`, manteve-se `"Início"` → `/` (Hub de Jogos) conforme `design-system/04-componentes/barra-de-navegacao.md`, pois `/welcome` é restrita ao Cold Start. Toda a alteração fica contida na camada `src/view/`, `design-system/`, `specs/` e `tests/`, mantendo intactas as camadas `model`, `infra`, `usecase`, `di`, `viewmodel` e `app`.

---

## 2. Verificação Constitucional (*Constitution Check*)

- [x] **Artigo I (SDD)**: A especificação `spec.md` está completa com cenários e requisitos da Issue `#138` e auditoria das 13 telas.
- [x] **Artigo II (MVVM 7 Pastas)**: Todos os arquivos planejados residem exclusivamente em `src/view/` e `tests/`.
- [x] **Artigo II (Rotas Finas e View Burra)**: Nenhuma regra de negócio, `expo-router`, `try/catch` ou acesso a `usecase`/`infra`/`di` em `src/view/`.
- [x] **Artigo II (Vocabulário)**: Nenhuma alteração viola o vocabulário canônico.
- [x] **Artigo III (Design System)**: Todos os estilos consomem exclusivamente tokens via `useTheme()` de `@/view/theme` e componentes de `@/view/components/`.
- [x] **Artigo IV (Testabilidade Offline)**: Cobertura em Jest/RNTL para `ArenaTopBar`, `ShortNavigationBar`, `EncounterPodium`, `WelcomeScreen` e `ForcaScreen`.

---

## 3. Mapeamento de Arquivos nas 7 Camadas do MVVM

```text
src/
└─ view/
   ├─ components/
   │  ├─ arenaTopBar.tsx              # Novo componente compartilhado (Padrão 5)
   │  ├─ versiculoOptionTile.tsx      # Extraído de versiculo.tsx (elimina aviso DS)
   │  ├─ encounterPodium.tsx          # Título unificado "Ranking do Encontro"
   │  ├─ multiplayerEntrySection.tsx  # Adota ArenaTopBar ("Voltar" + ExpressiveTag)
   │  └─ shortNavigationBar.tsx       # Revisado contra barra-de-navegacao.md
   ├─ forca.tsx                       # Adota ArenaTopBar (remove position: 'absolute')
   ├─ mimica.tsx                      # Adota ArenaTopBar + corrige borderColor de banner/card
   ├─ quiz.tsx                        # Adota ArenaTopBar (pass-turn e playing)
   ├─ versiculo.tsx                   # Adota ArenaTopBar, VersiculoOptionTile e space.md
   ├─ quem-sou-eu.tsx                 # Adota ArenaTopBar + corrige borderColor de banner/card
   ├─ termometro.tsx                  # Adota ArenaTopBar
   ├─ cidade-dorme.tsx                # Adota ArenaTopBar
   ├─ adedonha.tsx                    # Adota ArenaTopBar
   ├─ desenho.tsx                     # Adota ArenaTopBar
   ├─ welcome.tsx                     # Título "Ranking do Encontro" + paddingHorizontal space.md
   ├─ index.tsx                       # paddingHorizontal space.md
   ├─ teams.tsx                       # paddingHorizontal space.md
   └─ scoreboard.tsx                  # paddingHorizontal space.md
```

---

## 4. Inventário do Design System (`PG Play Expressive`)

| Elemento da Tela | Componente (`@/view/components/`) | Tokens Semânticos / Componente (`@/view/theme`) |
| :--- | :--- | :--- |
| Botão Sair/Voltar na arena | `ExpressiveButton` (`variant="outlined"`, `icon="arrow-left"`) | `button.minHeight` (`space['2xl']` = 48 dp), `button.radius`, `color.outline` |
| Título e subtítulo central (`ArenaTopBar`) | `Text` (`numberOfLines={1}`, `ellipsizeMode="tail"`) | `font.subtitle`, `font.caption`, `color.onSurface`, `color.onSurfaceMuted`, `typography.maxScale` |
| Espaçamento do cabeçalho | `ArenaTopBar` | `space.sm`, `space.xs`, `space['2xl']` |
| Opção de lacuna do Versículo | `VersiculoOptionTile` | `option.bg.*`, `option.border.*`, `option.minHeight`, `radius.md`, `color.action` |
| Bordas de feedback (Mímica / Quem Sou Eu) | Cards de feedback | `banner.success.border`, `card.borderLeader` |
| Margens laterais das telas | Containers `ScrollView` / `root` | `space.md` (`16 dp`) |
| Barra de navegação global | `ShortNavigationBar` | `navBar.bg`, `navBar.borderTop`, `navBar.indicatorBg`, `navBar.itemMinHeight` |

---

## 5. Estratégia de Testes (`tests/`)

- `tests/components/arenaTopBar.test.tsx`: testes unitários/RNTL de renderização, variantes `"Sair"`/`"Voltar"`, título longo truncado sem `position: 'absolute'`, `rightSpacer` simétrico não-acessível, `rightSlotFlexible` sem título central e temas `light`/`dark`.
- `tests/components/expressiveTag.test.tsx`: cobertura de `flexShrink: 1`, `numberOfLines={1}` e `ellipsizeMode="tail"`.
- `tests/components/versiculoOptionTile.test.tsx`: cobertura dedicada de `VersiculoOptionTile` (estados padrão, `isSelected`, `isEliminated`, `themeMode="dark"` e `maxFontSizeMultiplier`).
- `tests/mocks/forcaScreen.mock.test.tsx`: teste de nome de equipe longo na fase `playing` garantindo truncamento no `ArenaTopBar` sem sobreposição, botões acessíveis e tipagem estrita sem `any`.
- `tests/components/encounterPodium.test.tsx` e `tests/mocks/welcomeScreen.mock.test.tsx`: atualização das asserções para `"Ranking do Encontro"`.
- `tests/components/shortNavigationBar.test.tsx`: cobertura de `accessibilityRole="tablist"` e `themeMode="dark"`.
