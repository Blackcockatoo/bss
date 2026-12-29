# Dream laboratory

The Dream laboratory is a small, fold-out pool on the consumer `/pet` page. It sits in **Pet habits**, next to the twin experiment. It is made by Blue Snake Studios for MetaPet.

It is **consumer-only**. It is not part of MetaPet School, Field Mode or metapet.school.

## What it is

Three small simulated creatures swim in a pool. You can leave the water still, or tap the pool to drop in a seed, a light or a stone. A Rain button turns rain on and off. When all three creatures reach a seed, the seed opens into light.

There are 64 groups. A group number always makes the same three creatures, with the same starting traits, so **Reset** replays the same start. **Meet another group** moves to the next group.

A **How it works** fold-out under the pool explains this in plain words and lists the group's starting traits.

## How it works

- **Groups.** The group number feeds a seeded sampler (the existing Moss60 `sampleMath`). That sets the group's seed, its starting traits (curiosity, energy, playfulness and so on) and the look of the scenery.
- **Choices.** Once a second, each creature scores six options: watch, investigate, play, echo, settle and share. The scores come from its traits, its current energy and mood, what is nearby (an object, rain, a neighbour) and what it did recently.
- **Variety.** An intent that was just chosen is held back for a while (inhibition). If recent choices fall into a repeating cycle, the intent that would continue the cycle is scored down (the anti-repetition check).
- **Rest.** Calming signals, low energy or low mood make a creature settle.
- **Reasons.** Each choice records why it was made: "strongest drive", "quiet or recovery", "leaving a repeated pattern", "returning pattern", "unfinished discovery" or "recent rhythm".
- **Seeds.** Each creature that reaches a seed lights one petal. When all three have visited, the seed blooms into light.
- **Time.** The pool moves in fixed steps, 30 per second, separate from the screen's frame rate.

These are simple scored rules. The creatures are simulated. They do not think, feel or understand anything, and they are not the pet's mind.

## Design choices

- **Rebuilt, not copied.** Tom's compiled offline HTML file was the only copy of the Dream laboratory. The simulation and drawing were rewritten as readable, typed TypeScript with descriptive names. Behaviour was checked against the ported version: a trace of all 64 groups over 3,000 steps each, plus direct decision steps, matched exactly, and rendered frames were pixel-identical.
- **Nothing saved, nothing sent.** The pool keeps its state in memory only. Closing the fold-out unmounts it and clears the pool. It does not use local storage, cookies or the network.
- **Loaded only when opened.** The panel loads lazily, and the pool, simulation and drawing load only when the fold-out is opened.
- **Gentle on devices.** Sharpness is capped on high-resolution screens. The animation stops when the pool is scrolled out of view or the tab is hidden.
- **Reduce Motion and Pause.** With Reduce Motion on, or when the pool or the pet is paused, there is no animation loop. A **Step 1s** button moves the water forward one second at a time.
- **Keyboard and screen readers.** The pool is a button: Enter or Space places the chosen item in the centre. The canvas is hidden from assistive technology, and the status line is a live region.
- **School exclusion.** `next.config.js` swaps `DreamLabPanel.tsx` for an empty stand-in (`DreamLabPanel.excluded.tsx`) in school and child-safe builds, so none of the Dream laboratory code or styles is emitted there. `isolation.test.ts` guards this.

## Limits

- Tested with automated checks and headless Chrome at 390 px and 1280 px only. Not tested on a real phone, and no screen-reader pass has been done.
- The reasons for each choice are recorded in the simulation but not shown in the panel.
- The creatures' choices are deterministic for each group and each sequence of actions. They are a demonstration, not a model of the pet.

## Files

- `src/pet/dreamlab/DreamLabPanel.tsx`: the lazy fold-out.
- `src/pet/dreamlab/DreamLabPanel.excluded.tsx`: the empty stand-in for school builds.
- `src/pet/dreamlab/DreamPool.tsx`: controls, status, groups and How it works.
- `src/pet/dreamlab/simulation.ts`: groups, choices and pool steps.
- `src/pet/dreamlab/draw.ts`: canvas drawing.
- `src/pet/dreamlab/*.test.ts(x)`: determinism, choices, bloom, storage and isolation tests.
