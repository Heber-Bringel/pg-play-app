# 📋 Especificação de Funcionalidade (`spec.md`): 054-uc10-versiculo-telas-passagens

> ⚠️ **Alterada em parte.** O jogo passou a se chamar **Complete a Frase** na Issue `#233` (`specs/084-uc02-catalogo-neutro/`), e as passagens bíblicas viraram pacotes ao lado de Ditados Populares na Issue `#235` (`specs/086-uc10-complete-a-frase-pacotes/`). O texto abaixo permanece como histórico.

- **Branch da Feature:** `fix/054-uc10-versiculo-telas-passagens`
- **Criado em:** 2026-12-03
- **Status:** Em Revisão
- **Caso(s) de Uso / Requisito(s):** `UC10` (`RF24`, `RF28–RF31`, `RF35–RF37`, `RNF06`, `RNF07`, `RNF09`) — Ref.: `docs/requisitos/requisitos-e-casos-de-uso-pg-play.md` e `docs/jogos/complete-o-versiculo.md`
- **Issue vinculada:** `#151`

---

## 1. Cenários de Usuário & Testes de Aceitação *(Obrigatório)*

### História de Usuário 1 — Corrigir frases atravessando bordas e melhorar leitura/layout das telas (Prioridade: P1)

Como **Participante do PG** jogando **Complete o Versículo**, desejo que nenhuma frase, tag, chip ou linha de pontuação ultrapasse a borda do componente ou do card em telas estreitas (`390 px`), que as opções `A–D` tenham largura confortável sem apertar palavras, e que a passagem exiba visualmente as palavras selecionadas nas lacunas, para ler e jogar com clareza.

**Por que esta prioridade:** Corrige o bug visual reportado pelo usuário (frases atravessando a borda do componente) e resolve problemas de legibilidade e layout nas 5 fases da tela (`setup`, `handoff`, `playing`, `review`, `finished`).

**Como testar independentemente:** Abrir `/versiculo` em viewport `390 px` com nomes de equipe longos e opções de palavras longas, percorrer `setup` → `handoff` → `playing` → `review` → `finished` nos modos claro e escuro.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** uma `ExpressiveTag` ou `ExpressiveChip` com texto longo (ex.: `"Pontuação da rodada (Tribo de Judá): +15 pts"` ou `"Lacuna 1: entendimento"`), **Quando** é renderizada dentro de um card em `390 px`, **Então** o container respeita `maxWidth: '100%'` e o texto possui `flexShrink: 1`, quebrando linha internamente sem atravessar a borda.
2. **Dado** a tela `playing` de Complete o Versículo, **Quando** as alternativas `A–D` (`VersiculoOptionTile`) são exibidas, **Então** cada opção ocupa largura total (`width: '100%'`) em lista vertical, sem truncar ou espremer palavras longas.
3. **Dado** que a equipe seleciona uma opção para a lacuna `1`, **Quando** observa o card da passagem bíblica, **Então** a lacuna `______ (1)` mostra visualmente a palavra selecionada em destaque (ex.: cor `action`), permitindo conferir a leitura da frase antes de enviar.
4. **Dado** as fases `review` e `finished` com nomes de equipe extensos, **Quando** a tela renderiza cabeçalhos de resultado e linhas de placar, **Então** os nomes usam `flex: 1` / `flexShrink: 1` e o ranking final ordena as equipes destacando a líder sem ultrapassar bordas.

---

### História de Usuário 2 — Curadoria de passagens famosas e escolha de tradução aberta (Prioridade: P1)

Como **Líder do PG**, desejo escolher entre versões bíblicas de linguagem contemporânea (**Nova Bíblia Viva — NBV**) e tradicional (**Bíblia Livre**) e jogar sempre com **passagens bíblicas famosas e reconhecíveis** em cada pacote, para evitar versículos aleatórios sem contexto gerados pelo sorteio cego de capítulos.

**Por que esta prioridade:** Eleva diretamente a qualidade e fidelidade das passagens do jogo, utilizando traduções de licença aberta segura para publicação na Play Store (`por_onbv` e `por_blj` da HelloAO + banco curado offline).

**Como testar independentemente:** Selecionar `Nova Bíblia Viva (NBV)` ou `Bíblia Livre` no setup, iniciar uma partida (com e sem rede) e verificar que todas as passagens pertencem ao catálogo curado de versículos conhecidos e exibem a tradução correspondente na revelação.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** a tela `setup` de Complete o Versículo, **Quando** o Líder visualiza as opções de partida, **Então** pode escolher entre `Nova Bíblia Viva (NBV)` (`por_onbv`, padrão) e `Bíblia Livre` (`por_blj`) usando `ExpressiveChip`.
2. **Dado** que `HelloAoVerseDataSource.listPassages` é chamado online, **Quando** consulta a API `bible.helloao.org`, **Então** busca apenas os versículos específicos do catálogo curado de passagens famosas (em vez de sortear versículos aleatórios de capítulos inteiros) na tradução escolhida.
3. **Dado** que o aparelho está offline ou a API falha, **Quando** o fallback `MemoryVerseDataSource` responde, **Então** entrega um conjunto ampliado de passagens famosas curadas (ao menos 5 por pacote) com lacunas e alternativas coerentes.

---

### Casos de Borda (Edge Cases)

- Se `translationId` não for informado em `VerseMatchConfig` (compatibilidade com chamadas antigas), assume `'por_onbv'` por padrão; no `UseCase`, valores inválidos de tradução lançam `ValidationError`.
- Se uma passagem na API não estiver disponível ou falhar o fetch de um capítulo específico, as demais passagens obtidas continuam válidas e, se todas falharem, o fallback offline (`MemoryVerseDataSource`) entra automaticamente.
- Nomes de equipe muito longos (20 caracteres + sufixos) em `timerRow`, `review` e `summaryRow` quebram ou ajustam dentro dos limites sem cortar bordas.

---

## 2. Requisitos da Funcionalidade *(Obrigatório)*

### Requisitos Funcionais (`RF`)
- **`RF-01`**: Garantir contenção de texto (`maxWidth: '100%'` e `flexShrink: 1`) em `ExpressiveTag`, `ExpressiveChip` e nas linhas/títulos de `src/view/versiculo.tsx`.
- **`RF-02`**: Atualizar `VersiculoOptionTile` para largura total (`width: '100%'`), melhorar a hierarquia das 5 telas de `src/view/versiculo.tsx` (`topBar` centralizado, chips com `check`, CTA `primaryJumbo`, destaque visual das palavras preenchidas nas lacunas e pódio ordenado no `finished`).
- **`RF-03`**: Adicionar `VerseTranslationId` (`'por_onbv' | 'por_blj'`) ao domínio e permitir sua seleção em `useVersiculoViewModel` / `VersiculoUseCases`.
- **`RF-04`**: Substituir o sorteio aleatório de versículos de `HelloAoVerseDataSource` por curadoria de referências bíblicas famosas nos 4 pacotes (`CURATED_VERSE_REFS`) na tradução selecionada, ampliando também `MemoryVerseDataSource` para cobertura offline equivalente.

### Entidades de Domínio Envolvidas (`src/model/entities/`)
- **`VerseTranslationId`** (`src/model/entities/versePassage.ts`): `'por_onbv' | 'por_blj'`.
- **`VerseMatchConfig`**: adicionar `translationId?: VerseTranslationId`.
- **`IVerseDataSource`** (`src/model/datasources/iVerseDataSource.ts`): `listPassages(packs?: VersePack[], translationId?: VerseTranslationId): Promise<VersePassage[]>`.

---

## 3. Critérios de Sucesso e Acessibilidade *(Obrigatório)*

- **`CS-01` (IHC / Acessibilidade)**: Alvos `>= 48 dp` (`64 dp` Jumbo), `allowFontScaling` respeitado sem estouro de borda em `390 px`, contraste e redundância cor + ícone + forma mantidos (`RNF06`, `RNF07`, `RNF09`).
- **`CS-02` (Arquitetura MVVM)**: `npm run check` (`check-arquitetura.mjs` + `check-design-system.mjs` + `tsc --noEmit` + `jest`) executando com **0 violações**.
