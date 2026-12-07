import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import {
  AuthError,
  ConflictError,
  DataSourceError,
  ValidationError,
} from '@/model/errors';
import type { IMultiplayerSessionService } from '@/model/services/iMultiplayerSessionService';

export type SupabaseServiceConfig = {
  supabaseUrl: string;
  supabaseAnonKey: string;
};

type WebSessionStorageLike = {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
};

type SupabaseAuthStorageAdapter = {
  getItem: (key: string) => Promise<string | null> | string | null;
  setItem: (key: string, value: string) => Promise<void> | void;
  removeItem: (key: string) => Promise<void> | void;
};

// TODO (temporário): isolar sessão anônima por aba no Web usando sessionStorage
// para facilitar testes com múltiplos jogadores em abas do mesmo navegador.
// No mobile (Android/iOS), mantém AsyncStorage normalmente.
function resolveTemporaryAuthStorage(): SupabaseAuthStorageAdapter {
  const globalScope = globalThis as {
    sessionStorage?: WebSessionStorageLike;
  };
  const webSessionStorage = globalScope.sessionStorage;

  if (
    webSessionStorage &&
    typeof webSessionStorage.getItem === 'function' &&
    typeof webSessionStorage.setItem === 'function' &&
    typeof webSessionStorage.removeItem === 'function'
  ) {
    return {
      getItem: (key: string) => webSessionStorage.getItem(key),
      setItem: (key: string, value: string) => {
        webSessionStorage.setItem(key, value);
      },
      removeItem: (key: string) => {
        webSessionStorage.removeItem(key);
      },
    };
  }

  return AsyncStorage;
}

const ROOM_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export class SupabaseMultiplayerSessionService
  implements IMultiplayerSessionService
{
  private readonly supabaseUrl: string;
  private readonly supabaseAnonKey: string;
  private client?: SupabaseClient;
  private activeRoomId: string | null = null;
  private cachedUserId: string | null = null;

  constructor(
    config: SupabaseServiceConfig = {
      supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL ?? '',
      supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '',
    },
    customClient?: SupabaseClient
  ) {
    this.supabaseUrl = config.supabaseUrl.trim();
    this.supabaseAnonKey = config.supabaseAnonKey.trim();
    this.client = customClient;
  }

  ensureCredentials(): void {
    if (!this.supabaseUrl || !this.supabaseAnonKey) {
      throw new AuthError(
        'O modo multiplayer online não está disponível no momento. Tente novamente ou jogue em prática local.',
        { code: 'AUTH' }
      );
    }
  }

  getClient(): SupabaseClient {
    this.ensureCredentials();
    if (!this.client) {
      this.client = createClient(this.supabaseUrl, this.supabaseAnonKey, {
        auth: {
          storage: resolveTemporaryAuthStorage(),
          autoRefreshToken: true,
          persistSession: true,
          detectSessionInUrl: false,
        },
      });
    }
    return this.client;
  }

  async ensureAuthenticatedUserId(): Promise<string> {
    if (this.cachedUserId) {
      return this.cachedUserId;
    }

    const client = this.getClient();
    const { data: sessionData, error: sessionError } =
      await client.auth.getSession();
    if (sessionError) {
      throw new AuthError(
        'Não foi possível conectar ao modo online. Verifique sua internet e tente novamente.',
        { code: 'AUTH', cause: sessionError }
      );
    }
    if (sessionData.session?.user?.id) {
      const userId = sessionData.session.user.id;
      this.cachedUserId = userId;
      return userId;
    }

    const { data: anonData, error: anonError } =
      await client.auth.signInAnonymously();
    if (anonError || !anonData.user?.id) {
      throw new AuthError(
        'Não foi possível iniciar sua participação online. Verifique sua conexão e tente novamente.',
        { code: 'AUTH', cause: anonError }
      );
    }

    const userId = anonData.user.id;
    this.cachedUserId = userId;
    return userId;
  }

  async rotateAnonymousUserId(): Promise<string> {
    const client = this.getClient();
    const { data: anonData, error: anonError } =
      await client.auth.signInAnonymously();
    if (anonError || !anonData.user?.id) {
      throw new AuthError(
        'Não foi possível conectar este participante à sala. Tente novamente.',
        { code: 'AUTH', cause: anonError }
      );
    }
    this.cachedUserId = anonData.user.id;
    return this.cachedUserId;
  }

  getCachedUserId(): string | null {
    return this.cachedUserId;
  }

  async getLocalPlayerId(_roomId?: string): Promise<string | null> {
    this.ensureCredentials();
    try {
      return await this.ensureAuthenticatedUserId();
    } catch {
      return null;
    }
  }

  wrapError(err: unknown, fallbackMessage: string): never {
    if (
      err instanceof AuthError ||
      err instanceof ConflictError ||
      err instanceof DataSourceError ||
      err instanceof ValidationError
    ) {
      throw err;
    }
    if (err instanceof Error && err.message.trim()) {
      throw new DataSourceError(err.message);
    }
    throw new DataSourceError(fallbackMessage);
  }

  generatePinCode(): string {
    let code = '';
    for (let i = 0; i < 6; i++) {
      const idx = Math.floor(Math.random() * ROOM_CODE_CHARS.length);
      code += ROOM_CODE_CHARS[idx];
    }
    return code;
  }

  getActiveRoomId(): string | null {
    return this.activeRoomId;
  }

  setActiveRoomId(roomId: string | null): void {
    this.activeRoomId = roomId;
  }
}
