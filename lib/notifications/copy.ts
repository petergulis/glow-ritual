export const REMINDER_COPY = {
  sk: {
    morning: "Jemný začiatok dňa na teba počká.",
    evening: "Večerný rituál je pripravený, keď budeš chcieť.",
    led: "Ak sa ti dnes hodí, je tu chvíľa na LED sedenie.",
  },
  en: {
    morning: "A gentle start to the day is waiting for you.",
    evening: "Your evening ritual is ready when you want it.",
    led: "If today suits you, there is a moment for an LED session.",
  },
} as const;

export type ReminderKind = "morning" | "evening" | "led";
export type ReminderLang = keyof typeof REMINDER_COPY;
