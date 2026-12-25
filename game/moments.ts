// The big moments of a film: what a choice is really about (a passport handed over, an offer letter, a cash payment
// to an agent, a study night), so the film can show the letter itself and you reading it; a danfo ride shows you in
// the bus window; a pitch shows them writing their verdict on a notepad. Pure: the components only draw what this says.
import type { Circle, Mood } from "./film";

/** What the choice is about, from its words (and the scene, for a few). */
export type MomentKind =
  | "sin" | "ita" | "portal" | "passport" | "landing" | "agent-cash" | "shady" | "transcript" | "offer" | "paycheque"
  | "study" | "test" | "payment" | "shopping" | "customs" | "housing" | "sell" | "transfer" | "post" | "verify" | "call"
  | "resign" | "choose" | "write" | "apply" | "gathering" | "travel" | "work" | "rest" | "talk" | "decide";

/**
 * How the film shows it: handover (across a counter), screen (a laptop or phone), landing (the plane, then the officer),
 * call (a split-screen phone call), desk (you at a desk with the paper), talk (you speak, they listen and write their
 * verdict), work (a shift montage), ride (danfo, keke or streetcar), rest (days pass), board (pinning the plan), crowd
 * (everybody's here).
 */
export type MomentStyle = "handover" | "screen" | "landing" | "call" | "desk" | "talk" | "work" | "ride" | "rest" | "board" | "crowd";
export type MomentProp =
  | "letter" | "laptop" | "passport" | "cash" | "document" | "envelope" | "payslip" | "receipt" | "phone" | "bag" | "notebook"
  | "keys" | "box" | "notepad";
/** Who hands it over. */
export type Giver = "official" | "boss" | "hustler" | "stranger";
/** Where it happens, as a film set (app/components/film/Sets.tsx); null means wherever you are. */
export type MomentSet =
  | "lagos-street" | "bedroom" | "cafe" | "office" | "airport" | "toronto-street" | "warehouse" | "boardroom" | "living-room"
  | "agent-office" | "church";

export interface Moment {
  kind: MomentKind;
  style: MomentStyle;
  prop: MomentProp;
  giver: Giver | null;
  /** The giver's name on screen ("CBSA officer", "The agent"). */
  giverName?: string;
  /** You hand it to them (cash to an agent, a resignation letter), not the other way round. */
  toThem: boolean;
  set: MomentSet | null;
  caption: string;
  title: string;
  /** The lines on the paper or screen; {choice}, {amount} and {name} are filled in. */
  lines: string[];
  /** What you think as you look at it. */
  look: string;
  /** A moment to show it off (a selfie, a screenshot), when it went well. */
  showoff: string | null;
}

/** Who gives you the thing in a handover, as a stage person (for the reactor and the voice). */
export const GIVER_WHO: Record<Giver, string> = {
  official: "officer",
  boss: "kovacs",
  hustler: "agent",
  stranger: "npc"
};
/** Scenes where any pick is a choice of where to go (a province, a city, a country). */
const CHOOSE_SCENES = /^(PN_START|AIP_START|ST_START|TT_START|NURSE_NCLEX|SF_START|SP_STREAM|NURSE_UK_OR_CANADA)$/;
export function momentKind(text: string, sceneId = ""): MomentKind {
  if (/\bSIN\b|social insurance/i.test(text)) {
    return "sin";
  } else if (/^EE_ITA/.test(sceneId) || /invitation to apply/i.test(text)) {
    return "ita";
  } else if (/\bportal\b/i.test(text)) {
    return "portal";
  } else if (/start packing|collect (the |your )?passport|passport request/i.test(text)) {
    return "passport";
  } else if (/\bland(ing)?\b|pearson|board the (plane|flight)/i.test(text)) {
    return "landing";
  } else if (/\bpay\b.*\b(agent|connect|facilitation)\b|\bagent\b.*₦|guaranteed visa|processing deposit|make the deposit|transfer the ₦/i.test(text)) {
    return "agent-cash";
  } else if (/'connect'|\bfake\b|backdated|'park'|friend's statement|something for the boys|marry you|cry on cue|tick no|new detail|word for word|claim expenses|someone else's details|fresh one|follow the man|ten thousand active|call it 'the live system'|holiday, when|never registered|cousin for a week/i.test(text)) {
    return "shady";
  } else if (/transcript/i.test(text)) {
    return "transcript";
  } else if (/take the offer|offer letter|accept the (job|offer)|^accept,/i.test(text)) {
    return "offer";
  } else if (/paycheque|first pay\b/i.test(text)) {
    return "paycheque";
  } else if (/\blibrary\b|\bstudy\b|mock test/i.test(text) && !/^book\b/i.test(text)) {
    return "study";
  } else if (/\bielts\b|celpip|\bpte\b|\btef\b|nclex|\bexam\b|retake|rebook|book (the test|a wednesday|the earliest)|write (it|both|only)/i.test(text)) {
    return "test";
  } else if (/\bpay\b|biometrics|\bfees?\b/i.test(text)) {
    return "payment";
  } else if (/\bbuy\b|winter coat|\bboots\b|thrift|parka|\bhoodie\b|lagos jacket/i.test(text)) {
    return "shopping";
  } else if (/declare|customs|repack|stockfish/i.test(text)) {
    return "customs";
  } else if (/basement|bunk|\broom\b|host family|lease|landlord|guarantor|co-sign|\bbed\b|light'|house rules/i.test(text)) {
    return "housing";
  } else if (/\bsell\b|keys|jiji|bank app first|car park/i.test(text)) {
    return "sell";
  } else if (/\bsend\b.*(cad|all|share|it|home)|transfer|remit|bank it|\bborrow|\blend\b|\bloan|crowdfund|convert|gift|\bsave\b|top up|data bundle|surprise/i.test(text)) {
    return "transfer";
  } else if (/\bpost\b|status|tiktok|announce|boarding pass|video:|honest video|dramatic video/i.test(text)) {
    return "post";
  } else if (/\bcheck\b|verify|report|warn|hang up|research|read the stream|look(ed)? (them )?up|legal name|refresh|rounds page/i.test(text)) {
    return "verify";
  } else if (/^call\b|\bpick\b.*\bcall\b|\bcall (home|your|my|aunty|auntie|sister|brother|mum|mummy|dad|daddy|\{rel)/i.test(text)) {
    return "call";
  } else if (/\bhr\b|resign|notice|leave in writing|reference letter|remote months|schedule change|swap shifts|tell matron|on leave/i.test(text)) {
    return "resign";
  } else if (CHOOSE_SCENES.test(sceneId) || /saskatchewan|manitoba|nova scotia|new brunswick|newfoundland|prince edward|nairobi|johannesburg|calgary|thunder bay|moncton|uk first|smaller towns|master's in canada|drop the atlantic/i.test(text)) {
    return "choose";
  } else if (/\bwrite\b|rewrite|\bcv\b|essay|\bsop\b|template|e-?mail|questionnaire|\bforms?\b|\bfills?\b|upload|statements|budget sheet|gift deed|duties|honest file/i.test(text)) {
    return "write";
  } else if (/\b(re)?apply\b|applying under|submit|register|application|update your profile|create your express entry|nomination|enrol|bridging|file it/i.test(text)) {
    return "apply";
  } else if (/\bstudy|library|prepare|practice|mock test|memori[sz]e|go through it|course|certificat|storytime|programme|french institute|line by line/i.test(text)) {
    return "study";
  } else if (/owambe|wedding|church|\{faith|association|meetup|games night|family meeting|naming|burial|\bgroup\b|newcomer family|black employee network|mentor/i.test(text)) {
    return "gathering";
  } else if (/\{bus\}|danfo|\bkeke\b|\bwaka\b|okada|\bbus\b|go back|go home|walk (to|out)|fly home|move to|catch another|\bvisit\b|sneak out|settle in/i.test(text)) {
    return "travel";
  } else if (/shift|warehouse|uber|\bdriv|overtime|\bjob\b|work (a|full|overtime)|volunteer|\bgig\b|hustle|deliver|show up early|report to the site|survival|\bwork\b/i.test(text)) {
    return "work";
  } else if (/sleep|\brest\b|\bwait\b|stay inside|\bskip\b|ignore|pretend|go quiet|keep waiting|defer|delete the draft|give up|too tired|keep busy|hope it|week off/i.test(text)) {
    return "rest";
  } else if (/^['‘"]|\btell\b|\bask\b|explain|\banswer\b|\bsay\b|present|be straight|be honest|recite|interview|pitch|live call|live demo|walkthrough|\bshow\b|truth|it really happened|kawosoke|queued|key-person|four paying|twelve months|we (register|use|don't|already|can)|we'll|our |^freeze|lawyer|legal aid|clinic|follow up|chase the|angel will|let's|give (him|me)|let him|i'm here|i work|friends from|could we|the job bank|accept a dollar|well above/i.test(text)) {
    return "talk";
  } else {
    return "decide";
  }
}
/** The application status screen, by how it went. */
const PORTAL: Record<Mood, Pick<Moment, "title" | "lines" | "look" | "showoff">> = {
  up: {
    title: "Application status: Approved",
    lines: ["We need your passport to finish processing.", "Submit it at the visa application centre."],
    look: "Passport request. Passport request! It's real.",
    showoff: "Screenshot. Send. Everybody wakes up."
  },
  down: {
    title: "Application status: Refused",
    lines: ["The officer was not satisfied you will leave Canada at the end of your stay.", "You may reapply."],
    look: "Read it again. Same words.",
    showoff: null
  },
  even: {
    title: "Application status: In progress",
    lines: ["No decision yet.", "Check again later."],
    look: "Still in progress. Again.",
    showoff: null
  }
};
const byMood = <T,>(e: Mood, a: T, t: T, o: T): T => e === "up" ? a : e === "down" ? t : o;
/** The big moment a choice is, by its words, its scene and how it went. */
export function momentFor(choiceText: string, sceneId: string, mood: Mood): Moment {
  const kind = momentKind(choiceText, sceneId);
  const wentWell = mood !== "down";
  const base = {
    kind,
    toThem: false
  };
  switch (kind) {
    case "sin":
      return {
        ...base,
        giverName: "Service Canada officer",
        style: "handover",
        prop: "letter",
        giver: "official",
        set: "office",
        caption: "Service Canada",
        title: "Social Insurance Number",
        lines: ["Name: {name}", "SIN: *** *** 274", "Keep this number private. You need it to work and to get paid."],
        look: "Nine digits. Now Canada knows I'm here to work.",
        showoff: "Snapping it for the family group chat. Number covered, of course."
      };
    case "ita":
      return {
        ...base,
        style: "screen",
        prop: "laptop",
        giver: null,
        set: "bedroom",
        caption: "Your inbox",
        title: "Invitation to Apply",
        lines: ["You have 60 days to submit your complete application.", "Upload your documents before the deadline."],
        look: "I got the ITA. Breathe. Sixty days.",
        showoff: "Screaming into a pillow so the neighbours don't hear."
      };
    case "portal":
      return {
        ...base,
        style: "screen",
        prop: "laptop",
        giver: null,
        set: "bedroom",
        caption: "The portal",
        ...PORTAL[mood]
      };
    case "passport":
      return {
        ...base,
        giverName: "Visa centre officer",
        style: "handover",
        prop: "passport",
        giver: "official",
        set: "office",
        caption: "Visa application centre",
        title: "Your passport is back",
        lines: ["A visa counterfoil is inside.", "Check every letter of your name."],
        look: "Every letter matches. It's real.",
        showoff: "Holding it like a trophy."
      };
    case "landing":
      return {
        ...base,
        giverName: "CBSA officer",
        style: "landing",
        prop: "passport",
        giver: "official",
        set: "office",
        caption: "Toronto Pearson",
        title: "Admitted",
        lines: ["Port of entry stamp", "Welcome to Canada."],
        look: wentWell ? "Welcome to Canada. Those words hit different." : "Secondary inspection. My heart is pounding.",
        showoff: wentWell ? "First selfie in the cold." : null
      };
    case "agent-cash":
      return {
        ...base,
        giverName: "The agent",
        toThem: true,
        style: "handover",
        prop: "cash",
        giver: "hustler",
        set: "agent-office",
        caption: "The agent's office",
        title: "Cash payment",
        lines: ["No receipt.", "No name.", "No refund."],
        look: "He didn't even count it in front of me…",
        showoff: null
      };
    case "shady":
      return {
        ...base,
        giverName: "The 'connect'",
        style: "handover",
        prop: "document",
        giver: "hustler",
        set: "agent-office",
        caption: "A quiet corner",
        title: "Too good to be true",
        lines: ["No name you can check.", "No receipt.", "Everything about this is a red flag."],
        look: "Something about this doesn't feel right…",
        showoff: null
      };
    case "transcript":
      return {
        ...base,
        giverName: "Registry officer",
        style: "handover",
        prop: "envelope",
        giver: "official",
        set: "office",
        caption: "The registry",
        title: "Official transcript",
        lines: ["Sealed and stamped by the registry.", "Do not open."],
        look: "Three months, four trips, one envelope.",
        showoff: wentWell ? "Guarding it with my life." : null
      };
    case "offer":
      return {
        ...base,
        giverName: "The employer",
        style: "handover",
        prop: "letter",
        giver: "boss",
        set: "boardroom",
        caption: "The offer",
        title: "Offer of employment",
        lines: ["Start date: Monday.", "Please sign and return."],
        look: "A real offer. With my real name on it.",
        showoff: wentWell ? "Framing this one." : null
      };
    case "paycheque":
      return {
        ...base,
        giverName: "Your supervisor",
        style: "handover",
        prop: "payslip",
        giver: "boss",
        set: "warehouse",
        caption: "Payday",
        title: "Pay stub",
        lines: ["Gross pay", "Deductions: CPP, EI, income tax", "Net pay"],
        look: "So this is what the deductions look like.",
        showoff: "First Canadian money. Half is going home."
      };
    case "payment":
      return {
        ...base,
        giverName: "The cashier",
        style: "handover",
        prop: "receipt",
        giver: "official",
        set: "office",
        caption: "The cashier",
        title: "Payment received",
        lines: ["{amount}", "Keep this receipt.", "Fees are non-refundable."],
        look: "Money gone. Receipt in hand. Let's go.",
        showoff: wentWell ? "Filing this receipt with everything else." : null
      };
    case "shopping":
      {
        const isPhone = /phone|plan|sim\b/i.test(choiceText);
        return {
          ...base,
          style: "handover",
          prop: isPhone ? "phone" : "bag",
          giver: "stranger",
          set: "toronto-street",
          caption: "The shop",
          title: "Receipt",
          lines: isPhone ? ["Phone plan", "SIM card"] : ["Winter coat", "Boots", "Gloves"],
          look: isPhone ? "Now I can call home properly." : "Expensive. But the cold doesn't negotiate.",
          showoff: isPhone ? "First Canadian number!" : "Dressed for the snow at last."
        };
      }
    case "call":
      return {
        ...base,
        style: "call",
        prop: "phone",
        giver: null,
        set: "bedroom",
        caption: "Calling…",
        title: "Calling…",
        lines: [],
        look: "",
        showoff: null
      };
    case "test":
      return {
        ...base,
        style: "desk",
        prop: "document",
        giver: null,
        set: "office",
        caption: "The test centre",
        title: byMood(mood, "Score report: target reached", "Score report: below target", "Booking confirmed"),
        lines: ["{choice}", byMood(mood, "Every band where it needs to be.", "One band short. It happens.", "Arrive 30 minutes early with your passport.")],
        look: byMood(mood, "I did it. I actually did it.", "One band. One band!", "Okay. It's on the calendar now."),
        showoff: wentWell ? "Sending the score to everyone who doubted me." : null
      };
    case "customs":
      return {
        ...base,
        giverName: "Customs officer",
        style: "handover",
        prop: "document",
        giver: "official",
        set: "airport",
        caption: "Customs",
        title: "Declaration card",
        lines: ["Food, plants, animals?", "Currency over CAD 10,000?", "{choice}"],
        look: byMood(mood, "Declared. Nothing to hide, nothing to fear.", "That look on the officer's face…", "Next counter, please."),
        showoff: null
      };
    case "housing":
      return {
        ...base,
        giverName: "The landlord",
        style: "handover",
        prop: "keys",
        giver: "stranger",
        set: "toronto-street",
        caption: "Your new place",
        title: "Room agreement",
        lines: ["{choice}", byMood(mood, "Keys handed over. Lease signed.", "No lease. No receipt. Hmm.", "We'll see how it goes.")],
        look: byMood(mood, "Four walls and a lock. Mine.", "Three people, one bathroom. It's a start.", "It's a roof. For now."),
        showoff: wentWell ? "First video tour for the family." : null
      };
    case "sell":
      return {
        ...base,
        giverName: "The buyer",
        toThem: true,
        style: "handover",
        prop: "keys",
        giver: "stranger",
        set: "lagos-street",
        caption: "The sale",
        title: "Bank alert",
        lines: ["{amount}", byMood(mood, "Credit confirmed in your bank app.", "The 'alert' was fake. No money arrived.", "Pending…")],
        look: byMood(mood, "The money is real. I checked twice.", "No credit. No car. No buyer.", "Pending. Why is it pending?"),
        showoff: null
      };
    case "transfer":
      return {
        ...base,
        style: "screen",
        prop: "phone",
        giver: null,
        set: null,
        caption: "Your bank app",
        title: byMood(mood, "Transfer successful", "Transfer failed", "Transfer pending"),
        lines: ["{amount}", "{choice}"],
        look: byMood(mood, "Sent. Now nobody can say I forgot them.", "Insufficient funds. Of course.", "Pending… pending… pending."),
        showoff: wentWell ? "Screenshot of the receipt to the family group." : null
      };
    case "post":
      return {
        ...base,
        style: "screen",
        prop: "phone",
        giver: null,
        set: null,
        caption: "Your status",
        title: "Posted",
        lines: ["{choice}", byMood(mood, "❤️ 214  💬 38", "💬 'Who sent you?'", "👀 Seen by 42")],
        look: byMood(mood, "The comments are a whole celebration.", "Why did I post this?", "Everybody saw it. Nobody said anything."),
        showoff: null
      };
    case "verify":
      return {
        ...base,
        style: "screen",
        prop: "laptop",
        giver: null,
        set: null,
        caption: "Checking official sources",
        title: byMood(mood, "Verified ✓", "No record found", "Still checking"),
        lines: ["{choice}", byMood(mood, "It matches the official records.", "This name isn't on any official list.", "Compare it with the government's own page.")],
        look: byMood(mood, "Good. It's real.", "Glad I checked before I paid.", "Better ten minutes now than ten months later."),
        showoff: wentWell ? "Warning the family group chat, with the link." : null
      };
    case "resign":
      return {
        ...base,
        giverName: "Your boss",
        toThem: true,
        style: "handover",
        prop: "letter",
        giver: "boss",
        set: "boardroom",
        caption: "The boss's office",
        title: "Letter",
        lines: ["{choice}", "Signed, {name}"],
        look: byMood(mood, "In writing. Signed. Done properly.", "He didn't even look up.", "He'll think about it, he says."),
        showoff: null
      };
    case "write":
      return {
        ...base,
        style: "desk",
        prop: "laptop",
        giver: null,
        set: "bedroom",
        caption: "Late night, typing",
        title: "Draft",
        lines: ["{choice}", "Read it once more. Then once more."],
        look: byMood(mood, "That's the one. That sounds like me.", "This isn't it. Delete. Again.", "Good enough for now."),
        showoff: wentWell ? "Hitting send before I can change my mind." : null
      };
    case "apply":
      return {
        ...base,
        style: "screen",
        prop: "laptop",
        giver: null,
        set: null,
        caption: "Application",
        title: byMood(mood, "Application submitted", "Something went wrong", "Saved as draft"),
        lines: ["{choice}", byMood(mood, "Confirmation number issued. Keep it safe.", "Check your documents and try again.", "Finish it before the deadline.")],
        look: byMood(mood, "Submitted. No going back.", "Again? Fine. Again.", "Almost there."),
        showoff: wentWell ? "Confirmation email, screenshotted." : null
      };
    case "study":
      return {
        ...base,
        style: "desk",
        prop: "notebook",
        giver: null,
        set: "bedroom",
        caption: "Study mode",
        title: "Study plan",
        lines: ["{choice}", "Day 1 ✓  Day 2 ✓  Day 3 …"],
        look: byMood(mood, "It's sticking. It's actually sticking.", "I've read this page five times.", "One more chapter, then sleep."),
        showoff: null
      };
    case "choose":
      return {
        ...base,
        style: "board",
        prop: "notebook",
        giver: null,
        set: "bedroom",
        caption: "The plan",
        title: "My pick",
        lines: ["{choice}"],
        look: byMood(mood, "That's where I'm going. I can see it.", "Was that the right one?", "Okay. That's the plan."),
        showoff: wentWell ? "Pinned. Decided. Telling Mummy tonight." : null
      };
    case "gathering":
      return {
        ...base,
        style: "crowd",
        prop: "phone",
        giver: null,
        set: /church|faith/i.test(choiceText) ? "church" : "living-room",
        caption: "Everybody's here",
        title: "",
        lines: [],
        look: byMood(mood, "These are my people.", "I should have stayed home.", "Small chops and small talk."),
        showoff: null
      };
    case "work":
      return {
        ...base,
        style: "work",
        prop: "box",
        giver: null,
        set: /uber|driv/i.test(choiceText) ? "toronto-street" : /cafe/i.test(choiceText) ? "cafe" : "warehouse",
        caption: "On shift",
        title: "",
        lines: [],
        look: byMood(mood, "Long shift. Good money.", "My back. My feet. My everything.", "Clock in. Clock out. Repeat."),
        showoff: null
      };
    case "travel":
      return {
        ...base,
        style: "ride",
        prop: "bag",
        giver: null,
        set: null,
        caption: "On the move",
        title: "",
        lines: [],
        look: byMood(mood, "Every trip gets me closer.", "Traffic. Again.", "Window seat, at least."),
        showoff: null
      };
    case "rest":
      return {
        ...base,
        style: "rest",
        prop: "phone",
        giver: null,
        set: "bedroom",
        caption: "Days pass",
        title: "",
        lines: [],
        look: byMood(mood, "I needed that.", "Days gone. Nothing done.", "Waiting is also a job."),
        showoff: null
      };
    case "talk":
      return {
        ...base,
        style: "talk",
        prop: "notepad",
        giver: null,
        set: null,
        caption: "Face to face",
        title: "",
        lines: [],
        look: "",
        showoff: null
      };
    default:
      return {
        ...base,
        kind: "decide",
        style: "desk",
        prop: "notebook",
        giver: null,
        set: "bedroom",
        caption: "Decision time",
        title: "Decision",
        lines: ["{choice}"],
        look: byMood(mood, "Decided. No more overthinking.", "Maybe I should have thought longer.", "Okay. Let's see."),
        showoff: null
      };
  }
}
/** What they scribble on their notepad while you talk, by who they are and how it went. */
export const NOTES: Record<Circle, Record<Mood, string>> = {
  official: {
    up: "Consistent. Credible.",
    down: "Story changed. Inconsistent.",
    even: "Needs more evidence."
  },
  boss: {
    up: "Strong fit. Follow up.",
    down: "Not ready.",
    even: "Maybe. Second interview?"
  },
  family: {
    up: "Proud of you 🙏🏾",
    down: "Pray about it",
    even: "Call me after"
  },
  friend: {
    up: "Legend.",
    down: "Omo…",
    even: "Hmm."
  },
  hustler: {
    up: "Too sharp. Next.",
    down: "Easy money.",
    even: "Call back tomorrow"
  },
  faith: {
    up: "Testimony loading!",
    down: "Seed of faith needed",
    even: "Pray and also plan"
  },
  stranger: {
    up: "Respect.",
    down: "Eyah.",
    even: "OK."
  }
};

/** One choice that leads to each kind of moment, to list every line the films can show (for the Pidgin check). */
const SAMPLES: [string, string][] = [
  ["Get your SIN", ""], ["Start the application", "EE_ITA_CEC"], ["Open the portal", ""], ["Start packing", ""], ["Land at Pearson", ""],
  ["Pay the agent", ""], ["Take the fake one", ""], ["Order the transcript", ""], ["Take the offer", ""], ["First paycheque", ""],
  ["Book the test", ""], ["Pay the fees", ""], ["Buy a winter coat", ""], ["Buy a phone plan", ""], ["Declare it at customs", ""],
  ["Rent the basement room", ""], ["Sell the car", ""], ["Transfer the money", ""], ["Post it", ""], ["Check the register", ""],
  ["Call your sister", ""], ["Resign", ""], ["Saskatchewan", ""], ["Write the essay", ""], ["Submit the application", ""],
  ["Library every night", ""], ["Go to church", ""], ["Danfo to work", ""], ["Take the shift", ""], ["Rest", ""], ["Tell the truth", ""],
  ["Something else", ""],
];

/** Every line a moment can show, for the translation check. */
export function allMomentLines(): string[] {
  const out = new Set<string>();
  for (const [text, scene] of SAMPLES) {
    for (const mood of ["up", "down", "even"] as Mood[]) {
      const m = momentFor(text, scene, mood);
      for (const s of [m.caption, m.title, m.look, m.showoff, m.giverName, ...m.lines]) if (s && !/^\{\w+\}$/.test(s)) out.add(s);
    }
  }
  for (const byCircle of Object.values(NOTES)) for (const s of Object.values(byCircle)) out.add(s);
  return [...out];
}
