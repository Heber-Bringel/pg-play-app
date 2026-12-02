# ✅ Lista de Tarefas (`tasks.md`): UC12 — Aviso de Proximidade nos Palpites Estilo Gartic ("É quase isso!")

- **Input:** `specs/047-uc12-desenho-palpite-proximo/spec.md` e `specs/047-uc12-desenho-palpite-proximo/plan.md`
- **Issue vinculada:** `#126`
- **Branch sugerida:** `feat/047-uc12-desenho-palpite-proximo`
- **Ordem de Execução Obrigatória:** De dentro para fora (`model` → `infra` / `supabase` → `usecase` → `di` → `tests` → `viewmodel` → `view` → `app`)
- **Receitas do Harness:** `/speckit`, `/nova-funcionalidade`, `/nova-tela`, `/commit-e-pr`

> **⚠️ Human Checkpoint:** **Aguardar aprovação humana deste `tasks.md` antes de iniciar qualquer edição em `src/` ou `supabase/`.**

---

## Fase 1: Domínio Puro (`src/model/`)
*Objetivo: Evoluir os contratos e entidades de palpite mantendo RNF11.*

- [ ] **T001** Atualizar `DesenhoGuess` em `src/model/entities/multiplayerSession.ts` adicionando `isClose: boolean`
- [ ] **T002** Atualizar `SubmitDesenhoGuessResult` em `src/model/services/iMultiplayerRoomService.ts` adicionando `isClose: boolean`

---

## Fase 2: Infraestrutura Offline/Memória e Migração Supabase (`src/infra/` e `supabase/migrations/`)
*Objetivo: Avaliar proximidade com Damerau-Levenshtein OSA, retornar `isClose` e mascarar texto próximo no feed público (`RNF11`).*

- [ ] **T003** Atualizar `src/infra/services/memoryMultiplayerRoomService.ts`:
  - Implementar helper privado equivalente de proximidade OSA (sem importar `usecase/`)
  - Retornar `isClose` em `submitDesenhoGuess` sem marcar `isCorrect` nem bloquear novas tentativas
  - Gravar `text: 'Quase lá!'` e `isClose: true` em `DesenhoGuess` quando próximo (anti-spoiler)
- [ ] **T004** Criar `supabase/migrations/009_desenho_close_guess.sql`:
  - Adicionar `is_close boolean not null default false` em `public.desenho_guesses`
  - Criar funções `plpgsql` `public.desenho_osa_distance(text, text)` e `public.desenho_guess_is_close(text, text)`
  - Recriar `public.desenho_submit_guess` (a partir da `007_desenho_multiplayer.sql`) retornando `'isClose'` no JSONB e gravando `guess_text = 'Quase lá!'` + `is_close = true` *(aplicar no projeto remoto apenas após autorização explícita do usuário)*
- [ ] **T005** Atualizar `src/infra/services/supabaseMultiplayerRoomService.ts` mapeando `is_close` em `DesenhoGuess` e `payload.isClose` em `SubmitDesenhoGuessResult`

---

## Fase 3: Caso de Uso e Injeção de Dependências (`src/usecase/` e `src/di/`)
*Objetivo: Disponibilizar função pura e testável de avaliação de proximidade na regra de negócio.*

- [ ] **T006** Exportar função pura `evaluateDesenhoGuessProximity(guess: string, secret: string): 'exact' | 'close' | 'miss'` em `src/usecase/desenhoUseCases.ts` (regras: normalização sem acentos/espaços, Damerau-Levenshtein OSA, `L <= 3` nunca `close`, `4–6` distância `1`, `>= 7` distância `<= 2`, plural `+s`/`+es` para `L >= 4`, palpite `< 3` chars nunca `close`) *(verificar `src/di/container.ts`: sem alterações)*

---

## Fase 4: Testes Unitários da Regra de Negócio e Infra (`tests/`)
*Objetivo: Validar algoritmo OSA, anti-spoiler e mapeamentos antes da UI.*

- [ ] **T007** Criar `tests/unit/desenhoGuessProximity.test.ts` cobrindo: acerto exato, 1 letra de diferença (`4–6` e `>= 7`), 2 letras em palavras longas, transposição adjacente, plural (`+s`/`+es`), acentuação/espaços, palavras curtas (`<= 3` letras) e palpites `< 3` chars sem falso positivo, e palavras totalmente diferentes
- [ ] **T008** Atualizar `tests/unit/desenhoUseCases.test.ts` e `tests/unit/supabaseMultiplayerRoomService.desenho.test.ts` cobrindo `isClose`, mascaramento `"Quase lá!"` e manutenção de `currentSecretWord = null` para adivinhadores

---

## Fase 5: Apresentação — ViewModel, Componente e Tela (`src/viewmodel/`, `src/view/`)
*Objetivo: Exibir o aviso semântico privado e o marcador mascarado no feed.*

- [ ] **T009** Atualizar `src/viewmodel/useDesenhoViewModel.ts`: expor `guessFeedbackTone: 'success' | 'warning' | 'info' | null` e, ao receber `result.isClose === true`, definir `guessFeedback = 'É quase isso! Você está muito perto.'` e `guessFeedbackTone = 'warning'`, mantendo envio liberado
- [ ] **T010** Atualizar `src/view/components/desenhoGuessFeed.tsx` e `src/view/desenho.tsx`:
  - Conectar `guess.isClose` à variante `quase` no `DesenhoGuessFeed` exibindo `"🔥 [Jogador] está quase lá!"`
  - Exibir banner de feedback na área de palpite com `banner.warning.*` (cor + ícone + texto, `RNF06`) e `accessibilityLiveRegion="polite"` *(manter `src/app/desenho.tsx` como rota fina de 2 linhas)*
- [ ] **T011** Atualizar `tests/hooks/useDesenhoViewModel.test.ts`, `tests/components/desenhoGuessFeed.test.tsx` e `tests/mocks/desenhoScreen.mock.test.tsx` cobrindo o fluxo `"É quase isso!"`, `banner.warning.*` e feed sem spoiler

---

## Fase 6: Verificação Arquitetural e Pull Request
*Objetivo: Garantir 0 violações antes de abrir PR.*

- [ ] **T012** Executar `npm run check` (`check-arquitetura.mjs`, `check-design-system.mjs`, `tsc --noEmit` e `jest`) e confirmar **0 violações**
- [ ] **T013** Realizar commits convencionais e abrir Pull Request vinculado a `Closes #126` seguindo `/commit-e-pr`
