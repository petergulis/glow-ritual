export const STORAGE = {
  lang: "glow-ritual-lang",
  welcomed: "glow-ritual-welcomed",
  dedication: "glow-ritual-dedication",
  reminders: "glow-ritual-reminders",
  pushEndpoint: "glow-ritual-push-endpoint",
} as const;

export type ReminderDraft = {
  morningEnabled: boolean;
  morningTime: string;
  eveningEnabled: boolean;
  eveningTime: string;
  ledEnabled: boolean;
  ledDays: number[];
  ledTime: string;
  timezone: string;
};

const listeners = new Set<() => void>();

export function subscribeStore(onChange: () => void) {
  listeners.add(onChange);
  return () => listeners.delete(onChange);
}

export function notifyStore() {
  listeners.forEach((listener) => listener());
}

export function readStored(key: string) {
  try {
    return localStorage.getItem(key) ?? "";
  } catch {
    return "";
  }
}

export const DEFAULT_REMINDERS: ReminderDraft = {
  morningEnabled: false,
  morningTime: "08:00",
  eveningEnabled: false,
  eveningTime: "21:00",
  ledEnabled: false,
  ledDays: [0, 1, 2, 3, 4, 5, 6],
  ledTime: "20:00",
  timezone: "Europe/Bratislava",
};
