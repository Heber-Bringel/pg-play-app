export type HostModerationPlayer = {
  id: string;
  nickname: string;
};

export type HostModerationRoom = {
  id: string;
  hostId: string;
  players: readonly HostModerationPlayer[];
};

export interface IHostModerationUseCases {
  /** Retorna o jogador que é o moderador atual da sala, ou `null`. */
  getCurrentHost(room: HostModerationRoom | null): HostModerationPlayer | null;
  /** Retorna o primeiro jogador restante que assumirá a moderação se o moderador atual sair. */
  getNextHost(room: HostModerationRoom | null): HostModerationPlayer | null;
  /** Formata o rótulo pronto para exibição nas telas (`"<nome> (Moderador)"` ou `"o Moderador"`). */
  formatModeratorLabel(room: HostModerationRoom | null): string;
}
