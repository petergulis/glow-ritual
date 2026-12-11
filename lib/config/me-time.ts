import type { Localized } from "./routines";

export type MeTimeCard = {
  id: string;
  title: Localized;
  body: Localized;
};

export const ME_TIME: MeTimeCard[] = [
  {
    id: "five-minutes",
    title: { sk: "Päť tichých minút", en: "Five quiet minutes" },
    body: {
      sk: "Sadni si pohodlne, dýchaj pomaly a urob si pauzu.",
      en: "Sit comfortably, breathe slowly, and take a pause.",
    },
  },
  {
    id: "massage",
    title: { sk: "Jemná masáž tváre", en: "A gentle face massage" },
    body: {
      sk: "Len ak je to príjemné. Čisté ruky a veľmi ľahký tlak. Preskoč, ak je pleť podráždená.",
      en: "Only if it feels comfortable. Clean hands and very light pressure. Skip it if the skin is irritated.",
    },
  },
  {
    id: "wind-down",
    title: { sk: "Stíšenie", en: "A little wind-down" },
    body: {
      sk: "Stlm svetlo, odlož telefón a uvoľni sa.",
      en: "Dim the lights, put the phone aside, and relax.",
    },
  },
  {
    id: "gratitude",
    title: { sk: "Jedna vďaka", en: "A moment of gratitude" },
    body: {
      sk: "Zapíš si jednu dobrú vec z dňa.",
      en: "Write down one good thing from the day.",
    },
  },
];
