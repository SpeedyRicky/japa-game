import { describe, expect, it } from "vitest";
import { rankVoices, voiceFor } from "./voices";

// The voices an iPhone lists (with one downloaded Enhanced voice) and the ones Edge on Windows lists.
const IPHONE = [
  { name: "Fred", lang: "en-US" }, { name: "Zarvox", lang: "en-US" }, { name: "Trinoids", lang: "en-US" },
  { name: "Albert", lang: "en-US" }, { name: "Bad News", lang: "en-US" }, { name: "Eddy (English (US))", lang: "en-US" },
  { name: "Samantha", lang: "en-US" }, { name: "Daniel", lang: "en-GB" }, { name: "Karen", lang: "en-AU" },
  { name: "Ava (Enhanced)", lang: "en-US" }, { name: "Rishi", lang: "en-IN" }, { name: "Tessa", lang: "en-ZA" },
];
const EDGE = [
  { name: "Microsoft David - English (United States)", lang: "en-US" },
  { name: "Microsoft Abeo Online (Natural) - English (Nigeria)", lang: "en-NG" },
  { name: "Microsoft Ezinne Online (Natural) - English (Nigeria)", lang: "en-NG" },
  { name: "Microsoft Ryan Online (Natural) - English (United Kingdom)", lang: "en-GB" },
  { name: "Microsoft Sonia Online (Natural) - English (United Kingdom)", lang: "en-GB" },
];

describe("voices", () => {
  it("never picks a robotic novelty voice", () => {
    const names = rankVoices(IPHONE, false).map((v) => v.name);
    for (const robot of ["Fred", "Zarvox", "Trinoids", "Albert", "Bad News", "Eddy (English (US))"]) expect(names).not.toContain(robot);
    expect(voiceFor(IPHONE, false, 0)?.name).toBe("Daniel");
  });

  it("prefers downloaded Enhanced voices", () => {
    expect(voiceFor(IPHONE, true, 0)?.name).toBe("Ava (Enhanced)");
  });

  it("prefers natural Nigerian voices when the device has them", () => {
    expect(voiceFor(EDGE, false, 0)?.name).toContain("Abeo");
    expect(voiceFor(EDGE, true, 0)?.name).toContain("Ezinne");
  });

  it("gives the other person a different voice", () => {
    expect(voiceFor(EDGE, false, 1)?.name).not.toBe(voiceFor(EDGE, false, 0)?.name);
  });

  it("returns null with no English voices", () => {
    expect(voiceFor([{ name: "Thomas", lang: "fr-FR" }], false, 0)).toBeNull();
  });
});
