import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';

type JsonNode = {
  type?: string;
  props?: Record<string, unknown>;
  children?: unknown[];
};

const hasMaterialIcon = (node: unknown, iconName: string): boolean => {
  if (Array.isArray(node)) {
    return node.some((child) => hasMaterialIcon(child, iconName));
  }
  if (!node || typeof node !== 'object') {
    return false;
  }
  const json = node as JsonNode;
  if (json.type === 'MaterialCommunityIcons' && json.props?.name === iconName) {
    return true;
  }
  return Array.isArray(json.children)
    ? json.children.some((child) => hasMaterialIcon(child, iconName))
    : false;
};
import type { DesenhoCategory } from '@/model/entities/drawingChallenge';
import type {
  AdedonhaRoom,
  CidadeDormeRoom,
  DesenhoRoom,
} from '@/model/entities/multiplayerSession';
import { AdedonhaLobbySection } from '@/view/components/adedonhaLobbySection';
import { CidadeDormeLobbySection } from '@/view/components/cidadeDormeLobbySection';
import { DesenhoLobbySection } from '@/view/components/desenhoLobbySection';
import { MultiplayerEntrySection } from '@/view/components/multiplayerEntrySection';

const ALL_CATEGORIES: DesenhoCategory[] = [
  'Bíblico',
  'Animais',
  'Objetos',
  'Comidas',
  'Lugares e Natureza',
  'Transportes',
  'Profissões',
  'Esportes',
  'Ações',
  'Instrumentos Musicais',
];

const sampleDesenhoRoom: DesenhoRoom = {
  id: 'room-desenho-1',
  code: 'DR2026',
  gameType: 'desenho',
  hostId: 'p1',
  phase: 'lobby',
  version: 1,
  phaseEndsAt: null,
  config: {
    turnDurationSeconds: 90,
    totalRounds: 2,
    categories: ['Bíblico', 'Animais'],
  },
  currentRound: 1,
  drawerOrder: [],
  currentDrawerIndex: 0,
  currentDrawerId: null,
  currentCardCategory: null,
  currentSecretWord: null,
  usedCardIds: [],
  elements: [],
  guesses: [],
  players: [
    {
      id: 'p1',
      nickname: 'Roger',
      isHost: true,
      score: 0,
      drawingScore: 0,
      firstGuessCount: 0,
      hasGuessedCurrentTurn: false,
    },
    {
      id: 'p2',
      nickname: 'Ana',
      isHost: false,
      score: 0,
      drawingScore: 0,
      firstGuessCount: 0,
      hasGuessedCurrentTurn: false,
    },
  ],
};

const sampleAdedonhaRoom: AdedonhaRoom = {
  id: 'room-ad-1',
  code: 'PG2026',
  gameType: 'adedonha',
  hostId: 'p1',
  phase: 'lobby',
  version: 1,
  phaseEndsAt: null,
  config: {
    columns: ['Personagem Bíblico', 'Livro da Bíblia'],
    roundDurationSeconds: 90,
    totalRounds: 5,
    excludeHardLetters: true,
  },
  currentRound: 1,
  currentLetter: null,
  usedLetters: [],
  currentTallyColumnIndex: 0,
  stopTriggeredBy: null,
  players: [
    {
      id: 'p1',
      nickname: 'Heber',
      isHost: true,
      score: 0,
      stopCount: 0,
      uniqueAnswersCount: 0,
    },
    {
      id: 'p2',
      nickname: 'Ana',
      isHost: false,
      score: 0,
      stopCount: 0,
      uniqueAnswersCount: 0,
    },
  ],
  submissions: [],
};

const sampleCidadeDormeRoom: CidadeDormeRoom = {
  id: 'room-cd-1',
  code: 'CD2026',
  gameType: 'cidade-dorme',
  hostId: 'p1',
  phase: 'lobby',
  version: 1,
  config: {
    narratorVoice: 'masculina',
    assassinCount: 1,
    dayDebateSeconds: 120,
    nightTurnSeconds: 30,
    revealRoleOnDeath: true,
  },
  currentRound: 1,
  phaseEndsAt: null,
  narratorCaption: 'Sala pronta no Lobby.',
  players: [
    {
      id: 'p1',
      nickname: 'Líder',
      isHost: true,
      isAlive: true,
      isReady: false,
      role: 'detetive',
      hasVoted: false,
    },
    {
      id: 'p2',
      nickname: 'Ana',
      isHost: false,
      isAlive: true,
      isReady: false,
      role: 'cidadao',
      hasVoted: false,
    },
  ],
  allyAssassinIds: [],
  nightTargetId: null,
  nightProtectedId: null,
  detectiveVerdict: null,
  votesByPlayerId: {},
  dawnReport: null,
  voteReport: null,
  winner: null,
};

describe('Padronização de Inscrição e Lobby Multiplayer (Spec 048)', () => {
  it('MultiplayerEntrySection alterna entre Criar Sala e Entrar com PIN preservando apelido, trata loading/erro e controla sala demo', async () => {
    const onCreateRoom = jest.fn().mockResolvedValue(true);
    const onJoinRoom = jest.fn().mockResolvedValue(true);
    const onJoinDemoRoom = jest.fn().mockResolvedValue(true);
    const onExitArena = jest.fn();

    const screen = await render(
      <MultiplayerEntrySection
        gameTitle="Desenho Relâmpago · Sala Multiplayer"
        gameDescription="Descrição do jogo"
        playersTag="2 a 16 jogadores"
        gameIcon="palette"
        isRealtimeEnabled={false}
        error="Informe um apelido válido."
        demoButtonLabel="Jogar Partida de Exemplo"
        onExitArena={onExitArena}
        onCreateRoom={onCreateRoom}
        onJoinRoom={onJoinRoom}
        onJoinDemoRoom={onJoinDemoRoom}
      />
    );

    expect(screen.getByText('Prática Local')).toBeTruthy();
    expect(screen.getByText('Identificação na Sala')).toBeTruthy();
    expect(screen.getByText('Informe um apelido válido.')).toBeTruthy();
    expect(screen.getByText('Criar Sala').props.numberOfLines).toBe(1);
    expect(screen.getByText('Entrar com PIN').props.numberOfLines).toBe(1);

    await fireEvent.changeText(screen.getByLabelText('Seu Apelido'), 'Roger');
    await fireEvent.press(screen.getByLabelText('Criar Sala (Moderador)'));
    expect(onCreateRoom).toHaveBeenCalledWith('Roger');

    // Alterna para Entrar com PIN mantendo o apelido digitado
    await fireEvent.press(screen.getByLabelText('Modo Entrar com Código PIN'));
    await fireEvent.changeText(
      screen.getByLabelText('Código PIN da Sala'),
      'DR2026'
    );
    await fireEvent.press(screen.getByLabelText('Entrar na Sala'));
    expect(onJoinRoom).toHaveBeenCalledWith('DR2026', 'Roger');

    // Rodapé demo visível quando offline + callback fornecido
    await fireEvent.press(
      screen.getByLabelText('Jogar Partida de Exemplo')
    );
    expect(onJoinDemoRoom).toHaveBeenCalledTimes(1);

    // Em loading=true e isRealtimeEnabled=true: formulário continua montado, botão desabilita e oculta demo
    await screen.rerender(
      <MultiplayerEntrySection
        gameTitle="Desenho Relâmpago · Sala Multiplayer"
        gameDescription="Descrição do jogo"
        playersTag="2 a 16 jogadores"
        gameIcon="palette"
        isRealtimeEnabled
        loading
        error={null}
        demoButtonLabel="Jogar Partida de Exemplo"
        onExitArena={onExitArena}
        onCreateRoom={onCreateRoom}
        onJoinRoom={onJoinRoom}
        onJoinDemoRoom={onJoinDemoRoom}
      />
    );

    expect(screen.getByText('Online')).toBeTruthy();
    expect(screen.getByLabelText('Seu Apelido').props.value).toBe('Roger');
    const loadingBtn = screen.getByLabelText('Entrando...');
    expect(loadingBtn.props.accessibilityState?.disabled).toBe(true);
    expect(
      screen.queryByLabelText('Jogar Partida de Exemplo')
    ).toBeNull();
  });

  it('DesenhoLobbySection segue o padrão da Adedonha com PIN hero, Jogadores na Roda e tela de Configurações', async () => {
    const onStartMatch = jest.fn().mockResolvedValue(undefined);
    const onToggleCategory = jest.fn().mockResolvedValue(undefined);
    const onSelectDuration = jest.fn().mockResolvedValue(undefined);
    const onSelectRounds = jest.fn().mockResolvedValue(undefined);
    const onCopyPin = jest.fn();
    const onCloseSettings = jest.fn();

    const screen = await render(
      <DesenhoLobbySection
        room={sampleDesenhoRoom}
        currentPlayerId="p1"
        isCurrentPlayerHost
        availableCategories={ALL_CATEGORIES}
        categoryWarning="Mantenha ao menos 1 pacote ativo."
        onStartMatch={onStartMatch}
        onToggleCategory={onToggleCategory}
        onSelectDuration={onSelectDuration}
        onSelectRounds={onSelectRounds}
        onCopyPin={onCopyPin}
        onCloseSettings={onCloseSettings}
      />
    );

    expect(screen.getByText('CÓDIGO DA SALA')).toBeTruthy();
    expect(screen.getByText('DR2026')).toBeTruthy();
    expect(screen.getByText('Jogadores na Roda')).toBeTruthy();
    expect(screen.getByText('2 / 16')).toBeTruthy();
    expect(screen.getByText('Roger (Você)')).toBeTruthy();
    expect(screen.getByText('Ana')).toBeTruthy();

    await fireEvent.press(screen.getByLabelText('Copiar código da sala DR2026'));
    expect(onCopyPin).toHaveBeenCalledTimes(1);

    await fireEvent.press(screen.getByText('Começar Partida!'));
    expect(onStartMatch).toHaveBeenCalledTimes(1);

    // Visão de Configurações do Moderador (isSettingsOpen)
    await screen.rerender(
      <DesenhoLobbySection
        room={sampleDesenhoRoom}
        currentPlayerId="p1"
        isCurrentPlayerHost
        isSettingsOpen
        availableCategories={ALL_CATEGORIES}
        categoryWarning="Mantenha ao menos 1 pacote ativo."
        onStartMatch={onStartMatch}
        onToggleCategory={onToggleCategory}
        onSelectDuration={onSelectDuration}
        onSelectRounds={onSelectRounds}
        onCopyPin={onCopyPin}
        onCloseSettings={onCloseSettings}
      />
    );

    expect(
      screen.getByText('Mantenha ao menos 1 pacote ativo.')
    ).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('120 segundos por turno'));
    expect(onSelectDuration).toHaveBeenCalledWith(120);
    await fireEvent.press(screen.getByLabelText('3 rodadas'));
    expect(onSelectRounds).toHaveBeenCalledWith(3);
    await fireEvent.press(screen.getByLabelText('Pacote Transportes'));
    expect(onToggleCategory).toHaveBeenCalledWith('Transportes');
    await fireEvent.press(screen.getByText('Voltar à Sala'));
    expect(onCloseSettings).toHaveBeenCalledTimes(1);

    // Visão do Convidado em Configurações: aviso somente leitura e chips desabilitados
    await screen.rerender(
      <DesenhoLobbySection
        room={sampleDesenhoRoom}
        currentPlayerId="p2"
        isCurrentPlayerHost={false}
        isSettingsOpen
        moderatorLabel="Roger (Moderador)"
        availableCategories={ALL_CATEGORIES}
        categoryWarning={null}
        onStartMatch={onStartMatch}
        onToggleCategory={onToggleCategory}
        onSelectDuration={onSelectDuration}
        onSelectRounds={onSelectRounds}
        onCopyPin={onCopyPin}
        onCloseSettings={onCloseSettings}
      />
    );

    expect(
      screen.getByText(
        'Somente Roger (Moderador) altera as configurações da sala.'
      )
    ).toBeTruthy();
    expect(
      screen.getByLabelText('Pacote Transportes').props.accessibilityState
        ?.disabled
    ).toBe(true);

    // Visão do Convidado na Sala de Espera: waitingCard
    await screen.rerender(
      <DesenhoLobbySection
        room={sampleDesenhoRoom}
        currentPlayerId="p2"
        isCurrentPlayerHost={false}
        moderatorLabel="Roger (Moderador)"
        isSettingsOpen={false}
        availableCategories={ALL_CATEGORIES}
        categoryWarning={null}
        onStartMatch={onStartMatch}
        onToggleCategory={onToggleCategory}
        onSelectDuration={onSelectDuration}
        onSelectRounds={onSelectRounds}
        onCopyPin={onCopyPin}
        onCloseSettings={onCloseSettings}
      />
    );
    expect(screen.getByText('Ana (Você)')).toBeTruthy();
    expect(
      screen.getByText(
        'Aguardando Roger (Moderador) iniciar a partida de Desenho Relâmpago.'
      )
    ).toBeTruthy();
  });

  it('AdedonhaLobbySection e CidadeDormeLobbySection exibem participantes e leitura de parâmetros para convidados', async () => {
    const onRemovePlayer = jest.fn().mockResolvedValue(undefined);

    const adedonhaHost = await render(
      <AdedonhaLobbySection
        availablePacks={['Adedonha Clássica', 'Entretenimento & Cultura', 'Bíblico']}
        room={sampleAdedonhaRoom}
        currentPlayerId="p1"
        isCurrentPlayerHost
        suggestedColumns={['Milagre ou Parábola']}
        onSpinRoulette={jest.fn()}
        onAddColumn={jest.fn()}
        onRemoveColumn={jest.fn()}
        onRemovePlayer={onRemovePlayer}
        onUpdateConfig={jest.fn()}
      />
    );
    expect(adedonhaHost.getByText('CÓDIGO DA SALA')).toBeTruthy();
    expect(adedonhaHost.getByText('Jogadores na Roda')).toBeTruthy();
    await fireEvent.press(
      adedonhaHost.getByLabelText('Remover participante Ana')
    );
    expect(onRemovePlayer).toHaveBeenCalledWith('p2');

    const adedonhaGuestSettings = await render(
      <AdedonhaLobbySection
        availablePacks={['Adedonha Clássica', 'Entretenimento & Cultura', 'Bíblico']}
        room={sampleAdedonhaRoom}
        currentPlayerId="p2"
        isCurrentPlayerHost={false}
        moderatorLabel="Heber (Moderador)"
        isSettingsOpen
        suggestedColumns={['Milagre ou Parábola']}
        onSpinRoulette={jest.fn()}
        onAddColumn={jest.fn()}
        onRemoveColumn={jest.fn()}
        onTogglePack={jest.fn()}
        onUpdateConfig={jest.fn()}
      />
    );

    expect(adedonhaGuestSettings.getByText('Pacotes Temáticos')).toBeTruthy();
    expect(adedonhaGuestSettings.getByText('2 / 15')).toBeTruthy();
    expect(adedonhaGuestSettings.getByLabelText('Tempo de 45 segundos')).toBeTruthy();
    expect(adedonhaGuestSettings.getByLabelText('3 rodadas')).toBeTruthy();
    expect(
      adedonhaGuestSettings.getByText(
        'Somente Heber (Moderador) altera as configurações da sala.'
      )
    ).toBeTruthy();
    expect(
      adedonhaGuestSettings.getByLabelText('Tempo de 120 segundos').props
        .accessibilityState?.disabled
    ).toBe(true);

    const cdHost = await render(
      <CidadeDormeLobbySection
        room={sampleCidadeDormeRoom}
        currentPlayerId="p1"
        isCurrentPlayerHost
        onStartMatch={jest.fn()}
        onRemovePlayer={onRemovePlayer}
        onUpdateConfig={jest.fn()}
      />
    );

    expect(cdHost.getByText('CD2026')).toBeTruthy();
    expect(cdHost.getByText('Jogadores na Roda')).toBeTruthy();
    expect(cdHost.getByText('Líder (Você)')).toBeTruthy();
    await fireEvent.press(cdHost.getByLabelText('Remover participante Ana'));
    expect(onRemovePlayer).toHaveBeenCalledWith('p2');
  });

  it('CidadeDormeLobbySection e DesenhoLobbySection indicam jogadores desconectados com ícone e texto', async () => {
    const disconnectedCidade = {
      ...sampleCidadeDormeRoom,
      players: sampleCidadeDormeRoom.players.map((player) =>
        player.id === 'p2'
          ? { ...player, isConnected: false }
          : player.id === 'p1'
            ? { ...player, isConnected: true }
            : player
      ),
    };
    const cdScreen = await render(
      <CidadeDormeLobbySection
        room={disconnectedCidade}
        currentPlayerId="p1"
        isCurrentPlayerHost
        onStartMatch={jest.fn()}
        onRemovePlayer={jest.fn()}
        onUpdateConfig={jest.fn()}
      />
    );
    expect(cdScreen.getByLabelText('Ana desconectado')).toBeTruthy();

    const disconnectedDesenho = {
      ...sampleDesenhoRoom,
      players: sampleDesenhoRoom.players.map((player) =>
        player.id === 'p2'
          ? { ...player, isConnected: false }
          : player.id === 'p1'
            ? { ...player, isConnected: true }
            : player
      ),
    };
    const desenhoScreen = await render(
      <DesenhoLobbySection
        room={disconnectedDesenho}
        currentPlayerId="p1"
        isCurrentPlayerHost={false}
        isSettingsOpen={false}
        availableCategories={ALL_CATEGORIES}
        categoryWarning={null}
        onStartMatch={jest.fn()}
        onToggleCategory={jest.fn()}
        onSelectDuration={jest.fn()}
        onSelectRounds={jest.fn()}
      />
    );
    expect(desenhoScreen.getByLabelText('Ana desconectado')).toBeTruthy();
  });

  it('MultiplayerEntrySection oferece Cancelar e mensagem por etapa na espera lenta e abre Entrar com PIN quando há PIN salvo', async () => {
    const onCancelRequest = jest.fn();
    const screen = await render(
      <MultiplayerEntrySection
        gameTitle="Desenho Relâmpago · Sala Multiplayer"
        gameDescription="Descrição"
        playersTag="2 a 16 jogadores"
        gameIcon="palette"
        isRealtimeEnabled
        loading
        isLoadingVisible
        isSlow
        error={null}
        initialRoomCode="DR2026"
        onExitArena={jest.fn()}
        onCreateRoom={jest.fn().mockResolvedValue(true)}
        onJoinRoom={jest.fn().mockResolvedValue(true)}
        onCancelRequest={onCancelRequest}
      />
    );

    expect(screen.getByText('Código PIN da Sala')).toBeTruthy();
    expect(screen.getByLabelText('Entrando...')).toBeTruthy();
    expect(
      screen.getByText(
        'Estamos conectando você à sala. Se demorar, você pode cancelar e tentar de novo.'
      )
    ).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('Cancelar'));
    expect(onCancelRequest).toHaveBeenCalledTimes(1);

    const createScreen = await render(
      <MultiplayerEntrySection
        gameTitle="Adedonha · Sala Multiplayer"
        gameDescription="Descrição"
        playersTag="2 a 16 jogadores"
        gameIcon="alphabetical-variant"
        isRealtimeEnabled
        loading
        isLoadingVisible
        isSlow
        error={null}
        onExitArena={jest.fn()}
        onCreateRoom={jest.fn().mockResolvedValue(true)}
        onJoinRoom={jest.fn().mockResolvedValue(true)}
        onCancelRequest={onCancelRequest}
      />
    );
    expect(
      createScreen.getByText(
        'Estamos criando sua sala. Se demorar, você pode cancelar e tentar de novo.'
      )
    ).toBeTruthy();
  });

  it('MultiplayerEntrySection evita flash antes de 300ms, exibe aviso tonal de lentidão com barra de progresso e erro sem botões extras', async () => {
    const screen = await render(
      <MultiplayerEntrySection
        gameTitle="Adedonha · Sala Multiplayer"
        gameDescription="Descrição"
        playersTag="2 a 16 jogadores"
        gameIcon="alphabetical-variant"
        isRealtimeEnabled
        loading
        isLoadingVisible={false}
        isSlow={false}
        error={null}
        onExitArena={jest.fn()}
        onCreateRoom={jest.fn().mockResolvedValue(true)}
        onJoinRoom={jest.fn().mockResolvedValue(true)}
      />
    );

    const createBtn = screen.getByLabelText('Criar Sala (Moderador)');
    expect(createBtn.props.accessibilityState?.disabled).toBe(true);
    expect(screen.queryByText('Conectando...')).toBeNull();
    // Sem flash: o indicador de carregamento também só aparece após 300 ms.
    expect(screen.queryByTestId('expressive-loading-indicator')).toBeNull();

    await screen.rerender(
      <MultiplayerEntrySection
        gameTitle="Adedonha · Sala Multiplayer"
        gameDescription="Descrição"
        playersTag="2 a 16 jogadores"
        gameIcon="alphabetical-variant"
        isRealtimeEnabled
        loading
        isLoadingVisible
        isSlow
        error={null}
        onExitArena={jest.fn()}
        onCreateRoom={jest.fn().mockResolvedValue(true)}
        onJoinRoom={jest.fn().mockResolvedValue(true)}
      />
    );

    expect(screen.getAllByTestId('expressive-loading-indicator').length).toBeGreaterThanOrEqual(1);
    expect(
      screen.getByLabelText('Conectando...').props.accessibilityState
    ).toEqual({ disabled: true, busy: true });
    expect(screen.getByText('Conexão lenta...')).toBeTruthy();
    expect(
      screen.getByText('O servidor está demorando mais que o normal para responder.')
    ).toBeTruthy();
    expect(screen.getByTestId('expressive-linear-progress')).toBeTruthy();
    expect(screen.queryByLabelText('Cancelar')).toBeNull();

    await screen.rerender(
      <MultiplayerEntrySection
        gameTitle="Adedonha · Sala Multiplayer"
        gameDescription="Descrição"
        playersTag="2 a 16 jogadores"
        gameIcon="alphabetical-variant"
        isRealtimeEnabled
        loading={false}
        isLoadingVisible={false}
        isSlow={false}
        error="O servidor demorou para responder. Verifique sua internet e tente novamente."
        onExitArena={jest.fn()}
        onCreateRoom={jest.fn().mockResolvedValue(true)}
        onJoinRoom={jest.fn().mockResolvedValue(true)}
      />
    );

    expect(screen.getByTestId('multiplayer-entry-error-banner')).toBeTruthy();
    expect(
      screen.getByText(
        'O servidor demorou para responder. Verifique sua internet e tente novamente.'
      )
    ).toBeTruthy();
    expect(screen.queryByLabelText('Tentar novamente')).toBeNull();
  });

  it('MultiplayerEntrySection destaca erro inline em Seu Apelido no apelido duplicado mantendo o PIN e limpa ao editar (#198)', async () => {
    const onJoinRoom = jest.fn().mockResolvedValue(false);
    const onClearError = jest.fn();
    const screen = await render(
      <MultiplayerEntrySection
        gameTitle="Desenho Relâmpago · Sala Multiplayer"
        gameDescription="Desenhe em grupo"
        playersTag="2 a 16 jogadores"
        gameIcon="palette"
        isRealtimeEnabled
        error='O apelido "Ana" já está em uso nesta sala. Escolha outro apelido e tente novamente.'
        errorVisualKind="conflict"
        errorFieldTarget="nickname"
        onExitArena={jest.fn()}
        onCreateRoom={jest.fn().mockResolvedValue(false)}
        onJoinRoom={onJoinRoom}
        onClearError={onClearError}
      />
    );

    await fireEvent.press(screen.getByLabelText('Modo Entrar com Código PIN'));
    expect(onClearError).toHaveBeenCalled();

    const nicknameInput = screen.getByLabelText('Seu Apelido');
    const pinInput = screen.getByLabelText('Código PIN da Sala');
    await fireEvent.changeText(nicknameInput, 'Ana');
    await fireEvent.changeText(pinInput, '8NJRQC');

    expect(pinInput.props.value).toBe('8NJRQC');
    expect(nicknameInput.props.accessibilityHint).toContain('já está em uso');
    expect(
      screen.getByTestId('multiplayer-entry-error-banner')
    ).toBeTruthy();

    await fireEvent.press(screen.getByLabelText('Entrar na Sala'));
    expect(onJoinRoom).toHaveBeenCalledWith('8NJRQC', 'Ana');

    onClearError.mockClear();
    await fireEvent.changeText(nicknameInput, 'Ana2');
    expect(onClearError).toHaveBeenCalledTimes(1);
  });

  it('MultiplayerEntrySection oferece Tentar novamente também para PIN inexistente (#191)', async () => {
    const onJoinRoom = jest.fn().mockResolvedValue(false);
    const screen = await render(
      <MultiplayerEntrySection
        gameTitle="Adedonha · Sala Multiplayer"
        gameDescription="Jogo bíblico"
        playersTag="2 a 16 jogadores"
        gameIcon="alphabetical-variant"
        isRealtimeEnabled
        initialNickname="Davi"
        initialRoomCode="ZZZZ99"
        error="Sala não encontrada. Confira o código PIN e tente novamente."
        errorVisualKind="validation"
        errorFieldTarget="pin"
        onExitArena={jest.fn()}
        onCreateRoom={jest.fn().mockResolvedValue(false)}
        onJoinRoom={onJoinRoom}
      />
    );

    // Em "Criar Sala" o erro de PIN não é acionável; o botão só aparece em "Entrar com PIN".
    await fireEvent.press(screen.getByLabelText('Modo Entrar com Código PIN'));
    await fireEvent.press(screen.getByLabelText('Tentar novamente'));
    expect(onJoinRoom).toHaveBeenCalledWith('ZZZZ99', 'Davi');
  });

  it('MultiplayerEntrySection oferece Continuar offline quando o erro for de conexão (#187)', async () => {
    const onJoinDemoRoom = jest.fn().mockResolvedValue(true);
    const screen = await render(
      <MultiplayerEntrySection
        gameTitle="Adedonha · Sala Multiplayer"
        gameDescription="Jogo bíblico"
        playersTag="2 a 16 jogadores"
        gameIcon="alphabetical-variant"
        isRealtimeEnabled={false}
        error="Não foi possível conectar com a sala online agora. Verifique sua internet e tente novamente."
        errorVisualKind="connection"
        errorFieldTarget="general"
        onExitArena={jest.fn()}
        onCreateRoom={jest.fn().mockResolvedValue(false)}
        onJoinRoom={jest.fn().mockResolvedValue(false)}
        onJoinDemoRoom={onJoinDemoRoom}
      />
    );

    expect(hasMaterialIcon(screen.toJSON(), 'wifi-off')).toBe(true);
    await fireEvent.press(screen.getByLabelText('Continuar offline'));
    expect(onJoinDemoRoom).toHaveBeenCalledTimes(1);
  });

  it('MultiplayerEntrySection pré-preenche apelido/PIN sem sobrescrever digitação e oferece Tentar novamente (#191)', async () => {
    const onJoinRoom = jest.fn().mockResolvedValue(false);
    const screen = await render(
      <MultiplayerEntrySection
        gameTitle="Desenho Relâmpago · Sala Multiplayer"
        gameDescription="Descrição"
        playersTag="2 a 16 jogadores"
        gameIcon="palette"
        isRealtimeEnabled
        initialNickname="Davi"
        initialRoomCode="NB7J38"
        error="Esta partida já terminou. Aguarde o Moderador abrir uma nova rodada e tente novamente."
        errorVisualKind="conflict"
        errorFieldTarget="general"
        onExitArena={jest.fn()}
        onCreateRoom={jest.fn().mockResolvedValue(false)}
        onJoinRoom={onJoinRoom}
      />
    );

    expect(screen.getByLabelText('Seu Apelido').props.value).toBe('Davi');
    await fireEvent.press(screen.getByLabelText('Modo Entrar com Código PIN'));
    expect(screen.getByLabelText('Código PIN da Sala').props.value).toBe(
      'NB7J38'
    );

    await fireEvent.press(screen.getByLabelText('Tentar novamente'));
    expect(onJoinRoom).toHaveBeenCalledWith('NB7J38', 'Davi');

    // Se o usuário editar manualmente, uma re-renderização com initialNickname não sobrescreve
    await fireEvent.changeText(screen.getByLabelText('Seu Apelido'), 'Lucas');
    await screen.rerender(
      <MultiplayerEntrySection
        gameTitle="Desenho Relâmpago · Sala Multiplayer"
        gameDescription="Descrição"
        playersTag="2 a 16 jogadores"
        gameIcon="palette"
        isRealtimeEnabled
        initialNickname="Outro"
        initialRoomCode="OUTRO1"
        error={null}
        onExitArena={jest.fn()}
        onCreateRoom={jest.fn().mockResolvedValue(false)}
        onJoinRoom={onJoinRoom}
      />
    );
    expect(screen.getByLabelText('Seu Apelido').props.value).toBe('Lucas');
  });

  it('padroniza indicador de Moderador com ícone crown e tag amigável Online / Prática Local nos 3 lobbies (Issue #202 / Spec 075)', async () => {
    const adedonhaOnline = await render(
      <AdedonhaLobbySection
        availablePacks={['Adedonha Clássica', 'Entretenimento & Cultura', 'Bíblico']}
        room={sampleAdedonhaRoom}
        currentPlayerId="p1"
        isCurrentPlayerHost
        isRealtimeEnabled
        suggestedColumns={[]}
        onSpinRoulette={jest.fn(async () => {})}
        onAddColumn={jest.fn(async () => true)}
        onRemoveColumn={jest.fn(async () => {})}
        onUpdateConfig={jest.fn(async () => {})}
      />
    );
    expect(adedonhaOnline.getByText('Moderador')).toBeTruthy();
    expect(hasMaterialIcon(adedonhaOnline.toJSON(), 'crown')).toBe(true);
    expect(adedonhaOnline.getByLabelText('Modo Multiplayer Online')).toBeTruthy();
    expect(adedonhaOnline.queryByText('Realtime Ativo')).toBeNull();

    const cidadeOffline = await render(
      <CidadeDormeLobbySection
        room={sampleCidadeDormeRoom}
        currentPlayerId="p1"
        isCurrentPlayerHost
        isRealtimeEnabled={false}
        onStartMatch={jest.fn(async () => {})}
        onRemovePlayer={jest.fn(async () => {})}
        onUpdateConfig={jest.fn(async () => {})}
      />
    );
    expect(cidadeOffline.getByText('Moderador')).toBeTruthy();
    expect(hasMaterialIcon(cidadeOffline.toJSON(), 'crown')).toBe(true);
    expect(cidadeOffline.getByText('Prática Local')).toBeTruthy();
    expect(cidadeOffline.queryByText('Modo Offline')).toBeNull();

    const desenhoOnline = await render(
      <DesenhoLobbySection
        room={sampleDesenhoRoom}
        currentPlayerId="p1"
        isCurrentPlayerHost
        isRealtimeEnabled
        availableCategories={['Bíblico', 'Animais']}
        categoryWarning={null}
        onStartMatch={jest.fn(async () => {})}
        onToggleCategory={jest.fn(async () => {})}
        onSelectDuration={jest.fn(async () => {})}
        onSelectRounds={jest.fn(async () => {})}
      />
    );
    expect(desenhoOnline.getByText('Moderador')).toBeTruthy();
    expect(hasMaterialIcon(desenhoOnline.toJSON(), 'crown')).toBe(true);
    expect(desenhoOnline.getByText('Online')).toBeTruthy();
    expect(desenhoOnline.queryByText('Realtime Ativo')).toBeNull();
  });
});
