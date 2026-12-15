# 📋 Especificação de Funcionalidade (`spec.md`): Correções Visuais Críticas e Padronização do Design System (`#136` e `#137`)

- **Branch da Feature:** `fix/050-ds-layout-tipografia-cards`
- **Criado em:** 2026-12-03
- **Status:** Aprovado (protótipo validado no Figma Desktop)
- **Caso(s) de Uso / Requisito(s):** `Design System PG Play Expressive` (`UC01`, `UC02`, `UC03`, `UC04`, `UC05`, `UC06`, `UC09`, `UC10`, `UC11`, `UC12`)
- **Issues vinculadas:** `#136` e `#137`

---

## 1. Cenários de Usuário & Testes de Aceitação *(Obrigatório)*

### História de Usuário 1 — Corrigir bugs críticos de layout e fontes na Web (Issue `#136`) (Prioridade: P1)

Como jogador ou líder de PG usando o aplicativo em telas estreitas (`390 px`) ou na Web, quero que a barra superior de `Quem Sou Eu?`, os botões e instruções de `Complete o Versículo` e as fontes `Plus Jakarta Sans` sejam exibidos sem cortes, sobreposições nem negrito sintético (*faux-bold*), para jogar com legibilidade imediata.

**Por que esta prioridade:** Problemas de sobreposição e corte impedem a leitura do nome da equipe, do cronômetro e dos botões de ação durante rodadas rápidas.

**Como testar independentemente:** Renderizar `QuemSouEuScreen` em modo retrato (`width <= height`), `VersiculoScreen` nas fases `setup` e `playing`, `RootLayout` e inspecionar `createTokens('light', 'web')`.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que o jogo `Quem Sou Eu?` está na fase `playing` em modo retrato, **Quando** a tela é renderizada em viewport `390×844`, **Então** a `playingTopBar` exibe apenas `Sair` e o `ExpressiveTimer`, e a tag com o nome completo da equipe é exibida centralizada em uma faixa dedicada logo abaixo sem truncamento nem sobreposição.
2. **Dado** que o jogo `Complete o Versículo` está na fase `setup`, **Quando** o jogador lê a descrição inicial, **Então** o texto orienta que o jogo funciona por múltipla escolha `(A–D)` e não por digitação de palavras-chave.
3. **Dado** que o jogo `Complete o Versículo` está na fase `playing`, **Quando** os botões `"Dica 50/50"` e `"Conferir"` são exibidos abaixo das opções, **Então** ambos ficam empilhados verticalmente em largura total (`actionStack`) sem quebra de linha espremida dentro de `48 dp`.
4. **Dado** que o aplicativo roda na Web (`Platform.OS === 'web'`), **Quando** `createTokens` resolve `semantic.font` e `RootLayout` carrega fontes no `<Head>`, **Então** os pesos já embutidos no arquivo da fonte (`700Bold`, `800ExtraBold`) recebem `weight: '400'` na Web com `font-synthesis: none`, e `PlusJakartaSans_500Medium` e `PlusJakartaSans_600SemiBold` não são carregados sem uso.

---

### História de Usuário 2 — Padronizar margens (`16 dp`), anatomia de cards, tipografia e conformidade DS (Issue `#137`) (Prioridade: P1)

Como pessoa usuária ou mantenedora do Design System **PG Play Expressive**, quero que todas as telas compartilhem a mesma margem lateral (`16 dp`), cards com cantos (`28 dp`) e padding (`24 dp`) consistentes, hierarquia tipográfica fiel a `design-system/03-fundamentos.md` e zero avisos em `npm run check:ds`, para garantir previsibilidade visual e acessibilidade.

**Por que esta prioridade:** Inconsistências de margem lateral, raios de cards misturados e uso de `font.caption` em textos longos quebram o ritmo visual e reduzem o conforto de leitura em grupo.

**Como testar independentemente:** Executar `npm run check:ds`, `npm run check` e validar os testes unitários e de componentes.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** as telas `welcome.tsx`, `index.tsx`, `teams.tsx`, `scoreboard.tsx` e `versiculo.tsx`, **Quando** o layout é calculado, **Então** todas utilizam `paddingHorizontal: space.md` (`16 dp`), e `scoreboard.tsx` aplica padding adequado nos estados `loading` e `error`.
2. **Dado** cards principais de setup, formulário e estados vazios (`mimica.tsx`, `quiz.tsx`, `teams.tsx`, `termometro.tsx`, `welcome.tsx`), **Quando** são renderizados, **Então** utilizam `borderRadius: card.radius` (`28 dp`) e `padding: card.padding` (`24 dp`).
3. **Dado** o componente `VersiculoOptionTile` antes declarado localmente em `src/view/versiculo.tsx`, **Quando** extraído para `src/view/components/versiculoOptionTile.tsx`, **Então** `npm run check:ds` passa com **0 erros e 0 avisos** (`DS-COMPONENTE-PADRAO` zerado).
4. **Dado** a tela `forca.tsx` na fase `playing`, **Quando** a barra superior é renderizada, **Então** segue o **Padrão 5 (`TopBar` Centralizada)** com 3 slots simétricos e botão de troca de palavra usando `ExpressiveButton` `variant="outlined"` (mantendo borda igual ao `Sair`) e preservando o componente `HangmanFigure` seguro já implementado (pedestal no chão, sem poste nem corda).

---

### Casos de Borda (Edge Cases)

- Em `quem-sou-eu.tsx` no modo paisagem (`width > height`), as tags de equipe e pacote permanecem na `playingTopBar` com `minWidth: 0` e `flexShrink: 1` para evitar estouro lateral.
- Em `theme.ts`, a assinatura `createTokens(mode, platformOs)` preserva os pesos nativos (`'700'`, `'800'`) no Android/iOS e aplica `'400'` somente na Web (`platformOs === 'web'`).
- Em `mimica.tsx`, estados de feedback do `wordCard` (`hit`/`skip`) usam exclusivamente tokens de componente (`card.bgSuccess`, `card.borderSuccess`, `card.bgHighlight`, `card.borderHighlight`).

---

## 2. Requisitos da Funcionalidade *(Obrigatório)*

### Requisitos Funcionais / Visuais (`RF`)
- **`RF-DS-01`**: Eliminar *faux-bold* na Web em `src/view/theme.ts` e `src/app/_layout.tsx` e remover pesos não utilizados (`500Medium`, `600SemiBold`).
- **`RF-DS-02`**: Corrigir `playingTopBar` e mistura tipográfica em `src/view/quem-sou-eu.tsx`.
- **`RF-DS-03`**: Corrigir instrução de setup, empilhar botões de ação e extrair `VersiculoOptionTile` em `src/view/components/versiculoOptionTile.tsx` e `src/view/versiculo.tsx`.
- **`RF-DS-04`**: Padronizar margem lateral `space.md` (`16 dp`), cards `card.radius`/`card.padding`, alinhamento da Mímica, tipografia (`font.body`/`font.tag`/`font.label`/`font.title`), `quickStrip` em `encounterPodium.tsx` e `TopBar` Padrão 5 em `forca.tsx` (sem alterar `hangmanFigure.tsx`).

### Entidades de Domínio Envolvidas (`src/model/entities/`)
- Nenhuma entidade de domínio precisa ser alterada (escopo exclusivamente de camada `view`, `app/_layout.tsx` e `tests/`).

---

## 3. Critérios de Sucesso e Acessibilidade *(Obrigatório)*

- **`CS-01` (Design System)**: `npm run check:ds` passa com **0 erros e 0 avisos**.
- **`CS-02` (Arquitetura MVVM & Qualidade)**: `npm run check` (`check-arquitetura.mjs && check-design-system.mjs && tsc --noEmit && jest --passWithNoTests`) executa com **0 violações**.
- **`CS-03` (Segurança Play Store)**: `src/view/components/hangmanFigure.tsx` permanece intacto (pedestal sem poste nem corda).
