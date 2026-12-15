export interface ISoundService {
  // Acerto (Quiz, Forca palavra completa, Complete a Frase, Mímica e Quem Sou Eu): som curto e alegre ("plim").
  playCorrect(): Promise<void>;
  // Erro (Quiz, Forca palavra perdida, Complete a Frase): som curto e grave.
  playWrong(): Promise<void>;
  // Letra errada na Forca: clique discreto.
  playLetterWrong(): Promise<void>;
  // Passe / Pular (Mímica e Quem Sou Eu): "whoosh" curto.
  playPass(): Promise<void>;
  // Cronômetro acima de 10 segundos: tic-tac suave e baixo a cada segundo (spec 034).
  playTimerCalmTick(): Promise<void>;
  // Cronômetro nos últimos 10 segundos (10s -> 1s): pulso sonoro ritmado curto (< 200ms) a cada segundo.
  playTimerTick(): Promise<void>;
  // Cronômetro ao entrar nos 10 segundos finais: bipe curto de atenção (compatibilidade).
  playTimerCritical(): Promise<void>;
  // Cronômetro ao esgotar (1s -> 0s): apito/buzina curta.
  playTimerExpired(): Promise<void>;
  // Contagem pré-jogo (issue #99): bipe curto em "3", "2" e "1".
  playCountdownStep(): Promise<void>;
  // Contagem pré-jogo (issue #99): som alegre de largada no "VAI!".
  playGameStart(): Promise<void>;
  // Roleta da Adedonha (issue #209): giro do rolo (cliques de caça-níquel desacelerando), tocado no arranque.
  playRouletteSpin(): Promise<void>;
  // Roleta da Adedonha (issue #209): "clac" com sino quando o rolo trava na letra.
  playRouletteLock(): Promise<void>;
  // Roleta da Adedonha (issue #209): "pop" com arpejo brilhante quando a letra salta e explode.
  playLetterReveal(): Promise<void>;
}
