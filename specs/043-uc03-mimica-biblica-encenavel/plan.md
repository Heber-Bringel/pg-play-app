# 🏗️ Plano de Implementação Técnica (`plan.md`): Pacote Bíblico da Mímica com Cenas Fáceis de Encenar

- **Branch:** `feat/043-uc03-mimica-biblica-encenavel`
- **Data:** 2026-12-02
- **Especificação de Origem:** `specs/043-uc03-mimica-biblica-encenavel/spec.md`
- **Constituição de Referência:** `.specify/memory/constitution.md`

---

## 1. Resumo Técnico

Mudança só de **conteúdo** na infraestrutura em memória: as cartas `Bíblico` de `DEFAULT_MIMICA_CARDS` passam de 4 títulos para 32 cenas encenáveis (ids `mimica-biblico-1` … `mimica-biblico-32`). Nenhuma entidade, Use Case, ViewModel ou tela muda. Testes novos garantem quantidade, tamanho e ausência de duplicatas; os testes de hook que dependiam das cartas antigas são ajustados.

---

## 2. Verificação Constitucional (*Constitution Check*)

- [x] **Artigo I (SDD)**: `spec.md` vinculada a `UC03`/`RF13`/`RF28` e à Issue `#119`.
- [x] **Artigo II (MVVM 7 Pastas)**: alteração só em `src/infra/`.
- [x] **Artigo II (Rotas Finas e View Burra)**: nenhuma rota ou tela alterada.
- [x] **Artigo II (Vocabulário)**: sem `Repository`/`Connector`.
- [x] **Artigo III (Design System)**: sem mudança visual.
- [x] **Artigo IV (Testabilidade Offline)**: conteúdo continua em `Memory*`.

---

## 3. Mapeamento de Arquivos nas 7 Camadas do MVVM

```text
src/infra/datasources/memoryGameCatalogDataSource.ts   # ALTERAR: 32 cartas Bíblico em DEFAULT_MIMICA_CARDS
tests/unit/pgPlayUseCases.mimica.test.ts               # ALTERAR: ≥ 30 cartas, ≤ 5 palavras, sem dígitos/duplicatas
tests/hooks/useMimicaViewModel.test.ts                 # ALTERAR: palavras esperadas das primeiras cartas
docs/jogos/mimica-expressiva.md                        # ALTERAR: exemplos do pacote Bíblico
```

---

## 4. Inventário do Design System (`PG Play Expressive`)

| Elemento da Tela | Componente | Tokens |
| :--- | :--- | :--- |
| — | Nenhuma alteração visual | — |

---

## 5. Estratégia de Testes (`tests/`)

- **Use Case**: `listMimicaCards(['Bíblico'])` devolve ≥ 30 cartas, todas com ≤ 5 palavras, sem dígitos e sem duplicatas.
- **Hooks**: ajustar as palavras esperadas (`Noé Construindo a Arca`, `Davi Atirando a Funda`).
