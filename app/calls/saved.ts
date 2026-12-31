"use client";

import { useSyncExternalStore } from "react";
import type { Call } from "./model";

/** The calls a visitor keeps. They stay in that visitor's own browser. */
const KEY = "scholarnova-list";
const none: string[] = [];
let list: string[] | undefined;
const listeners = new Set<() => void>();

function read(): string[] {
  if (list) return list;
  try {
    const found: unknown = JSON.parse(window.localStorage.getItem(KEY) ?? "[]");
    list = Array.isArray(found) ? found.filter((id): id is string => typeof id === "string") : [];
  } catch {
    list = [];
  }
  return list;
}

export function toggleSaved(id: string) {
  list = read().includes(id) ? read().filter((item) => item !== id) : [...read(), id];
  try {
    window.localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    // Without storage the list lasts until the page is closed.
  }
  listeners.forEach((tell) => tell());
}

const listen = (tell: () => void) => { listeners.add(tell); return () => { listeners.delete(tell); }; };
export const useSaved = () => useSyncExternalStore(listen, read, () => none);

const safe = (text: string) => text.replace(/[\\;,]/g, "\\$&").replace(/\s+/g, " ");

/** The closing dates as a file that Google Calendar, Outlook and Apple Calendar open. */
export function calendarFile(calls: Call[], now: Date): string {
  const stampTime = `${now.toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`;
  const day = (date: string, more = 0) => new Date(Date.parse(date) + more * 86_400_000).toISOString().slice(0, 10).replace(/-/g, "");
  const lines = calls.filter((call) => call.date).flatMap((call) => [
    "BEGIN:VEVENT", `UID:${safe(call.id)}@scholarnova`, `DTSTAMP:${stampTime}`,
    `DTSTART;VALUE=DATE:${day(call.date!)}`, `DTEND;VALUE=DATE:${day(call.date!, 1)}`,
    `SUMMARY:${safe(`Closes: ${call.title}`)}`, `DESCRIPTION:${safe(call.org ?? "")}`, `URL:${call.url}`, "END:VEVENT",
  ]);
  // A line of this format holds 75 bytes; the rest goes on after a space.
  const fold = (line: string) => {
    const parts = [""];
    for (const sign of line) {
      if (new TextEncoder().encode(parts.at(-1)! + sign).length > 74) parts.push(" ");
      parts[parts.length - 1] += sign;
    }
    return parts.join("\r\n");
  };
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//ScholarNova//EN", ...lines, "END:VCALENDAR"].map(fold).join("\r\n") + "\r\n";
}
