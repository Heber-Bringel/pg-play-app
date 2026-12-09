# 📋 Especificação de Correção (`spec.md`): fix-cidade-dorme-texto-apuracao

- **Branch:** `fix/070-cidade-dorme-texto-apuracao`
- **Criado em:** 2026-12-08
- **Status:** Aprovado
- **Caso(s) de Uso / Requisito(s):** `UC07` — Cidade Dorme (`RNF04`, `RNF06`)
- **Issue vinculada:** `#199`

---

## 1. Cenários de Usuário & Testes de Aceitação

### História de Usuário 1 — Texto real e informativo na apuração de votos do Cidade Dorme (Prioridade: P1)

Como jogador do **Cidade Dorme**, quero que o subtítulo da apuração de votos (`day_result`) descreva com exatidão o que aconteceu — distinguindo empate (com os nomes empatados) de maioria em Pular Voto, e informando quantos jogadores não votaram (sem revelar em quem votaram).

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que houve empate 1 a 1 entre Davi e Bruno, `skipCount === 0` e 3 de 5 jogadores não votaram, **Quando** a apuração é exibida, **Então** o texto informa `"Houve empate entre Davi e Bruno (1 voto cada). 3 de 5 jogadores não votaram."`, sem mencionar Pular Voto.
2. **Dado** que a maioria escolheu Pular Voto (`skipCount > maxPlayerVotes`), **Quando** a apuração é exibida, **Então** o texto informa a maioria em Pular Voto (sem mencionar empate).
3. **Dado** que houve empate entre um jogador e Pular Voto, **Quando** a apuração é exibida, **Então** o texto informa o empate incluindo `Pular Voto`.
4. **Dado** que um jogador foi eliminado com votação parcial, **Quando** a apuração é exibida, **Então** informa a eliminação e quantos jogadores não votaram.

---

## 2. Requisitos da Correção

- **`FIX-199-01`**: Exportar `formatCidadeDormeVoteOutcome` e expor `voteOutcomeSummary` em `useCidadeDormeViewModel.ts`.
- **`FIX-199-02`**: Passar `voteOutcomeSummary` de `src/view/cidade-dorme.tsx` para `CidadeDormeDaySection` e remover a frase genérica `"Houve empate ou maioria em Pular Voto na cidade."`.
- **`FIX-199-03`**: Cobrir empate, maioria em Pular Voto, votação parcial e zero votos em `tests/`.
