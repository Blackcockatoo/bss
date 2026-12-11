import { ARCADE_ROUTE } from "@/lib/games/arcade";

export const METAPET_HOME = "/app";
export const MIRROR_WORLD = "/app/mirror-world";

export const METAPET_SECTIONS = [
  {
    title: "Care",
    description: "Visit your companion and make it your own.",
    features: [
      { title: "My Pet", href: "/pet", description: "Care for your companion and see how it responds." },
      { title: "Wardrobe", href: "/pet?wardrobe=open", description: "Try outfits and accessories on your pet." },
      { title: "Family and breeding", href: "/pet#family", description: "Explore lineage and inherited traits." },
    ],
  },
  {
    title: "Play and explore",
    description: "Find a world, a game or a challenge.",
    features: [
      { title: "Compass and activities", href: "/app/activities", description: "Explore the compass, geometry wheel and activity map." },
      { title: "Mini-games", href: "/app/activities?tab=games", description: "Play memory, rhythm, sequence and Vimana Tetris games." },
      { title: "Living Habitats", href: "/app/living-habitats", description: "Explore environments and watch them change." },
      { title: "Battle Arena", href: "/app/battle", description: "Try turn-based battles with your companion." },
      { title: "Full-screen arcade", href: ARCADE_ROUTE, description: "Play Monkey Invaders and other standalone games." },
    ],
  },
  {
    title: "Create",
    description: "Make something and see what changes.",
    features: [
      { title: "Body Forge", href: "/body-forge", description: "Sculpt a custom form for your companion." },
      { title: "Project Forge", href: "/project-forge", description: "Make music, tell a story or try an experiment." },
      { title: "Expressions", href: "/expressions", description: "Explore creative activities and visual expression." },
    ],
  },
  {
    title: "Learn and investigate",
    description: "Look inside the systems that make MetaPet work.",
    features: [
      { title: "Pet genome", href: "/app/genome", description: "Inspect your companion’s DNA and inherited traits." },
      { title: "Learning Passport", href: "/app/passport", description: "Review and manage your learning record." },
      { title: "MOSS60 Studio", href: "/app/moss60", description: "Explore sequences and visual mathematics." },
      { title: "World Lab", href: "/app/world-lab", description: "Experiment with world settings and observe the results." },
    ],
  },
] as const;

export const MIRROR_WORLD_FEATURE = {
  title: "Mirror World",
  href: MIRROR_WORLD,
  description: "Review short fictional choices about pressure, evidence and making things right.",
  preview: true,
} as const;
