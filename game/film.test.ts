import { describe, expect, it } from "vitest";
import pcm from "./i18n/pcm.json";
import {
  DECISION_SHOT, FILM, FILM_MS, PACE, allFilmLines, circleOf, filmPlan, filmScript, insertFor, moodOf, planMs, shotStart, whoInChoice,
} from "./film";
import { momentFor, momentKind } from "./moments";

const PIDGIN = pcm as Record<string, string>;

describe("the after-choice film", () => {
  it("runs fourteen paced shots, a little over a minute, with the result landing on their reaction", () => {
    expect(FILM).toHaveLength(14);
    expect(FILM_MS).toBe(planMs(FILM));
    expect(FILM_MS).toBeGreaterThan(60_000);
    expect(FILM_MS).toBeLessThan(80_000);
    expect(FILM[DECISION_SHOT].kind).toBe("react");
    // Every shot is slowed by PACE and rounded to a tenth of a second.
    for (const s of FILM) expect(s.ms % 100).toBe(0);
    expect(FILM[0].ms).toBe(Math.round((4500 * PACE) / 100) * 100);
    expect(shotStart(0)).toBe(0);
    expect(shotStart(FILM.length)).toBe(FILM_MS);
  });

  it("a big moment keeps the opening and the aftermath and puts its own shots in between", () => {
    const plan = filmPlan(momentFor("Get your SIN at Service Canada", "", "up"));
    expect(plan.slice(0, 3).map((s) => s.kind)).toEqual(["establish", "journey", "think"]);
    expect(plan.map((s) => s.kind)).toContain("handover");
    expect(plan.slice(-8).map((s) => s.kind)).toEqual(FILM.slice(-8).map((s) => s.kind));
    expect(filmPlan(null)).toBe(FILM);
  });

  it("the same choice always plays the same film; the seed varies it between choices", () => {
    const a = filmScript("good", "relative", 7, [], undefined, "Call your sister", "");
    const b = filmScript("good", "relative", 7, [], undefined, "Call your sister", "");
    expect(a).toEqual(b);
    const lines = new Set(Array.from({ length: 12 }, (_, i) => filmScript("bad", "npc", i).pov));
    expect(lines.size).toBeGreaterThan(1);
  });

  it("officials, bosses and agents stamp their decision unless the moment already showed the paper", () => {
    expect(filmScript("good", "officer", 1, [], undefined, "Tell the truth").verdict).toBe("stamp");
    expect(filmScript("good", "officer", 1, [], undefined, "Get your SIN").verdict).toBe("face");
    expect(filmScript("bad", "relative", 1).verdict).toBe("face");
    expect(filmScript("bad", "officer", 1, [], undefined, "Tell the truth").stamp).toBe("Refused");
  });

  it("once you've landed, nights are Canadian and passers-by talk like Torontonians", () => {
    for (let seed = 0; seed < 6; seed++) {
      const s = filmScript("neutral", "npc", seed, [], undefined, "", "", true);
      expect(s.night).not.toMatch(/generator|NEPA/i);
    }
    const lagos = filmScript("bad", "npc", 3, [], undefined, "", "", false);
    const canada = filmScript("bad", "npc", 3, [], undefined, "", "", true);
    expect(canada.pov).not.toBe(lagos.pov);
  });

  it("knows who a choice is about and how it went", () => {
    expect(whoInChoice("Call your sister in Calgary")).toBe("relative");
    expect(whoInChoice("Pay the agent")).toBe("agent");
    expect(whoInChoice("Read the brochure")).toBeNull();
    expect(circleOf("npc", "CBSA officer")).toBe("official");
    expect(circleOf("kovacs")).toBe("boss");
    expect(moodOf("triumph")).toBe("up");
    expect(moodOf("danger")).toBe("down");
    expect(insertFor([{ key: "walletNgn" }])).toBe("wallet");
    expect(insertFor([{ key: "timeRemainingDays" }])).toBe("clock");
    expect(insertFor([])).toBe("phone");
  });

  it("big moments come from the words of the choice", () => {
    expect(momentKind("Get your SIN")).toBe("sin");
    expect(momentKind("Start the application", "EE_ITA_CEC")).toBe("ita");
    expect(momentFor("Land at Pearson", "", "up").style).toBe("landing");
  });

  it("every line a film can show has a Pidgin translation", () => {
    const missing = allFilmLines().filter((l) => !/^\{\w+\}$/.test(l) && !(l in PIDGIN));
    expect(missing).toEqual([]);
  });
});
