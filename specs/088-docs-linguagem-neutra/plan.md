# 🏗️ Plano de Implementação Técnica (`plan.md`): Documentação em linguagem temática-neutra

- **Branch:** `docs/238-linguagem-neutra`
- **Data:** 2026-12-14
- **Especificação de Origem:** `specs/088-docs-linguagem-neutra/spec.md`
- **Constituição de Referência:** `.specify/memory/constitution.md`
- **Issue:** `#238`

---

## 1. Resumo Técnico

Só documentação. As páginas são movidas com `git mv`, para preservar o histórico, e reescritas a partir do código atual, não do texto antigo.

### Decisões

1. **Código como referência.** Onde a página diverge do app, como campos de texto no lugar de alternativas A–D, vale o app.
2. **Nota só nas specs que definem a regra antiga.** Dezenas de outras apenas citam os nomes; a tabela em `specs/README.md` cobre todas.
3. **Caminhos antigos nas specs ficam como estão.** Nove arquivos citam as páginas pelo caminho antigo, em texto e não em link; a tabela em `specs/README.md` indica o novo.
4. **Pasta `088`**, porque a `087` está no PR `#245`.

---

## 2. Verificação Constitucional (*Constitution Check*)

- [x] **Artigo I (SDD)**: execução só após aprovação humana do `tasks.md`.
- [x] **Artigo II (MVVM)**: nenhuma mudança em `src/`.
- [x] **Artigo III (Design System)**: só nomes de jogos em textos; nenhum token, valor ou regra visual muda.
- [x] **Artigo IV (Qualidade)**: `npm run check` e conferência dos links.
- [x] **Artigo V (Governança)**: commits por assunto e PR com `Closes #238`.

---

## 3. Mapeamento de Arquivos

```text
docs/
├─ requisitos/requisitos-e-casos-de-uso-pg-play.md
├─ jogos/adedonha-biblica.md → adedonha.md
├─ jogos/complete-o-versiculo.md → complete-a-frase.md
├─ jogos/README.md, quem-sou-eu, mimica, quiz, forca e desenho
├─ harness/05-infraestrutura-e-multiplayer.md
├─ qualidade-e-testes/estrategia-testes-e-iso25010.md
└─ README.md
design-system/README.md, 05-padroes.md e 04-componentes/{cronometro-expressivo,fundo-ludico,roleta-adedonha}.md
specs/README.md e notas nas specs 009, 010, 011 e 054
README.md e AGENTS.md
```

---

## 4. Riscos

1. **Depende do PR `#245`:** o texto do `RF28` descreve o mecanismo único. O PR da `#238` só deve entrar depois dele.
2. **Links externos** para as páginas antigas no GitHub deixam de abrir.
