import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { hostModerationUseCases } from '@/di/container';
import type {
  HostModerationPlayer,
  HostModerationRoom,
  IHostModerationUseCases,
} from '@/usecase/iHostModerationUseCases';

export type { HostModerationPlayer, HostModerationRoom };

export type HostModerationParams = {
  room: HostModerationRoom | null;
  isCurrentPlayerHost: boolean;
  defaultExitDescription: string;
};

export type HostModerationState = {
  hostNickname: string | null;
  nextHostNickname: string | null;
  moderatorLabel: string;
  hostTransferNotice: string | null;
  exitConfirmDescription: string;
};

export type HostModerationActions = {
  handleDismissHostTransferNotice: () => void;
};

/**
 * Monta a descrição do modal de saída informando transferência automática
 * quando o jogador atual é o moderador da sala.
 */
export function buildExitConfirmDescription(params: {
  isCurrentPlayerHost: boolean;
  nextHostNickname: string | null;
  defaultDescription: string;
}): string {
  const { isCurrentPlayerHost, nextHostNickname, defaultDescription } = params;
  if (!isCurrentPlayerHost) {
    return defaultDescription;
  }
  if (nextHostNickname) {
    return `Ao sair, a moderação da sala será transferida automaticamente para ${nextHostNickname}.`;
  }
  return 'Como você é o único participante na sala, ela será encerrada ao sair.';
}

/**
 * Gera a mensagem do banner informativo quando ocorre troca de moderador
 * dentro da mesma sala.
 */
export function buildHostTransferNotice(params: {
  previousHostNickname: string | null;
  newHostNickname: string | null;
  isCurrentPlayerNewHost: boolean;
}): string {
  const { previousHostNickname, newHostNickname, isCurrentPlayerNewHost } =
    params;

  if (isCurrentPlayerNewHost) {
    return previousHostNickname
      ? `${previousHostNickname} saiu da sala e você assumiu a moderação.`
      : 'Você assumiu a moderação da sala.';
  }

  const resolvedNewHost = newHostNickname ?? 'Outro participante';
  return previousHostNickname
    ? `${previousHostNickname} saiu da sala e ${resolvedNewHost} assumiu a moderação.`
    : `${resolvedNewHost} assumiu a moderação da sala.`;
}

/**
 * Monitora mudanças de `hostId` na sala multiplayer e gera avisos legíveis
 * de transferência de moderação para o banner e o modal de saída.
 */
export function useHostModerationViewModel(
  params: HostModerationParams,
  useCase: IHostModerationUseCases = hostModerationUseCases
): [HostModerationState, HostModerationActions] {
  const { room, isCurrentPlayerHost, defaultExitDescription } = params;
  const [hostTransferNotice, setHostTransferNotice] = useState<string | null>(
    null
  );

  const trackedRoomIdRef = useRef<string | null>(null);
  const previousHostIdRef = useRef<string | null>(null);
  const previousHostNicknameRef = useRef<string | null>(null);

  const hostNickname = useMemo(
    () => useCase.getCurrentHost(room)?.nickname ?? null,
    [room, useCase]
  );
  const nextHostNickname = useMemo(
    () => useCase.getNextHost(room)?.nickname ?? null,
    [room, useCase]
  );
  const moderatorLabel = useMemo(
    () => useCase.formatModeratorLabel(room),
    [room, useCase]
  );

  const roomId = room?.id ?? null;
  const roomHostId = room?.hostId ?? null;

  useEffect(() => {
    if (!roomId || !roomHostId) {
      trackedRoomIdRef.current = null;
      previousHostIdRef.current = null;
      previousHostNicknameRef.current = null;
      setHostTransferNotice(null);
      return;
    }

    if (trackedRoomIdRef.current !== roomId) {
      trackedRoomIdRef.current = roomId;
      previousHostIdRef.current = roomHostId;
      previousHostNicknameRef.current = hostNickname;
      setHostTransferNotice(null);
      return;
    }

    if (
      previousHostIdRef.current !== null &&
      previousHostIdRef.current !== roomHostId
    ) {
      const notice = buildHostTransferNotice({
        previousHostNickname: previousHostNicknameRef.current,
        newHostNickname: hostNickname,
        isCurrentPlayerNewHost: isCurrentPlayerHost,
      });
      previousHostIdRef.current = roomHostId;
      previousHostNicknameRef.current = hostNickname;
      setHostTransferNotice(notice);
      return;
    }

    if (previousHostNicknameRef.current === null && hostNickname !== null) {
      previousHostNicknameRef.current = hostNickname;
    }
  }, [roomId, roomHostId, hostNickname, isCurrentPlayerHost]);

  const handleDismissHostTransferNotice = useCallback(() => {
    setHostTransferNotice(null);
  }, []);

  const exitConfirmDescription = useMemo(
    () =>
      buildExitConfirmDescription({
        isCurrentPlayerHost,
        nextHostNickname,
        defaultDescription: defaultExitDescription,
      }),
    [isCurrentPlayerHost, nextHostNickname, defaultExitDescription]
  );

  const state: HostModerationState = {
    hostNickname,
    nextHostNickname,
    moderatorLabel,
    hostTransferNotice,
    exitConfirmDescription,
  };

  const actions: HostModerationActions = {
    handleDismissHostTransferNotice,
  };

  return [state, actions];
}
