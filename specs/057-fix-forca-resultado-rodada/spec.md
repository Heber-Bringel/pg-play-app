# Spec 057 — Redesign da Tela de Resultado da Rodada (Jogo da Forca)

- **Issue vinculada:** `#168`
- **Branch:** `fix/forca-resultado-rodada`
- **Caso de Uso:** `UC05` — Arena do Jogo da Forca (`RF13–RF15`)
- **Protótipo aprovado:** Figma `pg-play-app` — Página `12 · Issue #168 · Forca · Resultado da Rodada (Protótipo)` (Opção C sem tags redundantes `"Líder"` e `"+40"`).

## Cenários (Dado / Quando / Então)
- **Cenário 1 (Vitória na rodada):** Dado que a equipe descobriu a palavra, quando a tela entra na fase `word-result`, então exibe o card herói com borda `color.success`, tag `"Palavra Descoberta!"` centralizada, a palavra revelada em tiles verdes (`color.success` / `color.onSuccess`), pontuação `+{earnedPoints} pts` em `color.success`, detalhamento sem separador órfão e a categoria em `ExpressiveTag` secundário centralizado.
- **Cenário 2 (Derrota na rodada):** Dado que as tentativas se esgotaram, quando entra em `word-result`, então exibe borda `color.error`, tag `"Tentativas Esgotadas"` centralizada, `HangmanFigure` completo (`0` tentativas), a palavra revelada em tiles de erro (`color.errorContainer` / `color.onErrorContainer`) e a categoria em `ExpressiveTag` centralizado.
- **Cenário 3 (Placar Parcial sem redundância):** Dado o card `Placar Parcial`, quando renderizado, então destaca o líder pela posição `1º` + fundo/borda `highlightContainer`/`borderLeader`, sem exibir as tags redundantes `"Líder"` nem `"+40"`.
