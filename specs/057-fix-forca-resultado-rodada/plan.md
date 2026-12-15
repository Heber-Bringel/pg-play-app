# Plan 057 — Arquitetura MVVM e Design System

- **Issue vinculada:** `#168`
- **Constitution Check:** Aprovado (apenas `src/view/forca.tsx` e `tests/mocks/forcaScreen.mock.test.tsx`; 100% tokens `@/view/theme`; zero cores literais; zero alterações de regra de negócio).

## Mapeamento por Camada e Tokens
- **`src/view/forca.tsx`:**
  - `resultHeroCardWin` (`borderColor: color.success`) / `resultHeroCardLoss` (`borderColor: color.error`).
  - `centeredTagWrap` (`alignItems: 'center'`) para centralizar `ExpressiveTag`.
  - `resultWordTilesGroup`, `resultWordRow`, `resultWordTile` (`minWidth: space.xl + space.sm`, `height: component.key.size`, `borderRadius: radius.md`), `resultWordTileWin` (`color.success` / `color.onSuccess`), `resultWordTileLoss` (`color.errorContainer` / `color.error` / `color.onErrorContainer`).
  - `earnedPointsText` com `color: color.success`.
  - Remoção de `<ExpressiveTag label="Líder" tone="highlight" />` do `Placar Parcial`.
- **`tests/mocks/forcaScreen.mock.test.tsx`:**
  - Validação da renderização dos tiles da palavra revelada, da categoria separada e da ausência da tag `"Líder"` no `Placar Parcial`.
