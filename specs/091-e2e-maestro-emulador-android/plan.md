# 🏗️ Plano de Implementação Técnica (`plan.md`): Atualização dos Testes E2E Maestro para Emulador do Android Studio e Separação Web (Metro)

- **Branch:** `test/091-e2e-maestro-emulador-android`
- **Data:** 2026-12-14
- **Especificação de Origem:** `specs/091-e2e-maestro-emulador-android/spec.md`
- **Constituição de Referência:** `.specify/memory/constitution.md`

---

## 1. Resumo Técnico

A atualização reorganiza e moderniza os **3 fluxos E2E existentes** em `e2e/` (sem criar novos fluxos de negócio) para operarem nativamente no **Emulador do Android Studio** (`appId: br.pgplay.app`) e manterem uma trilha **Web com Metro** (`http://localhost:8081/`) totalmente isolada em `e2e/web/`. Serão adicionados arquivos `config.yaml` do Maestro (`e2e/config.yaml` e `e2e/web/config.yaml`) e scripts dedicados em `package.json` (`e2e:android` e `e2e:web`), além da atualização de comandos Maestro (`scrollUntilVisible`, `hideKeyboard`, `waitForAnimationToEnd`, bootstrap compatível com APK Release e `expo-dev-client`) e de seletores semânticos compatíveis com a fusão de `accessibilityLabel` do `UIAutomator` no Android.

---

## 2. Verificação Constitucional (*Constitution Check*)

*GATE OBRIGATÓRIO: Todos os itens abaixo devem estar marcados antes de iniciar a implementação.*

- [x] **Artigo I (SDD)**: A especificação `spec.md` está completa, vinculada aos casos de uso `UC00`–`UC06` / `RF01`–`RF31` e aguarda aprovação humana antes da implementação.
- [x] **Artigo II (MVVM 7 Pastas)**: Nenhuma pasta será criada nem alterada dentro de `src/`. Toda a modificação concentra-se em `e2e/`, `package.json` e documentação (`README.md`, `docs/`).
- [x] **Artigo II (Rotas Finas e View Burra)**: Nenhuma alteração em `src/app/`, `src/view/` ou `src/viewmodel/`.
- [x] **Artigo II (Vocabulário)**: Nenhum uso de `Repository` ou `Connector`.
- [x] **Artigo III (Design System)**: Nenhuma alteração em tokens ou componentes de `src/view/theme.ts` e `src/view/components/`; os testes validam os rótulos semânticos reais do `PG Play Expressive`.
- [x] **Artigo IV (Testabilidade Offline e Qualidade)**: Os 3 fluxos continuam 100% offline/locais (`Memory*DataSource` + `AsyncStorage*DataSource`), e `npm run check` permanece como portão obrigatório com 0 violações.
- [x] **Artigo V (Governança Git)**: Commits convencionais (`docs(docs): ...`, `test(tests): ...`, `chore(harness): ...`) vinculados à pasta `specs/091-e2e-maestro-emulador-android/`.

---

## 3. Mapeamento de Arquivos (Zero Impacto nas 7 Camadas de `src/`)

Nenhum arquivo de `src/` precisa ser criado ou alterado por padrão (eventual ajuste pontual de `testID` em `src/view/` só ocorrerá caso `inspect_screen` no emulador Android comprove ambiguidade intransponível, sem tocar lógica ou estilos).

```text
e2e/
├─ config.yaml                              # [NOVO] Workspace Maestro Android Emulator: flows: [01-*, 02-*, 03-*], includeTags: [android]
├─ 01-hub-e-cadastro-equipes.yaml           # [MODIFICAR] Entrypoint Emulador Android (appId: br.pgplay.app, tags: [android, emulator])
├─ 02-partida-quiz-ate-placar.yaml          # [MODIFICAR] Entrypoint Emulador Android (appId: br.pgplay.app, tags: [android, emulator])
├─ 03-partida-forca-e-reinicio.yaml         # [MODIFICAR] Entrypoint Emulador Android (appId: br.pgplay.app, tags: [android, emulator])
├─ flows/
│  ├─ 00-inicializar-android.yaml           # [NOVO - Subfluxo interno] launchApp(clearState: true) + suporte opcional a expo-dev-client/Metro (10.0.2.2:8081)
│  ├─ 00-rolar-ate-visivel.yaml             # [NOVO - Subfluxo interno] scrollUntilVisible no Android + swipe iterativo em ScrollView aninhado na Web
│  ├─ 00-entrar-no-hub.yaml                 # [MODIFICAR] Aguarda WelcomeSplashOverlay + Lobby ("Boas-vindas ao PG!" / "Iniciar Jogos") -> "Jogos do Encontro"
│  ├─ 01-hub-e-cadastro-equipes-steps.yaml  # [MODIFICAR] Seletores UIAutomator/Web, hideKeyboard no Android, nome ASCII neutro e scrollUntilVisible
│  ├─ 02-partida-quiz-ate-placar-steps.yaml # [MODIFICAR] "Regras da Partida", chip "5( perguntas)?", "Pergunta .*/4.*", scrollUntilVisible e modal
│  └─ 03-partida-forca-e-reinicio-steps.yaml# [MODIFICAR] Chips "5( tentativas...)?" / "1( palavra...)?", LetterKey A-Z e scrollUntilVisible no Placar
└─ web/
   ├─ config.yaml                           # [NOVO] Workspace Maestro Web Metro: flows: [01-*, 02-*, 03-*], includeTags: [web]
   ├─ 01-hub-e-cadastro-equipes.yaml        # [MODIFICAR] Entrypoint Web Metro (url: http://localhost:8081/, tags: [web, metro])
   ├─ 02-partida-quiz-ate-placar.yaml       # [MODIFICAR] Entrypoint Web Metro (url: http://localhost:8081/, tags: [web, metro])
   └─ 03-partida-forca-e-reinicio.yaml      # [MODIFICAR] Entrypoint Web Metro (url: http://localhost:8081/, tags: [web, metro])

package.json                                # [MODIFICAR] Adicionar scripts separados "e2e:android" e "e2e:web"
README.md                                   # [MODIFICAR] Documentar execução separada (Emulador Android Studio vs Web com Metro)
docs/harness/06-testes-e-qualidade-es3.md   # [MODIFICAR] Registrar separação entre e2e/ (Emulador Android) e e2e/web/ (Web Metro)
```

---

## 4. Tabela de Atualização de Comandos Maestro e Seletores (`PG Play Expressive`)

| Tela / Componente (`@/view/`) | Comando / Seletor Antigo | Comando / Seletor Atualizado (Maestro) | Motivo Técnico (Android Studio Emulator + Web Metro) |
| :--- | :--- | :--- | :--- |
| **Entrypoint Web (`e2e/web/*`)** | `openLink: http://localhost:8081/welcome` | `openLink: http://localhost:8081/` | Spec `082` moveu o Lobby do Encontro para `/` e removeu `/welcome`. |
| **Entrypoint Android (`e2e/*`)** | `launchApp: { clearState: true }` direto | `runFlow: flows/00-inicializar-android.yaml` (`launchApp` + suporte `expo-dev-client` se ativo) | Suporta tanto APK standalone/release quanto *Development Build* conectado ao Metro (`10.0.2.2:8081`). |
| **Hub — Chips (`ExpressiveChip`)** | `tapOn: "1 Celular"` / `"Multi-Celular"` / `"Todos"` | `tapOn: "(Filtrar por )?1 Celular"` (e equivalentes) | No Android `UIAutomator`, `Pressable` com `accessibilityLabel="Filtrar por 1 Celular"` oculta o texto filho `"1 Celular"`. |
| **Hub — Cards (`GameCard`)** | `assertVisible: "Mímica Expressiva"` / `tapOn: "Quiz Relâmpago"` | `assertVisible: "Mímica Expressiva.*"` / `tapOn: "Quiz Relâmpago.*"` | `GameCard` define `accessibilityLabel="${title}. ${playersTag}. ${description}"` no `Pressable` acessível. |
| **Barra Inferior (`ShortNavigationBar`)** | `tapOn: "Equipes"` | `tapOn: "(Ir para )?Equipes"` | `NavTabButton` define `accessibilityLabel="Ir para Equipes"` no `Pressable` (`role="tab"`). |
| **Equipes — Teclado (`ExpressiveTextField`)** | `inputText` → `tapOn: "Adicionar Equipe"` direto | `inputText` → `runFlow (when platform: Android): [hideKeyboard]` → `tapOn: "Adicionar Equipe"` | No emulador Android (`softwareKeyboardLayoutMode: "resize"`), o teclado virtual encobre botões inferiores. |
| **Equipes — Nome Cadastrado** | `inputText: "Atletas de Cristo"` | `inputText: "Equipe Relampago"` *(ASCII e tematicamente neutro)* | Compatível com `inputText` Android (sem acentos Unicode) e com a neutralidade temática da Spec `084`/`088`. |
| **Quiz — Cabeçalho de Regras** | `assertVisible: "Parâmetros da Partida"` | `assertVisible: "Regras da Partida"` | Sincronizado com `src/view/quiz.tsx`. |
| **Quiz — Chip de Quantidade** | `tapOn: { text: "5", below: "Quantidade de perguntas" }` | `tapOn: { text: "5( perguntas)?", below: "Quantidade de perguntas" }` | `ExpressiveChip` no Quiz usa `accessibilityLabel="5 perguntas"`. |
| **Quiz — Card da Pergunta (`QuizQuestionCard`)** | `visible: "Pergunta .*/4"` | `visible: "Pergunta .*/4.*"` | `QuizQuestionCard` tem `accessible` e `accessibilityLabel="Pergunta X/4. ${question}"`. |
| **Forca — Chips de Setup (`ForcaSetupSection`)** | `text: "5"` e `text: "1"` | `text: "5( tentativas por palavra)?"` e `text: "1( palavra por equipe)?"` | `ExpressiveChip` na Forca usa `accessibilityLabel` descritivo completo. |
| **Rolagens em `ScrollView`** | `swipe: { start: "50%, 70%", end: "50%, 20%" }` | `scrollUntilVisible` no Android (`direction: DOWN/UP`, `centerElement: true`) + fallback Web | Evita falhas por variação de resolução/densidade (`dpi`) entre AVDs do Android Studio. |

---

## 5. Estratégia de Execução e Validação

1. **Validação no Emulador do Android Studio**:
   - Com o AVD do Android Studio iniciado e `br.pgplay.app` instalado, verificar `list_devices` / `inspect_screen` via Maestro MCP (ou CLI `maestro test e2e/`).
   - Executar `npm run e2e:android` (`maestro test e2e/`) e comprovar que apenas os 3 fluxos Android rodam e passam (`3/3`).
2. **Validação Web com Metro**:
   - Iniciar Metro Web (`npx expo start --web --port 8081`).
   - Executar `npm run e2e:web` (`maestro test e2e/web/`) via Maestro (`chromium`) e comprovar que apenas os 3 fluxos Web rodam e passam (`3/3`).
3. **Verificação do Harness MVVM**:
   - Executar `npm run check` garantindo `0` violações arquiteturais, de Design System, TypeScript e Jest.
