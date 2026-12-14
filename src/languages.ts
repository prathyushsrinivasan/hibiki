export const languages = ["ja", "zh", "fr"] as const;
export type LearningLanguage = (typeof languages)[number];

// Profiles created before language selection supported both original courses.
export const legacyLanguages = ["ja", "zh"] as const;

export function isLanguage(value: unknown): value is LearningLanguage {
  return languages.some((language) => language === value);
}

export const languageName = (language: LearningLanguage) =>
  ({ ja: "Japanese", zh: "Mandarin", fr: "French" })[language];

export const nativeName = { ja: "日本語", zh: "中文", fr: "Français" };

// Let a French learner search without a keyboard that supports accents.
export function searchText(value: string, language: LearningLanguage) {
  const text = value.normalize("NFKC").toLowerCase();
  return language === "fr"
    ? text
        .normalize("NFD")
        .replace(/\p{M}/gu, "")
        .replaceAll("’", "'")
        .replaceAll("œ", "oe")
    : text;
}
