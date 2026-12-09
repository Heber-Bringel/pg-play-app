# Especificação 076 — Aviso de Transferência de Moderação no Lobby Multiplayer

**Issue relacionada:** #203 (`[DS/UX] Transferência silenciosa de moderação ao sair do lobby; sem aviso de quem assumiu`)
**Módulos afetados:** Desenho Relâmpago, Adedonha Bíblica e Cidade Dorme (salas multiplayer)

---

## Contexto e Problema

Quando o moderador sai da sala multiplayer, o backend transfere a moderação automaticamente para o primeiro jogador restante na lista. Entretanto:
1. Nenhum aviso é exibido aos jogadores restantes informando que o moderador saiu ou quem assumiu a moderação;
2. O modal de confirmação de saída do moderador (inclusive do moderador promovido) exibe uma mensagem genérica sem informar que a moderação passará para o próximo participante;
3. As mensagens de espera dos convidados usam apenas `"o Moderador"` sem identificar o apelido do moderador atual.

---

## Histórias de Usuário e Critérios de Aceite

### US-01 — Aviso de transferência de moderação para todos na sala
**Como** participante de uma sala multiplayer (novo moderador ou convidado),  
**Quero** receber um banner informativo claro quando a moderação mudar de jogador,  
**Para que** todos saibam imediatamente quem saiu e quem assumiu o controle da sala.

- **Dado** que estou no lobby ou em partida de Desenho Relâmpago, Adedonha Bíblica ou Cidade Dorme com o moderador `Heber` e a primeira convidada `Carla`,  
  **Quando** `Heber` sai da sala e a moderação passa para `Carla`,  
  **Então** `Carla` vê um banner informativo (`tone="info"`, ícone `crown`, título `"Moderação transferida"`) dizendo `"Heber saiu da sala e você assumiu a moderação."`,  
  **E** os demais convidados veem `"Heber saiu da sala e Carla assumiu a moderação."`, podendo dispensar o aviso manualmente.

### US-02 — Modal de confirmação de saída do moderador
**Como** moderador atual da sala (original ou promovido após a saída de outro),  
**Quero** ser avisado no modal de saída sobre quem assumirá a moderação (ou que a sala será encerrada se eu estiver sozinho),  
**Para que** eu entenda o impacto da minha saída antes de confirmar.

- **Dado** que sou o moderador atual e há pelo menos outro jogador (`Carla`),  
  **Quando** toco em `"Sair"` e abro o `ConfirmModal`,  
  **Então** a descrição informa `"Ao sair, a moderação da sala será transferida automaticamente para Carla."`.
- **Dado** que sou o único jogador restante na sala,  
  **Quando** abro o `ConfirmModal`,  
  **Então** a descrição informa `"Como você é o único participante na sala, ela será encerrada ao sair."`.
- **Dado** que sou convidado,  
  **Quando** abro o `ConfirmModal`,  
  **Então** a descrição padrão do jogo continua sendo exibida.

### US-03 — Mensagens de espera dos convidados com o nome do moderador
**Como** jogador convidado,  
**Quero** que as mensagens de espera e avisos de configuração identifiquem o moderador atual pelo apelido,  
**Para que** eu saiba a quem me dirigir para iniciar a partida ou alterar regras.

- **Dado** que `Carla` é a moderadora atual,  
  **Quando** um convidado visualiza o card de espera ou o aviso de configurações nos 3 jogos multiplayer,  
  **Então** o texto identifica `Carla (Moderador)`.
