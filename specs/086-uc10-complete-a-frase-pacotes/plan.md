# 🏗️ Plano de Implementação Técnica (`plan.md`): Complete a Frase com pacote neutro

- **Branch:** `feat/235-complete-a-frase`
- **Data:** 2026-12-14
- **Especificação de Origem:** `specs/086-uc10-complete-a-frase-pacotes/spec.md`
- **Constituição de Referência:** `.specify/memory/constitution.md`
- **Issue:** `#235`

---

## 1. Resumo Técnico

Renomear o jogo de "versículo" para "frase" em todas as camadas, tornar referência e tradução opcionais e acrescentar uma segunda fonte de conteúdo. Os arquivos são movidos com `git mv`, para preservar o histórico.

### Decisões

1. **Quatro chips bíblicos continuam.** Juntá-los em um só "Bíblico" tiraria do líder uma escolha que existe hoje.
2. **Fonte composta.** `CompositePhraseDataSource` repassa a cada fonte só os pacotes dela. Se os ditados ficassem na fonte reserva da API, jogar sem a Bíblia mostraria um falso aviso de modo offline.
3. **Equilíbrio no Use Case.** A API devolve até 4 passagens por pacote e o banco neutro tem 40 frases. Um sorteio simples com todos os pacotes traria cerca de 70% de ditados; o rodízio entre pacotes evita isso.
4. **Sem redirecionamento** de `/versiculo`, para não manter rota só por compatibilidade.

---

## 2. Verificação Constitucional (*Constitution Check*)

- [x] **Artigo I (SDD)**: implementação só após aprovação humana do `tasks.md`.
- [x] **Artigo II (MVVM)**: nenhuma pasta nova; domínio sem biblioteca externa; View espelha a rota.
- [x] **Artigo III (Design System)**: nenhum token ou componente novo. O `VersiculoOptionTile` muda de nome, o que exige atualizar a documentação em `design-system/`.
- [x] **Artigo IV (Qualidade)**: os dois tipos de pacote têm testes de fonte, Use Case e ViewModel.
- [x] **Artigo V (Governança)**: commits por camada e PR com `Closes #235`.

---

## 3. Mapeamento de Arquivos

```text
src/
├─ model/
│  ├─ entities/versePassage.ts → phraseChallenge.ts
│  ├─ entities/minigame.ts                                        # rota /frase
│  └─ datasources/iVerseDataSource.ts → iPhraseDataSource.ts
├─ infra/datasources/
│  ├─ helloAoVerseDataSource.ts → helloAoBiblePhraseDataSource.ts
│  ├─ memoryVerseDataSource.ts → memoryBiblePhraseDataSource.ts
│  ├─ memorySayingPhraseDataSource.ts                             # NOVO: Ditados Populares
│  ├─ compositePhraseDataSource.ts                                # NOVO
│  └─ memoryGameCatalogDataSource.ts                              # id e rota
├─ usecase/
│  ├─ iVersiculoUseCases.ts → iFraseUseCases.ts
│  └─ versiculoUseCases.ts → fraseUseCases.ts                     # rodízio e textos
├─ di/container.ts
├─ viewmodel/useVersiculoViewModel.ts → useFraseViewModel.ts
├─ view/
│  ├─ versiculo.tsx → frase.tsx
│  └─ components/versiculoOptionTile.tsx → fraseOptionTile.tsx
└─ app/versiculo.tsx → frase.tsx

design-system/04-componentes/opcao-versiculo.md → opcao-frase.md  # e referências no README e CHANGELOG
docs/harness/04-views-e-design-system.md                          # tabela de componentes
tests/                                                            # renomeados em espelho
```

---

## 4. Inventário do Design System

| Elemento | Componente | Tokens |
| :--- | :--- | :--- |
| Chip Ditados Populares | `ExpressiveChip` (existente) | Os do componente |
| Alternativas A–D | `FraseOptionTile` (antes `VersiculoOptionTile`) | Os mesmos |

A mudança visual é pequena: um chip a mais e a seção "Versão Bíblica" que some quando não se aplica. Por isso o plano não inclui protótipo no Figma.

---

## 5. Estratégia de Testes

- **Fonte composta:** só ditados (zero `fetch`), só Bíblia, mistura e falha da API.
- **Banco de ditados:** integridade de todos os itens (`CS-03`).
- **Use Case:** rodízio entre pacotes, não repetição, limites e dica nos dois conteúdos.
- **ViewModel e tela:** versão bíblica e referência aparecem só quando se aplicam.
- **Verificação final:** `npm run check`.

---

## 6. Riscos

1. **Links antigos para `/versiculo`:** deixam de abrir o jogo.
2. **Paralelo à `#234` (PR `#243`):** nenhum arquivo em comum, sem conflito esperado.
3. **Variação regional dos ditados:** há versões diferentes do mesmo ditado; a lacuna fica em palavras que não variam.
