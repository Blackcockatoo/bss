# Unfathomable · seeded behaviour experiments

## A pattern that broke on its own

At seed 2365949742 the controller chose **watch → play → settle → share** three times in succession. On turn 25 it chose **echo**. No change in input triggered that last turn. The expression IDs from turns 13–25 were:

| Turns | Watch | Play | Settle | Share |
| --- | --- | --- | --- | --- |
| 13–16 | focus | stretching | moonbeam | hello |
| 17–20 | curious | wink | moonbeam | shimmer |
| 21–24 | focus | stretching | moonbeam | hello |

The next cue was `spiral`. The individual cues are authored. The controller has no rule prescribing this order. Its competing scores change as recent actions inhibit themselves, effort decays and the MOSS60 phase advances.

Across 64 unprompted runs we found 31 episodes where four distinct intentions repeated at least three times and then broke before the end of the run. With effort disabled we found 10. A looser detector, allowing the four slots to contain duplicates, found a period-four sequence lasting **48 turns** with effort enabled and 27 with it disabled. This is also a failure mode. A creature can change its visible gestures while staying in a long behavioural loop. The detector was chosen after seeing a recurring pattern, so this is an exploratory result.

## Replay

From the repository root with dependencies installed, run

```sh
node_modules/.bin/vitest run src/pet/unfathomable/experiment.test.ts src/pet/unfathomable/motor.test.ts --reporter verbose
```

The fixture creates 64 synthetic signatures. For fixture indices 1–64, `sampleMath` supplies three 60-digit inputs to `createMathSignature`. Eight independent trait scores come from the resulting seed. These are synthetic trait combinations, with no saved creatures or player data. Replay the full fixture to reconstruct a run as it depends on the signature and traits as well as the numeric seed.

## Five simulated minutes per creature

Each selector received 100 turns at a nominal three seconds per turn, with energy 80, mood 75, an evening habitat, empty memory and no player input. The baseline is the repository's `alive/instinct.decide` with the previous result carried forward. The candidate is `createBrain(...).step`. Each selector chooses from its own repertoire. The comparison covers the selector before care, visibility, special rituals and cue priority can intervene. The separate motif detector uses the same quiet input with no habitat object supplied.

| Outcome | ALIVE | Unfathomable |
| --- | ---: | ---: |
| Mean distinct cue IDs per run | 12.81 | 20.63 |
| Mean distinct ordered adjacent cue pairs per run | 52.77 | 66.69 |
| Cue matched either of its last two, out of 6,336 opportunities | 626 | 0 |

More available expressions contribute to diversity. The zero is a direct consequence of excluding the two most recent cues. Neither result establishes a human preference.

## Twelve matched interventions

Each row compares the complete model to one run with only the named feature disabled. The same 40-step sequence ran twice per creature, for 5,120 decisions per condition. It includes pauses, greetings, a deliberate quiet turn during a light encounter, repeated signals, movement, peers and rhythms. Alternating fixtures use either play/rhythm/light interests or discovery/seed/quiet interests. Later effects may propagate through every intervening choice. The tests check the direction of each effect.

| Feature and probe | Enabled | Disabled | Interpretation and trade-off |
| --- | ---: | ---: | --- |
| Forecast · mean novelty at three sequence changes per pass | 0.927 | 0.681 | Storing one expected successor per signal makes a broken pattern salient. The first version saturated at 1.000 on all 384 probes. Reducing the surprise contribution to 48% restored headroom. |
| Inhibition · consecutive identical intentions | 481 | 2,339 | Recently used intentions temporarily lose priority. The strong shift towards switching could make a sustained activity too short. |
| Revisit · investigate on the first turn after quiet interrupts a light, out of 128 | 107 | 67 | A fading pull can bring attention back after recovery without forcing a return. |
| Effort · settle turns | 809 | 263 | Active choices build a temporary need for rest. This also increased periodic behaviour as described above. |
| Cadence · echoes on rhythm, shape or beat, out of 384 | 232 | 5 | A decaying pulse links movement to timing. Many eligible turns still selected other actions. |
| Attention · summed distance between consecutive targets | 3,161.03 | 4,861.66 | Carrying some of the previous target reduces jumps by 35%. It introduces some delay. Units are normalised stage coordinates. |
| Phase · distinct adjacent cue pairs summed per creature | 4,413 | 3,830 | Reading every seventh MOSS60 intersection adds variation versus a fixed midpoint. The underlying oscillator remains active in both runs. |
| Exchange · share or echo on three quiet probes following peer/tap, out of 384 | 34 | 11 | A short trace of social contact permits a delayed response. This was a small absolute effect. |
| Habituation · mean novelty on repeated inputs | 0.287 | 0.380 | Repeated cues lose some novelty, leaving room for a change to stand out. |
| Interests · choices matching the fixture's two preferred intent categories | 2,348 | 1,768 | Optional preferences bias selection but leave alternatives available. These were fixed synthetic scores. |
| Refrain · echoes on four A–B–A probes per pass, out of 512 | 277 | 0 | Returning to a signal after an intervening one gives echo a chance to win. The response is not compulsory. |
| Contrast · cue matched either of its previous two | 0 | 287 | Excluding two recent choices prevents close repeats, including potentially intentional repetitions. |

## Stability and movement

- In 1,280 paired decisions, identical signatures and input histories reproduced every serialisable decision field. Following 20 steps of mixed input with interests versus 20 quiet steps, the same neutral probe gave different cue IDs in **45 of 64** pairs. Both prior inputs and interests changed in this comparison.
- The long-run check made 1,200 decisions per signature, one simulated hour each. All 76,800 decisions kept ten affect values and attention in range, scores finite and tempo within bounds. A conflicting high-stimulation play request every 47 turns always resolved to settle. The test also checks cue registration.
- For one fixed hello, changing only the turn parameter produced **350** distinct trajectories across 512 turns versus **1** without the motor layer. Six samples per trajectory used half-unit position and half-degree tilt bins. Those are numerical differences, and some may be visually subtle.
- A separate set of 96 synthetic signatures passed 13,824 sampled frame checks across six intentions. Mean added displacement during investigation fell from 5.51 to 2.13 viewBox units when fatigue increased from zero to one.

These are deterministic software experiments. They leave actual frame rate, visible response latency, memory use on a phone, offline installation, animation appeal and long-term player experience to runtime and human testing.

## Refinement and runtime checks

A bounded 18-intention history reduces the priority of the next repeating choice during quiet autonomous exploration. With this refinement the longest measured period-four sequence dropped from 48 to 13 turns. The first motif above still occurred. Distinct four-intention motifs that subsequently broke rose from 31 to 49. This experimental detector does not prove that every possible cycle will break. The two most recent cues are excluded from the autonomous selector.

The runtime tests check cue priority, recording independence, recovery, reduced motion and diagnostic history bounds. A local development browser run at 390 px exercised all three bodies, pause and step, editable/erasable interests, and preserved pet identity during disconnected play. The pool rendered at about 29 FPS with motion enabled and zero automatic frames under reduced motion. Twelve tap-to-DOM-cue measurements ranged from 21 to 778 ms; the largest delay exceeded the proposed 120 ms target. No fetch, XHR, ping or WebSocket requests were observed during the disconnected tests. These are browser emulation results, not physical phone results.

The dream world comparison (24 groups over 300 simulated seconds) measured phase coherence 0.536 uncoupled versus 0.791 coupled, 315 versus 325 cooperative blooms, and 2,797 delayed echoes with coupling enabled. A 40-minute simulated pool heap probe with explicit collection retained roughly 7.36–7.40 MB node heap; this is not a mobile browser memory measurement.
