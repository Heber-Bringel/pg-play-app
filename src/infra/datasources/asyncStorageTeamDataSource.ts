import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ITeamDataSource } from '@/model/datasources/iTeamDataSource';
import type { Team } from '@/model/entities/team';
import { DataSourceError } from '@/model/errors';

const TEAMS_STORAGE_KEY = '@pgplay:teams:v1';

const DEFAULT_TEAMS: Team[] = [
  { id: 'team-1', name: 'Equipe Azul', score: 0 },
  { id: 'team-2', name: 'Equipe Laranja', score: 0 },
];

const isValidTeamRecord = (value: unknown): value is Team => {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.name === 'string' &&
    typeof candidate.score === 'number' &&
    Number.isFinite(candidate.score)
  );
};

function parseStoredTeams(raw: string): Team[] | null {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return null;
    }
    return parsed.filter(isValidTeamRecord);
  } catch {
    return null;
  }
}

export class AsyncStorageTeamDataSource implements ITeamDataSource {
  async listTeams(): Promise<Team[]> {
    try {
      const raw = await AsyncStorage.getItem(TEAMS_STORAGE_KEY);
      if (!raw) {
        await AsyncStorage.setItem(TEAMS_STORAGE_KEY, JSON.stringify(DEFAULT_TEAMS));
        return [...DEFAULT_TEAMS];
      }
      const parsed = parseStoredTeams(raw);
      if (!parsed) {
        await AsyncStorage.setItem(TEAMS_STORAGE_KEY, JSON.stringify(DEFAULT_TEAMS));
        return [...DEFAULT_TEAMS];
      }
      return parsed;
    } catch (err: unknown) {
      throw new DataSourceError(
        'Não foi possível carregar as equipes salvas.',
        { code: 'STORAGE', cause: err }
      );
    }
  }

  async addTeam(name: string): Promise<Team> {
    try {
      const teams = await this.listTeams();
      const created: Team = {
        id: `team-${Date.now()}-${teams.length + 1}`,
        name: name.trim(),
        score: 0,
      };
      const updated = [...teams, created];
      await AsyncStorage.setItem(TEAMS_STORAGE_KEY, JSON.stringify(updated));
      return created;
    } catch (err: unknown) {
      if (err instanceof DataSourceError) throw err;
      throw new DataSourceError('Não foi possível salvar a equipe.', {
        code: 'STORAGE',
        cause: err,
      });
    }
  }

  async removeTeam(id: string): Promise<void> {
    try {
      const teams = await this.listTeams();
      const updated = teams.filter((t) => t.id !== id);
      await AsyncStorage.setItem(TEAMS_STORAGE_KEY, JSON.stringify(updated));
    } catch (err: unknown) {
      if (err instanceof DataSourceError) throw err;
      throw new DataSourceError('Não foi possível remover a equipe.', {
        code: 'STORAGE',
        cause: err,
      });
    }
  }

  async addScore(teamId: string, points: number): Promise<void> {
    try {
      const teams = await this.listTeams();
      const updated = teams.map((team) =>
        team.id === teamId
          ? { ...team, score: Math.max(0, team.score + points) }
          : team
      );
      await AsyncStorage.setItem(TEAMS_STORAGE_KEY, JSON.stringify(updated));
    } catch (err: unknown) {
      if (err instanceof DataSourceError) throw err;
      throw new DataSourceError('Não foi possível atualizar a pontuação.', {
        code: 'STORAGE',
        cause: err,
      });
    }
  }

  async resetScores(): Promise<void> {
    try {
      const teams = await this.listTeams();
      const updated = teams.map((team) => ({ ...team, score: 0 }));
      await AsyncStorage.setItem(TEAMS_STORAGE_KEY, JSON.stringify(updated));
    } catch (err: unknown) {
      if (err instanceof DataSourceError) throw err;
      throw new DataSourceError('Não foi possível zerar o placar.', {
        code: 'STORAGE',
        cause: err,
      });
    }
  }
}
