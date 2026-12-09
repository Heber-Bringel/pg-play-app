import type {
  HostModerationPlayer,
  HostModerationRoom,
  IHostModerationUseCases,
} from '@/usecase/iHostModerationUseCases';

export class HostModerationUseCases implements IHostModerationUseCases {
  getCurrentHost(room: HostModerationRoom | null): HostModerationPlayer | null {
    if (!room) return null;
    return room.players.find((p) => p.id === room.hostId) ?? null;
  }

  getNextHost(room: HostModerationRoom | null): HostModerationPlayer | null {
    if (!room) return null;
    return room.players.find((p) => p.id !== room.hostId) ?? null;
  }

  formatModeratorLabel(room: HostModerationRoom | null): string {
    const host = this.getCurrentHost(room);
    return host ? `${host.nickname} (Moderador)` : 'o Moderador';
  }
}
