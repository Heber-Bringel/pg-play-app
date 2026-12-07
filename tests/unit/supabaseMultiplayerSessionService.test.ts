import type { SupabaseClient } from '@supabase/supabase-js';
import { MemoryMultiplayerRoomService } from '@/infra/services/memoryMultiplayerRoomService';
import { SupabaseAdedonhaRoomService } from '@/infra/services/supabaseAdedonhaRoomService';
import { SupabaseCidadeDormeRoomService } from '@/infra/services/supabaseCidadeDormeRoomService';
import { SupabaseDesenhoRoomService } from '@/infra/services/supabaseDesenhoRoomService';
import { SupabaseMultiplayerRoomService } from '@/infra/services/supabaseMultiplayerRoomService';
import { SupabaseMultiplayerSessionService } from '@/infra/services/supabaseMultiplayerSessionService';
import {
  AuthError,
  ConflictError,
  DataSourceError,
  ValidationError,
} from '@/model/errors';

describe('SupabaseMultiplayerSessionService & Fachada Compose (Issue #165)', () => {
  it('não lança erro no construtor quando credenciais estão vazias, lançando AuthError apenas sob demanda', async () => {
    const session = new SupabaseMultiplayerSessionService({
      supabaseUrl: '',
      supabaseAnonKey: '',
    });

    expect(() => session.ensureCredentials()).toThrow(AuthError);
    await expect(session.getLocalPlayerId()).rejects.toThrow(AuthError);
  });

  it('reutiliza a mesma sessão anônima em cache entre chamadas e atualiza na rotação', async () => {
    let anonCounter = 0;
    const fakeClient = {
      auth: {
        getSession: jest.fn(async () => ({
          data: { session: null },
          error: null,
        })),
        signInAnonymously: jest.fn(async () => {
          anonCounter += 1;
          return {
            data: { user: { id: `anon-${anonCounter}` } },
            error: null,
          };
        }),
      },
    } as unknown as SupabaseClient;

    const session = new SupabaseMultiplayerSessionService(
      {
        supabaseUrl: 'https://proj.supabase.co',
        supabaseAnonKey: 'anon-key',
      },
      fakeClient
    );

    expect(session.getCachedUserId()).toBeNull();
    const first = await session.ensureAuthenticatedUserId();
    const second = await session.ensureAuthenticatedUserId();
    expect(first).toBe('anon-1');
    expect(second).toBe('anon-1');
    expect(session.getCachedUserId()).toBe('anon-1');
    expect(
      (fakeClient.auth.signInAnonymously as jest.Mock).mock.calls.length
    ).toBe(1);

    const rotated = await session.rotateAnonymousUserId();
    expect(rotated).toBe('anon-2');
    expect(session.getCachedUserId()).toBe('anon-2');
  });

  it('retorna null em getLocalPlayerId se autenticação falhar e gera PIN válido de 6 caracteres', async () => {
    const fakeFailClient = {
      auth: {
        getSession: jest.fn(async () => ({
          data: { session: null },
          error: { message: 'network down' },
        })),
      },
    } as unknown as SupabaseClient;

    const session = new SupabaseMultiplayerSessionService(
      {
        supabaseUrl: 'https://proj.supabase.co',
        supabaseAnonKey: 'anon-key',
      },
      fakeFailClient
    );

    await expect(session.getLocalPlayerId()).resolves.toBeNull();

    const pin = session.generatePinCode();
    expect(pin).toMatch(/^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/);

    session.setActiveRoomId('room-123');
    expect(session.getActiveRoomId()).toBe('room-123');
    session.setActiveRoomId(null);
    expect(session.getActiveRoomId()).toBeNull();
  });

  it('preserva DomainErrors em wrapError e envolve erros genéricos em DataSourceError', () => {
    const session = new SupabaseMultiplayerSessionService({
      supabaseUrl: 'https://proj.supabase.co',
      supabaseAnonKey: 'anon-key',
    });

    const vErr = new ValidationError('Inválido');
    const cErr = new ConflictError('Conflito');
    expect(() => session.wrapError(vErr, 'Fallback')).toThrow(vErr);
    expect(() => session.wrapError(cErr, 'Fallback')).toThrow(cErr);
    expect(() =>
      session.wrapError(new Error('Erro específico'), 'Fallback')
    ).toThrow(new DataSourceError('Erro específico'));
    expect(() => session.wrapError('raw', 'Mensagem amigável')).toThrow(
      new DataSourceError('Mensagem amigável')
    );
  });

  it('fachada SupabaseMultiplayerRoomService encaminha chamadas ao delegateService quando informado', async () => {
    const memory = new MemoryMultiplayerRoomService();
    const sessionService = new SupabaseMultiplayerSessionService({
      supabaseUrl: 'https://proj.supabase.co',
      supabaseAnonKey: 'anon-key',
    });
    const getClient = () => sessionService.getClient();
    const facade = new SupabaseMultiplayerRoomService(
      {
        sessionService,
        adedonhaService: new SupabaseAdedonhaRoomService(
          sessionService,
          getClient
        ),
        cidadeDormeService: new SupabaseCidadeDormeRoomService(
          sessionService,
          getClient
        ),
        desenhoService: new SupabaseDesenhoRoomService(
          sessionService,
          getClient
        ),
      },
      memory
    );

    const adedonhaRoom = await facade.createAdedonhaRoom('Anfitrião');
    expect(adedonhaRoom.players[0].nickname).toBe('Anfitrião');

    const cdRoom = await facade.createCidadeDormeRoom('Narrador');
    expect(cdRoom.players[0].nickname).toBe('Narrador');

    const desenhoRoom = await facade.createDesenhoRoom('Artista');
    expect(desenhoRoom.players[0].nickname).toBe('Artista');

    await expect(facade.getLocalPlayerId()).resolves.toBeTruthy();
  });
});
