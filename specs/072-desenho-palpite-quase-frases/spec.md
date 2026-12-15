# Especificação: Palpite do Desenho com "Quase" para Frases e Feedback de Erro Distinto

- **Feature**: `072-desenho-palpite-quase-frases`
- **Branch**: `fix/200-desenho-palpite-feedback`
- **Status**: `Implementado`
- **Casos de Uso / Requisitos**: `UC12` (Desenho Relâmpago — Palpites e Pontuação)
- **Issue vinculada**: `#200` (relacionada a `#126` e `#183`)

---

## 1. Visão Geral (O QUE e POR QUÊ)

No teste multiplayer de 07/12/2026 (sala `NB7J38`, 5 jogadores, 3 turnos), nenhum palpite recebeu "quase" nem acertou. No turno de **"Jonas e a Baleia"**, Carla palpitou **"Jonas"** e recebeu o mesmo retorno de um erro qualquer.

### Diagnóstico (verificação da #126 antes de reimplementar)

- A detecção de proximidade da #126 **não regrediu**: ela está ativa no Worker (`isCloseGuess` em `cloudflare/realtime-signaling/src/roomTypes.ts`), chega ao app (`isClose` na resposta de `submitGuess`) e a tela mostra "É quase isso!" com ícone de fogo.
- A lacuna é de **regra**: o "quase" só cobre **erro de digitação** da frase inteira (distância Damerau-Levenshtein OSA ≤ 1 ou 2). "Jonas" contra "Jonas e a Baleia" tem distância 11, então é `miss`.
- **47 das 150 palavras** do catálogo do Desenho são frases compostas ("Arca de Noé", "Bolo de Aniversário", "Escovar os Dentes"…), então a lacuna afeta quase um terço dos turnos.
- A mensagem de erro **"Palpite enviado! Continue tentando."** parece uma confirmação de envio, não um retorno de erro.
- A mesma regra existe em **três cópias** que divergem na normalização (o Worker remove pontuação; o caso de uso e o serviço em memória não).

### Decisão do usuário (08/12/2026)

- **Acerto continua exigindo a frase inteira**, normalizando acentos, cedilha, maiúsculas, pontuação e espaços.
- **"Quase" passa a cobrir acerto parcial**: acertar pelo menos uma **palavra principal** da frase (ignorando artigos e preposições), aceitando erro de digitação na palavra.
- **A mensagem do "quase" não muda** ("É quase isso! Você está muito perto."): não revela quantas palavras faltam.
- Sinônimos ("peixe" para "baleia") **ficam fora** do escopo.

---

## 2. Histórias de Usuário e Cenários

### US1 — Acerto parcial de frase vira "quase"
**Dado** a palavra secreta "Jonas e a Baleia", **quando** um jogador palpita "Jonas", "baleia", "Jona" ou "jonas e o peixe", **então** recebe "É quase isso! Você está muito perto." e os outros veem "🔥 Fulano está quase lá!" sem ver o texto do palpite.

### US2 — Palavras de ligação e palavras curtas não disparam "quase"
**Dado** a palavra secreta "Jonas e a Baleia", **quando** o palpite é "e", "a" ou "de", **então** o resultado é erro comum. **Dado** "Ovo Frito", **quando** o palpite é "ovo", **então** é "quase" (palavra principal de 3 letras, só aceita igual); **quando** é "ova", é erro.

### US3 — Acerto exige a frase inteira
**Dado** a palavra secreta "Arca de Noé", **quando** o palpite é "ARCA DE NOE!", "arca  de  noé" ou "arcadenoe", **então** é acerto e soma pontos ao jogador e ao desenhista.

### US4 — Erro tem retorno próprio
**Dado** um palpite distante, **quando** é enviado, **então** o jogador vê **"Não é isso. Tente outro palpite!"** com ícone de **X em círculo**, distinto do "quase" (fogo) e do acerto (check), nunca só por cor.

### US5 — Fluxo de acerto ponta a ponta
**Dado** uma sala com desenhista e adivinhadores, **quando** o primeiro adivinhador acerta, **então** recebe a pontuação de primeiro acerto, o desenhista recebe bônus, o placar e o feed mostram "Fulano acertou! (+N pts)" e, quando todos acertam, o turno vai para o resumo.

---

## 3. Requisitos

- **RF1**: Normalização única do palpite e do segredo: remove acentos, cedilha e pontuação, converte para minúsculas e ignora espaços.
- **RF2**: Acerto = palpite normalizado igual ao segredo normalizado (sem espaços). Um artigo no começo (a, o, as, os, um, uma, uns, umas) é ignorado no palpite e no segredo: "o sol" acerta "Sol" e "uma girafa" acerta "Girafa"; o erro de digitação da frase inteira também vale sem o artigo ("uma girafs" é quase).
- **RF3**: "Quase" = erro de digitação da frase inteira (regra da #126, mantida) **ou** alguma palavra do palpite coincide com uma **palavra principal** do segredo (≥ 3 letras, fora da lista de artigos/preposições), com tolerância de 1 letra para palavras de 4 a 6 letras e 2 para 7 ou mais; palavras de 3 letras só valem iguais.
- **RF4**: Mesma regra no Worker (fonte da verdade online), no serviço em memória (offline/testes) e no caso de uso (documentação executável), com os mesmos casos de teste.
- **RNF1**: O palpite "quase" continua sem revelar o texto aos outros jogadores.
- **RNF2**: Erro, quase e acerto se distinguem por texto + ícone, além da cor (Princípio 3 do Design System).
- **RF5**: Vibração do palpite no celular de quem chutou, pelo `IGameFeedbackUseCases` já usado nos outros jogos: acerto = vibração de sucesso (+ som de acerto, se o som estiver ligado); quase = toque curto, sem som; erro = vibração de erro (+ som de erro, se ligado).
- **RNF3**: Movimento M3 Expressive com os tokens `motion.spring`: o retorno do palpite entra subindo e crescendo (mola `spatial`) com fade (mola `effects`) e ganha um acento por tipo (erro balança de lado, o fogo do quase pulsa, o acerto dá um "pop"); só as bolhas novas do feed entram com mola. Com "Reduzir movimento", tudo aparece já no lugar.

## 4. Fora do escopo

- Sinônimos e palavras relacionadas ("peixe" ≈ "baleia").
- Revelar quantas palavras faltam.
- Publicar o Worker (`npm run deploy`), que depende de login no Cloudflare e fica com o responsável.
