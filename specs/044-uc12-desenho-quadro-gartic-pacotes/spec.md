# 📋 Especificação de Funcionalidade (`spec.md`): UC12 — Quadro Estilo Gartic e Novos Pacotes Temáticos

- **Branch da Feature:** `feat/044-uc12-desenho-quadro-gartic-pacotes`
- **Criado em:** 2026-12-02
- **Status:** Em Revisão (implementado na branch `feat/044-uc12-desenho-quadro-gartic-pacotes`)
- **Autor / Perfil:** Roger Pierre (`RogerPierre`)
- **Caso(s) de Uso / Requisito(s):** `UC12` (`RF41`, `RF42`, `RF44`, `RF28`, `RF30`, `RNF01`, `RNF05`, `RNF06`, `RNF07`, `RNF08`, `RNF09`, `RNF11`) — Ref.: `docs/requisitos/requisitos-e-casos-de-uso-pg-play.md` e `docs/jogos/desenho-relampago.md`
- **Issue vinculada:** `#123`
- **Milestone:** `v0.2.0 — Núcleo & Jogos em 1 Celular (UC01–UC06)` *(conforme cadastro da Issue `#123`, embora o UC12 opere na modalidade Sala Multiplayer)*
- **Dependências / Ordem Recomendada:** Primeira etapa da série `UC12` (`044 → 045 → 046 → 047`), pois todas compartilham `src/view/components/drawingCanvas.tsx`, `src/view/desenho.tsx` e `src/viewmodel/useDesenhoViewModel.ts`.

---

## 1. Cenários de Usuário & Testes de Aceitação *(Obrigatório)*

### História de Usuário 1 — Quadro de desenho completo estilo Gartic (Prioridade: P1)

Como **Desenhista da Vez**, quero contar com uma paleta ampliada de 10 cores, 4 espessuras de traço, borracha, botão de refazer e traço livre suavizado em uma barra de ferramentas compacta e ergonômica, para desenhar com fluidez e precisão no celular sem precisar rolar a tela durante o turno.

**Por que esta prioridade:** Amplia diretamente a expressividade e o conforto de uso do `DrawingCanvas`, corrigindo traços serrilhados ao desenhar rápido com o dedo e evitando bloqueios quando o desenhista apaga algo sem querer.

**Como testar independentemente:** Abrir uma sala em fase `drawing` como Desenhista, alternar entre as 10 cores e as 4 espessuras (verificando bolinhas proporcionais), traçar linhas rápidas à mão livre (confirmando suavização por curva e decimação), usar a ferramenta Borracha sobre um traço colorido, acionar `Desfazer` e em seguida `Refazer` e verificar a sincronização na visão do Adivinhador.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que o Desenhista está com o `DrawingCanvas` ativo (`readOnly={false}`), **Quando** abre o seletor de cores, **Então** visualiza 10 cores configuradas via tokens de `src/view/theme.ts` (`ink`, `white`, `coral`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `brown`) com alvo mínimo `48 dp × 48 dp` e ícone `check` de contraste adequado.
2. **Dado** que o Desenhista seleciona uma das **4 espessuras** (`thin`, `medium`, `thick`, `xthick`), **Quando** toca no seletor com bolinhas de tamanho crescente, **Então** o traço ou contorno passa a usar a espessura correspondente e a seleção é comunicada por forma + borda + rótulo textual (`RNF06`).
3. **Dado** que o Desenhista arrasta o dedo rapidamente em modo **Pincel Livre (`freehand`)**, **Quando** o traço é renderizado em tempo real e enviado ao finalizar o gesto, **Então** os pontos são decimados (distância mínima entre pontos consecutivos) antes do envio e o `<Path>` utiliza suavização por curvas de Bézier quadráticas entre pontos médios, evitando quinas serrilhadas (`RF41`).
4. **Dado** que o Desenhista seleciona a ferramenta **Borracha (`eraser`)**, **Quando** arrasta o dedo sobre a folha, **Então** cria um `DrawingEraserElement` renderizado com a cor fixa da lousa (`canvas.paperBg`) e espessura selecionada, sincronizado com os adivinhadores sem apagar os traços anteriores da pilha de histórico.
5. **Dado** que o Desenhista tocou em **Desfazer**, **Quando** toca em **Refazer (`redo`)**, **Então** o elemento desfeito retorna ao canvas (reenviado à sala via `addDesenhoElement` com novo `id`) e é removido da pilha local de refazer.

---

### História de Usuário 2 — Novos pacotes temáticos e ampliação do acervo desenhável (Prioridade: P1)

Como **Anfitrião da Sala**, quero selecionar entre novos pacotes temáticos não-bíblicos além dos existentes e jogar partidas longas sem repetição rápida de palavras, para que o Desenho Relâmpago acompanhe a variedade de temas dos outros minigames do PG PLAY.

**Por que esta prioridade:** Hoje `DesenhoCategory` possui apenas 5 categorias (`Bíblico`, `Animais`, `Objetos`, `Comidas`, `Lugares e Natureza`) com poucas palavras por tema, limitando partidas com grupos maiores.

**Como testar independentemente:** Criar uma sala no Lobby, verificar os 10 chips em `Pacotes Desenháveis`, alternar a seleção dos novos pacotes (validando que não é possível desmarcar o último pacote ativo), iniciar uma partida apenas com um novo pacote selecionado e confirmar o sorteio de palavras desse pacote sem repetições.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que o Anfitrião está no Lobby de `/desenho`, **Quando** visualiza a seção **Pacotes Desenháveis**, **Então** encontra os 5 pacotes existentes (`Bíblico`, `Animais`, `Objetos`, `Comidas`, `Lugares e Natureza`) e os 5 novos pacotes (`Transportes`, `Profissões`, `Esportes`, `Ações`, `Instrumentos Musicais`) renderizados com `ExpressiveChip` (`RF44`).
2. **Dado** que o usuário consulta o catálogo em `MemoryGameCatalogDataSource`, **Quando** lista as cartas de desenho por categoria, **Então** cada um dos 5 novos pacotes possui `>= 15` palavras concretas e desenháveis e cada um dos 5 pacotes existentes também foi ampliado para `>= 15` palavras (`>= 150` cartas no total).
3. **Dado** que o Anfitrião seleciona exclusivamente o pacote `Transportes` (ou qualquer novo pacote) e inicia a partida, **Quando** o `DesenhoUseCases` sorteia uma palavra, **Então** a categoria é validada no conjunto de categorias permitidas e a palavra pertence ao pacote selecionado sem repetição (`RF30`, `RF44`).

---

### Casos de Borda (Edge Cases)

- **Invalidação da pilha de Refazer (`redoStack`):** desenhar um novo elemento, limpar o canvas (`Limpar`) ou iniciar/encerrar o turno deve zerar a pilha local de refazer; o botão `Refazer` fica desabilitado quando a pilha está vazia ou durante bloqueio (`disabled`).
- **Borracha sobre cores claras (`white`, `yellow`):** a cor `white` no seletor deve ter borda visível (`canvas.tool.border.default`) e ícone `check` em cor contrastante (ex.: `canvas.pen.ink`), garantindo identificação visual sobre fundo claro (`RNF05`, `RNF08`).
- **Ferramenta `eraser` e modo de preenchimento (`stroke` | `fill`):** assim como `freehand` e `line`, a ferramenta `eraser` desabilita o alternador Contorno/Preenchido.
- **Tentativa de desmarcar o último pacote no Lobby:** `DesenhoUseCases.updateConfig` continua lançando `ValidationError` quando `categories.length === 0`.
- **Compatibilidade com RPCs Supabase (`008_desenho_atomic_elements_rpc.sql`):** confirmado que a migração `008` apenas valida `jsonb_typeof(p_element) = 'object'`, não restringindo valores de `tool`, `colorId`, `widthId` ou `category` no banco — portanto não exige nova migração SQL para esta issue.
- **Modo offline / memória:** todo o comportamento de novas cores, espessuras, borracha, refazer e novos pacotes funciona integralmente em `MemoryMultiplayerRoomService` e `MemoryGameCatalogDataSource`.

---

## 2. Decisões de Design & Escopo

### Decisões Registradas
1. **Paleta de 10 cores (`DrawingPenColorId`):** `'ink' | 'white' | 'coral' | 'orange' | 'yellow' | 'green' | 'blue' | 'purple' | 'pink' | 'brown'`. Os 4 IDs existentes (`ink`, `purple`, `coral`, `green`) são preservados para compatibilidade retroativa (`coral` representa o tom vermelho/coral).
2. **Espessuras (`DrawingStrokeWidthId`):** `'thin' | 'medium' | 'thick' | 'xthick'` (preserva `thin` e `thick`), exibidas em seletor proporcional (bolinhas de diâmetro crescente).
3. **Borracha (`DrawingEraserElement`):** `DrawingToolId` passa a incluir `'eraser'`, com elemento dedicado `{ id, tool: 'eraser', points, widthId }` renderizado com `canvas.paperBg` (sem `colorId`, sem alterar elementos anteriores já persistidos).
4. **Refazer (`redo`):** gerenciado via pilha local no `useDesenhoViewModel` (`redoStack: DrawingElement[]`), disponível apenas para o Desenhista da vez. Ao acionar `Refazer`, o elemento é reenviado via `addDesenhoElement` (recebendo novo `id` do serviço).
5. **Suavização e decimação:** renderização na View (`DrawingCanvas`) converte a sequência de `points` em `<Path>` com curvas de Bézier quadráticas passando pelos pontos médios; antes de enviar o traço concluído (`onElementComplete`), pontos redundantes abaixo de uma distância mínima são decimados para manter fluidez e payload enxuto no Realtime.
6. **Novos pacotes (`DesenhoCategory`):** inclusão de `'Transportes'`, `'Profissões'`, `'Esportes'`, `'Ações'` e `'Instrumentos Musicais'` (observando que `'Transportes'` mencionado na descrição da Issue `#123` ainda não existe em `develop`). Todos os 10 pacotes passam a ter no mínimo `15` palavras desenháveis.

### Fora do Escopo desta Spec
- Ferramenta de preenchimento de fundo / balde de tinta (*flood fill* / fundo da lousa).
- Pacotes `Filmes e Séries` e `Cultura Pop` (evitando títulos abstratos ou difíceis de desenhar sem letras).
- Redimensionamento dinâmico do canvas e alça de arraste (cobertos na `specs/045-uc12-desenho-canvas-responsivo/`).

### Perguntas Abertas / Pendências antes de Implementar
- **Tokens do Design System (Regra de Ouro 10):** `design-system/02-tokens.md` define atualmente apenas 5 cores de canvas (`canvas-paper`, `canvas-ink`, `canvas-purple`, `canvas-coral`, `canvas-green`) e 2 espessuras (`thin`, `thick`). Antes de editar `src/view/theme.ts` na implementação, será necessário confirmar e aprovar com o usuário os valores hexadecimais (com contraste WCAG sobre `#FDF8FF` / contraste de ícone `onPen`) e a atualização em `design-system/` para `white`, `orange`, `yellow`, `blue`, `pink`, `brown` e espessuras `medium`/`xthick`.

---

## 3. Requisitos da Funcionalidade *(Obrigatório)*

### Requisitos Funcionais (`RF`)
- **`RF-01` (`RF41`)**: O `DrawingCanvas` deve oferecer 10 cores de caneta, 4 espessuras, ferramenta Borracha (`eraser`), controle `Refazer` (`redo`), traço livre suavizado por curva e layout compacto da barra de ferramentas sem rolagem extra para ações básicas.
- **`RF-02` (`RF41`)**: Cada elemento criado com a borracha ou reenviado via `Refazer` deve ser persistido e sincronizado em tempo real com os adivinhadores da sala tanto via `MemoryMultiplayerRoomService` quanto via `SupabaseMultiplayerRoomService`.
- **`RF-03` (`RF44`, `RF28`)**: O catálogo e a validação em `DesenhoUseCases` devem suportar os 10 pacotes em `DesenhoCategory`, cada um com `>= 15` palavras desenháveis no `MemoryGameCatalogDataSource`.
- **`RF-04` (`RNF01`)**: Nenhum valor literal de cor (`#hex`, `rgb()`, `rgba()`) pode existir fora de `src/view/theme.ts`.

### Entidades de Domínio Envolvidas (`src/model/entities/drawingChallenge.ts`)
- **`DrawingPenColorId`**: `'ink' | 'white' | 'coral' | 'orange' | 'yellow' | 'green' | 'blue' | 'purple' | 'pink' | 'brown'`.
- **`DrawingStrokeWidthId`**: `'thin' | 'medium' | 'thick' | 'xthick'`.
- **`DrawingToolId`**: `'freehand' | 'eraser' | DrawingShapeToolId`.
- **`DrawingEraserElement`**: `{ id: string; tool: 'eraser'; points: DrawingPoint[]; widthId: DrawingStrokeWidthId }`.
- **`DrawingElement` / `DrawingElementDraft`**: união discriminada estendida para incluir `DrawingEraserElement` (e seu `Omit<..., 'id'>`).
- **`DesenhoCategory`**: inclui `'Bíblico' | 'Animais' | 'Objetos' | 'Comidas' | 'Lugares e Natureza' | 'Transportes' | 'Profissões' | 'Esportes' | 'Ações' | 'Instrumentos Musicais'`.

---

## 4. Critérios de Sucesso, Acessibilidade e Aceite *(Obrigatório)*

- **`CS-01` (IHC / Acessibilidade)**: Todos os botões da barra de ferramentas (ferramentas, cores, espessuras, desfazer, refazer, limpar) mantêm alvo mínimo de `48 dp × 48 dp` (`canvas.tool.size`), rótulos acessíveis (`accessibilityLabel`), `accessibilityState` (`selected`, `disabled`) e distinção não-dependente apenas de cor (`RNF06`, `RNF07`).
- **`CS-02` (Arquitetura MVVM)**: `npm run check` (`check-arquitetura.mjs` + `check-design-system.mjs` + `tsc --noEmit` + `jest`) executa com **0 violações**.

### Critérios de Aceite da Issue `#123`
1. [ ] Quadro de desenho com paleta ampliada, borracha, desfazer/refazer, múltiplas espessuras e traço suavizado, mantendo zero cores literais fora de `theme.ts`.
2. [ ] Área de desenho ampla e responsiva, sem exigir scroll para acessar ferramentas básicas durante a rodada.
3. [ ] Novos pacotes não-bíblicos adicionados ao Desenho Relâmpago (alinhados aos demais jogos) com seleção por chips funcional.
4. [ ] Testes unitários de componente, ViewModel e tela atualizados cobrindo as novas ferramentas e pacotes.
5. [ ] `npm run check` com 0 violações de arquitetura, Design System, TypeScript e testes passando.
