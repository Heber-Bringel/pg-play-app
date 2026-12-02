# 🏗️ Plano de Implementação Técnica (`plan.md`): UC12 — Feed Dedicado de Palpites na Parte Inferior

- **Branch:** `feat/046-uc12-desenho-feed-palpites`
- **Data:** 2026-12-02
- **Status:** Rascunho — aguardando aprovação
- **Autor / Perfil:** Roger Pierre (`RogerPierre`)
- **Especificação de Origem:** `specs/046-uc12-desenho-feed-palpites/spec.md`
- **Issue vinculada:** `#125` (`v1.0.0 — Jogos em Sala Multiplayer (UC07–UC08)`)
- **Constituição de Referência:** `.specify/memory/constitution.md`
- **Ordem na série UC12:** `044 → 045 → 046 → 047`

---

## 1. Resumo Técnico

Refatoração apresentacional do feed de palpites do `Desenho Relâmpago` (`UC12`), substituindo o bloco simples `room.guesses.slice(-6)` em `src/view/desenho.tsx` pelo componente dedicado `DesenhoGuessFeed` (`src/view/components/desenhoGuessFeed.tsx`):
- `DesenhoGuessFeed` usa `FlatList` com altura máxima controlada (`guessFeed.maxHeight` em `src/view/theme.ts`), `nestedScrollEnabled`, estado vazio (*"Nenhum palpite ainda. Seja o primeiro!"*), alinhamento por autoria (próprio à direita vs outros à esquerda), variantes visuais `comum`, `acerto` e `quase` (preparada para `#126`), `accessibilityLiveRegion="polite"` no último item e auto-scroll (`scrollToEnd({ animated: !reduceMotion })`).
- Em `src/view/desenho.tsx`, posicionamos o feed logo acima do campo de palpite (para adivinhadores) dentro de `KeyboardAvoidingView` com `keyboardShouldPersistTaps="handled"`, e mantemos o feed compacto abaixo do quadro para o desenhista sem campo de envio.

---

## 2. Verificação Constitucional (*Constitution Check*)

*GATE OBRIGATÓRIO: Todos os itens abaixo devem estar verificados antes de iniciar `/speckit.implement`.*

- [ ] **Artigo I (SDD)**: `spec.md`, `plan.md` e `tasks.md` revisados e aprovados pelo usuário antes de editar `src/`.
- [ ] **Artigo II (MVVM 7 Pastas)**: Alterações restritas à camada `view` (`src/view/theme.ts`, `src/view/components/desenhoGuessFeed.tsx`, `src/view/desenho.tsx`). Nenhum import proibido em `src/view/components/`.
- [ ] **Artigo II (Rotas Finas e View Burra)**: `src/app/desenho.tsx` intocado; zero regras de negócio no componente de feed.
- [ ] **Artigo II (Vocabulário)**: Apenas nomenclatura canônica (sem `Repository`/`Connector`).
- [ ] **Artigo III (Design System — PENDÊNCIA ABERTA)**: Tokens `component.guessFeed.*` devem ser aprovados pelo usuário e registrados em `design-system/` antes de editar `src/view/theme.ts` (Regra 10).
- [ ] **Artigo IV (Testabilidade Offline)**: Cobertura via novos testes RNTL (`tests/components/desenhoGuessFeed.test.tsx`), `tests/tokens.test.ts` e `tests/mocks/desenhoScreen.mock.test.tsx`.

---

## 3. Mapeamento de Arquivos nas 7 Camadas do MVVM

```text
design-system/
├─ 02-tokens.md                                     # [PENDENTE APROVAÇÃO] Tokens component.guessFeed.* (maxHeight, bg, border, radius, bubble.*)
└─ 04-componentes/tela-de-desenho.md                # [PENDENTE APROVAÇÃO] Documentar DesenhoGuessFeed e suas variantes

src/
├─ model/                                           # [INALTERADO] DesenhoGuess já possui id, playerId, playerNickname, text, isCorrect, pointsAwarded, createdAt
├─ infra/                                           # [INALTERADO]
├─ usecase/                                         # [INALTERADO]
├─ di/                                              # [INALTERADO]
├─ viewmodel/                                       # [INALTERADO] useDesenhoViewModel já expõe room.guesses, currentPlayerId e reduceMotion
├─ view/
│  ├─ theme.ts                                      # [ALTERAR] Adicionar tokens component.guessFeed.* (superfície, altura máxima, espaçamento, raio e variantes comum/own/acerto/quase)
│  ├─ components/desenhoGuessFeed.tsx               # [CRIAR] FlatList dedicada com auto-scroll, estado vazio, alinhamento próprio vs colegas, variantes comum/acerto/quase e acessibilidade
│  └─ desenho.tsx                                   # [ALTERAR] Substituir room.guesses.slice(-6) por <DesenhoGuessFeed /> e envolver área de palpite com KeyboardAvoidingView
└─ app/
   └─ desenho.tsx                                   # [INALTERADO] Rota fina de 2 linhas
```

---

## 4. Inventário do Design System (`PG Play Expressive`)

| Elemento da Tela | Componente (`@/view/components/`) | Tokens Semânticos / Componente (`@/view/theme`) |
| :--- | :--- | :--- |
| Container do feed | `DesenhoGuessFeed` (`FlatList`) | `guessFeed.maxHeight`, `guessFeed.bg`, `guessFeed.border`, `guessFeed.radius`, `guessFeed.padding` *(pendentes de aprovação)* |
| Bolha de palpite comum (colegas / próprio) | `DesenhoGuessFeed` | `guessFeed.bubble.commonBg`, `guessFeed.bubble.ownBg`, `guessFeed.bubble.radius`, `semantic.font.body`, `semantic.font.caption` |
| Bolha de acerto (`RNF06` + `RNF11`) | `DesenhoGuessFeed` (ícone `check-circle`) | `guessFeed.bubble.successBg`, `guessFeed.bubble.successText`, `semantic.color.success` |
| Bolha de proximidade (preparada para `#126`) | `DesenhoGuessFeed` (ícone `fire` / `alert`) | `guessFeed.bubble.warningBg`, `guessFeed.bubble.warningText`, `banner.warning.*` |
| Campo de envio + teclado | `ExpressiveTextField`, `ExpressiveButton`, `KeyboardAvoidingView` | `input.*`, `button.jumbo.height`, `space.sm` |

---

## 5. Estratégia de Testes (`tests/`)

- **Tokens (`tests/tokens.test.ts`):** validar `component.guessFeed.*` nos temas claro e escuro.
- **Componente (`tests/components/desenhoGuessFeed.test.tsx` — CRIAR):**
  - Estado vazio (*"Nenhum palpite ainda. Seja o primeiro!"*).
  - Renderização de todos os palpites sem truncamento, alinhamento próprio vs colega.
  - Variante `acerto` com ícone + cor + texto `"acertou!"` sem exibir palavra secreta (`RNF11`).
  - Variante `quase` (via campo opcional preparado).
  - Auto-scroll `scrollToEnd` respeitando `reduceMotion={false}` vs `reduceMotion={true}`.
  - Presença de `accessibilityLiveRegion="polite"` no último item.
- **Tela (`tests/mocks/desenhoScreen.mock.test.tsx`):** verificar renderização do `DesenhoGuessFeed` para Adivinhador (acima do campo de palpite) e Desenhista (abaixo do quadro, sem campo), além da remoção do limite de 6 itens.
