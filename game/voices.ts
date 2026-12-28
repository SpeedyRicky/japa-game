// Choosing the most human-sounding of the device's own text-to-speech voices. Pure, so it is unit-tested; the
// speaking itself is in app/audio/voice.ts.

export interface VoiceInfo { name: string; lang: string }

/**
 * Voices that sound robotic, never used: Apple's novelty voices (Fred, Zarvox, Trinoids...), its older
 * "Eloquence" voices (Eddy, Flo, Grandma, Rocko...), and eSpeak/MBROLA on Linux and Android.
 */
const ROBOTIC = /\b(albert|bad news|bahh|bells|boing|bubbles|cellos|deranged|good news|hysterical|jester|junior|kathy|organ|princess|ralph|superstar|trinoids|whisper|wobble|zarvox|fred|grandma|grandpa|rocko|shelley|flo|eddy|reed|sandy|agnes|vicki|victoria|bruce)\b|espeak|mbrola|pico/i;

/** Neural and studio voices: Edge's "Online (Natural)", Apple's Premium and Enhanced downloads, Siri. */
const BEST = /premium|enhanced|natural|neural|siri|wavenet|studio/i;
/** Good network voices (Chrome's Google voices, other online voices). */
const GOOD = /google|online/i;

const FEMALE = /female|woman|ava|zoe|allison|nicky|samantha|susan|serena|stephanie|kate|martha|catherine|karen|moira|tessa|fiona|veena|sonia|libby|hazel|zira|aria|jenny|michelle|emma|natasha|clara|ezinne|ngozi|joelle|noelle|sara|leah|ivy|joanna|salli|kendra|kimberly|amy|olivia/i;
const MALE = /\bmale|\bman\b|evan|tom\b|nathan|aaron|arthur|daniel|oliver|gordon|lee\b|jamie|alex\b|ryan|guy|davis|christopher|eric|roger|steffan|thomas|william|liam|connor|abeo|david|george|mark|james|matthew|joey|justin|brian|russell/i;

/** Nigerian English first, then other Commonwealth accents, then American. */
const ACCENTS = ["en-ng", "en-gb", "en-za", "en-ke", "en-gh", "en-ie", "en-au", "en-ca", "en-us"];

/** Lower is better: the right sex of voice first, then the quality of the voice, then the accent. */
export function voiceRank(v: VoiceInfo, female: boolean): number {
  const quality = BEST.test(v.name) ? 0 : GOOD.test(v.name) ? 1 : 2;
  const fit = (female ? FEMALE : MALE).test(v.name) ? 0 : (female ? MALE : FEMALE).test(v.name) ? 2 : 1;
  const a = ACCENTS.indexOf(v.lang.replace("_", "-").toLowerCase());
  return fit * 1000 + quality * 100 + (a < 0 ? 50 : a);
}

/** The usable English voices for a male or female speaker, best first. Robotic voices are left out. */
export function rankVoices<T extends VoiceInfo>(voices: readonly T[], female: boolean): T[] {
  return voices
    .filter((v) => v.lang.toLowerCase().startsWith("en") && !ROBOTIC.test(v.name))
    .sort((a, b) => voiceRank(a, female) - voiceRank(b, female));
}

/**
 * The voice for each speaker. You get the best voice; the other person gets the next one, so two people in a scene
 * sound different without bending the pitch (which is what made the old voices sound robotic).
 */
export function voiceFor<T extends VoiceInfo>(voices: readonly T[], female: boolean, nth: number): T | null {
  const ranked = rankVoices(voices, female);
  if (!ranked.length) return null;
  // Only step down to another voice if it is as good a kind of voice as the best one, or nearly.
  const tier = (v: T) => Math.floor(voiceRank(v, female) / 100);
  const best = tier(ranked[0]);
  const same = ranked.filter((v) => tier(v) <= best + 1);
  return same[Math.min(nth, same.length - 1)];
}
