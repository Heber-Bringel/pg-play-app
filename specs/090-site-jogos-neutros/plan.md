# 🏗️ Plano de Implementação Técnica (`plan.md`): Site com os Nomes e o Conteúdo Atuais dos Jogos

- **Branch:** `docs/246-site-jogos-neutros` (a partir da `develop`)
- **Data:** 2026-12-14
- **Especificação de Origem:** `specs/090-site-jogos-neutros/spec.md`
- **Issue:** `#246`

---

## 1. Resumo Técnico

Só `site/` e o teste do site. Nenhum arquivo de `src/` muda.

## 2. Verificação Constitucional

- [x] **Artigo I (SDD)**: spec antes da edição; implementação após aprovação do `tasks.md`.
- [x] **Artigo II (MVVM)**: sem mudança em `src/`.
- [x] **Artigo III (Design System)**: o site já usa os próprios estilos (`site/styles.css`); nenhum token novo.
- [x] **Artigo IV (Qualidade)**: `siteIntegrity` atualizado antes do HTML.
- [x] **Artigo V (Governança)**: commits `docs`/`test` e PR para `develop` com `Closes #246`.

## 3. Mapeamento de Arquivos

```text
site/
├─ index.html              # meta description, letreiro (2x), atalho "Frase", cards Adedonha e Complete a Frase,
│                          # âncoras #jogo-frase/t-frase, etiqueta flutuante do herói e descrição do Quiz
├─ privacidade.html        # nomes dos jogos; seção 4 com a regra do pacote bíblico; versão 1.5
├─ termos.html             # nomes dos jogos; passagens bíblicas só nos pacotes bíblicos; versão 1.4
└─ assets/screens/
   ├─ adedonha.webp        # refeita: rodada com Adedonha Clássica (Nome, CEP / Lugar, Animal)
   ├─ frase.webp           # NOVA: Complete a Frase com um ditado popular
   └─ versiculo.webp       # REMOVER

tests/unit/siteIntegrity.test.ts   # nomes atuais + ausência dos nomes antigos
```

## 4. Capturas

Mesmo processo das capturas atuais (commit `ed118d2`): build web do app, viewport `412 × 892` a `2×`, reduzidas para `540 × 1169` e salvas em WebP com no máximo `40 KB`. A captura é feita com o Chrome em modo headless controlado por um script temporário (fora do repositório), com dados de teste no `localStorage` do próprio app local.

- **Complete a Frase:** 1 celular; equipes de teste, pacote *Ditados Populares*, uma lacuna marcada.
- **Adedonha:** sala multiplayer no servidor configurado em `.env`, só com o moderador de teste (a rodada não exige segundo jogador); letra escolhida manualmente, duas colunas preenchidas e saída da sala ao final.

## 5. Ajustes além da issue (para aprovação)

- **Etiqueta flutuante do herói:** "Bíblico · +10 pts" → "Animais · +10 pts", para o primeiro exemplo do site não sugerir um tema religioso.
- **Descrição do Quiz:** "Perguntas bíblicas e de conhecimentos gerais" → "Perguntas de vários temas, como conhecimentos gerais, ciência e Bíblia", alinhada aos pacotes atuais.

## 6. Riscos

1. **Servidor multiplayer:** se a sala de desenvolvimento não responder, a captura da Adedonha fica para depois e o card mantém o texto novo com a captura antiga.
2. **Política publicada antes do app:** publicar o site junto com a versão do app que já tem os nomes novos.
