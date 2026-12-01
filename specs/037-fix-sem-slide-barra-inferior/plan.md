# 🏗️ Plano de Implementação Técnica (`plan.md`): fix-sem-slide-barra-inferior

- **Branch:** `fix/037-sem-slide-barra-inferior`
- **Data:** 2026-11-30
- **Issue:** `#100`

## 1. Resumo Técnico

A animação de cada rota do `Stack` vem das `options` da tela de destino. Basta declarar as três rotas da barra inferior como `Stack.Screen` com `animation: 'fade'` no `_layout.tsx`. Como `router.replace` e `router.push` usam a animação da tela que entra, ir para Início, Equipes ou Placar passa a ser fade, e abrir um jogo continua com slide. Nenhuma ViewModel precisa mudar.

## 2. Verificação Constitucional

- [x] **Artigo II (Rotas Finas)**: só `_layout.tsx`, que pode importar `expo-router`.
- [x] **Artigo II (Navegação na ViewModel)**: chamadas de `router` continuam nas ViewModels.

## 3. Arquivos

```text
src/app/_layout.tsx
tests/components/rootLayoutTransitions.test.tsx
```
