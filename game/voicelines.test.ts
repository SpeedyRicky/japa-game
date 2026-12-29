import { describe, expect, it } from "vitest";
import { isDynamic, lineKey, ROLE_VOICE, shortLine, speakable, speechAliases, spokenForm } from "./voicelines";
import { relativeVars } from "./family";

describe("recorded voices", () => {
  it("keys a line by its words only", () => {
    expect(lineKey("“Call Sister Morenike!”")).toBe(lineKey("call sister morenike"));
    expect(lineKey("I go try am… 🙏🏾")).toBe(lineKey("I go try am..."));
    expect(lineKey("Approved")).not.toBe(lineKey("Refused"));
    expect(lineKey("x")).toMatch(/^[0-9a-f]{8}$/);
  });
  it("gives the deep male voice to men and the female voices to women", () => {
    expect(ROLE_VOICE["you-m"]).toBe("m1");
    expect(ROLE_VOICE.official).toBe("m2");
    expect(ROLE_VOICE["them-m"]).toBe("m2");
    expect(ROLE_VOICE["you-f"]).toBe("f1");
    expect(ROLE_VOICE["them-f"]).toBe("f2");
  });
  it("cleans the words and shortens like the 3D film", () => {
    expect(speakable("  “Hello”  there 🇨🇦 ")).toBe("Hello there");
    expect(shortLine("a".repeat(150))).toHaveLength(138);
    expect(shortLine("short")).toBe("short");
    expect(isDynamic("Meanwhile, in {area}")).toBe(true);
  });

  it("says the relative's name and city generically, matching what was recorded", () => {
    const vars = { ...relativeVars({ heritage: "igbo", relation: "sister", name: "Ada", provinceCode: "ON", city: "Hamilton" }), sopBackground: "five years as a nurse" };
    const a = speechAliases(vars);
    expect(spokenForm("Call Sister Ada in Hamilton about the visa story", a)).toBe("Call my sister in Canada about the visa story");
    expect(spokenForm("Ask Ada in Hamilton what they know", a)).toBe("Ask my sister in Canada what they know");
    expect(spokenForm("Canada is cold. Ada, abeg.", a)).toBe("Canada is cold. my sister, abeg.");
    expect(spokenForm("It builds directly on five years as a nurse.", a)).toBe("It builds directly on my background.");
    const bro = speechAliases(relativeVars({ heritage: "yoruba", relation: "brother", name: "Tunde", provinceCode: "AB", city: "Calgary" }));
    expect(spokenForm("Fly to Calgary and land together", bro)).toBe("Fly to Canada and land together");
    // Keys ignore case, so "my brother" at the start of a line still finds "My brother".
    expect(lineKey(spokenForm("Tunde found an employer willing to hire.", bro))).toBe(lineKey("My brother found an employer willing to hire."));
  });
});
