# ✅ Lista de Tarefas (`tasks.md`): Suíte de Testes E2E com Maestro MCP (Issue #17 — ES3)

- **Input:** `specs/033-es3-testes-e2e-maestro-mcp/spec.md` e `specs/033-es3-testes-e2e-maestro-mcp/plan.md`
- **Ordem de Execução Obrigatória:** Preparação do ambiente Maestro MCP → Inspeção real de telas → Ajustes mínimos de testabilidade (se necessários) → Subfluxos e Entrypoints (Web + Mobile) → Execução e validação ao vivo → `npm run check` e PR
- **Receitas do Harness:** `/revisar-arquitetura`, `/commit-e-pr`

---

## Fase 1: Preparação do Ambiente e Inspeção via MCP do Maestro
*Objetivo: Subir o app Expo Web localmente e inspecionar a árvore de acessibilidade real com o MCP do Maestro.*

- [ ] **T001** Iniciar o servidor Expo Web (`npx expo start --web --port 8081`) e confirmar disponibilidade do dispositivo `chromium` via `list_devices` do MCP do Maestro
- [ ] **T002** Consultar `cheat_sheet` do MCP do Maestro para confirmar a sintaxe exata de `extendedWaitUntil`, `repeat`, `runFlow` (`when`), `scrollUntilVisible` e `inputText`
- [ ] **T003** Executar `inspect_screen` e `take_screenshot` nas telas `WelcomeScreen`, `HubScreen`, `TeamsScreen`, `QuizScreen`, `ForcaScreen` e `ScoreboardScreen` para mapear seletores semânticos exatos

---

## Fase 2: Ajustes Mínimos de Testabilidade (Condicional à Inspeção)
*Objetivo: Garantir seletores inequívocos apenas onde a inspeção `inspect_screen` revelar ambiguidade.*

- [ ] **T004** Caso `inspect_screen` aponte ambiguidade na seleção de alternativas (`QuizOption`) ou teclas (`LetterKey`), adicionar `testID` semântico em `src/view/components/quizOption.tsx` e/ou `src/view/components/letterKey.tsx` sem alterar lógica ou tokens visuais

---

## Fase 3: Implementação dos Subfluxos Compartilhados e Entrypoints (`e2e/`)
*Objetivo: Estruturar os 3 fluxos E2E reais sem `optional: true` mascarando resultados nem `sleep` fixo.*

- [ ] **T005** Criar `e2e/flows/00-entrar-no-hub.yaml` aguardando o término do `WelcomeSplashOverlay` via `extendedWaitUntil` e navegando para `"Jogos do Encontro"`
- [ ] **T006** Implementar `e2e/flows/01-hub-e-cadastro-equipes-steps.yaml` cobrindo filtros de modalidade no Hub, erro de validação em nome curto na tela de Equipes, cadastro de `"Atletas de Cristo"` e retorno ao Hub
- [ ] **T007** Implementar `e2e/flows/02-partida-quiz-ate-placar-steps.yaml` cobrindo partida completa do Quiz Relâmpago (chip `5` / `4` perguntas efetivas via `planQuizMatch` com 2 equipes) até `"Quiz Relâmpago Concluído!"` e `"Ranking do Encontro"`
- [ ] **T008** Implementar `e2e/flows/03-partida-forca-e-reinicio-steps.yaml` cobrindo partida do Jogo da Forca (`1` palavra, `5` tentativas), chegada ao `"Ranking do Encontro"`, confirmação do modal `"Zerar o placar do PG?"` e retorno ao Hub
- [ ] **T009** Atualizar os 3 entrypoints Mobile oficiais (`e2e/01-hub-e-cadastro-equipes.yaml`, `e2e/02-partida-quiz-ate-placar.yaml`, `e2e/03-partida-forca-e-reinicio.yaml`) com `appId: br.edu.ifpi.pgplay` e `launchApp: { clearState: true }` apontando para `e2e/flows/`
- [ ] **T010** Criar os 3 entrypoints Web (`e2e/web/01-hub-e-cadastro-equipes.yaml`, `e2e/web/02-partida-quiz-ate-placar.yaml`, `e2e/web/03-partida-forca-e-reinicio.yaml`) com `url: http://localhost:8081` apontando para `e2e/flows/`

---

## Fase 4: Execução Ao Vivo no MCP do Maestro e Validação Final
*Objetivo: Provar que os 3 fluxos executam com sucesso ponta a ponta e manter 0 violações no Harness.*

- [ ] **T011** Executar os 3 fluxos em `e2e/web/` via ferramenta `run` do MCP do Maestro (`device_id: "chromium"`), corrigindo seletores ou rolagens até atingir **3/3 PASSED**
- [ ] **T012** Capturar screenshots finais de evidência (`take_screenshot`) e encerrar o servidor Expo Web de teste
- [ ] **T013** Executar `npm run check` (`check-arquitetura.mjs && check-design-system.mjs && tsc --noEmit && jest`) confirmando **0 violações e 0 erros**
- [ ] **T014** Realizar commits convencionais (`docs(docs): ...` e `test(tests): ...`) e preparar o Pull Request vinculando à Issue `#17` (`/commit-e-pr`)
