// Shared by the app and the Convex functions.

export const CATEGORIES = [
  "jongens",
  "meisjes",
  "dieren",
  "vruchten",
  "landen",
] as const;
export type Category = (typeof CATEGORIES)[number];

export type Language = "nl" | "en" | "both";

export const LANGUAGE_NAMES: Record<Language, string> = {
  nl: "Dutch",
  en: "English",
  both: "Both",
};

export const CATEGORY_LABELS: Record<Language, Record<Category, string>> = {
  nl: {
    jongens: "Jongensnaam",
    meisjes: "Meisjesnaam",
    dieren: "Dier",
    vruchten: "Vrucht",
    landen: "Land",
  },
  en: {
    jongens: "Boy's name",
    meisjes: "Girl's name",
    dieren: "Animal",
    vruchten: "Fruit",
    landen: "Country",
  },
  both: {
    jongens: "Boy's name / Jongensnaam",
    meisjes: "Girl's name / Meisjesnaam",
    dieren: "Animal / Dier",
    vruchten: "Fruit / Vrucht",
    landen: "Country / Land",
  },
};

export type AnswerStatus = "correct" | "unknown" | "wrong_letter" | "empty";

export const MAX_ANSWER_LENGTH = 40;

/**
 * Reduces a word to plain a-z letters, so capitals, accents, spaces, hyphens
 * and apostrophes never decide whether an answer counts.
 * "Côte d'Ivoire" -> "cotedivoire", "zee-egel" -> "zeeegel"
 */
export function normalizeWord(word: string): string {
  return word
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/ø/g, "o")
    .replace(/ł/g, "l")
    .replace(/ß/g, "ss")
    .replace(/æ/g, "ae")
    .replace(/ı/g, "i")
    .replace(/[^a-z]/g, "");
}
