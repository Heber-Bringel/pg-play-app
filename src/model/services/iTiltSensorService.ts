import type { TiltGesture } from '@/model/entities/quemSouEuCard';
import type { DomainError } from '@/model/errors';

export interface ITiltSensorService {
  isAvailable(): Promise<boolean>;
  subscribe(
    onGesture: (gesture: TiltGesture) => void,
    cooldownMs?: number,
    onError?: (error: DomainError) => void
  ): () => void;
}
