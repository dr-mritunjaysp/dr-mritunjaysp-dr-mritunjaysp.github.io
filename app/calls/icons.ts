import { CalendarDays, GraduationCap, HandCoins, Newspaper } from "lucide-react";
import type { ComponentType } from "react";
import type { Kind } from "./model";

export type Mark = ComponentType<{ size?: number; "aria-hidden"?: boolean | "true" }>;
export const icons: Record<Kind, Mark> = { issues: Newspaper, conferences: CalendarDays, openings: GraduationCap, funding: HandCoins };
