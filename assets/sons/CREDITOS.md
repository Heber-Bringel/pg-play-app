# Créditos e Licenças dos Efeitos Sonoros (`assets/sons/`)

Todos os arquivos de áudio deste diretório foram sintetizados matematicamente (síntese aditiva PCM 16-bit mono, `22.050 Hz`) especificamente para o projeto **PG PLAY** (IFPI Campus Piripiri) e estão dedicados ao domínio público sob a licença **CC0 1.0 Universal (Public Domain Dedication)**.

- **Autor / Origem:** Equipe PG PLAY (síntese procedural própria no repositório, zero amostras de terceiros)
- **Licença:** [CC0 1.0 Universal (Public Domain)](https://creativecommons.org/publicdomain/zero/1.0/) — livre de direitos autorais para qualquer uso.

## Catálogo de Sons (`Issues #84 e #92` · `specs/027-ds-sons-de-jogo/` e `specs/028-ds-som-contagem-regressiva/` e `specs/034-ds-tique-cronometro/` e `specs/035-ds-contagem-pre-jogo/` e `specs/070-adedonha-roleta-slot/`)

| Arquivo | Evento | Descrição Acústica | Duração | Tamanho | Licença |
| :--- | :--- | :--- | :---: | :---: | :---: |
| `acerto.wav` | Acerto (`playCorrect`) | Arpejo curto e alegre ("plim", `C6 → E6`, `1046.5 Hz → 1318.5 Hz`) | `0,22 s` | `~9,7 KB` | CC0 1.0 |
| `erro.wav` | Erro (`playWrong`) | Tom curto e grave descendente (`G3 → Eb3`, `196 Hz → 155.56 Hz`) | `0,25 s` | `~11,1 KB` | CC0 1.0 |
| `letra-errada.wav` | Letra errada na Forca (`playLetterWrong`) | Clique discreto de frequência descendente (`320 Hz → 180 Hz`) | `0,08 s` | `~3,6 KB` | CC0 1.0 |
| `passe.wav` | Passe / Pular (`playPass`) | *Whoosh / Swoosh* aerodinâmico de passagem rápida de ar (ruído filtrado em cascata `280 Hz → 2.880 Hz`) | `0,28 s` | `~12,4 KB` | CC0 1.0 |
| `tique-calmo.wav` | Tempo correndo acima de 10s (`playTimerCalmTick`) | Tic-tac suave de bloco de madeira (`740 Hz` + harmônico `1.480 Hz`, ataque de `1,5 ms`, pico `~ -10 dBFS`, ~9 dB abaixo do `tick-10s.wav`) a cada segundo | `0,07 s` | `~3,1 KB` | CC0 1.0 |
| `tick-10s.wav` | Contagem ritmada nos 10s finais (`playTimerTick`) | Pulso percussivo ritmado de contagem regressiva (`C6/G6` com ataque de `2 ms`, `< 200 ms`) a cada segundo (`10s → 1s`) | `0,12 s` | `~5,3 KB` | CC0 1.0 |
| `alerta-10s.wav` | Alerta crítico (`playTimerCritical`) | Bipe curto de atenção em `A5` (`880 Hz`) | `0,14 s` | `~6,2 KB` | CC0 1.0 |
| `contagem.wav` | Contagem pré-jogo "3, 2, 1" (`playCountdownStep`) | Bipe curto em `D5` (`587 Hz` + harmônico), decaimento suave | `0,15 s` | `~6,7 KB` | CC0 1.0 |
| `largada.wav` | "VAI!" da contagem pré-jogo (`playGameStart`) | Arpejo alegre `D6 → A6` (`1.175 Hz → 1.760 Hz`) sustentado | `0,42 s` | `~18,6 KB` | CC0 1.0 |
| `tempo-esgotado.wav` | Tempo esgotado em 0s (`playTimerExpired`) | Apito trinado de árbitro/juiz (*"piriiririm"*, dupla cavidade `2.760 Hz / 2.945 Hz` com modulação de ervilha a `36 Hz`) | `0,68 s` | `~30,0 KB` | CC0 1.0 |
| `roleta-giro.wav` | Giro do rolo da Roleta da Adedonha, tocado no arranque (`playRouletteSpin`, #209) | 19 cliques mecânicos de caça-níquel (ruído com decaimento de `4 ms` + ressonância `2.400 Hz` / `1.200 Hz`) no ritmo da curva *emphasized decelerate* do rolo (densos no arranque, espaçando até parar), pico `-8 dBFS` | `2,5 s` | `~107,7 KB` | CC0 1.0 |
| `roleta-trava.wav` | Rolo travando na letra sorteada (`playRouletteLock`, #209) | *"Clac"* grave (`160 Hz → 80 Hz`) + sino curto em `A5` (`880 Hz` + harmônicos) | `0,45 s` | `~19,4 KB` | CC0 1.0 |
| `letra-revelada.wav` | Letra salta e explode em partículas (`playLetterReveal`, #209) | *"Pop"* (ruído suavizado + varredura `600 → 120 Hz`) + arpejo `C6–E6–G6–C7` + cintilância modulada a `22 Hz` | `0,80 s` | `~34,5 KB` | CC0 1.0 |

Os três sons da roleta são gerados de forma reproduzível por `node scripts/gerar-sons-roleta.mjs`.
