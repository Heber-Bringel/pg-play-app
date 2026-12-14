import type { Team } from '@/model/entities/team';
import type {
  PhraseBlankResult,
  PhraseHint,
  PhraseMatchConfig,
  PhraseChallenge,
} from '@/model/entities/phraseChallenge';

export type PreparedPhraseMatch = {
  teams: Team[];
  phrases: PhraseChallenge[];
  config: PhraseMatchConfig;
  offlineNotice?: string | null;
};

export interface IFraseUseCases {
  listTeams(): Promise<Team[]>;
  prepareMatch(config: PhraseMatchConfig): Promise<PreparedPhraseMatch>;
  buildHints(phrase: PhraseChallenge): PhraseHint[];
  evaluateAnswers(
    phrase: PhraseChallenge,
    answersByIndex: Record<number, string>,
    usedHint: boolean
  ): PhraseBlankResult[];
  recordTeamScore(teamId: string, points: number): Promise<void>;
}
