# 📋 Especificação de Correção (`spec.md`): fix-desenho-palpite-tempo-esgotado

- **Branch:** `fix/068-desenho-palpite-tempo-esgotado`
- **Criado em:** 2026-12-08
- **Status:** Aprovado
- **Caso(s) de Uso / Requisito(s):** `UC12` — Desenho Relâmpago (`RNF04`, `RNF07`)
- **Issue vinculada:** `#197`

---

## 1. Cenários de Usuário & Testes de Aceitação

### História de Usuário 1 — Bloqueio de palpites após o fim do tempo (Prioridade: P1)

Como jogador tentando adivinhar no **Desenho Relâmpago**, quero que o campo de palpite e o botão de envio fiquem claramente desabilitados assim que o cronômetro do turno zerar (`00:00`), e que nenhum palpite enviado após o tempo esgotado seja registrado ou pontuado.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que a sala está na fase `drawing` e o cronômetro chega a `0` (`secondsRemaining === 0`), **Quando** a tela é renderizada, **Então** `ExpressiveTextField` e `ExpressiveButton` no dock de palpites ficam desabilitados (`disabled={true}`), com texto informativo de `"Tempo Esgotado"`.
2. **Dado** que o jogador tenta enviar um palpite com `secondsRemaining <= 0` ou após `phaseEndsAt` expirado, **Quando** `handleSubmitGuess` ou o serviço/engine processa a chamada, **Então** o envio é bloqueado e nenhum palpite é registrado na sala.

---

## 2. Requisitos da Correção

- **`FIX-197-01`**: Desabilitar `ExpressiveTextField` e `ExpressiveButton` no `guessDock` de `src/view/desenho.tsx` quando `secondsRemaining <= 0` na fase `drawing`.
- **`FIX-197-02`**: Bloquear `handleChangeGuessDraft` e `handleSubmitGuess` em `src/viewmodel/useDesenhoViewModel.ts` quando o turno expirou (`secondsRemaining <= 0` ou `phaseEndsAt` no passado).
- **`FIX-197-03`**: Rejeitar palpites após `phaseEndsAt` em `MemoryMultiplayerRoomService.submitDesenhoGuess` e `submitDesenhoGuessState` (`desenhoEngine.ts`).

---

## 3. Critérios de Sucesso

- **`CS-01`**: Testes de regressão em `tests/` cobrindo View, ViewModel, MemoryService e Cloudflare Engine.
- **`CS-02`**: `npm run check` aprovado com **0 violações**.
