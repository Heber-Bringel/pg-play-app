# 📋 Especificação de Funcionalidade (`spec.md`): Padronização de Fluxos de Setup, Equipes Insuficientes e Entrada Multiplayer

- **Branch da Feature:** `feat/058-ds-padronizar-setup-equipes-entrada-multiplayer`
- **Criado em:** 2026-12-05
- **Status:** Aprovado
- **Caso(s) de Uso / Requisito(s):** `UC03`, `UC04`, `UC05`, `UC07`, `UC08`, `UC09`, `UC10`, `UC12` · Design System `PG Play Expressive` (`design-system/05-padroes.md`, `design-system/04-componentes/chip.md`)
- **Issue vinculada:** `#139`

---

## 1. Cenários de Usuário & Testes de Aceitação *(Obrigatório)*

### História de Usuário 1 — Fluxo unificado de Setup → Passa-Celular nos jogos `1 Celular` (Prioridade: P1)

Como Líder do Pequeno Grupo conduzindo uma partida em `1 Celular` (*Mímica Expressiva*, *Quiz Relâmpago*, *Jogo da Forca*, *Complete o Versículo* ou *Quem Sou Eu?*), quero encontrar um padrão consistente entre configuração da partida, estado dos chips selecionados e posição/tamanho do botão principal de iniciar turno/partida, sem rodapé fixo cobrindo cards de opções.

**Por que esta prioridade:** A inconsistência visual e de interação entre as 5 arenas locais gera atrito na passagem de celular e oculta opções de configuração no `Quiz Relâmpago` por conta de rodapé fixo sobrepondo o conteúdo rolável.

**Como testar independentemente:** Abrir cada uma das 5 telas (`mimica`, `quiz`, `forca`, `versiculo`, `quem-sou-eu`) em viewport estreito (`390 px`), ajustar pacotes/dificuldade/tempo e verificar o posicionamento do CTA principal, o ícone `check` em chips selecionados e a transição até a etapa de Passa-Celular.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que o usuário acessa a etapa de configuração do `Quiz Relâmpago` (`src/view/quiz.tsx`), **Quando** rola até o fim dos parâmetros da partida, **Então** o botão principal (`primaryJumbo`) fica integrado ao final do fluxo rolável (ou com espaçamento seguro sem sobrepor nenhum card), garantindo leitura completa das opções de quantidade de perguntas e dificuldade.
2. **Dado** que o usuário acessa a configuração das 5 arenas `1 Celular` (`mimica.tsx`, `quiz.tsx`, `forca.tsx`, `versiculo.tsx`, `quem-sou-eu.tsx`), **Quando** seleciona qualquer `ExpressiveChip` de pacote, dificuldade, tempo ou rodadas, **Então** todos os chips selecionados seguem o mesmo padrão visual de feedback com ícone `check` + estado `selected`.
3. **Dado** que o usuário está na configuração de `versiculo.tsx` ou `quem-sou-eu.tsx`, **Quando** visualiza a ação principal de iniciar partida, **Então** o CTA principal utiliza variante `primaryJumbo` fora dos cards ao final do fluxo, alinhado ao padrão das demais arenas.

---

### História de Usuário 2 — Estado unificado de "Equipes Insuficientes" (`< 2 equipes`) (Prioridade: P1)

Como participante ou líder que abriu um jogo `1 Celular` antes de cadastrar duas equipes, quero ver um estado claro, padronizado e com saída imediata tanto para configurar equipes quanto para voltar à lista de jogos, em qualquer uma das 5 arenas.

**Por que esta prioridade:** Hoje `quiz.tsx` exibe apenas o botão de configurar equipes quando há `< 2 equipes` (sem opção `"Voltar aos Jogos"`), enquanto `mimica.tsx` e `forca.tsx` exibem o card completo de aviso com ambos os botões e `versiculo.tsx` / `quem-sou-eu.tsx` exibem um banner dentro do card de setup.

**Como testar independentemente:** Iniciar o app com 0 ou 1 equipe cadastrada, entrar em cada uma das 5 arenas (`mimica`, `quiz`, `forca`, `versiculo`, `quem-sou-eu`) e validar a presença das ações `"Cadastrar Equipes"` / `"Configurar Equipes"` e `"Voltar aos Jogos"`.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que há menos de 2 equipes cadastradas, **Quando** o usuário abre o `Quiz Relâmpago` (`src/view/quiz.tsx`), **Então** a tela exibe o card padronizado de equipes insuficientes junto ao botão primário para ir às equipes e ao botão secundário `"Voltar aos Jogos"` levando de volta ao início.
2. **Dado** que há menos de 2 equipes cadastradas, **Quando** o usuário abre `mimica.tsx`, `forca.tsx`, `versiculo.tsx` ou `quem-sou-eu.tsx`, **Então** o bloqueio de partida e as ações disponíveis (`Configurar/Cadastrar Equipes` e `Voltar aos Jogos`) apresentam comportamento e hierarquia consistentes.

---

### História de Usuário 3 — Responsividade dos chips de entrada Multiplayer em `390 px` (Prioridade: P1)

Como jogador entrando em uma sala multiplayer (*Cidade Dorme*, *Adedonha* ou *Desenho Relâmpago*) em um smartphone com largura padrão de `390 px`, quero que as abas `"Criar Sala"` e `"Entrar com PIN"` fiquem em uma única linha cada, sem quebra de texto estranha.

**Por que esta prioridade:** Conforme evidenciado na auditoria UX/UI (`25-cidade-dorme-entrada.png` e `26-adedonha-entrada.png`), o chip `"Entrar com PIN"` quebra em 2 linhas por causa da divisão `flex: 1` com padding e ícone em larguras de `390 px`.

**Como testar independentemente:** Renderizar `MultiplayerEntrySection` em largura `390 px` (com escala padrão e `allowFontScaling`) e verificar que os dois chips (`"Criar Sala"` e `"Entrar com PIN"`) permanecem legíveis e sem truncamento ou quebra indevida de linha.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que o usuário abre a entrada de *Cidade Dorme*, *Adedonha* ou *Desenho Relâmpago* em tela de `390 px`, **Quando** o componente `MultiplayerEntrySection` renderiza a linha segmentada de abas, **Então** tanto `"Criar Sala"` quanto `"Entrar com PIN"` cabem em 1 linha sem corte nem quebra de linha.

---

### Casos de Borda (Edge Cases)

- O que acontece quando o usuário ativa fonte ampliada no sistema (`allowFontScaling`, até `maxFontSizeMultiplier`) na entrada multiplayer ou nos chips de setup? O layout deve manter alvos mínimos de `48 dp` e evitar sobreposição ou corte de texto.
- O que acontece quando o usuário toca em `"Voltar aos Jogos"` na tela de equipes insuficientes do `Quiz Relâmpago`? Deve navegar de volta ao início (`/` ou `router.back()` / `router.replace('/')` conforme padrão das demais ViewModels) sem erro.
- Como o app se comporta em telas ainda mais estreitas (`360 px`) na entrada multiplayer? Os chips `"Criar Sala"` e `"Entrar com PIN"` devem ajustar espaçamento/proporção sem overflow horizontal.

---

## 2. Requisitos da Funcionalidade *(Obrigatório)*

### Requisitos Funcionais (`RF`)
- **`RF-01`**: Padronizar o layout da etapa de Setup / Passa-Celular nas telas `mimica.tsx`, `quiz.tsx`, `forca.tsx`, `versiculo.tsx` e `quem-sou-eu.tsx`, posicionando o CTA principal `primaryJumbo` ao final do fluxo rolável (removendo `fixedFooter` sobreposto em `quiz.tsx` e movendo o CTA de `quem-sou-eu.tsx` / `versiculo.tsx` para fora dos cards quando aplicável).
- **`RF-02`**: Garantir que todo `ExpressiveChip` selecionado na configuração das 5 arenas `1 Celular` exiba o feedback combinado de seleção (`selected` + ícone `check`, exceto quando houver ícone funcional específico definido para a opção, mantendo consistência entre todas as telas).
- **`RF-03`**: Unificar o estado de `< 2 equipes` entre `mimica.tsx`, `quiz.tsx`, `forca.tsx`, `versiculo.tsx` e `quem-sou-eu.tsx`, assegurando que `quiz.tsx` ofereça o botão `"Voltar aos Jogos"` via ação na `useQuizViewModel`.
- **`RF-04`**: Ajustar `src/view/components/multiplayerEntrySection.tsx` (e/ou suporte de layout em `src/view/components/expressiveChip.tsx`) para que os chips `"Criar Sala"` e `"Entrar com PIN"` não quebrem o rótulo em 2 linhas na largura de `390 px`.

### Entidades e Contratos Envolvidos
- **`QuizActions`** (`src/viewmodel/useQuizViewModel.ts`): incluir ação explícita de retorno ao catálogo de jogos (ou reutilizar saída segura para o estado sem equipes).
- **`MultiplayerEntrySectionProps`** (`src/view/components/multiplayerEntrySection.tsx`) e **`ExpressiveChipProps`** (`src/view/components/expressiveChip.tsx`): ajustes estritamente de apresentação com tokens de `@/view/theme`.

---

## 3. Critérios de Sucesso e Acessibilidade *(Obrigatório)*

- **`CS-01` (IHC / Acessibilidade)**: Todos os botões e chips mantêm altura mínima `>= 48 dp` (`64 dp` para `primaryJumbo`), `allowFontScaling` habilitado e combinação de cor + forma + ícone (`check`) para seleção (`design-system/06-acessibilidade.md`).
- **`CS-02` (Responsividade `390 px`)**: Nenhum chip de entrada multiplayer (`"Criar Sala"` / `"Entrar com PIN"`) quebra texto em 2 linhas em `390 px`.
- **`CS-03` (Saída Clara)**: `Quiz Relâmpago` oferece `"Voltar aos Jogos"` ao detectar `< 2 equipes`.
- **`CS-04` (Arquitetura MVVM)**: `npm run check` (`check-arquitetura.mjs`, `check-design-system.mjs`, `tsc --noEmit`, `jest`) executa com **0 violações**.
