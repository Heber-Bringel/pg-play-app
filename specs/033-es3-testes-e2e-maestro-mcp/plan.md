# 🏗️ Plano de Implementação Técnica (`plan.md`): Suíte de Testes E2E com Maestro MCP (Issue #17 — ES3)

- **Branch:** `docs/033-es3-testes-e2e-maestro-mcp` (documentação da spec; a futura implementação seguirá em branch de trabalho vinculada à Issue `#17`)
- **Data:** 2026-12-01
- **Especificação de Origem:** `specs/033-es3-testes-e2e-maestro-mcp/spec.md`
- **Constituição de Referência:** `.specify/memory/constitution.md`

---

## 1. Resumo Técnico

A solução reescreve e valida os 3 fluxos E2E obrigatórios da **Issue #17** (`e2e/01-hub-e-cadastro-equipes.yaml`, `e2e/02-partida-quiz-ate-placar.yaml` e `e2e/03-partida-forca-e-reinicio.yaml`) utilizando o **MCP do Maestro** (`list_devices` → `inspect_screen` / `take_screenshot` → `run`). Para eliminar duplicação entre a execução **Mobile** (`appId: br.edu.ifpi.pgplay`, exigida no edital de ES3) e a execução **Web no Chromium** (dispositivo local disponível no MCP do Maestro contra Expo Web em `http://localhost:8081`), a lógica de interação de cada jornada será organizada em **subfluxos compartilhados** (`e2e/flows/`), invocados tanto pelos 3 entrypoints mobile em `e2e/` quanto pelos 3 entrypoints web em `e2e/web/`.

---

## 2. Verificação Constitucional (*Constitution Check*)

*GATE OBRIGATÓRIO: Todos os itens abaixo devem estar marcados antes de iniciar a implementação.*

- [x] **Artigo I (SDD)**: A especificação `spec.md` está completa e validada com os requisitos `RF-E2E-01` a `RF-E2E-06`, alinhada à Issue `#17` e às telas reais atuais.
- [x] **Artigo II (MVVM 7 Pastas)**: Nenhuma pasta nova será criada em `src/`. Os arquivos E2E residem exclusivamente em `e2e/`. Eventuais `testID` ou `accessibilityLabel` estritamente necessários para inspeção Maestro ficarão restritos a `src/view/components/` sem lógica de negócio.
- [x] **Artigo II (Rotas Finas e View Burra)**: Nenhuma alteração em `src/app/` ou na separação entre `View` e `ViewModel`.
- [x] **Artigo II (Vocabulário)**: Nenhuma introdução de termos proibidos (`Repository` ou `Connector`).
- [x] **Artigo III (Design System)**: Nenhuma cor literal ou alteração visual fora de `src/view/theme.ts`; os fluxos validam os componentes reais do `PG Play Expressive` via rótulos semânticos.
- [x] **Artigo IV (Testabilidade Offline)**: Os fluxos exercitam exclusivamente as modalidades **1 Celular** (`MemoryGameCatalogDataSource`, `MemoryIbgeForcaDataSource`, `AsyncStorageTeamDataSource` e `AsyncStorageMatchSettingsDataSource`), garantindo execução 100% determinística e offline sem dependência de Supabase.
- [x] **Artigo V (Governança Git)**: Commits convencionais (`docs(docs): ...`, `test(tests): ...`) vinculados à Issue `#17`.

---

## 3. Mapeamento de Arquivos (Estrutura `e2e/` e Possíveis Ajustes Mínimos em `src/view/`)

```text
e2e/
├─ 01-hub-e-cadastro-equipes.yaml           # Entrypoint Mobile (appId: br.edu.ifpi.pgplay) -> runFlow flows/01-hub-e-cadastro-equipes-steps.yaml
├─ 02-partida-quiz-ate-placar.yaml          # Entrypoint Mobile (appId: br.edu.ifpi.pgplay) -> runFlow flows/02-partida-quiz-ate-placar-steps.yaml
├─ 03-partida-forca-e-reinicio.yaml         # Entrypoint Mobile (appId: br.edu.ifpi.pgplay) -> runFlow flows/03-partida-forca-e-reinicio-steps.yaml
├─ flows/
│  ├─ 00-entrar-no-hub.yaml                 # Subfluxo comum: aguarda splash + toca em "Iniciar Jogos" + valida "Jogos do Encontro"
│  ├─ 01-hub-e-cadastro-equipes-steps.yaml  # Passos reais do Fluxo 01 (filtros, validação de erro, cadastro, retorno ao Hub)
│  ├─ 02-partida-quiz-ate-placar-steps.yaml # Passos reais do Fluxo 02 (chip 5 / 4 perguntas efetivas -> Quiz Concluído -> Ranking do Encontro)
│  └─ 03-partida-forca-e-reinicio-steps.yaml# Passos reais do Fluxo 03 (1 palavra/5 tentativas Forca -> Ranking -> Zerar Placar -> Hub)
└─ web/
   ├─ 01-hub-e-cadastro-equipes.yaml        # Entrypoint Web Chromium (url: http://localhost:8081) -> runFlow ../flows/01-...
   ├─ 02-partida-quiz-ate-placar.yaml       # Entrypoint Web Chromium (url: http://localhost:8081) -> runFlow ../flows/02-...
   └─ 03-partida-forca-e-reinicio.yaml      # Entrypoint Web Chromium (url: http://localhost:8081) -> runFlow ../flows/03-...
```

### Impacto em `src/` (Apenas se a inspeção `inspect_screen` indicar necessidade)
- `src/view/components/quizOption.tsx` e `src/view/components/letterKey.tsx`: verificar durante `inspect_screen` se o Maestro consegue selecionar alternativas `A–D` e letras `A–Z` de forma inequívoca. Caso haja ambiguidade no DOM/hierarquia (ex.: letra `"A"` colidindo com outros textos na tela), adicionar `testID` semântico (`quiz-option-${letter}`, `letter-key-${letter}`) mantendo intactos `accessibilityRole`, `accessibilityLabel` e o Design System.

---

## 4. Fluxo Operacional com o MCP do Maestro

1. **Subir o aplicativo em modo Web local**: iniciar `npx expo start --web --port 8081` (ou porta livre) em background como daemon de teste.
2. **Descoberta de dispositivo (`list_devices`)**: confirmar `device_id: "chromium"` (e informar o link do Maestro Viewer `http://127.0.0.1:9999/` ao usuário).
3. **Consulta de comandos (`cheat_sheet`)**: validar sintaxe de `extendedWaitUntil`, `repeat`, `runFlow` com `when`, `scrollUntilVisible` e `inputText` antes de finalizar os YAMLs.
4. **Inspeção real das telas (`inspect_screen` + `take_screenshot`)**: navegar tela a tela (`welcome` → `index` → `teams` → `quiz` → `forca` → `scoreboard`) e capturar os rótulos/IDs exatos renderizados na árvore de acessibilidade.
5. **Execução e depuração (`run`)**: rodar cada fluxo em `e2e/web/` com `device_id: "chromium"`, corrigindo qualquer seletor ou rolagem (`scrollUntilVisible`) até obter 3/3 fluxos verdes.
6. **Validação dos entrypoints Mobile (`e2e/*.yaml`)**: conferir que os 3 arquivos na raiz de `e2e/` referenciam corretamente `appId: br.edu.ifpi.pgplay`, `launchApp: { clearState: true }` e os mesmos subfluxos em `e2e/flows/`.

---

## 5. Inventário do Design System (`PG Play Expressive`) Exercitado nos Fluxos

| Elemento da Tela | Componente (`@/view/components/`) | Seletor Semântico Alvo no Maestro |
| :--- | :--- | :--- |
| Entrada no app | `WelcomeSplashOverlay` + `ExpressiveButton` | `extendedWaitUntil: { visible: "Iniciar Jogos" }` |
| Filtros do Hub | `ExpressiveChip` | `"1 Celular"`, `"Multi-Celular"`, `"Todos"` |
| Navegação inferior | `ShortNavigationBar` | `"Equipes"`, `"Placar"`, `"Início"` |
| Cadastro de Equipes | `ExpressiveTextField` + `ExpressiveButton` | `"Nome da Equipe"`, `"Adicionar Equipe"`, `"Escolher Jogo"` |
| Arena Quiz | `ExpressiveChip`, `ExpressiveButton`, `QuizOption` | `"5"`, `"Estou Pronto!"`, alternativa `A–D`, `"Próxima Pergunta"`, `"Ver Resultado"`, `"Ir para o Placar Final"` |
| Arena Forca | `ExpressiveChip`, `ExpressiveButton`, `LetterKey` | `"5"`, `"1"`, `"Estou Pronto!"`, teclas `A–Z`, `"Próxima Palavra"`, `"Ir para o Placar Final"` |
| Placar e Reinício | `ExpressiveButton` + `ConfirmModal` | `"Ranking do Encontro"`, `"Zerar Placar do PG"`, `"Confirmar e Zerar"`, `"Escolher Outro Jogo"` |

---

## 6. Estratégia de Verificação (`npm run check` + Maestro MCP)

- **Maestro MCP (`run`)**: executar os 3 fluxos E2E em `e2e/web/` contra o app real rodando em `chromium`, salvando evidência de execução bem-sucedida.
- **Qualidade e Harness (`npm run check`)**: garantir `0` violações no `check-arquitetura.mjs`, `check-design-system.mjs`, `tsc --noEmit` e `jest`.
- **Auditoria anti-flakiness**: verificar que nenhum arquivo em `e2e/` contém `sleep` fixo ou `optional: true` em asserções obrigatórias de resultado.
