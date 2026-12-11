type Choice = {
  label: string;
  consequence: string;
  reflection: string;
  repair?: { label: string; outcome: string };
};

type Scene = {
  id: string;
  title: string;
  topic: string;
  story: string;
  choices: readonly Choice[];
};

export const SCENES: readonly Scene[] = [
  {
    id: "bridge",
    title: "The Bridge of Boundaries",
    topic: "Pressure and the right to refuse",
    story: "At a festival, a guide offers a shortcut across the canal. The guide wants a team’s pretend map token and asks the team to decide before speaking to their friends. A second guide offers the public ferry and says the team can take as long as they need.",
    choices: [
      {
        label: "Hand over the pretend token",
        consequence: "The guide closes the shortcut anyway. The team uses the public ferry while the festival host sorts out the missing token.",
        reflection: "The guide was responsible for breaking the promise. Rushing someone or cutting them off from advice is a reason to pause.",
        repair: {
          label: "Ask the festival host for help",
          outcome: "The host listens and replaces the pretend token. The team helped by asking. Returning it was the host’s job.",
        },
      },
      {
        label: "Refuse and take the ferry",
        consequence: "The second guide respects the decision and shows the team the ferry timetable.",
        reflection: "Patience and respect for a refusal are signs of healthy behaviour. You can leave a situation that feels wrong without proving anyone’s intentions.",
      },
      {
        label: "Pause and ask the festival host",
        consequence: "The host checks the festival rules with the team. The ferry is open to everyone and costs no token.",
        reflection: "Checking with someone else is a choice you can make, even when another person sounds confident.",
      },
    ],
  },
  {
    id: "echoes",
    title: "The Chamber of Echoes",
    topic: "Rumours and evidence",
    story: "A festival noticeboard says a fox knocked over a lantern. A confident clockwork announcer repeats the message. The notice includes no source, and the fox was nearby.",
    choices: [
      {
        label: "Repeat the claim to the team",
        consequence: "The team leaves the fox out of its game. The keeper then shows a weather record and explains that wind knocked over the lantern.",
        reflection: "Repetition can make a claim sound certain. Being nearby was only one clue, and sharing the claim had an effect on the fox.",
        repair: {
          label: "Correct the message with the same team",
          outcome: "The team hears the correction. The fox decides whether to rejoin, and the team respects that choice.",
        },
      },
      {
        label: "Ask the keeper what they saw",
        consequence: "The keeper shows the weather record and shares what they observed. The team checks both before deciding what happened.",
        reflection: "Evidence and first-hand observations give you more to work with than a confident announcement.",
      },
      {
        label: "Leave the claim alone and invite everyone",
        consequence: "The team begins the game with room for everyone. The keeper checks the lantern separately.",
        reflection: "You can choose what to pass on. ‘I don’t know yet’ is a useful answer.",
      },
    ],
  },
  {
    id: "garden",
    title: "The Garden of Reciprocity",
    topic: "Fairness and making amends",
    story: "Three garden teams share six water jars. Each team needs two jars to keep its seedlings growing. You can choose how your team collects water.",
    choices: [
      {
        label: "Take four jars for your team",
        consequence: "Your plants get extra water. One other team finds the shelf empty and has to stop watering.",
        reflection: "Taking extra made a difference for the other team. You can look at that effect and choose what to do next.",
        repair: {
          label: "Return the spare jars and check what the team needs",
          outcome: "There’s water for every team again. The other team decides how it would like to share the work.",
        },
      },
      {
        label: "Collect two jars",
        consequence: "Each team has enough water for its seedlings.",
        reflection: "Taking your share makes room for other people to meet their needs.",
      },
      {
        label: "Ask the teams how to share the water",
        consequence: "The teams agree on two jars each and make a plan for any spare water later.",
        reflection: "You can check what others need before deciding for them.",
      },
    ],
  },
];
