import { APP } from "../config/app-config";

export function zonedParts(date: Date, timeZone: string = APP.timezone) {
  const fmt = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    weekday: "short",
    hourCycle: "h23",
  });
  const parts = Object.fromEntries(
    fmt.formatToParts(date).map((part) => [part.type, part.value]),
  );
  const weekdayMap: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };
  let hour = parts.hour ?? "00";
  if (hour === "24") hour = "00";
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    time: `${hour}:${parts.minute}`,
    weekday: weekdayMap[parts.weekday ?? ""] ?? 0,
  };
}

export function localDateKey(date = new Date(), timeZone = APP.timezone) {
  return zonedParts(date, timeZone).date;
}

export function hourInZone(date = new Date(), timeZone = APP.timezone) {
  return Number(zonedParts(date, timeZone).time.slice(0, 2));
}

export function formatLongDate(date: Date, lang: "sk" | "en", timeZone = APP.timezone) {
  const formatted = new Intl.DateTimeFormat(lang === "sk" ? "sk-SK" : "en-GB", {
    timeZone,
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(date);
  return lang === "sk" ? formatted.charAt(0).toLocaleLowerCase("sk") + formatted.slice(1) : formatted;
}

function toMinutes(value: string) {
  const [hour, minute] = value.split(":").map(Number);
  return hour * 60 + minute;
}

export function isWithinWindow(nowTime: string, target: string, windowMinutes: number) {
  if (!/^\d{2}:\d{2}$/.test(nowTime) || !/^\d{2}:\d{2}$/.test(target)) return false;
  const delta = toMinutes(nowTime) - toMinutes(target);
  return delta >= 0 && delta <= windowMinutes;
}

export function isTimeZone(value: string) {
  try {
    new Intl.DateTimeFormat("en-GB", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}
