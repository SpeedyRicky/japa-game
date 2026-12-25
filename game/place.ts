// Where the player is right now: still at home in Nigeria, or landed in Canada. Sound and film sets follow it,
// so once you land there is no generator, no NEPA and no Lagos bedroom.
import type { GameState, RouteId, ScenarioDatabase } from "./types";

export type Place = "lagos" | "canada";

/** Stages that are only ever in Nigeria. */
const NIGERIA_STAGES: ReadonlySet<string> = new Set([
  "yaba-dawn", "yaba-street", "cafe", "call-sister", "agent", "annex", "gig", "video-job", "embassy", "outside", "stay",
  "bank-hall", "university-registry", "french-class", "ielts-centre",
]);
/** Stages that are only ever in Canada. */
const CANADA_STAGES: ReadonlySet<string> = new Set([
  "pearson-arrivals", "toronto-street", "campus", "lecture-hall", "tim-hortons", "basement", "job-fair", "library",
  "warehouse", "graduation", "pr-landing", "cbsa-secondary", "irb-hearing", "legal-clinic", "shelter", "service-canada",
]);
/** Routes that happen entirely after landing. */
const CANADA_ROUTES: ReadonlySet<RouteId> = new Set(["FIRST_YEAR", "CAREGIVER_LMIA"]);

const placeOfStage = (stage: string | undefined): Place | null =>
  !stage ? null : NIGERIA_STAGES.has(stage) ? "lagos" : CANADA_STAGES.has(stage) ? "canada" : null;

/** Rooms, phones and portals exist in both countries: those take the place of the last scene that was clearly in one. */
export function placeOf(db: ScenarioDatabase, s: GameState): Place {
  const now = placeOfStage(s.currentStage ?? db.scenes[s.currentSceneId]?.stage);
  if (now) return now;
  if (CANADA_ROUTES.has(s.activeRoute)) return "canada";
  for (let i = s.history.length - 1; i >= 0; i--) {
    const was = placeOfStage(db.scenes[s.history[i].sceneId]?.stage);
    if (was) return was;
  }
  return "lagos";
}
