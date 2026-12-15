# 🏗️ Plano de Implementação Técnica (`plan.md`): Remover Textos Técnicos, Jargões e Nomes Padrões da Interface

- **Branch:** `feat/060-ux-remover-textos-tecnicos-interface`
- **Data:** 2026-12-05
- **Especificação de Origem:** `specs/060-ux-remover-textos-tecnicos-interface/spec.md`
- **Constituição de Referência:** `.specify/memory/constitution.md`

---

## 1. Resumo Técnico

A intervenção percorre as camadas de domínio (`model/errors.ts`), infraestrutura (`infra/services` e `infra/datasources`), apresentação (`viewmodel/`, `view/components/`, `view/`) e testes (`tests/`) para eliminar vazamento de detalhes internos de provedores/armazenamento e substituir termos de desenvolvimento por linguagem acolhedora de usuário final. Os erros técnicos passam a ser encapsulados em `DomainError` com código semântico (mantendo detalhe técnico apenas em `cause`/`__DEV__`), enquanto as ViewModels mapeiam falhas para orientações claras de recuperação e as Views/Componentes padronizam títulos, placeholders e o termo único `Moderador`.

---

## 2. Verificação Constitucional (*Constitution Check*)

- [x] **Artigo I (SDD)**: A especificação `spec.md` cobre todos os arquivos e critérios das Issues `#153` e `#157`.
- [x] **Artigo II (MVVM 7 Pastas)**: Alterações restritas às pastas permitidas (`model`, `infra`, `viewmodel`, `view`) e `tests/`.
- [x] **Artigo II (Rotas Finas e View Burra)**: Views continuam sem `try/catch`, sem `fetch` e sem acesso direto a `infra`/`usecase`.
- [x] **Artigo II (Vocabulário)**: Nenhum uso de `Repository` ou `Connector`.
- [x] **Artigo III (Design System)**: Nenhuma cor literal ou quebra de tokens; ajustes apenas textuais e de `accessibilityLabel` preservando componentes `@/view/components/`.
- [x] **Artigo IV (Tipagem Estrita e Testabilidade Offline)**: Sem uso de `any`; testes de regressão em `tests/` garantem ausência de jargões técnicos em modo offline/mockado.

---

## 3. Mapeamento de Arquivos nas 7 Camadas do MVVM

```text
src/
├─ model/
│  └─ errors.ts                                          # Padronização de códigos semânticos e cause opcional em DomainError / AuthError / DataSourceError / ConflictError / ValidationError
├─ infra/
│  ├─ services/
│  │  ├─ supabaseMultiplayerRoomService.ts               # Remover Supabase/Cloudflare/RPC/sessão anônima e error.message cru; usar mensagens amigáveis
│  │  └─ memoryMultiplayerRoomService.ts                 # Trocar "Submissão não encontrada" -> "Resposta não encontrada" e revisar mensagens
│  └─ datasources/
│     ├─ helloAoVerseDataSource.ts                       # Remover "API da Bíblia" e status HTTP da mensagem amigável
│     ├─ memoryVerseDataSource.ts                        # Remover "em memória" da mensagem de erro
│     ├─ asyncStorageTeamDataSource.ts                   # Remover err.message cru e "do/no armazenamento"
│     ├─ asyncStorageSoundPreferenceDataSource.ts        # Remover "do/no armazenamento"
│     ├─ asyncStorageThemePreferenceDataSource.ts        # Remover "do/no armazenamento"
│     └─ memoryGameCatalogDataSource.ts                  # Trocar "banco de palavras/perguntas" por linguagem natural
├─ viewmodel/
│  ├─ useAdedonhaViewModel.ts                            # Tradução amigável de DomainError + "sala de demonstração" -> "partida de exemplo"
│  ├─ useCidadeDormeViewModel.ts                         # Tradução amigável de DomainError com orientação acionável
│  ├─ useDesenhoViewModel.ts                             # Tradução amigável de DomainError + "sala de demonstração" -> "partida de exemplo"
│  └─ useQuizViewModel.ts                                # Trocar "banco de Quiz" por linguagem natural e revisar erros
└─ view/
   ├─ components/
   │  ├─ arenaTopBar.tsx                                 # Revisar exitLabel ('Início' se substituir 'Hub')
   │  ├─ multiplayerEntrySection.tsx                     # "Online"/"Prática Local", accessibilityLabel natural, "Jogar Partida de Exemplo", placeholders neutros
   │  ├─ adedonhaLobbySection.tsx                        # "Parâmetros" -> "Configurações"/"Regras da Partida", "Lobby" -> "Sala", "Anfitrião" -> "Moderador"
   │  ├─ adedonhaSummarySection.tsx                      # "Voltar ao Hub de Jogos" -> "Voltar aos Jogos" / "Voltar ao Início"
   │  ├─ cidadeDormeLobbySection.tsx                     # "Parâmetros"/"Lobby"/"Anfitrião" -> linguagem amigável e "Moderador"
   │  ├─ cidadeDormeDaySection.tsx                       # "Voltar ao Hub" -> "Voltar aos Jogos" / "Voltar ao Início"
   │  ├─ desenhoLobbySection.tsx                         # "Lobby Multiplayer"/"Parâmetros" -> "Sala de Espera"/"Configurações"
   │  └─ desenhoPodiumSection.tsx                        # "Voltar ao Hub" -> "Voltar aos Jogos" / "Voltar ao Início"
   ├─ index.tsx                                          # Remover "Hub" de textos visíveis/carregamento/erro
   ├─ adedonha.tsx                                       # Placeholders neutros, demoButtonLabel amigável, "Hub"/"Lobby"/"Parâmetros"
   ├─ cidade-dorme.tsx                                   # Placeholders neutros, "Hub"/"Lobby"/"Parâmetros"
   ├─ desenho.tsx                                        # Placeholders neutros, demoButtonLabel amigável, "Hub"/"Lobby"/"Anfitrião"
   ├─ mimica.tsx                                         # "Parâmetros da Partida" -> "Regras da Partida" / "Configurações da Partida"
   ├─ quiz.tsx                                           # "Parâmetros da Partida" -> "Regras da Partida" / "Configurações da Partida"
   ├─ quem-sou-eu.tsx                                    # "Hub" -> "Início" / "Jogos"
   ├─ versiculo.tsx                                      # "Hub" -> "Início" / "Jogos"
   └─ termometro.tsx                                     # "Hub" -> "Início" / "Jogos"
```

---

## 4. Inventário do Design System (`PG Play Expressive`)

| Elemento da Tela | Componente (`@/view/components/`) | Tokens Semânticos (`@/view/theme`) |
| :--- | :--- | :--- |
| Tag de status Online / Prática Local | `ExpressiveTag` (`tone="action"`) | `color.actionContainer`, `color.onActionContainer` |
| Banner de erro amigável | Banner com `MaterialCommunityIcons` | `component.banner.error.bg`, `component.banner.error.text`, `component.banner.error.border` |
| Campos de apelido e código PIN | `ExpressiveTextField` | `color.onSurfaceMuted`, `color.borderFocus` |
| Barra superior com saída segura | `ArenaTopBar` | `color.onSurface`, `space.md` |

---

## 5. Estratégia de Testes (`tests/`)

- **Testes Unitários e de Hooks (`tests/unit/`, `tests/hooks/`)**:
  - Validar que erros lançados por `SupabaseMultiplayerRoomService`, `MemoryMultiplayerRoomService`, `HelloAoVerseDataSource`, `MemoryVerseDataSource`, `AsyncStorage*DataSource`, `MemoryGameCatalogDataSource` e tratados pelas ViewModels não contêm termos técnicos (`supabase`, `cloudflare`, `rpc`, `anon`, `api`, `em memória`, `armazenamento`, `stack`, códigos HTTP crus).
- **Testes de Componentes, Mocks e Integração**:
  - Atualizar asserções de texto e `accessibilityLabel` em:
    - `tests/components/multiplayerEntryAndLobby.test.tsx`
    - `tests/integration/desenho.integration.test.tsx`
    - `tests/mocks/adedonhaScreen.mock.test.tsx`
    - `tests/mocks/cidadeDormeScreen.mock.test.tsx`
    - `tests/mocks/desenhoScreen.mock.test.tsx`
- **Portão de Qualidade**:
  - Executar `npm run check` com 0 violações.
