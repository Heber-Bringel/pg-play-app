# 🏗️ Plano de Implementação Técnica (`plan.md`): Roleta da Adedonha como rolo deitado

- **Especificação:** `specs/070-adedonha-roleta-slot/spec.md` · **Issue:** `#209`

---

## 1. Resumo Técnico

Novo componente de apresentação `AdedonhaLetterReel` (rolo horizontal) usado pela `AdedonhaFillingSection` no início de cada rodada, no lugar do ciclo atual de 6 trocas. Mudanças de regra só no prazo da rodada (`ADEDONHA_LETTER_REVEAL_SECONDS` em `model`, aplicado no Worker e no `MemoryMultiplayerRoomService`; cronômetro limitado na ViewModel). Fora isso, a letra sorteada já vem em `AdedonhaRoom.currentLetter` e as letras da rodada já são expostas pela ViewModel (`availableLetters`).

## 2. Verificação Constitucional (*Constitution Check*)

- [x] **MVVM 7 camadas:** só `src/view/` (componente + seção) e repasse de prop já existente da ViewModel.
- [x] **View burra:** a animação é estado visual local (sem regra de negócio, sem `expo-router`, sem `try/catch`).
- [x] **Design System:** só tokens de `@/view/theme`; sem cores ou medidas literais.
- [x] **RNF09:** caminho sem animação com "Reduzir movimento".
- [x] **Protótipo Figma** feito antes do código (página 18).

## 3. Mapeamento de Arquivos nas 7 Camadas do MVVM

| Camada | Arquivo | Mudança |
| :--- | :--- | :--- |
| `src/view/components/` | `adedonhaLetterReel.tsx` *(novo)* | Rolo horizontal: faixa com 2 voltas das letras + letra final, `translateX` com `Animated.timing` (curva *emphasized decelerate*, `4 × motion.duration.long`) passando `space.lg` do ponto e trava com `Animated.spring` (`motion.spring.spatial`); peça central pulsa e chama `onSettled`. |
| `src/view/components/` | `adedonhaFillingSection.tsx` | Substitui o ciclo de 6 trocas por um **modal** *"Sorteando a letra..."* (`Modal` + `SafeModalContainer`) com o rolo; selo LETRA mostra `?` durante o sorteio e a letra "cai" (`translateY` + escala com mola) ao final; nova prop `availableLetters`. |
| `src/view/` | `adedonha.tsx` | Repassa `state.availableLetters` à seção de preenchimento. |

## 4. Inventário do Design System (`PG Play Expressive`)

| Token / Componente | Uso |
| :--- | :--- |
| `space.container` (56) / `space.sm` (8) | Peça do rolo e espaço entre peças (janela de 5 peças = 312 dp) |
| `radius.md`, `border.thin`, `color.outline`, `color.surfaceContainer`, `color.onSurface`, `font.title` | Peças |
| `border.focus` + `color.action` | Moldura central |
| `banner.info.*` (`actionContainer` / `action` / `onActionContainer`), `banner.radius` | Card *"Sorteando a letra..."* |
| `motion.duration.long`, `motion.duration.medium`, `motion.spring.spatial`, `motion.spring.effects` | Corrida, trava, pulso, entrada/saída e queda da letra |

## 5. Estratégia de Testes (`tests/`)

- `tests/components/adedonhaLetterReel.test.tsx`: sequência de peças (2 voltas + letra final, inclui a letra mesmo fora da lista), deslocamento final centrado, tokens de mola/curva, `onSettled`, "Reduzir movimento".
- `tests/components/adedonhaFillingSection*.test.tsx` (ou mocks da tela): card do sorteio aparece com o rolo e some ao terminar; selo LETRA com `?` durante o sorteio.
