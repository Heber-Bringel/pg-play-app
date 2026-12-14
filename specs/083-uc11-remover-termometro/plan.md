# 🏗️ Plano de Implementação Técnica (`plan.md`): Remoção do Termômetro de Pedidos (`UC11`)

- **Branch:** `refactor/239-remover-termometro` (a partir da `develop`)
- **Data:** 2026-12-14
- **Especificação de Origem:** `specs/083-uc11-remover-termometro/spec.md`
- **Constituição de Referência:** `.specify/memory/constitution.md`
- **Issue:** `#239`

---

## 1. Resumo Técnico

Remoção de código, sem lógica nova. O Termômetro é isolado: só o `container.ts` e o catálogo o referenciam, e todos os componentes e hooks de View que ele usa têm outros consumidores. O único item sem uso após a remoção é a variante `thermometer` do `ExpressiveTimer`, mantida por decisão da issue.

---

## 2. Verificação Constitucional (*Constitution Check*)

- [x] **Artigo I (SDD)**: `spec.md` completo; implementação só após aprovação humana do `tasks.md`.
- [x] **Artigo II (MVVM)**: nenhuma pasta nova; `src/app/termometro.tsx` e `src/view/termometro.tsx` saem juntos, mantendo o espelhamento 1:1.
- [x] **Artigo III (Design System)**: nenhum token ou componente criado, alterado ou removido; só a redação da documentação muda.
- [x] **Artigo IV (Qualidade)**: testes do jogo removidos com ele; teste de ausência adicionado ao catálogo.
- [x] **Artigo V (Governança)**: commits por camada e PR para `develop` com `Closes #239`.

---

## 3. Mapeamento de Arquivos

```text
src/
├─ model/entities/
│  ├─ termometro.ts                        # REMOVER
│  └─ minigame.ts                          # tirar '/termometro' e 'thermometer-lines'
├─ infra/datasources/
│  └─ memoryGameCatalogDataSource.ts       # tirar a entrada 'termometro'
├─ usecase/
│  ├─ iTermometroUseCases.ts               # REMOVER
│  └─ termometroUseCases.ts                # REMOVER
├─ di/container.ts                         # tirar 2 imports e o export termometroUseCases
├─ viewmodel/useTermometroViewModel.ts     # REMOVER
├─ view/termometro.tsx                     # REMOVER
└─ app/termometro.tsx                      # REMOVER

tests/
├─ hooks/useTermometroViewModel.test.ts    # REMOVER
├─ unit/termometroUseCases.test.ts         # REMOVER
├─ mocks/termometroScreen.mock.test.tsx    # REMOVER
├─ unit/pgPlayUseCases.hub.test.ts         # 9 -> 8 jogos; título do teste; ausência na busca
├─ hooks/useHubViewModel.test.ts           # 9 -> 8 jogos; 6 -> 5 em 1 celular
├─ unit/siteIntegrity.test.ts              # tirar da lista; título do teste
└─ components.test.tsx                     # só a descrição: tirar "(UC11, RF39)"

docs/
├─ requisitos/requisitos-e-casos-de-uso-pg-play.md  # UC11, RF38–RF40, RNF12, ator, diagrama, matriz; versão 1.5.0
└─ jogos/
   ├─ termometro-de-pedidos.md             # REMOVER
   └─ README.md                            # tirar a seção "Dinâmica de Encerramento"

design-system/                             # só redação, sem mudar valores
├─ README.md                               # tirar "dinâmicas de encerramento"
├─ 02-tokens.md                            # color.action: "preenchimento tranquilo do cronômetro"
├─ 03-fundamentos.md                       # sem mudança: cita a variante, não o jogo
└─ 04-componentes/                         # cronometro-expressivo, fundo-ludico, modal-confirmacao

site/
├─ index.html                              # meta description, "9 jogos" -> "8", marquee (2x), chip, card
├─ privacidade.html                        # resumo e seção 2; versão 1.4 e nova data
├─ termos.html                             # seção 4; versão 1.3 e nova data
└─ assets/screens/termometro.webp          # REMOVER

specs/019-uc11-termometro-de-pedidos/spec.md  # nota de supersessão
```

`design-system/CHANGELOG.md` e `06-acessibilidade.md` não mudam: o primeiro é histórico e o segundo documenta o contraste da variante, que permanece.

---

## 4. Inventário do Design System

| Item | Situação |
| :--- | :--- |
| `ExpressiveTimer` (`variant="thermometer"`) | Mantido, sem consumidor em telas |
| `timer.bg.calm` (`color.action`) | Mantido |
| Coração no fundo lúdico | Mantido; a documentação deixa de associá-lo ao Termômetro |

---

## 5. Estratégia de Testes

- **Catálogo:** 8 jogos, na ordem atual, sem `termometro`; busca por "termometro" devolve lista vazia.
- **Site:** links e âncoras internas continuam válidos e a lista de jogos é atualizada.
- **Cronômetro:** nenhum caso da variante `thermometer` é apagado.
- **Verificação final:** `npm run check`.

---

## 6. Riscos

1. **Política de Privacidade publicada antes do app.** Quem ainda tiver uma versão com o Termômetro deixaria de encontrá-lo na política. Publicar o site junto com a versão do app que remove o jogo.
2. **Conflito com a Issue `#230`.** Ela mexe só no Quem Sou Eu?; não há arquivo em comum.
