# 📋 Especificação de Funcionalidade (`spec.md`): Pacotes de conteúdo com um só mecanismo (`RF28`)

- **Branch:** `feat/236-pacotes-unificados`
- **Criado em:** 2026-12-14
- **Status:** Implementada
- **Caso(s) de Uso / Requisito(s):** `UC03`, `UC04`, `UC05`, `UC08`, `UC09`, `UC10`, `UC12` (`RF12`, `RF28`, `RF29`, `RF30`) — Ref.: `docs/requisitos/requisitos-e-casos-de-uso-pg-play.md`
- **Issue vinculada:** `#236` (épico `#232`)

---

## 1. Situação atual

Os 7 jogos com pacotes já deixam escolher o conteúdo, mas cada um faz do seu jeito:

| Ponto | Hoje |
| :--- | :--- |
| Lista de pacotes | `ContentPack` cobre 4 jogos e nenhuma tela o usa; cada jogo repete a própria lista |
| Desmarcar o último pacote | Mímica, Quiz, Forca, Desenho e Adedonha impedem; Quem Sou Eu? e Complete a Frase deixam ficar sem nenhum |
| Mensagem | 8 textos diferentes para a mesma regra |
| Chips | Quem Sou Eu? e Complete a Frase não têm a legenda "mínimo 1 pacote" nem o rótulo acessível "Pacote …" |

### Decisões do usuário (2026-12-14)

1. **Quem Sou Eu? não ganha pacote Bíblico.** A issue pede para separar as cartas bíblicas, mas o banco não tem nenhuma. O jogo segue com os 9 pacotes atuais.
2. **A unificação vale para os 7 jogos**, e não só para os 3 que faltavam.

---

## 2. Cenários de Usuário & Testes de Aceitação

### História de Usuário 1 — Sempre há um pacote ativo (Prioridade: P1)

Como **líder**, quero que o app não me deixe ficar sem pacotes, para nunca descobrir o erro só ao iniciar.

**Cenários de Aceitação:**

1. **Dado** qualquer um dos 7 jogos com um só pacote marcado, **Quando** o líder toca nele, **Então** ele continua marcado e aparece "Mantenha pelo menos 1 pacote selecionado."
2. **Dado** esse aviso na tela, **Quando** o líder marca outro pacote, **Então** o aviso some.

### História de Usuário 2 — Só entra conteúdo dos pacotes marcados (Prioridade: P1)

Como **líder de um grupo qualquer**, quero desmarcar o pacote Bíblico e não ver conteúdo religioso, para jogar com qualquer pessoa.

**Cenários de Aceitação:**

1. **Dado** os pacotes bíblicos desmarcados, **Quando** o conteúdo da partida é sorteado, **Então** nenhum item pertence a eles.
2. **Dado** que o conteúdo dos pacotes marcados acabou, **Quando** não há mais o que sortear, **Então** a partida encerra como hoje, sem recorrer a pacotes desmarcados.

### História de Usuário 3 — Mesma aparência em todos os jogos (Prioridade: P2)

1. **Dado** a preparação do Quem Sou Eu? ou do Complete a Frase, **Quando** o líder vê os pacotes, **Então** encontra a legenda de mínimo de 1 pacote e o leitor de tela anuncia "Pacote …", como nos outros jogos.

### Casos de Borda

- **Pacote desconhecido** (por exemplo, sala criada por outra versão do app): o Use Case recusa com `ValidationError`.
- **Adedonha:** não tem banco de palavras; os pacotes definem as categorias. A regra de acrescentar e retirar categorias não muda.
- **Participante em sala multiplayer:** continua sem poder alterar pacotes.

---

## 3. Requisitos da Funcionalidade

- **`RF-01`**: `ContentPackGameId` inclui `adedonha`, `quem-sou-eu` e `frase`, com as categorias de cada um ligadas ao jogo pelo tipo.
- **`RF-02`**: Uma única lista define os pacotes dos 7 jogos. As listas repetidas nas ViewModels, Views e Use Cases saem.
- **`RF-03`**: Uma única regra no Use Case marca, desmarca e valida pacotes, com uma só mensagem.
- **`RF-04`**: Quem Sou Eu? e Complete a Frase passam a impedir que o último pacote seja desmarcado.
- **`RF-05`**: Pedir conteúdo com lista vazia de pacotes nunca devolve o banco inteiro.
- **`RF-06`**: Os chips de pacote têm legenda e rótulo acessível iguais nos jogos de 1 celular.
- **`RF-07`**: O pacote Bíblico vai para o fim da lista em Mímica, Quiz, Forca e Desenho, como a `#234` fez na Adedonha. Continua pré-selecionado.

### Fora de escopo

- Cartas, palavras, perguntas e frases: nenhum conteúdo é criado, removido ou movido.
- Pacotes padrão: continuam os mesmos de hoje em cada jogo.
- Servidor (`cloudflare/`): é um pacote separado e mantém a própria lista.
- Requisitos e documentos dos jogos: `#238`.
- Saída e layout do Quem Sou Eu?: `#230`, com RogerPierre.

---

## 4. Critérios de Sucesso

- **`CS-01`**: Um teste percorre os 7 jogos e prova que o último pacote não pode ser desmarcado.
- **`CS-02`**: Um teste prova, em cada jogo com pacote bíblico, que nada bíblico é sorteado com ele desmarcado.
- **`CS-03`**: Um teste prova que todo item dos bancos pertence a um pacote da lista única.
- **`CS-04`**: `npm run check` executa com **0 violações**.
