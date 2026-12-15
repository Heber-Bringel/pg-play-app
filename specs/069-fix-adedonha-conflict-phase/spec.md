# 📋 Especificação de Correção (`spec.md`): fix-adedonha-conflict-phase

- **Branch:** `fix/069-adedonha-conflict-phase`
- **Criado em:** 2026-12-08
- **Status:** Aprovado
- **Caso(s) de Uso / Requisito(s):** `UC08` — Adedonha Bíblica (`RNF04`, `RNF06`)
- **Issue vinculada:** `#201`

---

## 1. Cenários de Usuário & Testes de Aceitação

### História de Usuário 1 — Mensagens de erro amigáveis e sem jargão técnico na Adedonha (Prioridade: P1)

Como jogador da **Adedonha Bíblica**, quero ver apenas mensagens claras e amigáveis quando o tempo de envio encerrar, sem códigos internos como `CONFLICT_PHASE`, e sem que o banner apareça enquanto o formulário ainda está aberto aceitando respostas ou reapareça em fases seguintes (`round_summary`).

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que o servidor ou serviço retorna um erro contendo `CONFLICT_PHASE` (ou `ConflictError` de envio encerrado), **Quando** o erro é tratado em `CloudflareMultiplayerRoomService` e `useAdedonhaViewModel`, **Então** a mensagem exposta ao usuário é `'O tempo de envio desta rodada acabou.'`, sem qualquer código `CONFLICT_PHASE`.
2. **Dado** que a sala muda de fase via `subscribeToRoom` (ex.: `stop_countdown` → `tally` / `round_summary` / `filling`), **Quando** a nova fase é recebida, **Então** o estado `error` residual da fase anterior é limpo automaticamente (`null`).
3. **Dado** que o jogador está na fase `filling` com o formulário ainda aberto (`secondsRemaining > 0`), **Quando** houver qualquer estado residual de envio encerrado, **Então** o banner de erro de envio encerrado não é exibido contraditoriamente no topo da tela.

---

## 2. Requisitos da Correção

- **`FIX-201-01`**: Sanitizar códigos internos em `SCREAMING_SNAKE_CASE` e mapear `CONFLICT_PHASE` para `'O tempo de envio desta rodada acabou.'` em `CloudflareMultiplayerRoomService` e `useAdedonhaViewModel`.
- **`FIX-201-02`**: Limpar `error` automaticamente na transição de fase em `useAdedonhaViewModel` e ignorar `ConflictError` redundante se a fase já avançou.
- **`FIX-201-03`**: Ocultar banner residual de envio encerrado enquanto `room.phase === 'filling'` e `secondsRemaining > 0` em `src/view/adedonha.tsx`.

---

## 3. Critérios de Sucesso

- **`CS-01`**: Testes de regressão em `tests/unit/cloudflareMultiplayerRoomService.test.ts`, `tests/hooks/useAdedonhaViewModel.test.ts` e `tests/mocks/adedonhaScreen.mock.test.tsx`.
- **`CS-02`**: `npm run check` aprovado com **0 violações**.
