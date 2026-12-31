import { SECTION_NAME } from "../calls/name";
import { PortfolioApp } from "../PortfolioApp";

export function generateMetadata({ params }: { params: Promise<{ section: string }> }) {
  return params.then(({ section }) => {
    if (section === "filterverse") {
      return {
        title: "Computer Vision · Image Processing Workspace",
        description: "A responsive Computer Vision workspace ready for new tools and learning experiences.",
      };
    }
    if (section === "finger-counter") {
      return {
        title: "Finger Counter · Animated Hand Tracking",
        description: "Raise fingers on camera and see the total appear as a full-screen animated number using private, on-device hand tracking.",
      };
    }
    if (section === "flip-clock") {
      return { title: "Flip Clock for Windows", description: "A native, customizable Windows flip clock screensaver. Explore its features and download the self-contained setup." };
    }
    if (section === "ramayan") {
      return {
        title: "Ramayan · Ramcharitmanas with Hindi captions",
        description: "Listen to the complete Ramcharitmanas by All India Radio, with the verses in Hindi as they are sung and a moving picture for each part of the story.",
      };
    }
    if (section === "blockchain") {
      return {
        title: "Blockchain tutorial with live demos",
        description: "Learn blockchain by using it: hashing, signatures, mining, consensus, smart contracts, zero-knowledge proofs and quantum safety, with live demos and animated figures.",
      };
    }
    if (section === "scholarnova" || section === "research-calls") {
      return {
        title: `${SECTION_NAME}: special issues, conferences, jobs and funding`,
        description: "Open journal special issues with impact factors, conferences in India and worldwide with CORE ranks, PhD, postdoc and faculty openings, and research funding, updated twice a day.",
      };
    }
    if (section === "posture-coach") {
      return {
        title: "Posture Coach · Private AI Exercise Form Tracking",
        description: "Track squats, push-ups and standing posture with private, on-device pose analysis and real-time joint-angle feedback.",
      };
    }
    return {};
  });
}

export function generateStaticParams() {
  return [
    "blog",
    "publications",
    "projects",
    "sorting-visualizer",
    "vision-pen",
    "filterverse",
    "finger-counter",
    "posture-coach",
    "flip-clock",
    "inkora",
    "pen-app",
    "penapp",
    "msp-live-frame",
    "mspliveframe",
    "mriframe",
    "finger-frame",
    "cv",
    "teaching",
    "people",
    "news",
    "award-fdp",
    "game",
    "daily-mantra",
    "bhagwatgita",
    "ramayan",
    "quantum-computation",
    "blockchain",
    "scholarnova",
    "research-calls",
    "poems",
    "motivations",
    "repositories",
    "books",
    "profiles",
  ].map((section) => ({ section }));
}

export default async function SectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  return <PortfolioApp section={section} />;
}
