import { describe, expect, it } from "vitest";
import {
  MARKET_DAILY_REWARD_KEY, MARKET_ROUNDS, MARKET_STARTING_LIVES,
  marketBestScore, marketDailyReward, marketRoundPoints,
} from "./market-hustle";

describe("Market Hustle rules", () => {
  it("defines a short six-moment round with three chances", () => {
    expect(MARKET_ROUNDS).toBe(6);
    expect(MARKET_STARTING_LIVES).toBe(3);
  });

  it("awards speed and combo bonuses only for correct answers", () => {
    expect(marketRoundPoints(true, 1650, 1650, 0)).toBe(150);
    expect(marketRoundPoints(true, 825, 1650, 2)).toBe(145);
    expect(marketRoundPoints(false, 1650, 1650, 4)).toBe(0);
    expect(marketRoundPoints(true, -10, 0, 0)).toBe(0);
  });

  it("caps the daily reward at one modest amount based on performance", () => {
    expect(marketDailyReward(400, 1)).toBe(20);
    expect(marketDailyReward(399, 3)).toBe(10);
    expect(marketDailyReward(900, 0)).toBe(10);
  });

  it("uses a stable local-day award key", () => {
    expect(MARKET_DAILY_REWARD_KEY("2026-12-28")).toBe("market-hustle|2026-12-28");
  });

  it("never lowers a player's saved best score", () => {
    expect(marketBestScore(500, 400)).toBe(500);
    expect(marketBestScore(100, 400)).toBe(400);
  });
});
