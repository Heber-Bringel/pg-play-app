# 🏗️ Plano de Implementação Técnica (`plan.md`): 054-uc10-versiculo-telas-passagens

- **Branch:** `fix/054-uc10-versiculo-telas-passagens`
- **Data:** 2026-12-03
- **Especificação de Origem:** `specs/054-uc10-versiculo-telas-passagens/spec.md`
- **Constituição de Referência:** `.specify/memory/constitution.md`

---

## 1. Resumo Técnico

A solução atua em dois eixos complementares dentro do MVVM Sofisticado: (1) blindagem de layout e melhoria visual em `ExpressiveTag`, `ExpressiveChip`, `VersiculoOptionTile` e `src/view/versiculo.tsx`, garantindo que nenhuma frase atravesse bordas e tornando a leitura da passagem + seleção das opções `A–D` mais clara; e (2) evolução do domínio, `HelloAoVerseDataSource`, `MemoryVerseDataSource`, `VersiculoUseCases` e `useVersiculoViewModel` para suportar seleção de tradução aberta (`por_onbv` Nova Bíblia Viva e `por_blj` Bíblia Livre) sobre um catálogo curado de passagens bíblicas famosas.

---

## 2. Verificação Constitucional (*Constitution Check*)

- [x] **Artigo I (SDD)**: `spec.md` completo com cenários Dado/Quando/Então vinculados a `UC10` e Issue `#151`.
- [x] **Artigo II (MVVM 7 Pastas)**: Alterações restritas às camadas `model`, `infra`, `usecase`, `viewmodel`, `view` e `tests`.
- [x] **Artigo II (Rotas Finas e View Burra)**: `src/app/versiculo.tsx` permanece com 2 linhas; `src/view/versiculo.tsx` apenas renderiza estado e dispara ações.
- [x] **Artigo II (Vocabulário)**: Mantidos `DataSource` e `UseCases`, sem `Repository` ou `Connector`.
- [x] **Artigo III (Design System)**: Estilos usam apenas tokens de `@/view/theme` e componentes de `@/view/components/`.
- [x] **Artigo IV (Testabilidade Offline)**: `MemoryVerseDataSource` mantém paridade e serve de fallback automático sem rede.

---

## 3. Mapeamento de Arquivos nas 7 Camadas do MVVM

```text
src/
├─ model/
│  ├─ entities/versePassage.ts                  # VerseTranslationId e translationId? em VerseMatchConfig
│  └─ datasources/iVerseDataSource.ts           # listPassages(packs?, translationId?)
├─ infra/
│  └─ datasources/
│     ├─ memoryVerseDataSource.ts               # Catálogo ampliado de passagens famosas offline + suporte a translationId
│     └─ helloAoVerseDataSource.ts              # Catálogo curado CURATED_VERSE_REFS + suporte a por_onbv / por_blj
├─ usecase/
│  └─ versiculoUseCases.ts                      # Validação de translationId opcional e repasse ao IVerseDataSource
├─ viewmodel/
│  └─ useVersiculoViewModel.ts                  # Estado translationId + ação selectTranslation
└─ view/
   ├─ versiculo.tsx                             # Layout aprimorado das 5 fases, destaque visual das lacunas e proteção de bordas
   └─ components/
      ├─ expressiveTag.tsx                      # maxWidth: '100%', alignSelf: 'flex-start', flexShrink: 1 no label
      ├─ expressiveChip.tsx                     # maxWidth: '100%', flexShrink: 1 no label
      └─ versiculoOptionTile.tsx                # width: '100%' em 1 coluna com texto completo sem corte
```

---

## 4. Inventário do Design System (`PG Play Expressive`)

| Elemento da Tela | Componente (`@/view/components/`) | Tokens Semânticos (`@/view/theme`) |
| :--- | :--- | :--- |
| Tags sem estouro | `ExpressiveTag` | `component.tag.*`, `semantic.border.thin`, `semantic.font.tag` |
| Chips de pacote, tradução e lacuna | `ExpressiveChip` | `component.chip.*`, `semantic.space.sm` |
| Alternativas `A–D` em largura total | `VersiculoOptionTile` | `component.option.*`, `semantic.font.label` |
| Passagem com lacuna destacada | `Text` aninhado em `src/view/versiculo.tsx` | `semantic.color.action`, `semantic.color.onSurface`, `semantic.font.subtitle` |
| Botão principal de início/próximo | `ExpressiveButton` (`primaryJumbo`, `outlined`) | `component.button.jumbo.height`, `semantic.space.md` |

---

## 5. Estratégia de Testes (`tests/`)

- **Testes de Componentes (`tests/components/`):**
  - Atualizar `versiculoOptionTile.test.tsx` (largura `100%`) e `expressiveTag.test.tsx` (contenção `maxWidth: '100%'` e `flexShrink: 1`).
- **Testes Unitários (`tests/unit/versiculoUseCases.test.ts`):**
  - Validar passagem de `translationId` (`por_onbv` e `por_blj`), `ValidationError` para tradução inválida, busca curada em `HelloAoVerseDataSource` e fallback offline em `MemoryVerseDataSource`.
- **Testes de Hook (`tests/hooks/useVersiculoViewModel.test.ts`):**
  - Testar `translationId` padrão e `selectTranslation`.
- **Testes de Tela (`tests/mocks/versiculoScreen.mock.test.tsx`):**
  - Testar seletor de tradução no setup, substituição visual da lacuna preenchida, nomes longos sem estouro e ranking final ordenado.
