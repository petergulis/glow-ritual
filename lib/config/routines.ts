export type Lang = "sk" | "en";
export type Localized = Record<Lang, string>;
export type RoutineId = "morning" | "evening";

export type RoutineStep = {
  id: string;
  routine: RoutineId;
  title: Localized;
  instruction: Localized;
  order: number;
};

export const ROUTINE_STEPS: RoutineStep[] = [
  {
    id: "morning-cleanse",
    routine: "morning",
    order: 1,
    title: { sk: "Šetrná očista", en: "Gentle cleanse" },
    instruction: {
      sk: "Voliteľné. Ak ti to vyhovuje, opláchni tvár vlažnou vodou.",
      en: "Optional. Rinse with lukewarm water if that suits you.",
    },
  },
  {
    id: "morning-serum",
    routine: "morning",
    order: 2,
    title: { sk: "Hydratačné sérum", en: "Hydrating serum" },
    instruction: {
      sk: "Nanášaj podľa návodu na produkte.",
      en: "Apply according to the product instructions.",
    },
  },
  {
    id: "morning-cream",
    routine: "morning",
    order: 3,
    title: { sk: "Krém", en: "Moisturizer" },
    instruction: {
      sk: "Použi príjemné množstvo.",
      en: "Use a comfortable amount.",
    },
  },
  {
    id: "morning-spf",
    routine: "morning",
    order: 4,
    title: { sk: "SPF 30–50", en: "Broad-spectrum SPF 30–50" },
    instruction: {
      sk: "Posledný krok rána. Obnov podľa štítku a slnka.",
      en: "The last morning step. Reapply according to the label and sun.",
    },
  },
  {
    id: "evening-cleanse",
    routine: "evening",
    order: 1,
    title: { sk: "Šetrná očista", en: "Gentle cleanse" },
    instruction: {
      sk: "Zmy ochranný krém a bežnú vrstvu dňa.",
      en: "Remove sunscreen and the day's buildup.",
    },
  },
  {
    id: "evening-treatment",
    routine: "evening",
    order: 2,
    title: { sk: "Voliteľná starostlivosť", en: "Optional treatment" },
    instruction: {
      sk: "Len ak ju už poznáš a pleť ju znáša. Nič sa nevynucuje.",
      en: "Only if you already use it and your skin tolerates it. Nothing is required.",
    },
  },
  {
    id: "evening-cream",
    routine: "evening",
    order: 3,
    title: { sk: "Krém", en: "Moisturizer" },
    instruction: {
      sk: "Pre pohodlie a pokožkovú bariéru.",
      en: "For comfort and the skin barrier.",
    },
  },
];

export function stepsFor(routine: RoutineId) {
  return ROUTINE_STEPS.filter((step) => step.routine === routine).sort(
    (a, b) => a.order - b.order,
  );
}
