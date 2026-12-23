import { addDays, differenceInCalendarDays, format, parseISO } from "date-fns";
import { lt } from "date-fns/locale";

export function dayKey(date: Date): string {
  return format(date, "yyyy-MM-dd");
}

export function fromKey(key: string): Date {
  return parseISO(key);
}

export function shiftKey(key: string, days: number): string {
  return dayKey(addDays(fromKey(key), days));
}

export function daysBetween(fromKeyValue: string, toKeyValue: string): number {
  return differenceInCalendarDays(fromKey(toKeyValue), fromKey(fromKeyValue));
}

export function monthKey(key: string): string {
  return key.slice(0, 7);
}

export function formatTime(iso: string): string {
  return format(parseISO(iso), "HH:mm");
}

export function formatDay(key: string): string {
  return format(fromKey(key), "MMMM d 'd.', EEEE", { locale: lt });
}

export function formatMonth(date: Date): string {
  const text = format(date, "LLLL yyyy", { locale: lt });
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function toLocalInputValue(iso: string): string {
  return format(parseISO(iso), "yyyy-MM-dd'T'HH:mm");
}

export function formatDuration(startIso: string, endIso: string): string {
  const minutes = Math.max(0, Math.round((parseISO(endIso).getTime() - parseISO(startIso).getTime()) / 60000));
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest} min.`;
  return rest === 0 ? `${hours} val.` : `${hours} val. ${rest} min.`;
}

export function formatShortDay(key: string): string {
  return format(fromKey(key), "MMMM d 'd.'", { locale: lt });
}
