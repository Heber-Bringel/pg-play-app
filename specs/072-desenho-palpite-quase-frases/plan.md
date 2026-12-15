# Plano: 072 — Palpite do Desenho com "Quase" para Frases

## 1. Constitution Check

| Regra | Como é atendida |
| :--- | :--- |
| Regras de negócio no Use Case | `evaluateDesenhoGuessProximity` (caso de uso) é a regra documentada e testada. O Worker é o árbitro online porque só ele conhece a palavra secreta; o serviço em memória replica a regra para o modo offline. Um teste único roda os mesmos casos nas três cópias. |
| View só renderiza | A tela só troca o ícone conforme o `guessFeedbackTone` que a ViewModel já entrega. |
| Infra não importa usecase | O serviço em memória mantém sua cópia local da regra (padrão já existente). |
| Tokens do Design System | Sem tokens novos: reutiliza `banner.info`, `banner.warning`, `banner.success` e `semantic.icon.sm`. |

## 2. Arquivos por camada

| Camada | Arquivo | Mudança |
| :--- | :--- | :--- |
| Worker | `cloudflare/realtime-signaling/src/roomTypes.ts` | `normalizeText` sem espaços no acerto; `isCloseGuess` com palavras principais |
| Worker | `cloudflare/realtime-signaling/src/desenhoEngine.ts` | Acerto compara texto compactado |
| infra | `src/infra/services/memoryMultiplayerRoomService.ts` | Mesma normalização e mesma regra de "quase" |
| usecase | `src/usecase/desenhoUseCases.ts` | `evaluateDesenhoGuessProximity` com palavras principais, remoção de pontuação e artigo inicial ignorado |
| usecase | `src/usecase/iGameFeedbackUseCases.ts`, `src/usecase/gameFeedbackUseCases.ts` | `AnswerOutcome` com `close`: toque curto, sem som |
| viewmodel | `src/viewmodel/useDesenhoViewModel.ts` | Texto do erro: "Não é isso. Tente outro palpite!" e vibração por resultado do palpite |
| view | `src/view/components/desenhoGuessFeedbackBanner.tsx` (novo) | Retorno do palpite com mola M3 Expressive e acento por tipo |
| view | `src/view/components/desenhoGuessFeed.tsx` | Entrada com mola só das bolhas novas |
| view | `src/view/desenho.tsx` | Usa o componente novo (ícone `close-circle-outline` no erro) e remove os estilos antigos do aviso |
| tests | `tests/unit/desenhoPalpiteFrases.test.ts` | Gabarito da regra (frases e artigo inicial) no caso de uso e no Worker; partidas no Worker e no serviço em memória |
| tests | `tests/unit/gameFeedbackUseCases.test.ts` | Vibração do "quase" |
| tests | `tests/hooks/useDesenhoViewModel.test.ts`, componente da tela | Textos e ícones dos três retornos |

## 3. Design System

- `banner.info` (erro de palpite, tom informativo, não de falha técnica), `banner.warning` ("quase"), `banner.success` (acerto).
- Ícones `MaterialCommunityIcons`: `close-circle-outline` (erro), `fire` (quase), `check-circle` (acerto).
- Movimento: `motion.spring.spatial` (posição, escala e acentos), `motion.spring.effects` (opacidade), `motion.scale.pressed`/`pressedSubtle`/`rest` e `useReduceMotion`.
- Protótipo: página **20 · Issue #200** no Figma.

## 4. Riscos

- O Worker publicado continua com a regra antiga até alguém rodar `cd cloudflare/realtime-signaling && npm run deploy`.
