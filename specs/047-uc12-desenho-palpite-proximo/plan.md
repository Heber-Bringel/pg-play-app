# 🏗️ Plano de Implementação Técnica (`plan.md`): UC12 — Aviso de Proximidade nos Palpites Estilo Gartic ("É quase isso!")

- **Branch:** `feat/047-uc12-desenho-palpite-proximo`
- **Data:** 2026-12-02
- **Status:** Rascunho — aguardando aprovação
- **Autor / Perfil:** Roger Pierre (`RogerPierre`)
- **Especificação de Origem:** `specs/047-uc12-desenho-palpite-proximo/spec.md`
- **Issue vinculada:** `#126` (`v1.0.0 — Jogos em Sala Multiplayer (UC07–UC08)`)
- **Constituição de Referência:** `.specify/memory/constitution.md`
- **Ordem na série UC12:** `044 → 045 → 046 → 047`

---

## 1. Resumo Técnico

Implementação de ponta a ponta da detecção de palpite próximo (*"É quase isso!"*) no `Desenho Relâmpago` (`UC12`), seguindo estritamente as 7 camadas do MVVM + migração SQL no Supabase:
- **Model (`src/model/`):** adicionar `isClose: boolean` em `DesenhoGuess` (`multiplayerSession.ts`) e `SubmitDesenhoGuessResult` (`iMultiplayerRoomService.ts`).
- **UseCase (`src/usecase/`):** exportar função pura `evaluateDesenhoGuessProximity(guess, secret): 'exact' | 'close' | 'miss'` em `src/usecase/desenhoUseCases.ts` usando normalização sem acentos/espaços, regras de plural (`+s`/`+es`) e distância Damerau-Levenshtein OSA com limiares por comprimento (`L <= 3` nunca próximo; `4–6` distância `1`; `>= 7` distância `<= 2`; palpite `< 3` chars nunca próximo).
- **Infra (`src/infra/` + `supabase/migrations/`):**
  - `MemoryMultiplayerRoomService`: replicar a função pura localmente (já que `infra` não importa `usecase`), retornar `isClose` e mascarar o texto no feed público como `"Quase lá!"` quando `isClose === true` (`RNF11`).
  - `supabase/migrations/009_desenho_close_guess.sql`: adicionar coluna `is_close` em `desenho_guesses`, criar `desenho_osa_distance` / `desenho_guess_is_close` em `plpgsql` e atualizar `desenho_submit_guess` (baseada na `007_desenho_multiplayer.sql`) retornando `isClose` e mascarando `guess_text = 'Quase lá!'`.
  - `SupabaseMultiplayerRoomService`: mapear `g.is_close` em `DesenhoGuess` e `payload.isClose` em `SubmitDesenhoGuessResult`.
- **Apresentação (`src/viewmodel/`, `src/view/`):** `useDesenhoViewModel` expõe `guessFeedbackTone` (`'success' | 'warning' | 'info'`) e define `"É quase isso! Você está muito perto."` quando `result.isClose === true`; `src/view/desenho.tsx` exibe o banner semântico `banner.warning.*` com ícone + cor + texto e `accessibilityLiveRegion="polite"`, enquanto o `DesenhoGuessFeed` exibe `"🔥 [Jogador] está quase lá!"`.

---

## 2. Verificação Constitucional (*Constitution Check*)

*GATE OBRIGATÓRIO: Todos os itens abaixo devem estar verificados antes de iniciar `/speckit.implement`.*

- [ ] **Artigo I (SDD)**: `spec.md`, `plan.md` e `tasks.md` revisados e aprovados pelo usuário antes de editar `src/` ou `supabase/`.
- [ ] **Artigo II (MVVM 7 Pastas)**: Todas as alterações em `src/` respeitam as 7 camadas canônicas e suas regras de importação (`infra` não importa `usecase`).
- [ ] **Artigo II (Rotas Finas e View Burra)**: `src/app/desenho.tsx` intocado; cálculo de proximidade fora da View/ViewModel.
- [ ] **Artigo II (Vocabulário)**: Apenas `DataSource` e `Service`.
- [ ] **Artigo III (Design System)**: Reutiliza `banner.warning.*`, `banner.info.*`, `banner.success.*` já existentes em `src/view/theme.ts` e a variante `quase` do `DesenhoGuessFeed` (`specs/046-uc12-desenho-feed-palpites/`).
- [ ] **Artigo IV (Testabilidade Offline)**: `MemoryMultiplayerRoomService` implementa integralmente o comportamento sem rede nos testes Jest.

---

## 3. Mapeamento de Arquivos nas 7 Camadas do MVVM

Ordem estrita de dentro para fora:

```text
supabase/
└─ migrations/
   └─ 009_desenho_close_guess.sql                   # [CRIAR] Coluna is_close em desenho_guesses + funções plpgsql OSA + RPC desenho_submit_guess atualizada

src/
├─ model/
│  ├─ entities/multiplayerSession.ts                # [ALTERAR] Adicionar isClose: boolean em DesenhoGuess
│  └─ services/iMultiplayerRoomService.ts           # [ALTERAR] Adicionar isClose: boolean em SubmitDesenhoGuessResult
├─ infra/
│  ├─ services/memoryMultiplayerRoomService.ts      # [ALTERAR] Calcular proximidade OSA offline, mascarar texto como "Quase lá!" e retornar isClose
│  └─ services/supabaseMultiplayerRoomService.ts    # [ALTERAR] Ler is_close em desenho_guesses e isClose do retorno de desenho_submit_guess
├─ usecase/
│  └─ desenhoUseCases.ts                            # [ALTERAR] Exportar função pura evaluateDesenhoGuessProximity(guess, secret)
├─ di/
│  └─ container.ts                                  # [INALTERADO]
├─ viewmodel/
│  └─ useDesenhoViewModel.ts                        # [ALTERAR] Adicionar guessFeedbackTone ('success' | 'warning' | 'info') e tratar result.isClose sem bloquear tentativas
├─ view/
│  ├─ components/desenhoGuessFeed.tsx               # [ALTERAR/INTEGRAR] Conectar guess.isClose à variante visual 'quase' ("🔥 [Jogador] está quase lá!")
│  └─ desenho.tsx                                   # [ALTERAR] Renderizar banner de proximidade com banner.warning.* (cor + ícone + texto) e accessibilityLiveRegion="polite"
└─ app/
   └─ desenho.tsx                                   # [INALTERADO] Rota fina de 2 linhas
```

*(Nota: o banner de feedback em `src/view/desenho.tsx` usa tokens `banner.warning.*` já existentes em `src/view/theme.ts`; a aplicação da migração `009` no Supabase remoto só ocorrerá mediante autorização do usuário.)*

---

## 4. Inventário do Design System (`PG Play Expressive`)

| Elemento da Tela | Componente (`@/view/components/`) | Tokens Semânticos / Componente (`@/view/theme`) |
| :--- | :--- | :--- |
| Banner de proximidade (*"É quase isso!"*) | Banner inline com `MaterialCommunityIcons` + `Text` | `banner.warning.bg`, `banner.warning.border`, `banner.warning.text`, `semantic.radius.md`, `semantic.space.md` |
| Banner informativo/erro de palpite | Banner inline | `banner.info.*`, `banner.success.*` |
| Item quase-exato no feed público | `DesenhoGuessFeed` (variante `quase`) | `guessFeed.bubble.warningBg`, `guessFeed.bubble.warningText` *(definidos na Spec `046`)* |

---

## 5. Estratégia de Testes (`tests/`)

- **Unitários de Proximidade (`tests/unit/desenhoGuessProximity.test.ts` — CRIAR):**
  - Acerto exato (com/sem acento e espaços).
  - 1 letra de diferença em palavras de `4–6` letras e `1–2` letras em `>= 7` letras.
  - Transposição adjacente (ex.: `"giraaf"` vs `"girafa"`).
  - Plural (`+s` / `+es` em ambas as direções, ex.: `"flores"` vs `"flor"`).
  - Palavras curtas (`L <= 3`, ex.: `"sol"` vs `"sal"`) e palpites `< 3` chars retornando `'miss'` (sem falso positivo).
  - Palavras totalmente diferentes retornando `'miss'`.
- **Unitários de Serviço e UseCase (`tests/unit/desenhoUseCases.test.ts`, `tests/unit/supabaseMultiplayerRoomService.desenho.test.ts`):**
  - `MemoryMultiplayerRoomService.submitDesenhoGuess` retornando `isClose: true`, `isCorrect: false`, `pointsAwarded: 0`, gravando `"Quase lá!"` sem bloquear nova tentativa.
  - `SupabaseMultiplayerRoomService` mapeando `is_close` e `isClose`.
- **Hook (`tests/hooks/useDesenhoViewModel.test.ts`):**
  - Receber `isClose: true` atualiza `guessFeedback` para *"É quase isso! Você está muito perto."* e `guessFeedbackTone === 'warning'`, mantendo `hasGuessedCurrentTurn === false`.
- **Tela (`tests/mocks/desenhoScreen.mock.test.tsx`):**
  - Exibição do banner `warning` (cor + ícone + texto + `accessibilityLiveRegion="polite"`) e exibição mascarada no `DesenhoGuessFeed`.
