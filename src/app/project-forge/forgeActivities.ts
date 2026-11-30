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
    prompt:
      "Tap plus or minus to change a block. Guess the next number, then check it.",
    start: "Add two",
    another: "Count back",
    first: { sequence: [1, 3, 5, 7] },
    second: { sequence: [12, 9, 6, 3] },
    action: "Check pattern",
  },
  "sound-studio": {
    icon: Music2,
    label: "Music",
    prompt:
      "Pick a tune. Tap Play sounds, then try changing a beat or the speed.",
    start: "Up the steps",
    another: "Bounce",
    first: { sequence: [0, 2, 4, 5], rhythm: [1], tempo: 86 },
    second: { sequence: [0, 7, 3, 7], rhythm: [1, 0.5, 0.5, 2], tempo: 108 },
    action: "Check my tune",
  },
  "discovery-lab": {
    icon: FlaskConical,
    label: "Science",
    prompt:
      "Pick a height and drop the ball. Try another height. Which drop takes longer?",
    start: "Low drop",
    another: "High drop",
    first: { height: 2, gravity: 9.8 },
    second: { height: 8, gravity: 9.8 },
    action: "Drop the ball",
  },
  "story-workshop": {
    icon: BookOpen,
    label: "Stories",
    prompt:
      "Pick a story and choose an ending. You can change the words or write your own.",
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
    action: "Check my story",
  },
  "maker-bench": {
    icon: Route,
    label: "Robot",
    prompt:
      "Get the robot to the flag. Add moves, then run your route to see where it lands.",
    start: "Almost there",
    another: "Start empty",
    first: { steps: ["forward", "forward", "right", "forward"] },
    second: { steps: [] },
    action: "Run robot",
  },
  "life-compass": {
    icon: ClipboardList,
    label: "Plans",
    prompt: "Pick a project. Add a job and see how long your plan will take.",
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
    action: "Add up my time",
  },
} satisfies Record<
  ForgeToolId,
  {
    icon: typeof Music2;
    label: string;
    prompt: string;
    start: string;
    another: string;
    first: Partial<ActivityInput>;
    second: Partial<ActivityInput>;
    action: string;
  }
>;
