export type SocketPresenceEntry = {
  id?: string;
  isExcluded?: boolean;
};

/**
 * Coleta os IDs de jogadores com WebSocket ativo na sala, ignorando
 * espectadores convidados e sockets explicitamente removidos por desconexão.
 */
export function collectConnectedPlayerIds(
  entries: ReadonlyArray<SocketPresenceEntry>,
  guestTag = 'guest'
): Set<string> {
  const connected = new Set<string>();
  for (const entry of entries) {
    if (entry.isExcluded) continue;
    if (entry.id && entry.id !== guestTag) {
      connected.add(entry.id);
    }
  }
  return connected;
}
