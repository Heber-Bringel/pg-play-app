# 🏗️ Plano de Implementação Técnica (`plan.md`): Pacotes de conteúdo com um só mecanismo

- **Branch:** `feat/236-pacotes-unificados`
- **Data:** 2026-12-14
- **Especificação de Origem:** `specs/087-rf28-pacotes-unificados/spec.md`
- **Constituição de Referência:** `.specify/memory/constitution.md`
- **Issue:** `#236`

---

## 1. Resumo Técnico

A lista de pacotes passa para o domínio (`CONTENT_PACKS`) e a regra de seleção para um Use Case novo, `ContentPackUseCases`. As 7 ViewModels o recebem por injeção e entregam à View os pacotes disponíveis pelo estado.

### Decisões

1. **Lista no domínio, e não carregada por DataSource.** Ela é fixa e define os próprios tipos. Carregá-la de forma assíncrona criaria um estado de carregamento em 7 telas sem ganho. `listContentPacks` continua existindo e lê a mesma lista.
2. **Funções puras mais uma classe fina.** `toggleContentPack` e `assertContentPackSelection` ficam em `contentPackUseCases.ts`, como `normalizeAdedonhaText` já faz. Os outros Use Cases as importam sem mudar de construtor, e a classe as expõe às ViewModels.
3. **Use Case no último parâmetro das ViewModels**, para não quebrar as chamadas atuais nos testes.
4. **Adedonha mantém `togglePack`**, que também ajusta categorias; só a parte de marcar e desmarcar passa à regra comum.

---

## 2. Verificação Constitucional (*Constitution Check*)

- [x] **Artigo I (SDD)**: implementação só após aprovação humana do `tasks.md`.
- [x] **Artigo II (MVVM)**: nenhuma pasta nova; domínio sem biblioteca externa; ViewModels importam só a interface e o container.
- [x] **Artigo II (Rotas e vocabulário)**: nenhuma rota muda; sem `Repository` ou `Connector`.
- [x] **Artigo III (Design System)**: nenhum token ou componente novo.
- [x] **Artigo IV (Testabilidade Offline)**: a regra é pura e roda sem rede.
- [x] **Artigo V (Governança)**: commits por camada e PR com `Closes #236`.

---

## 3. Mapeamento de Arquivos

```text
src/
├─ model/entities/contentPack.ts          # 7 jogos, categorias por jogo e CONTENT_PACKS
├─ infra/datasources/
│  ├─ memoryGameCatalogDataSource.ts      # usa CONTENT_PACKS; lista vazia não devolve tudo
│  └─ memoryQuemSouEuDataSource.ts        # lista vazia não devolve tudo
├─ usecase/
│  ├─ iContentPackUseCases.ts             # NOVO
│  ├─ contentPackUseCases.ts              # NOVO: listar, alternar e validar
│  └─ pgPlay, desenho, adedonha, quemSouEu e frase UseCases.ts   # validação comum
├─ di/container.ts                        # contentPackUseCases
├─ viewmodel/
│  └─ useMimica, useQuiz, useForca, useDesenho, useAdedonha, useQuemSouEu e useFrase
└─ view/
   ├─ mimica, quiz, forca, desenho, adedonha, quem-sou-eu e frase.tsx
   └─ components/adedonhaLobbySection.tsx # recebe os pacotes por prop
tests/
├─ unit/contentPackUseCases.test.ts       # NOVO
└─ testes de Use Case, ViewModel e tela dos 7 jogos
```

---

## 4. Inventário do Design System

| Elemento | Componente | Tokens |
| :--- | :--- | :--- |
| Chips de pacote | `ExpressiveChip` (existente) | Os do componente |
| Aviso de mínimo de 1 pacote | `FeedbackBanner` (existente) | Os do componente |
| Legenda nova em Quem Sou Eu? e Frase | `Text` | Os mesmos da legenda da Mímica |

Não há protótipo no Figma: as duas telas passam a repetir o padrão já usado na Mímica.

---

## 5. Estratégia de Testes

- **Regra comum:** os 7 jogos em tabela — marcar, desmarcar, último pacote, pacote desconhecido e ordem.
- **Integridade:** todo item dos bancos pertence a um pacote da lista; `id` sem repetição.
- **Sem vazamento:** com o Bíblico desmarcado, nenhum item bíblico em Mímica, Quiz, Forca, Desenho e Frase, nem categoria bíblica na Adedonha.
- **ViewModels:** o último pacote permanece e o aviso aparece, em especial em Quem Sou Eu? e Frase, que hoje permitem esvaziar.
- **Verificação final:** `npm run check`.

---

## 6. Riscos

1. **Conflito com a `#230`:** ela também altera a tela e a ViewModel do Quem Sou Eu?. A mudança aqui fica restrita ao bloco de pacotes.
2. **PR grande por tocar 7 jogos:** os commits são separados por camada para facilitar a revisão.
3. **Lista duplicada no servidor:** continua existindo; mudar um pacote da Adedonha ou do Desenho ainda exige alterar os dois lados.
