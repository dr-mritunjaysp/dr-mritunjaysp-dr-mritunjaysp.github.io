import {
  Accessibility,
  AlarmClock,
  Atom,
  Award,
  Blocks,
  Bookmark,
  BookOpen,
  BriefcaseBusiness,
  CalendarDays,
  ChartNoAxesColumn,
  Feather,
  FileUser,
  Flame,
  Gamepad2,
  Hand,
  HandCoins,
  Image,
  Newspaper,
  Palette,
  PenLine,
  PenTool,
  ScanFace,
  ScrollText,
  Sun,
  type LucideIcon,
} from "lucide-react";
import { SECTION_NAME } from "./calls/name";

type Item = { label: string; href: string; key: string; icon: LucideIcon; newTab?: boolean };

/** The More menu: three groups in short columns, so that it fits a laptop. */
export const moreMenuGroups: { title: string; logo?: boolean; items: Item[] }[] = [
  {
    title: SECTION_NAME,
    logo: true,
    items: [
      { label: "Special Issues", href: "/research-calls#issues", key: "calls-issues", icon: Newspaper },
      { label: "Conferences", href: "/research-calls#conferences", key: "calls-conferences", icon: CalendarDays },
      { label: "PhD, Postdoc and Jobs", href: "/research-calls#openings", key: "calls-openings", icon: BriefcaseBusiness },
      { label: "Funding", href: "/research-calls#funding", key: "calls-funding", icon: HandCoins },
      { label: "Saved", href: "/research-calls#saved", key: "calls-saved", icon: Bookmark },
    ],
  },
  {
    title: "Reading and awards",
    items: [
      { label: "Awards & FDP", href: "/award-fdp", key: "award-fdp", icon: Award },
      { label: "Bhagwatgita", href: "/bhagwatgita", key: "bhagwatgita", icon: BookOpen },
      { label: "Blockchain", href: "/blockchain", key: "blockchain", icon: Blocks },
      { label: "Daily Mantra", href: "/daily-mantra", key: "daily-mantra", icon: Sun },
      { label: "Motivations", href: "/motivations", key: "motivations", icon: Flame },
      { label: "Poems", href: "/poems", key: "poems", icon: Feather },
      { label: "Quantum Computing", href: "/quantum-computation", key: "quantum-computation", icon: Atom },
      { label: "Ramayan", href: "/ramayan", key: "ramayan", icon: ScrollText },
    ],
  },
  {
    title: "Apps and tools",
    items: [
      { label: "AI Canvas", href: "/ai-canvas/", key: "ai-canvas", icon: Palette, newTab: true },
      { label: "Filter Verse", href: "/filterverse", key: "filterverse", icon: Image },
      { label: "Finger Counter", href: "/finger-counter", key: "finger-counter", icon: Hand },
      { label: "Flip Clock", href: "/flip-clock", key: "flip-clock", icon: AlarmClock },
      { label: "Game", href: "/game", key: "game", icon: Gamepad2 },
      { label: "Inkora PenApp", href: "/inkora", key: "inkora", icon: PenTool },
      { label: "MSP Live Frame", href: "/msp-live-frame", key: "msp-live-frame", icon: ScanFace },
      { label: "Posture Coach", href: "/posture-coach", key: "posture-coach", icon: Accessibility },
      { label: "Scholar Resume", href: "/ResumeBuilder/", key: "scholar-resume", icon: FileUser, newTab: true },
      { label: "Sorting Visualizer", href: "/sorting-visualizer", key: "sorting-visualizer", icon: ChartNoAxesColumn },
      { label: "Vision Pen", href: "/vision-pen", key: "vision-pen", icon: PenLine },
    ],
  },
];
