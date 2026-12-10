# 🏗️ Plano de Implementação Técnica (`plan.md`): Sincronização Estrita e Ocultação da Letra Durante o Giro da Roleta na Adedonha

- **Branch:** `fix/196-adedonha-sincronia-letra-roleta`
- **Data:** 2026-12-08
- **Especificação de Origem:** `specs/074-fix-adedonha-sincronia-letra-roleta/spec.md`
- **Constituição de Referência:** `.specify/memory/constitution.md`

---

## 1. Resumo Técnico

Construindo sobre a roleta estilo caça-níquel entregue na Spec `070`, esta correção elimina todos os pontos de dessincronização e vazamento prematuro da letra sorteada na **Adedonha Bíblica (`UC08`)**. Na `useAdedonhaViewModel`, o listener `subscribeToRoom` passa a limpar `answers` em toda entrada de `lobby` (Rodadas `2+`) e a reconhecer `phase === 'roulette'` na inicialização de `roundKey`. Em `AdedonhaFillingSection`, o estado assíncrono `isRouletteAnimating` (que piscava a letra no 1º frame e ignorava `phase === 'roulette'`) é substituído por `revealedRoundKey` síncrono cobrindo `'roulette' | 'filling'`, ocultando a letra também nos `placeholder`/`helperText`/`errorText` e bloqueando edição até a letra pousar no selo. Em `AdedonhaLetterReel`, `buildAdedonhaReelSequence` recebe fallback determinístico de letras de passagem quando resta apenas uma letra disponível.

---

## 2. Verificação Constitucional (*Constitution Check*)

*GATE OBRIGATÓRIO: Todos os itens abaixo devem estar marcados antes de gerar o `tasks.md` ou iniciar código.*

- [x] **Artigo I (SDD)**: A especificação `spec.md` está completa e validada com os requisitos `UC08`, `RF21`, `RF22`, `RNF06`, `RNF08` e `RNF09`.
- [x] **Artigo II (MVVM 7 Pastas)**: Todos os arquivos alterados residem exclusivamente em `src/viewmodel/` e `src/view/components/` (além de `tests/`).
- [x] **Artigo II (Rotas Finas e View Burra)**: `AdedonhaFillingSection` e `AdedonhaLetterReel` permanecem componentes visuais puros (`export const`, props tipadas, zero acesso a `usecase`/`infra`/`expo-router`).
- [x] **Artigo II (Vocabulário)**: Nenhum arquivo, interface ou classe usa `Repository` ou `Connector`.
- [x] **Artigo III (Design System)**: Todos os estilos preservam os tokens existentes de `@/view/theme` via `useTheme()`.
- [x] **Artigo IV (Testabilidade Offline)**: Todos os cenários multi-cliente são verificados deterministicamente com `MemoryMultiplayerRoomService`, RNTL e `renderHook`.

---

## 3. Mapeamento de Arquivos nas 7 Camadas do MVVM

```text
src/
├─ model/                                             # Sem alteração estrutural
├─ infra/                                             # Sem alteração estrutural (contratos de spinAlphabetRoulette/openRoundFilling preservados)
├─ usecase/                                           # Sem alteração estrutural
├─ di/                                                # Sem alteração estrutural
├─ viewmodel/
│  └─ useAdedonhaViewModel.ts                         # Limpar answers em phase === 'lobby' (qualquer rodada) e unificar roundKey para 'roulette' | 'filling'
├─ view/
│  ├─ components/
│  │  ├─ adedonhaFillingSection.tsx                   # Derivação síncrona isLetterConcealed (revealedRoundKey !== roundKey), placeholders neutros e bloqueio de edição durante o giro
│  │  └─ adedonhaLetterReel.tsx                       # Fallback determinístico de pool visual quando restar <= 1 letra disponível
│  └─ adedonha.tsx                                    # Sem alteração estrutural
└─ app/
   └─ adedonha.tsx                                    # Rota fina de 2 linhas (inalterada)
```

---

## 4. Inventário do Design System (`PG Play Expressive`)

| Elemento da Tela | Componente (`@/view/components/`) | Tokens Semânticos / Componente (`@/view/theme`) |
| :--- | :--- | :--- |
| Modal de sorteio e fita de letras | `SafeModalContainer` (`variant="dialog"`), `AdedonhaLetterReel`, `AdedonhaLetterCelebration` | `semantic.color.scrim`, `semantic.space.container`, `semantic.motion.spring.spatial`, `semantic.motion.duration.medium` |
| Selo "LETRA ?" / "LETRA [X]" | `AdedonhaFillingSection` (badge de letra) | `semantic.color.action`, `semantic.color.onAction`, `semantic.radius.lg`, `semantic.font.title` |
| Campos de colunas neutralizados durante o giro | `ExpressiveTextField` (`editable={!isLetterConcealed}`) | `component.input.bg`, `component.input.border`, `semantic.color.onSurfaceMuted` |
| Botão Jumbo "ADEDONHA!" bloqueado durante o giro | `ExpressiveButton` (`variant="primaryJumbo"`, `disabled`) | `component.button.bgDisabled`, `component.button.minHeightJumbo` |

---

## 5. Estratégia de Testes (`tests/`)

- **Testes de Componentes com RNTL (`tests/components/adedonhaLetterReel.test.tsx`)**:
  - Verificar que durante o giro (`reduceMotion: false`, antes do término dos timers): o selo exibe `'?'`, nenhum campo contém `"Começa com D..."` ou `"Digite uma resposta iniciada por D"`, todos os `TextInput` têm `editable === false`, e após o término da celebração todos passam a exibir `'D'` e `editable === true`.
  - Testar transição de props `phase: 'roulette'` → `phase: 'filling'` com a mesma `roundKey` (`2:D`): zero flash de `'D'` no frame 0 e apenas 1 disparo de `onRouletteSpin`.
  - Testar `buildAdedonhaReelSequence` quando `availableLetters` contém apenas 1 letra (ou está vazio): fita determinística entre clientes com letras variadas de passagem e parada exata em `finalLetter`.
- **Testes de Hook (`tests/hooks/useAdedonhaViewModel.test.ts`)**:
  - Simular convidado preenchendo respostas na Rodada 1 (`Letra A`), recebendo `phase: 'lobby', currentRound: 2` e `phase: 'roulette', currentRound: 2, currentLetter: 'D'` → `answers` e `fieldErrors` ficam limpos desde a transição de rodada.
- **Compatibilidade com Suíte Existente**:
  - Manter 100% verdes `tests/mocks/adedonhaScreen.mock.test.tsx`, `tests/unit/adedonhaLetterReveal.test.ts` e `tests/components/adedonhaLetterCelebration.test.tsx`.
