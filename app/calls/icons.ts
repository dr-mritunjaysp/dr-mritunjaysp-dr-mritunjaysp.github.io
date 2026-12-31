import {
  Award, BookOpen, BriefcaseBusiness, CalendarDays, Globe, GraduationCap, HandCoins, Landmark, Layers, Library, MapPin, Medal, Microscope,
  Newspaper, Plane, Trophy, UserRoundCheck,
} from "lucide-react";
import type { ComponentType } from "react";
import { SiElsevier, SiIeee } from "react-icons/si";
import type { Kind } from "./model";

export type Mark = ComponentType<{ size?: number; "aria-hidden"?: boolean | "true" }>;
export const icons: Record<Kind, Mark> = { issues: Newspaper, conferences: CalendarDays, openings: GraduationCap, funding: HandCoins };
export const rowIcons: Record<string, Mark> = {
  "issues/ieee": SiIeee, "issues/elsevier": SiElsevier, "issues/springer": BookOpen, "issues/other": Library,
  "conferences/india": MapPin, "conferences/astar": Trophy, "conferences/a": Medal, "conferences/b": Award, "conferences/more": Layers,
  "openings/india": MapPin, "openings/phd": GraduationCap, "openings/postdoc": Microscope, "openings/jobs": BriefcaseBusiness,
  "funding/india": MapPin, "funding/fellowships": UserRoundCheck, "funding/travel": Plane, "funding/world": Globe, "funding/us": Landmark,
};
