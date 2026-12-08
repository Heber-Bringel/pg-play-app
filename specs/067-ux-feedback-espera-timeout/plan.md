# Plano Técnico: Feedback Progressivo de Espera e Timeout

- **Feature**: `067-ux-feedback-espera-timeout`
- **Spec**: `specs/067-ux-feedback-espera-timeout/spec.md`
- **Issue**: `#185`

---

## 1. Constitution Check

- [x] **Artigo I (SDD)**: Workspace criado via `npm run spec:new -- ux-feedback-espera-timeout`; `spec.md`, `plan.md` e `tasks.md` preenchidos antes de qualquer edição em `src/` ou `tests/`.
- [x] **Artigo II (MVVM 7 Camadas)**:
  - `model/` permanece 100% puro (zero imports externos);
  - `infra/` converte `AbortError` em `TimeoutError`;
  - `viewmodel/` encapsula temporizadores progressivos (`300 ms`, `4 s`), `requestSeq` e mensagens amigáveis;
  - `view/` apenas renderiza `ServerWaitBanner` usando tokens de `@/view/theme`.
- [x] **Artigo III (Design System)**: `ServerWaitBanner` compõe o `StatusBannerCard` existente (tons `warning`/`error`) com `ExpressiveButton`; nenhum estilo de banner novo.
- [x] **Artigo IV (Verificação)**: Testes unitários, de hook e de componente + `npm run check` obrigatórios antes do PR.
- [x] **Artigo V (Governança Git)**: Branch `feat/185-ux-feedback-espera-timeout`, commits convencionais e PR vinculando `Closes #185`.

---

## 2. Mapeamento nas 7 Camadas

### `src/model/`
- `src/model/errors.ts`:
  - Adicionar `'TIMEOUT'` ao union type `DomainErrorCode`.
  - Criar `export class TimeoutError extends DataSourceError` com `code: DomainErrorCode = 'TIMEOUT'`, mensagem padrão amigável e `cause?: unknown`.

### `src/infra/`
- `src/infra/services/cloudflareMultiplayerRoomService.ts`:
  - Ao capturar `AbortError` do `AbortController` (`requestTimeoutMs = 12000`), lançar `new TimeoutError(...)` em vez de `DataSourceError` genérico.
- `src/infra/datasources/helloAoVerseDataSource.ts`:
  - Ao capturar `AbortError` do `AbortController` (`5000 ms`) quando não houver *fallback* ou no tratamento de erro de timeout, lançar `new TimeoutError(...)` (preservando o *fallback* offline existente em `fetchChapter` quando `this.fallbackDataSource` estiver presente).

### `src/viewmodel/`
- `src/viewmodel/useProgressiveRequestViewModel.ts` *(novo)*:
  - Hook reutilizável para coordenar requisições assíncronas com:
    - Limiar de `300 ms` para exibir `isLoading` (evita *flash*);
    - Limiar de `4000 ms` para exibir `isSlow` (*"O servidor está demorando mais que o normal..."*);
    - Controle de `requestSeq` para descartar respostas/erros de requisições canceladas ou obsoletas;
    - Ação `cancel()` para abortar a espera na UI e limpar timers;
    - Armazenamento de última ação para suportar `retry()`.
- `src/viewmodel/useAdedonhaViewModel.ts`, `src/viewmodel/useCidadeDormeViewModel.ts`, `src/viewmodel/useDesenhoViewModel.ts`, `src/viewmodel/useVersiculoViewModel.ts`:
  - Integrar `useProgressiveRequest` nas ações de rede (entrar/criar sala, ações multiplayer, buscar versículo remoto), expondo `isSlow`, `onCancelRequest` e `onRetryRequest` (ou equivalente) nos `State`/`Actions`, além de mapear `TimeoutError` para mensagem amigável.

### `src/view/`
- `src/view/components/serverWaitBanner.tsx` *(novo)*:
  - Componente puro de UI que renderiza:
    - Estado `isSlow`: `StatusBannerCard` tom `warning` (título *"Aguardando o servidor"*) + `ExpressiveButton` **"Cancelar"** (opcional).
    - Estado `error`: `StatusBannerCard` tom `error` (título *"Não deu certo"*) + `ExpressiveButton` **"Tentar novamente"** (quando `onRetry` existir).
- `src/view/components/multiplayerEntrySection.tsx`:
  - Integrar `ServerWaitBanner` para exibir lentidão/cancelamento e erro com botão **"Tentar novamente"**.
- `src/view/adedonha.tsx`, `src/view/cidade-dorme.tsx`, `src/view/desenho.tsx`, `src/view/versiculo.tsx`:
  - Conectar as novas propriedades de lentidão, cancelamento e retry ao `MultiplayerEntrySection` / `ServerWaitBanner`.

### `src/app/`, `src/usecase/`, `src/di/`
- Sem alterações estruturais necessárias (rotas em `app/` permanecem finas).

---

## 3. Plano de Testes

- `tests/hooks/useProgressiveRequestViewModel.test.ts`:
  - Resposta `< 300 ms` não ativa `isLoading` nem `isSlow`;
  - Resposta entre `300 ms` e `4 s` ativa `isLoading` sem `isSlow`;
  - Espera `>= 4 s` ativa `isSlow`;
  - `cancel()` limpa `isLoading`/`isSlow` e descarta resposta tardia via `requestSeq`;
  - `retry()` reexecuta a última operação.
- `tests/components/serverWaitBanner.test.tsx`:
  - Renderiza banner de lentidão com botão **Cancelar** e dispara callback;
  - Renderiza banner de erro com botão **Tentar novamente** e dispara callback.
- `tests/unit/cloudflareMultiplayerRoomService.test.ts` e `tests/unit/friendlyErrorMessages.test.ts`:
  - Garante que abort por timeout lança `TimeoutError` (`code === 'TIMEOUT'`) e produz mensagem amigável.
- `tests/components/multiplayerEntryAndLobby.test.tsx`:
  - Garante exibição de banner de lentidão/erro com ações de cancelar e tentar novamente na entrada multiplayer.
