/** Pure scoring and reward rules for the Market Hustle arcade side game. */
export const MARKET_ROUNDS = 6;
export const MARKET_STARTING_LIVES = 3;
export const MARKET_DAILY_REWARD_KEY = (day: string) => `market-hustle|${day}`;

export function marketRoundPoints(correct: boolean, remainingMs: number, timeMs: number, combo: number): number {
  if (!correct || timeMs <= 0) return 0;
  const timeBonus = Math.max(0, Math.round((Math.max(0, Math.min(timeMs, remainingMs)) / timeMs) * 50));
  return 100 + timeBonus + Math.max(0, combo) * 10;
}

export function marketDailyReward(score: number, livesRemaining: number): number {
  return score >= 400 && livesRemaining > 0 ? 20 : 10;
}

export function marketBestScore(previous: number, current: number): number {
  return Math.max(0, previous, current);
}
