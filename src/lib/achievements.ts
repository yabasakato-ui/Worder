import type { AchievementDef, LanguageCode } from '../shared/types.ts';

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'first-match', title: 'First Match', description: 'Complete your first WORD SWITCH match.', target: 1, xpReward: 50, category: 'play' },
  { id: 'victory-starter', title: 'Victory Starter', description: 'Win your first match in any mode.', target: 1, xpReward: 75, category: 'win' },
  { id: 'word-explorer-10', title: 'Word Explorer', description: 'Submit 10 valid word transformations.', target: 10, xpReward: 80, category: 'vocab' },
  { id: 'word-explorer-50', title: 'Lexicon Builder', description: 'Submit 50 valid word transformations.', target: 50, xpReward: 200, category: 'vocab' },
  { id: 'streak-3', title: 'Winning Streak', description: 'Reach a streak of 3 consecutive wins.', target: 3, xpReward: 120, category: 'win' },
  { id: 'streak-7', title: 'Unstoppable Run', description: 'Reach a streak of 7 consecutive wins.', target: 7, xpReward: 250, category: 'win' },
  { id: 'daily-champ', title: 'Daily Champion', description: 'Complete a daily challenge.', target: 1, xpReward: 100, category: 'daily' },
  { id: 'lang-explorer', title: 'Language Explorer', description: 'Play matches in at least 2 supported languages.', target: 2, xpReward: 150, category: 'language' },
  { id: 'friend-challenger', title: 'Friend Challenger', description: 'Complete a match with a friend or offline partner.', target: 1, xpReward: 90, category: 'social' },
  { id: 'tournament-competitor', title: 'Tournament Competitor', description: 'Join or create a tournament.', target: 1, xpReward: 140, category: 'social' },
  { id: 'vocab-collector', title: 'Notebook Keeper', description: 'Save 5 words to your personal vocabulary collection.', target: 5, xpReward: 90, category: 'vocab' },
  { id: 'word-master', title: 'Word Master', description: 'Reach Level 5 through active play.', target: 5, xpReward: 300, category: 'play' },
];

export function levelFromXp(xp: number): number {
  return Math.max(1, Math.floor(Math.sqrt(xp / 100)) + 1);
}

export function xpForLevel(level: number): number {
  return Math.max(0, (level - 1) * (level - 1) * 100);
}

export function evaluateAchievements(params: {
  totalMatches: number;
  wins: number;
  totalWords: number;
  highestStreak: number;
  dailyCompleted: number;
  languagesPlayed: LanguageCode[];
  socialMatches: number;
  tournamentsJoined: number;
  savedWordsCount: number;
  level: number;
}): { id: string; progress: number; unlocked: boolean }[] {
  return ACHIEVEMENTS.map((def) => {
    let progress = 0;
    switch (def.id) {
      case 'first-match': progress = params.totalMatches; break;
      case 'victory-starter': progress = params.wins; break;
      case 'word-explorer-10':
      case 'word-explorer-50': progress = params.totalWords; break;
      case 'streak-3':
      case 'streak-7': progress = params.highestStreak; break;
      case 'daily-champ': progress = params.dailyCompleted; break;
      case 'lang-explorer': progress = new Set(params.languagesPlayed).size; break;
      case 'friend-challenger': progress = params.socialMatches; break;
      case 'tournament-competitor': progress = params.tournamentsJoined; break;
      case 'vocab-collector': progress = params.savedWordsCount; break;
      case 'word-master': progress = params.level; break;
    }
    return {
      id: def.id,
      progress: Math.min(def.target, progress),
      unlocked: progress >= def.target,
    };
  });
}
