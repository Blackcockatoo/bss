import {
  BarChart3,
  BookOpen,
  ClipboardList,
  FlaskConical,
  Music2,
  Route,
} from "lucide-react";
import type { ActivityInput } from "@/lib/tools/activities";
import type { ForgeToolId } from "@/lib/tools/registry";

export const forgeActivities = {
  "pattern-forge": {
    icon: BarChart3,
    label: "Patterns",
    title: "My pattern",
    prompt:
      "Change a block with + or −, then tap Check pattern to see what could come next.",
    start: "Add two",
    another: "Count back",
    first: { sequence: [1, 3, 5, 7] },
    second: { sequence: [12, 9, 6, 3] },
    action: "Check pattern",
  },
  "sound-studio": {
    icon: Music2,
    label: "Music",
    title: "My tune",
    prompt:
      "Start with a tune. Change the beat or speed, then tap Play my tune.",
    start: "Up the steps",
    another: "Bounce",
    first: { sequence: [0, 2, 4, 5], rhythm: [1], tempo: 86 },
    second: { sequence: [0, 7, 3, 7], rhythm: [1, 0.5, 0.5, 2], tempo: 108 },
    action: "Play my tune",
  },
  "discovery-lab": {
    icon: FlaskConical,
    label: "Science",
    title: "My ball drop",
    prompt:
      "Pick a height and drop the ball. Change the height and drop it again to compare.",
    start: "Low drop",
    another: "High drop",
    first: { height: 2, gravity: 9.8 },
    second: { height: 8, gravity: 9.8 },
    action: "Drop the ball",
  },
  "story-workshop": {
    icon: BookOpen,
    label: "Stories",
    title: "My story",
    prompt:
      "Pick an ending, then see your whole story. Open Edit story to write your own.",
    start: "The hidden door",
    another: "A light in the garden",
    first: {
      paragraphs: [
        "A traveller found a door.",
        "They opened it.",
        "They asked for help.",
      ],
      choice: 1,
    },
    second: {
      paragraphs: [
        "A tiny light flickered in the garden.",
        "You followed it to a sleeping dragon.",
        "You left it a gift and walked home.",
      ],
      choice: 2,
    },
    action: "See my story",
  },
  "maker-bench": {
    icon: Route,
    label: "Robot",
    title: "My robot route",
    prompt: "Add a move, then tap Run robot. Can you get to the flag?",
    start: "Almost there",
    another: "Start empty",
    first: { steps: ["forward", "forward", "right", "forward"] },
    second: { steps: [] },
    action: "Run robot",
  },
  "life-compass": {
    icon: ClipboardList,
    label: "Plans",
    title: "My plan",
    prompt:
      "Add a job and pick how many minutes it takes. The total changes as you go.",
    start: "Plant a seed",
    another: "Build a paper kite",
    first: {
      tasks: [
        { text: "Fill a pot", minutes: 3 },
        { text: "Plant and water the seed", minutes: 5 },
      ],
    },
    second: {
      tasks: [
        { text: "Fold the paper", minutes: 5 },
        { text: "Add the string", minutes: 3 },
      ],
    },
    action: "Finish my plan",
  },
} satisfies Record<
  ForgeToolId,
  {
    icon: typeof Music2;
    label: string;
    title: string;
    prompt: string;
    start: string;
    another: string;
    first: Partial<ActivityInput>;
    second: Partial<ActivityInput>;
    action: string;
  }
>;
