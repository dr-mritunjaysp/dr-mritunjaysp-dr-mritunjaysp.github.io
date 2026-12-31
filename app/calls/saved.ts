"use client";

import { useSyncExternalStore } from "react";
import type { Call } from "./model";

const none: string[] = [];

/** A list of calls that stays in the visitor's own browser. */
function keeper(key: string, most = 6000) {
  let list: string[] | undefined;
  const listeners = new Set<() => void>();
  const read = (): string[] => {
    if (list) return list;
    try {
      const found: unknown = JSON.parse(window.localStorage.getItem(key) ?? "[]");
      list = Array.isArray(found) ? found.filter((id): id is string => typeof id === "string") : [];
    } catch {
      list = [];
    }
    return list;
  };
  const listen = (tell: () => void) => { listeners.add(tell); return () => { listeners.delete(tell); }; };
  /** Puts calls in the list or takes them out. */
  const set = (ids: string[], on: boolean) => {
    const rest = read().filter((id) => !ids.includes(id));
    list = on ? [...rest, ...ids].slice(-most) : rest;
    try {
      window.localStorage.setItem(key, JSON.stringify(list));
    } catch {
      // Without storage the list lasts until the page is closed.
    }
    listeners.forEach((tell) => tell());
  };
  return { set, use: () => useSyncExternalStore(listen, read, () => none) };
}

export const savedCalls = keeper("scholarnova-list");
export const readCallIds = keeper("scholarnova-read");
export const hiddenCalls = keeper("scholarnova-hidden");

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
