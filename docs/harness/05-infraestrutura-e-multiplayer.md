# 05 · Infraestrutura, Persistência Local e Multiplayer (Cloudflare)

Este guia especifica a arquitetura da camada `src/infra/` e a injeção de dependências em `src/di/container.ts` para o **PG PLAY**, dividida em dois roteiros alinhados às **Milestones** do projeto e às 12 Regras de Ouro do **Harness MVVM Sofisticado**.

---

## 1. Visão Geral: Roteiro de Infraestrutura em 2 Fases

| Fase | Milestones | Escopo Funcional | Tecnologias em `src/infra/` |
| :--- | :---: | :--- | :--- |
| **Roteiro 1 — Local & Offline** | **`v0.1.0` (M1)** e **`v0.2.0` (M2)** | Hub de Jogos, Equipes, Mímica Expressiva, Quiz Relâmpago, Jogo da Forca e Placar Geral (`UC01` a `UC06`) | `Memory*DataSource` (obrigatório para testes e resposta `< 150 ms`) + `@react-native-async-storage/async-storage` (`AsyncStorage*DataSource`) |
| **Roteiro 2 — Sala Multiplayer** | **`v1.0.0` (M3)** | Cidade Dorme com Narrador (`UC07`), Adedonha Bíblica com Roleta Expressiva (`UC08`) e Desenho Relâmpago (`UC12`) | `Memory*Service` (testes/offline) + **Cloudflare Workers + Durable Objects** (HTTP + WebSocket, `CloudflareMultiplayerRoomService`) + `expo-speech` (Narrador) |

> **Regra Inegociável (Isolamento de Infraestrutura)**:
> - Toda classe em `src/infra/` deve declarar explicitamente `implements I...DataSource` ou `implements I...Service`.
> - Toda funcionalidade deve possuir primeiro uma implementação `Memory*` funcional (garantindo que `npm test` e o modo offline funcionem sem rede).
> - Somente `src/di/container.ts` (e os testes em `tests/`) pode importar arquivos de `@/infra/*`.
> - É **proibido** usar os termos `Repository` ou `Connector` em nomes de pastas, arquivos, interfaces ou classes.

---

## 2. Roteiro 1: Persistência Local nos Jogos de 1 Celular (`UC01` a `UC06`)

Nos jogos presenciais de **Passa-Celular**, o requisito não funcional **RNF02** exige operação 100% local e tempo de sorteio/busca inferior a `150 ms`, sem depender de conexão com a internet.

### 2.1. Bancos de Palavras e Catálogo (`MemoryGameCatalogDataSource`)
- Os pacotes temáticos (*Bíblico*, *Filmes e Séries*, *Animais*, *Conhecimentos Gerais*) de **Mímica**, **Quiz** e **Forca** ficam embarcados localmente em `src/infra/datasources/memoryGameCatalogDataSource.ts`.
- O filtro de busca em tempo real (**RF03**) e o controle de palavras já sorteadas na partida (**RF30**) operam em memória com latência `0 ms`.

### 2.2. Equipes e Placar Acumulado (`MemoryTeamDataSource` / `AsyncStorageTeamDataSource`)
- **Desenvolvimento e Testes Unitários (`Jest`)**: utilizam `MemoryTeamDataSource` (`src/infra/datasources/memoryTeamDataSource.ts`), já pré-carregado com as `2` equipes sugeridas por padrão (**RF05**).
- **Persistência no Aparelho (`AsyncStorage`)**: para evitar perda do placar acumulado caso o aplicativo seja fechado acidentalmente durante o encontro do PG, `AsyncStorageTeamDataSource` (`src/infra/datasources/asyncStorageTeamDataSource.ts`) implementa o mesmo contrato `ITeamDataSource`:

```ts
// src/infra/datasources/asyncStorageTeamDataSource.ts
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { ITeamDataSource } from "@/model/datasources/iTeamDataSource";
import type { Team } from "@/model/entities/team";
import { DataSourceError } from "@/model/errors";

const TEAMS_STORAGE_KEY = "@pgplay:teams:v1";

const DEFAULT_TEAMS: Team[] = [
  { id: "team-1", name: "Tribo de Judá", score: 0 },
  { id: "team-2", name: "Leões da Fé", score: 0 },
];

export class AsyncStorageTeamDataSource implements ITeamDataSource {
  async listTeams(): Promise<Team[]> {
    try {
      const raw = await AsyncStorage.getItem(TEAMS_STORAGE_KEY);
      if (!raw) {
        await AsyncStorage.setItem(TEAMS_STORAGE_KEY, JSON.stringify(DEFAULT_TEAMS));
        return [...DEFAULT_TEAMS];
      }
      return JSON.parse(raw) as Team[];
    } catch (err: unknown) {
      throw new DataSourceError(
        err instanceof Error ? err.message : "Erro ao carregar equipes do dispositivo."
      );
    }
  }

  async addTeam(name: string): Promise<Team> {
    try {
      const current = await this.listTeams();
      const created: Team = { id: `team-${Date.now()}`, name, score: 0 };
      const updated = [...current, created];
      await AsyncStorage.setItem(TEAMS_STORAGE_KEY, JSON.stringify(updated));
      return created;
    } catch (err: unknown) {
      throw new DataSourceError(
        err instanceof Error ? err.message : "Não foi possível salvar a equipe."
      );
    }
  }

  async removeTeam(id: string): Promise<void> {
    try {
      const current = await this.listTeams();
      const updated = current.filter((t) => t.id !== id);
      await AsyncStorage.setItem(TEAMS_STORAGE_KEY, JSON.stringify(updated));
    } catch (err: unknown) {
      throw new DataSourceError(
        err instanceof Error ? err.message : "Não foi possível remover a equipe."
      );
    }
  }

  async addScore(teamId: string, points: number): Promise<void> {
    try {
      const current = await this.listTeams();
      const updated = current.map((t) =>
        t.id === teamId ? { ...t, score: Math.max(0, t.score + points) } : t
      );
      await AsyncStorage.setItem(TEAMS_STORAGE_KEY, JSON.stringify(updated));
    } catch (err: unknown) {
      throw new DataSourceError(
        err instanceof Error ? err.message : "Não foi possível atualizar a pontuação."
      );
    }
  }

  async resetScores(): Promise<void> {
    try {
      const current = await this.listTeams();
      const updated = current.map((t) => ({ ...t, score: 0 }));
      await AsyncStorage.setItem(TEAMS_STORAGE_KEY, JSON.stringify(updated));
    } catch (err: unknown) {
      throw new DataSourceError(
        err instanceof Error ? err.message : "Não foi possível zerar o placar."
      );
    }
  }
}
```

---

## 3. Roteiro 2: Salas Multiplayer na Cloudflare (`UC07`, `UC08` e `UC12`)

Para o [**Cidade Dorme**](../jogos/cidade-dorme.md), a [**Adedonha Bíblica**](../jogos/adedonha-biblica.md) e o **Desenho Relâmpago**, o backend multiplayer roda **100% na Cloudflare**: um **Worker** com **Durable Objects (SQLite)** e **Hibernatable WebSockets**, versionado em [`cloudflare/realtime-signaling/`](../../cloudflare/realtime-signaling/README.md). Não há banco de dados externo nem login (especificação: [`specs/069-infra-cloudflare-multiplayer/`](../../specs/069-infra-cloudflare-multiplayer/spec.md)).

### 3.1. Como cada requisito é atendido

| Requisito do Projeto | Solução com Cloudflare + Expo |
| :--- | :--- |
| **Acesso imediato sem cadastro (`RNF03`)** | Ao criar ou entrar na sala pelo PIN, o Worker gera um `playerId` e um `playerToken` aleatório (`crypto.randomUUID()`). O app guarda os dois no `AsyncStorage` para continuar reconhecido após reabrir; não há e-mail, senha nem conta. |
| **Isolamento de papéis secretos (`RNF11`)** | Cada sala é um **Durable Object** que guarda o estado completo (inclusive papéis, alvos noturnos e `secretWord`) e entrega a cada jogador uma **projeção própria**, identificada **apenas pelo token** (`X-Player-Token` no HTTP, `?token=` no WebSocket). Sem token, a projeção é de convidado e não contém segredos. |
| **Jogadas atômicas e anti-trapaça** | O Durable Object processa as ações de uma sala uma de cada vez (único vencedor no *"ADEDONHA!"*, voto único em *"Levantar Dúvida"*, avanço noturno único). `src/roomAuth.ts` exige token válido, aceita jogadas só em nome próprio e reserva as ações de moderação ao moderador. |
| **Sincronização em Tempo Real (`RF18–RF23`)** | **WebSocket** por sala: a cada mudança, o Durable Object envia `room_update` com a projeção de cada jogador conectado. O cliente reconecta com *backoff*, reconcilia o estado por HTTP e para quando a sala é encerrada (`room_closed`, código `4404` ou `404`). |
| **Limpeza automática** | `alarm()` apaga a sala após **6 horas sem jogadas**; a sala também é apagada quando o último jogador sai. |
| **Narrador (`RF19`, `RNF08`)** | `ExpoSpeechNarratorAudioService` (`expo-speech`) fala apenas no celular do **Moderador**; a legenda da fala atual é sincronizada pela sala para todos os aparelhos. |

---

### 3.2. Variáveis de Ambiente

Configure no arquivo `.env` (nunca versionado; o repositório mantém só o `.env.example`):

```env
EXPO_PUBLIC_CLOUDFLARE_MULTIPLAYER_URL=https://pg-play-realtime-signaling.<seu-subdominio>.workers.dev
```

- Se a variável estiver vazia, `src/di/container.ts` injeta o `MemoryMultiplayerRoomService` (modo offline/testes) e `isOnlineMultiplayerEnabled` fica `false`.
- `EXPO_PUBLIC_CLOUDFLARE_SIGNALING_URL` é aceita como nome alternativo.
- Variáveis `EXPO_PUBLIC_` vão para o bundle do app e **não são segredos**. A segurança das salas está no Worker (tokens por jogador e projeções sigilosas), nunca no app.

Para rodar e publicar o Worker, veja [`cloudflare/realtime-signaling/README.md`](../../cloudflare/realtime-signaling/README.md).

---

### 3.3. Modelo de Dados no Durable Object

Cada PIN corresponde a uma instância `MultiplayerRoomDO` (`env.MULTIPLAYER_ROOM.idFromName(pin)`) com uma única linha no SQLite privado dela:

```sql
CREATE TABLE IF NOT EXISTS room_state (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  game_type TEXT NOT NULL,     -- 'adedonha' | 'cidade_dorme' | 'desenho'
  state_json TEXT NOT NULL,    -- estado interno completo (inclui segredos)
  tokens_json TEXT NOT NULL,   -- playerToken -> playerId
  updated_at INTEGER NOT NULL
);
```

- As regras de cada jogo ficam em motores puros (`adedonhaEngine.ts`, `cidadeDormeEngine.ts`, `desenhoEngine.ts`), testados no Jest em `tests/unit/cloudflareRoomEngines.test.ts` e `tests/unit/cloudflareRoomSecurity.test.ts`.
- Os segredos (`secretRoles`, vereditos do Detetive, `secretWord`) **nunca** saem do Durable Object sem passar por `projectCidadeDormeForViewer` / `projectDesenhoForViewer`.

---

### 3.4. Posicionamento dos Arquivos nas 7 Camadas do MVVM

O acesso à rede fica **100% encapsulado** em `src/infra/` e conectado apenas em `src/di/container.ts`:

```text
src/
├─ model/
│  ├─ entities/
│  │  └─ multiplayerSession.ts                 # AdedonhaRoom, CidadeDormeRoom, DesenhoRoom...
│  └─ services/
│     ├─ iMultiplayerRoomService.ts            # export interface IMultiplayerRoomService
│     └─ iNarratorAudioService.ts              # export interface INarratorAudioService
├─ infra/
│  └─ services/
│     ├─ memoryMultiplayerRoomService.ts       # implements IMultiplayerRoomService (Testes/Offline)
│     ├─ cloudflareMultiplayerRoomService.ts   # implements IMultiplayerRoomService (HTTP + WebSocket)
│     ├─ memoryNarratorAudioService.ts         # implements INarratorAudioService (Testes/Offline)
│     └─ expoSpeechNarratorAudioService.ts     # implements INarratorAudioService (expo-speech)
└─ di/
   └─ container.ts                             # Único arquivo que importa @/infra/* e injeta nos Use Cases

cloudflare/realtime-signaling/                 # Worker (fora do app Expo)
└─ src/
   ├─ index.ts                                 # Rotas /api/rooms/... e roteamento por PIN
   ├─ multiplayerRoomDO.ts                     # Durable Object: estado, WebSockets, alarm()
   ├─ roomAuth.ts                              # Autorização por token e moderador
   └─ *Engine.ts                               # Regras de cada jogo e projeções sigilosas
```

---

### 3.5. Padrão de Implementação em `src/infra/services/` e `src/di/container.ts`

`CloudflareMultiplayerRoomService` implementa o contrato do domínio e converte falhas de rede e respostas HTTP em subclasses de `DomainError`, com mensagens sem jargão técnico:

| Situação | Erro de domínio |
| :--- | :--- |
| `400` | `ValidationError` |
| `401` / `403` | `AuthError` |
| `404` | `DataSourceError` com `code: 'NOT_FOUND'` |
| `409` | `ConflictError` |
| Falha de rede, *timeout* ou `5xx` | `DataSourceError` |

A troca entre o modo `Memory` (offline/testes) e o online acontece em um único ponto:

```ts
// src/di/container.ts
const cloudflareMultiplayerUrl =
  process.env.EXPO_PUBLIC_CLOUDFLARE_MULTIPLAYER_URL?.trim() ||
  process.env.EXPO_PUBLIC_CLOUDFLARE_SIGNALING_URL?.trim() ||
  '';

const multiplayerRoomService: IMultiplayerRoomService = cloudflareMultiplayerUrl
  ? new CloudflareMultiplayerRoomService({ baseUrl: cloudflareMultiplayerUrl })
  : new MemoryMultiplayerRoomService();

export const isOnlineMultiplayerEnabled: boolean = Boolean(cloudflareMultiplayerUrl);
```

---

## 4. Checklist de Conformidade Arquitetural (`npm run check`)

Ao criar qualquer arquivo em `src/infra/`:
1. O nome do arquivo está em `camelCase.ts` (ex.: `cloudflareMultiplayerRoomService.ts`) e **não** contém `Repository` ou `Connector`?
2. Existe a versão `memory*.ts` correspondente implementando a mesma interface `I*`?
3. A declaração da classe contém explicitamente `export class Nome implements INome`?
4. Todos os blocos `catch` usam `catch (err: unknown)` (nunca `any`) e lançam `DataSourceError` ou `AuthError`?
5. Nenhum arquivo de `view/`, `viewmodel/` ou `usecase/` importou `AsyncStorage`, `expo-speech`, `fetch`/`WebSocket` diretos ou `@/infra/*`?
