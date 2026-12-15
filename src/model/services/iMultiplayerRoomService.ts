import type { IAdedonhaRoomService } from '@/model/services/iAdedonhaRoomService';
import type { ICidadeDormeRoomService } from '@/model/services/iCidadeDormeRoomService';
import type {
  IDesenhoRoomService,
  StartDesenhoTurnInput,
  SubmitDesenhoGuessResult,
} from '@/model/services/iDesenhoRoomService';

export type { StartDesenhoTurnInput, SubmitDesenhoGuessResult };

export interface IMultiplayerRoomService
  extends IAdedonhaRoomService,
    ICidadeDormeRoomService,
    IDesenhoRoomService {
  getLocalPlayerId(roomId?: string): Promise<string | null>;
  /**
   * Pede para a assinatura em tempo real da sala reconectar agora, sem esperar
   * a próxima tentativa automática. Não faz nada se a conexão já estiver aberta.
   */
  reconnectRoom(roomId: string): void;
}
