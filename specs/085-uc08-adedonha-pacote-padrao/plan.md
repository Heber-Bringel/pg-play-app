# 🏗️ Plano de Implementação Técnica (`plan.md`): Adedonha — pacote padrão neutro

- **Branch:** `feat/234-adedonha-pacotes`
- **Data:** 2026-12-14
- **Especificação de Origem:** `specs/085-uc08-adedonha-pacote-padrao/spec.md`
- **Constituição de Referência:** `.specify/memory/constitution.md`
- **Issue:** `#234`

---

## 1. Resumo Técnico

Troca do pacote padrão, centralizado em uma constante de domínio. Nenhum contrato, rota ou formato de dados muda.

### Decisão: quem define o padrão da sala

Continua sendo o servidor, que cria a sala. O app não envia pacotes na criação. Consequência: em salas reais o padrão novo só vale **depois de publicar o worker**; até lá, elas seguem nascendo com o Bíblico, sem erro. Enviar o pacote na criação fica para a `#237`, que precisará disso para aplicar o perfil.

---

## 2. Verificação Constitucional (*Constitution Check*)

- [x] **Artigo I (SDD)**: implementação só após aprovação humana do `tasks.md`.
- [x] **Artigo II (MVVM)**: a View deixa de ter padrão próprio e usa os pacotes recebidos da ViewModel.
- [x] **Artigo III (Design System)**: nenhum token ou componente novo; mesmos `ExpressiveChip`.
- [x] **Artigo IV (Qualidade)**: testes antes do código; domínio sem dependência externa.
- [x] **Artigo V (Governança)**: commits por camada e PR com `Closes #234`.

---

## 3. Mapeamento de Arquivos

```text
src/
├─ model/entities/multiplayerSession.ts            # DEFAULT_ADEDONHA_PACKS; ordem do tipo AdedonhaPack
├─ infra/services/memoryMultiplayerRoomService.ts  # padrão da sala; respostas simuladas das novas categorias
├─ usecase/adedonhaUseCases.ts                     # ordem dos pacotes, padrão, 2 mensagens,
│                                                  #   normalizeBiblicalText -> normalizeAdedonhaText,
│                                                  #   remove SUGGESTED_BIBLICAL_COLUMNS (sem uso)
├─ viewmodel/useAdedonhaViewModel.ts               # padrão vindo do domínio
└─ view/components/adedonhaLobbySection.tsx        # ordem dos chips; sem padrão próprio

cloudflare/realtime-signaling/src/
├─ adedonhaEngine.ts                               # padrão da sala
└─ roomTypes.ts                                    # ordem do tipo

tests/
├─ unit/adedonhaUseCases.test.ts
├─ unit/cloudflareRoomEngines.test.ts
├─ hooks/useAdedonhaViewModel.test.ts
└─ demais testes que usam a sala padrão
```

---

## 4. Inventário do Design System

| Elemento | Componente | Mudança |
| :--- | :--- | :--- |
| Pacotes temáticos | `ExpressiveChip` | Só a ordem |

---

## 5. Estratégia de Testes

- **Use Case:** sala nova sem categoria ou sugestão bíblica; Bíblico sozinho resulta nas 3 categorias iniciais de hoje; último pacote não pode ser desmarcado.
- **Servidor:** sala nova com o padrão neutro; participante que entra depois recebe os pacotes alterados pelo anfitrião.
- **ViewModel:** `selectedPacks` e sugestões iniciais neutras.
- **Demonstração:** simulados respondem às 3 categorias com a letra sorteada.
- **Verificação final:** `npm run check`.

---

## 6. Riscos

1. **Um passo a mais para grupos cristãos:** até a `#237`, o Moderador marca o Bíblico em cada sala. Por isso a `#237` deve vir logo depois.
2. **Publicação do worker:** manual e fora deste PR; inclui também a mensagem alterada na `#233`.
