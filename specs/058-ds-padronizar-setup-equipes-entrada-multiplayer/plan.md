# 🏗️ Plano de Implementação Técnica (`plan.md`): Padronização de Fluxos de Setup, Equipes Insuficientes e Entrada Multiplayer

- **Branch:** `feat/058-ds-padronizar-setup-equipes-entrada-multiplayer`
- **Data:** 2026-12-05
- **Especificação de Origem:** `specs/058-ds-padronizar-setup-equipes-entrada-multiplayer/spec.md`
- **Constituição de Referência:** `.specify/memory/constitution.md`

---

## 1. Resumo Técnico

A entrega atua na camada de apresentação (`src/view/` e `src/viewmodel/useQuizViewModel.ts`), preservando integralmente regras de negócio e contratos do domínio. Será removido o `fixedFooter` que cobre cards em `src/view/quiz.tsx`, padronizado o posicionamento do botão `primaryJumbo` ao final do `ScrollView` e o ícone `check` em chips selecionados nas 5 arenas `1 Celular`, unificado o estado de `< 2 equipes` com botão `"Voltar aos Jogos"` no Quiz e ajustado o layout da linha segmentada em `src/view/components/multiplayerEntrySection.tsx` (e suporte em `expressiveChip.tsx` se necessário) para eliminar quebra de linha em `390 px`.

---

## 2. Verificação Constitucional (*Constitution Check*)

- [x] **Artigo I (SDD)**: A especificação `spec.md` está completa e validada com os requisitos `RF` e cenários *Dado/Quando/Então*.
- [x] **Artigo II (MVVM 7 Pastas)**: Todos os arquivos planejados residem apenas em `viewmodel` e `view`.
- [x] **Artigo II (Rotas Finas e View Burra)**: Nenhuma regra de navegação será colocada em `src/view/`; a navegação de `"Voltar aos Jogos"` no Quiz usará ação exposta por `useQuizViewModel.ts`.
- [x] **Artigo II (Vocabulário)**: Nenhum arquivo, interface ou classe usa `Repository` ou `Connector`.
- [x] **Artigo III (Design System)**: Todos os estilos usam exclusivamente tokens de `@/view/theme` e componentes de `@/view/components/`.
- [x] **Artigo IV (Testabilidade Offline)**: Toda cobertura de testes RNTL e hooks executa 100% offline com `Memory*` e `npm run check`.

---

## 3. Mapeamento de Arquivos nas 7 Camadas do MVVM

```text
src/
├─ viewmodel/
│  └─ useQuizViewModel.ts                      # Garantir ação clara para voltar aos jogos no estado < 2 equipes
└─ view/
   ├─ components/
   │  ├─ expressiveChip.tsx                    # Opcional: ajuste de line/padding ou prop para evitar quebra indesejada em abas compactas
   │  └─ multiplayerEntrySection.tsx           # Ajustar segmentedRow / chips "Criar Sala" e "Entrar com PIN" para caber em 1 linha em 390 px
   ├─ mimica.tsx                               # Padronizar ícone check nos chips de setup e consistência visual
   ├─ quiz.tsx                                 # Remover fixedFooter sobreposto, mover primaryJumbo para o fluxo de scroll, adicionar "Voltar aos Jogos" em < 2 equipes e ícone check nos chips
   ├─ forca.tsx                                # Conferir e alinhar padrão visual do setup e estado < 2 equipes
   ├─ versiculo.tsx                            # Padronizar estado < 2 equipes e consistência de setup/chips
   └─ quem-sou-eu.tsx                          # Mover primaryJumbo para fora do card ao final do setup, alinhar chips com ícone check e estado < 2 equipes
```

*(As camadas `model`, `infra`, `usecase`, `di` e `app` não precisam de alteração estrutural nesta entrega.)*

---

## 4. Inventário do Design System (`PG Play Expressive`)

| Elemento da Tela | Componente (`@/view/components/`) | Tokens Semânticos (`@/view/theme`) |
| :--- | :--- | :--- |
| Ação principal de Setup / Passa-Celular | `ExpressiveButton` (`variant="primaryJumbo"`) | `color.brandPrimary` / `component.button.bg`, `space.lg` |
| Ação secundária ("Voltar aos Jogos") | `ExpressiveButton` (`variant="outlined"`) | `color.surfaceContainer`, `color.onSurface`, `space.md` |
| Chips de seleção (pacotes, tempo, rodadas, dificuldade) | `ExpressiveChip` (`selected`, `icon="check"`) | `component.chip.bg.selected`, `color.onActionContainer`, `space.sm` |
| Abas Entrada Multiplayer ("Criar Sala" / "Entrar com PIN") | `ExpressiveChip` (`role="tab"`, `flexGrow`) | `component.chip.minHeight`, `font.tag`, `space.xs`, `space.sm` |
| Card de Equipes Insuficientes | `GameCard` | `component.card.*`, `color.onSurface`, `color.error` |

---

## 5. Estratégia de Testes (`tests/`)

- **Testes de Componentes (`tests/components/multiplayerEntryAndLobby.test.tsx`)**:
  - Validar renderização das abas `"Criar Sala"` e `"Entrar com PIN"` em `MultiplayerEntrySection` garantindo configuração que evita quebra em 2 linhas e acessibilidade preservada.
- **Testes de Telas e Fluxos (`tests/mocks/` e `tests/integration/`)**:
  - Atualizar/adicionar testes para `QuizScreen` verificando presença dos botões de equipes e `"Voltar aos Jogos"` quando `teams.length < 2`, bem como presença do CTA `"Estou Pronto!"` no fluxo sem sobreposição de `fixedFooter`.
  - Verificar em `mimica`, `forca`, `versiculo` e `quem-sou-eu` o estado consistente de `< 2 equipes` e chips de seleção com ícone `check`.
- **Portão de Qualidade**:
  - Executar `npm run check` (`check-arquitetura.mjs`, `check-design-system.mjs`, `tsc --noEmit`, `jest`) com 0 violações.
