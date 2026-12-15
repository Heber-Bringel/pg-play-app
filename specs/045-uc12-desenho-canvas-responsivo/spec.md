# 📋 Especificação de Funcionalidade (`spec.md`): UC12 — Área de Desenho Responsiva e Redimensionável com Alça de Arraste

- **Branch da Feature:** `feat/045-uc12-desenho-canvas-responsivo`
- **Criado em:** 2026-12-02
- **Status:** Implementada — aguardando revisão no PR
- **Autor / Perfil:** Roger Pierre (`RogerPierre`)
- **Caso(s) de Uso / Requisito(s):** `UC12` (`RF41`, `RF42`, `RNF01`, `RNF06`, `RNF07`, `RNF09`) — Ref.: `docs/requisitos/requisitos-e-casos-de-uso-pg-play.md` e `docs/jogos/desenho-relampago.md`
- **Issue vinculada:** `#124`
- **Milestone:** `v1.0.0 — Jogos em Sala Multiplayer (UC07–UC08)`
- **Dependências / Ordem Recomendada:** Etapa `045` da série `UC12` (`044 → 045 → 046 → 047`); complementa a Issue `#123` (`specs/044-uc12-desenho-quadro-gartic-pacotes/`).

---

## 1. Cenários de Usuário & Testes de Aceitação *(Obrigatório)*

### História de Usuário 1 — Quadro responsivo e proporcional entre celulares diferentes (Prioridade: P1)

Como **Desenhista ou Adivinhador em Sala Multiplayer**, quero que a folha de desenho se adapte automaticamente ao tamanho da tela do meu celular e preserve exatamente a proporção e o alinhamento dos traços entre aparelhos com resoluções distintas, para desenhar confortavelmente sem cortes nem distorções no multiplayer.

**Por que esta prioridade:** Atualmente `DrawingCanvas` usa alturas fixas (`canvas.minHeight` = `320 dp` e `canvas.expandedMinHeight` = `384 dp`) e `<Svg>` em pixels diretos sem `viewBox`, causando cortes ou desalinhamento de desenhos entre celulares pequenos e grandes.

**Como testar independentemente:** Abrir o `DrawingCanvas` em viewports simulados pequeno e grande (via `useWindowDimensions`), desenhar traços e formas próximos às bordas em um dispositivo e verificar no `viewBox="0 0 900 1200"` de outro dispositivo com largura distinta que o desenho permanece centralizado e na mesma posição relativa.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que um turno de `Desenho Relâmpago` iniciou em qualquer celular, **Quando** o `DrawingCanvas` calcula sua dimensão inicial via `useWindowDimensions`, **Então** sua altura inicial é `clamp(0.5 * windowHeight, canvas.minHeight, maxHeight)` onde `maxHeight = min(availableWidth * 4 / 3, 0.7 * windowHeight)`, e sua largura segue a proporção `3:4` (`altura * 3 / 4`), centralizada horizontalmente (`RF41`).
2. **Dado** que o tema inicial de `5 segundos` desapareceu (`expanded={true}`), **Quando** o canvas expande na tela do Desenhista, **Então** a expansão aumenta o limite inicial de altura sem depender de um `expandedMinHeight` fixo e sem cortar ferramentas essenciais (`RF42`).
3. **Dado** que o Desenhista toca ou arrasta na folha em um celular de resolução diferente da do Adivinhador, **Quando** o `DrawingCanvas` converte coordenadas físicas `(px, py)` para o espaço lógico **`900 × 1200`** usando `scale = min(w / 900, h / 1200)` e offset centralizado, **Então** o `<Svg viewBox="0 0 900 1200" preserveAspectRatio="xMidYMid meet">` exibe os mesmos elementos proporcionalmente alinhados em todos os celulares da sala (`RF41`).

---

### História de Usuário 2 — Redimensionamento manual com alça de arraste inferior acessível (Prioridade: P1)

Como **Jogador na Arena de Desenho (Desenhista ou Adivinhador)**, quero arrastar uma alça na borda inferior do quadro para expandir ou reduzir sua altura dentro de limites seguros, sem interferir nos traços nem disparar a rolagem da tela, para ajustar o conforto visual conforme minha preferência.

**Por que esta prioridade:** Permite ao Desenhista ganhar mais espaço vertical ao desenhar detalhes ou ao Adivinhador reduzir ligeiramente a folha para visualizar melhor o feed e o campo de palpite.

**Como testar independentemente:** Arrastar a alça inferior para baixo e para cima verificando a variação contínua da altura dentro de `[minHeight, maxHeight]`, confirmar que `onResizeStart`/`onResizeEnd` bloqueiam o `ScrollView` da tela durante o arraste, e testar os comandos de acessibilidade (`increment` / `decrement`).

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que a folha do `DrawingCanvas` está visível (tanto no modo desenhista quanto no modo `readOnly` dos adivinhadores), **Quando** o usuário arrasta a alça inferior (`PanResponder`) para cima ou para baixo, **Então** a altura do quadro é ajustada suavemente entre `canvas.minHeight` e o limite máximo seguro da tela (`maxHeight`), preservando a proporção `3:4` (`RF41`).
2. **Dado** que o usuário inicia o arraste na alça inferior, **Quando** o gesto está ativo, **Então** `DrawingCanvas` aciona `onResizeStart` (travando o scroll do `ScrollView` em `src/view/desenho.tsx`) e impede criação acidental de traços na folha; ao soltar, aciona `onResizeEnd` liberando o scroll (`RF41`).
3. **Dado** que um usuário utiliza leitor de tela ou navegação acessível, **Quando** foca na alça inferior, **Então** encontra alvo de toque `>= 48 dp` (`canvas.resizeHandle.minHeight`), `accessibilityRole="adjustable"`, `accessibilityLabel` descritivo e suporte às ações `accessibilityActions` (`increment` e `decrement` com passo `space.lg * 2`) (`RNF06`, `RNF07`).

---

### Casos de Borda (Edge Cases)

- **Telas muito estreitas ou baixas:** se `availableWidth * 4 / 3` for menor que `canvas.minHeight`, `maxHeight` respeita o espaço disponível da largura para não estourar horizontalmente a folha (`overflow`).
- **Mudança de orientação ou redimensionamento de janela:** ao alterar `useWindowDimensions()`, a altura atual do usuário é recalculada via clamp para nunca ficar fora dos novos limites `[minHeight, maxHeight]`.
- **Salas antigas com elementos gravados em px:** como salas multiplayer do PG PLAY são efêmeras (encerradas ao fim da sessão), não há migração retroativa de elementos gravados em coordenadas em px antes desta versão.
- **Gestos simultâneos / conflito com `ScrollView`:** `onPanResponderTerminationRequest: () => false` na alça e no canvas garante que o `ScrollView` pai não roube o gesto no Android/iOS.
- **Modo `disabled`:** quando `disabled={true}` (ex.: turno encerrado / `turn_summary`), a alça de redimensionamento ignora arrastes ou pode permanecer inativa conforme bloqueio do quadro.

---

## 2. Decisões de Design & Escopo

### Decisões Registradas
1. **Sistema de coordenadas lógicas (`900 × 1200`, razão `3:4`):** todas as coordenadas de `DrawingElement` passam a ser gravadas diretamente no espaço lógico `900 × 1200` (definido por tokens `canvas.logicalWidth` e `canvas.logicalHeight` em `src/view/theme.ts`). Como os elementos já são armazenados em JSONB (`rooms.config->'elements'`), **não há alteração no schema do Supabase nem em `src/model/`**.
2. **Conversão entrada/saída:** na captura do `PanResponder` da folha, pontos físicos `(locationX, locationY)` são convertidos em coordenadas lógicas considerando `scale = min(w / 900, h / 1200)` e o deslocamento de centralização. Na renderização, `<Svg viewBox="0 0 900 1200" preserveAspectRatio="xMidYMid meet">` garante fidelidade entre telas.
3. **Cálculo responsivo e remoção de `expandedMinHeight` fixo:** altura inicial `clamp(windowHeight * 0.5, canvas.minHeight, maxHeight)` com `maxHeight = min(availableWidth * 4 / 3, windowHeight * 0.7)`. A expansão automática após `5s` (`expanded={true}`) passa a elevar o limite inicial de altura calculado dinamicamente em vez de depender de `canvas.expandedMinHeight` fixo.
4. **Alça inferior local ao `DrawingCanvas`:** o estado da altura redimensionada é local ao componente `DrawingCanvas` (não polui `DesenhoState` na ViewModel), disponível também para adivinhadores (`readOnly={true}`). `src/view/desenho.tsx` apenas coordena o bloqueio do `ScrollView` via callbacks `onResizeStart`/`onResizeEnd` reaproveitando o mesmo padrão de `onDrawingStart`/`onDrawingEnd`.

### Fora do Escopo desta Spec
- Migração de desenhos antigos em pixels (salas antigas são efêmeras).
- Persistência da altura escolhida pelo usuário entre sessões no `AsyncStorage`.
- Alteração de paleta de cores, borracha ou pacotes (cobertos na `specs/044-uc12-desenho-quadro-gartic-pacotes/`).

### Perguntas Abertas / Pendências antes de Implementar
- **Tokens do Design System (Regra de Ouro 10):** formalizar em `design-system/02-tokens.md` e `design-system/04-componentes/tela-de-desenho.md` os novos tokens `canvas.logicalWidth` (`900`), `canvas.logicalHeight` (`1200`), os tokens visuais da alça de arraste (`canvas.resizeHandle.*`: altura mínima `48 dp`, barra indicadora, cor/borda/estado ativo) e a depreciação/substituição de `canvas.expandedMinHeight` fixo antes de alterar `src/view/theme.ts`.

---

## 3. Requisitos da Funcionalidade *(Obrigatório)*

### Requisitos Funcionais (`RF`)
- **`RF-01` (`RF41`)**: O `DrawingCanvas` deve dimensionar sua altura inicial responsivamente com base em `useWindowDimensions()` mantendo proporção `3:4` centralizada e limites seguros.
- **`RF-02` (`RF41`)**: O `DrawingCanvas` deve incluir uma alça inferior arrastável (`PanResponder`) com alvo `>= 48 dp`, ações acessíveis `increment`/`decrement` e callbacks `onResizeStart`/`onResizeEnd` para travar o scroll da tela pai.
- **`RF-03` (`RF41`, `RF42`)**: Todas as coordenadas capturadas e renderizadas no `<Svg>` devem operar no espaço normalizado `900 × 1200` (`viewBox="0 0 900 1200"`), preservando alinhamento perfeito em partidas multiplayer entre aparelhos distintos.
- **`RF-04` (`RNF01`)**: Zero cores literais fora de `src/view/theme.ts`.

### Entidades de Domínio Envolvidas (`src/model/entities/`)
- Nenhuma alteração necessária em `src/model/`: `DrawingPoint`, `DrawingElement` e `DesenhoRoom` já representam pontos numéricos `{ x, y }` independentes de unidade (JSONB no Supabase).

---

## 4. Critérios de Sucesso, Acessibilidade e Aceite *(Obrigatório)*

- **`CS-01` (IHC / Acessibilidade)**: A alça inferior possui altura de toque `>= 48 dp`, `accessibilityRole="adjustable"`, `accessibilityLabel`, `accessibilityValue` e `accessibilityActions` (`increment`, `decrement`), combinando ícone/indicador visual + rótulo acessível (`RNF06`, `RNF07`).
- **`CS-02` (Arquitetura MVVM)**: `npm run check` executa com **0 violações**.

### Critérios de Aceite da Issue `#124`
1. [x] Quadro se adapta proporcionalmente a telas pequenas e grandes sem cortar ferramentas essenciais.
2. [x] Alça inferior permite redimensionar o quadro suavemente dentro de limites seguros (mínimo/máximo) sem interferir nos traços nem disparar scroll acidental.
3. [x] Desenhos sincronizados permanecem alinhados/proporcionais entre dispositivos com resoluções diferentes.
4. [x] Zero cores literais fora de `src/view/theme.ts` e `npm run check` passando com 0 violações.
